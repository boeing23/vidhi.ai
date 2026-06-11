import { NextRequest, NextResponse } from "next/server";
import { getDb, InvoiceRow } from "@/lib/db";
import { InvoiceExtractionSchema } from "@/lib/schema";

export async function GET() {
  const rows = getDb()
    .prepare("SELECT * FROM invoices ORDER BY invoice_date DESC, id DESC")
    .all() as InvoiceRow[];
  return NextResponse.json({ invoices: rows });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = InvoiceExtractionSchema.safeParse(body.extraction);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid invoice data", details: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const e = parsed.data;
  const result = getDb()
    .prepare(
      `INSERT INTO invoices (
        invoice_number, invoice_date, issuer_name, issuer_gstin,
        client_name, client_gstin, case_number, court, line_items,
        subtotal, gst_rate, gst_amount, reverse_charge, total,
        currency, notes, source_filename
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      e.invoiceNumber,
      e.invoiceDate,
      e.issuerName,
      e.issuerGSTIN,
      e.clientName,
      e.clientGSTIN,
      e.caseNumber,
      e.court,
      JSON.stringify(e.lineItems),
      e.subtotal,
      e.gstRate,
      e.gstAmount,
      e.reverseCharge ? 1 : 0,
      e.total,
      e.currency,
      e.notes,
      typeof body.sourceFilename === "string" ? body.sourceFilename : null
    );
  return NextResponse.json({ id: result.lastInsertRowid }, { status: 201 });
}
