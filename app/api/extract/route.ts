import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { InvoiceExtractionSchema } from "@/lib/schema";

export const maxDuration = 120;

const client = new Anthropic();

const IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
]);

const SYSTEM_PROMPT = `You are an invoice data extraction assistant for an advocate (lawyer) practicing in India.
You will be shown an invoice, bill, fee note, or receipt — it may be a clean digital PDF, a scan, or a phone photo of a paper document, in English or an Indian language (Hindi, Marathi, etc.).

Extract the fields exactly as they appear on the document. Rules:
- Dates: convert to ISO YYYY-MM-DD. Indian documents commonly use DD/MM/YYYY or DD-MM-YYYY — day comes first.
- Amounts: plain numbers without currency symbols or thousand separators. Indian notation like 1,50,000 means 150000.
- Legal invoices often fall under GST reverse charge (RCM) — if the document says reverse charge applies, set reverseCharge true even if no GST amount is shown.
- If a field is not present or unreadable, use null. Never invent values.
- Translate non-English field values to English where reasonable (e.g. service descriptions), but keep names and numbers exactly as written.
- Use the notes field to flag anything ambiguous, unreadable, or suspicious so a human can verify.`;

export async function POST(req: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      { error: "ANTHROPIC_API_KEY is not set. Add it to .env.local." },
      { status: 500 }
    );
  }

  const formData = await req.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
  }

  const mediaType = file.type;
  const isPdf = mediaType === "application/pdf";
  const isImage = IMAGE_TYPES.has(mediaType);
  if (!isPdf && !isImage) {
    return NextResponse.json(
      { error: `Unsupported file type: ${mediaType}. Use PDF, JPEG, PNG, GIF, or WebP.` },
      { status: 400 }
    );
  }

  const data = Buffer.from(await file.arrayBuffer()).toString("base64");

  const documentBlock: Anthropic.ContentBlockParam = isPdf
    ? { type: "document", source: { type: "base64", media_type: "application/pdf", data } }
    : {
        type: "image",
        source: {
          type: "base64",
          media_type: mediaType as "image/jpeg" | "image/png" | "image/gif" | "image/webp",
          data,
        },
      };

  try {
    const response = await client.messages.parse({
      model: "claude-opus-4-8",
      max_tokens: 16000,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: [
            documentBlock,
            { type: "text", text: "Extract the invoice data from this document." },
          ],
        },
      ],
      output_config: { format: zodOutputFormat(InvoiceExtractionSchema) },
    });

    if (response.stop_reason === "refusal") {
      return NextResponse.json(
        { error: "The model declined to process this document." },
        { status: 422 }
      );
    }

    if (!response.parsed_output) {
      return NextResponse.json(
        { error: "Extraction returned no parseable output. Try a clearer scan." },
        { status: 422 }
      );
    }

    return NextResponse.json({
      extraction: response.parsed_output,
      sourceFilename: file.name,
    });
  } catch (err) {
    if (err instanceof Anthropic.APIError) {
      return NextResponse.json(
        { error: `Claude API error (${err.status}): ${err.message}` },
        { status: 502 }
      );
    }
    throw err;
  }
}
