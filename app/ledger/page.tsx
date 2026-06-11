"use client";

import { useEffect, useState } from "react";
import * as XLSX from "xlsx";
import type { InvoiceRow } from "@/lib/db";

interface LineItem {
  description: string;
  quantity: number | null;
  rate: number | null;
  amount: number;
}

const fmt = (n: number | null) =>
  n == null ? "—" : n.toLocaleString("en-IN", { maximumFractionDigits: 2 });

export default function LedgerPage() {
  const [rows, setRows] = useState<InvoiceRow[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    const res = await fetch("/api/invoices");
    const json = await res.json();
    setRows(json.invoices);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function remove(id: number) {
    if (!confirm(`Delete invoice #${id} from the ledger?`)) return;
    await fetch(`/api/invoices/${id}`, { method: "DELETE" });
    load();
  }

  function exportExcel() {
    const summary = rows.map((r) => ({
      ID: r.id,
      "Invoice No": r.invoice_number,
      Date: r.invoice_date,
      Issuer: r.issuer_name,
      "Issuer GSTIN": r.issuer_gstin,
      Client: r.client_name,
      "Client GSTIN": r.client_gstin,
      "Case No": r.case_number,
      Court: r.court,
      Subtotal: r.subtotal,
      "GST %": r.gst_rate,
      "GST Amount": r.gst_amount,
      RCM: r.reverse_charge ? "Yes" : "No",
      Total: r.total,
      Currency: r.currency,
      Notes: r.notes,
      "Source File": r.source_filename,
    }));

    const lines = rows.flatMap((r) =>
      (JSON.parse(r.line_items) as LineItem[]).map((li) => ({
        "Invoice ID": r.id,
        "Invoice No": r.invoice_number,
        Date: r.invoice_date,
        Description: li.description,
        Qty: li.quantity,
        Rate: li.rate,
        Amount: li.amount,
      }))
    );

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summary), "Invoices");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(lines), "Line Items");
    const today = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(wb, `invoice-ledger-${today}.xlsx`);
  }

  const total = rows.reduce((s, r) => s + (r.total ?? 0), 0);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Ledger</h1>
          <p className="text-sm text-stone-500">
            {rows.length} invoice{rows.length === 1 ? "" : "s"} · total ₹{fmt(total)}
          </p>
        </div>
        <button
          onClick={exportExcel}
          disabled={rows.length === 0}
          className="rounded bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-50"
        >
          Export to Excel
        </button>
      </div>

      {loading ? (
        <p className="text-stone-500">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="text-stone-500">
          No invoices yet.{" "}
          <a href="/" className="underline">
            Upload one
          </a>
          .
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-stone-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50 text-left text-xs text-stone-500">
                <th className="px-3 py-2">#</th>
                <th className="px-3 py-2">Invoice No</th>
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2">Issuer</th>
                <th className="px-3 py-2">Client</th>
                <th className="px-3 py-2">Case</th>
                <th className="px-3 py-2 text-right">Total</th>
                <th className="px-3 py-2">RCM</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-stone-100 hover:bg-stone-50">
                  <td className="px-3 py-2 text-stone-400">{r.id}</td>
                  <td className="px-3 py-2">{r.invoice_number ?? "—"}</td>
                  <td className="px-3 py-2">{r.invoice_date ?? "—"}</td>
                  <td className="px-3 py-2">{r.issuer_name ?? "—"}</td>
                  <td className="px-3 py-2">{r.client_name ?? "—"}</td>
                  <td className="px-3 py-2">{r.case_number ?? "—"}</td>
                  <td className="px-3 py-2 text-right">₹{fmt(r.total)}</td>
                  <td className="px-3 py-2">{r.reverse_charge ? "Yes" : ""}</td>
                  <td className="px-3 py-2">
                    <button
                      onClick={() => remove(r.id)}
                      className="text-xs text-stone-400 hover:text-red-600"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
