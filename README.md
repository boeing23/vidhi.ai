# LegalAI Invoice

Invoice → Excel tool for an advocate's practice in India. Upload an invoice (PDF or phone photo), Claude extracts the fields, you review/correct them, and they accumulate in a local ledger that exports to Excel.

## Setup

1. Add your Anthropic API key to `.env.local`:

   ```
   ANTHROPIC_API_KEY=sk-ant-...
   ```

   Get one at https://platform.claude.com

2. Install and run:

   ```bash
   npm install
   npm run dev
   ```

3. Open http://localhost:3000

## How it works

- **Upload** (`/`) — drop a PDF or photo (JPEG/PNG/WebP). The file is sent to `/api/extract`, which calls Claude (`claude-opus-4-8`) with the document and a JSON schema (structured outputs), so the response is always valid JSON. Handles scans, photos, and Hindi/Marathi invoices.
- **Review** — extracted fields shown next to the original document. Anything the model flagged as ambiguous appears as a warning. Edit, then save.
- **Ledger** (`/ledger`) — all saved invoices in SQLite (`data/invoices.db`). Export to Excel produces two sheets: invoice summary + per-line items.

## Fields extracted

Invoice number, date, issuer + GSTIN, client + GSTIN, case number, court, line items, subtotal, GST rate/amount, reverse charge (RCM) flag, total, currency, and free-text notes for human review.

## Notes

- Legal services in India usually fall under GST **reverse charge** — many advocate invoices show no GST amount, just "RCM applicable". The extractor flags this.
- Data stays local: SQLite file in `data/`, nothing uploaded anywhere except the document sent to the Claude API for extraction.
