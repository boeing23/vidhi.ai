import Database from "better-sqlite3";
import path from "path";

const dbPath = path.join(process.cwd(), "data", "invoices.db");

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(dbPath);
    db.pragma("journal_mode = WAL");
    db.exec(`
      CREATE TABLE IF NOT EXISTS invoices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        invoice_number TEXT,
        invoice_date TEXT,
        issuer_name TEXT,
        issuer_gstin TEXT,
        client_name TEXT,
        client_gstin TEXT,
        case_number TEXT,
        court TEXT,
        line_items TEXT NOT NULL DEFAULT '[]',
        subtotal REAL,
        gst_rate REAL,
        gst_amount REAL,
        reverse_charge INTEGER NOT NULL DEFAULT 0,
        total REAL,
        currency TEXT NOT NULL DEFAULT 'INR',
        notes TEXT,
        source_filename TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `);
  }
  return db;
}

export interface InvoiceRow {
  id: number;
  invoice_number: string | null;
  invoice_date: string | null;
  issuer_name: string | null;
  issuer_gstin: string | null;
  client_name: string | null;
  client_gstin: string | null;
  case_number: string | null;
  court: string | null;
  line_items: string;
  subtotal: number | null;
  gst_rate: number | null;
  gst_amount: number | null;
  reverse_charge: number;
  total: number | null;
  currency: string;
  notes: string | null;
  source_filename: string | null;
  created_at: string;
}
