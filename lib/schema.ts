import { z } from "zod";

export const LineItemSchema = z.object({
  description: z.string(),
  quantity: z.number().nullable(),
  rate: z.number().nullable(),
  amount: z.number(),
});

export const InvoiceExtractionSchema = z.object({
  invoiceNumber: z.string().nullable(),
  invoiceDate: z
    .string()
    .nullable()
    .describe("ISO format YYYY-MM-DD; null if not found"),
  issuerName: z.string().nullable().describe("Who issued the invoice"),
  issuerGSTIN: z.string().nullable(),
  clientName: z.string().nullable().describe("Who the invoice is billed to"),
  clientGSTIN: z.string().nullable(),
  caseNumber: z
    .string()
    .nullable()
    .describe("Court case number if mentioned, e.g. CS/123/2026"),
  court: z.string().nullable().describe("Court or forum name if mentioned"),
  lineItems: z.array(LineItemSchema),
  subtotal: z.number().nullable(),
  gstRate: z.number().nullable().describe("GST percentage, e.g. 18"),
  gstAmount: z.number().nullable(),
  reverseCharge: z
    .boolean()
    .describe("True if invoice states GST payable under reverse charge (RCM)"),
  total: z.number().nullable(),
  currency: z.string().describe("Currency code, usually INR"),
  notes: z
    .string()
    .nullable()
    .describe("Anything ambiguous, unreadable, or worth a human double-check"),
});

export type InvoiceExtraction = z.infer<typeof InvoiceExtractionSchema>;
