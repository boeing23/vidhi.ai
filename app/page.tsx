"use client";

import { useCallback, useRef, useState } from "react";
import type { InvoiceExtraction } from "@/lib/schema";

type Stage = "idle" | "extracting" | "review" | "saving";

const inputCls =
  "w-full rounded border border-stone-300 bg-white px-2 py-1.5 text-sm focus:border-stone-500 focus:outline-none";
const labelCls = "block text-xs font-medium text-stone-500 mb-1";

function Field({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string | number | null;
  onChange: (v: string) => void;
  type?: string;
}) {
  return (
    <div>
      <label className={labelCls}>{label}</label>
      <input
        type={type}
        className={inputCls}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

export default function UploadPage() {
  const [stage, setStage] = useState<Stage>("idle");
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isPdf, setIsPdf] = useState(false);
  const [sourceFilename, setSourceFilename] = useState<string>("");
  const [data, setData] = useState<InvoiceExtraction | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    setError(null);
    setSavedMsg(null);
    setStage("extracting");
    setSourceFilename(file.name);
    setIsPdf(file.type === "application/pdf");
    setPreviewUrl(URL.createObjectURL(file));

    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch("/api/extract", { method: "POST", body: formData });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? `HTTP ${res.status}`);
      setData(json.extraction);
      setStage("review");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setStage("idle");
    }
  }, []);

  const update = (patch: Partial<InvoiceExtraction>) =>
    setData((d) => (d ? { ...d, ...patch } : d));

  const num = (v: string) => (v.trim() === "" ? null : Number(v));

  async function save() {
    if (!data) return;
    setStage("saving");
    setError(null);
    try {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ extraction: data, sourceFilename }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? `HTTP ${res.status}`);
      setSavedMsg(`Saved invoice #${json.id} to ledger.`);
      setStage("idle");
      setData(null);
      setPreviewUrl(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setStage("review");
    }
  }

  return (
    <div>
      <h1 className="mb-1 text-2xl font-semibold">Upload invoice</h1>
      <p className="mb-6 text-sm text-stone-500">
        PDF or photo (JPEG/PNG). Extracted fields appear for review before
        saving to the ledger.
      </p>

      {error && (
        <div className="mb-4 rounded border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {savedMsg && (
        <div className="mb-4 rounded border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-700">
          {savedMsg}{" "}
          <a href="/ledger" className="underline">
            View ledger
          </a>
        </div>
      )}

      {stage === "idle" && !data && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const f = e.dataTransfer.files[0];
            if (f) handleFile(f);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`flex h-56 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed transition-colors ${
            dragOver
              ? "border-stone-500 bg-stone-100"
              : "border-stone-300 bg-white hover:bg-stone-50"
          }`}
        >
          <p className="text-stone-600">
            Drop an invoice here, or click to choose a file
          </p>
          <p className="mt-1 text-xs text-stone-400">PDF · JPEG · PNG · WebP</p>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,image/jpeg,image/png,image/gif,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
              e.target.value = "";
            }}
          />
        </div>
      )}

      {stage === "extracting" && (
        <div className="flex h-56 items-center justify-center rounded-lg border border-stone-200 bg-white">
          <p className="animate-pulse text-stone-500">
            Reading invoice with Claude…
          </p>
        </div>
      )}

      {data && (stage === "review" || stage === "saving") && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-lg border border-stone-200 bg-white p-2">
            {previewUrl &&
              (isPdf ? (
                <iframe src={previewUrl} className="h-[700px] w-full" title="Invoice preview" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={previewUrl} alt="Invoice" className="w-full rounded" />
              ))}
          </div>

          <div className="space-y-4 rounded-lg border border-stone-200 bg-white p-5">
            <h2 className="font-medium">Review extracted fields</h2>
            {data.notes && (
              <div className="rounded border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                ⚠ {data.notes}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Invoice number" value={data.invoiceNumber} onChange={(v) => update({ invoiceNumber: v || null })} />
              <Field label="Date (YYYY-MM-DD)" value={data.invoiceDate} onChange={(v) => update({ invoiceDate: v || null })} />
              <Field label="Issuer" value={data.issuerName} onChange={(v) => update({ issuerName: v || null })} />
              <Field label="Issuer GSTIN" value={data.issuerGSTIN} onChange={(v) => update({ issuerGSTIN: v || null })} />
              <Field label="Client" value={data.clientName} onChange={(v) => update({ clientName: v || null })} />
              <Field label="Client GSTIN" value={data.clientGSTIN} onChange={(v) => update({ clientGSTIN: v || null })} />
              <Field label="Case number" value={data.caseNumber} onChange={(v) => update({ caseNumber: v || null })} />
              <Field label="Court" value={data.court} onChange={(v) => update({ court: v || null })} />
            </div>

            <div>
              <label className={labelCls}>Line items</label>
              <div className="space-y-2">
                {data.lineItems.map((item, i) => (
                  <div key={i} className="flex gap-2">
                    <input
                      className={inputCls}
                      value={item.description}
                      onChange={(e) => {
                        const items = [...data.lineItems];
                        items[i] = { ...items[i], description: e.target.value };
                        update({ lineItems: items });
                      }}
                    />
                    <input
                      type="number"
                      className={`${inputCls} max-w-28`}
                      value={item.amount}
                      onChange={(e) => {
                        const items = [...data.lineItems];
                        items[i] = { ...items[i], amount: Number(e.target.value) };
                        update({ lineItems: items });
                      }}
                    />
                    <button
                      onClick={() =>
                        update({ lineItems: data.lineItems.filter((_, j) => j !== i) })
                      }
                      className="px-2 text-stone-400 hover:text-red-600"
                      title="Remove line"
                    >
                      ✕
                    </button>
                  </div>
                ))}
                <button
                  onClick={() =>
                    update({
                      lineItems: [
                        ...data.lineItems,
                        { description: "", quantity: null, rate: null, amount: 0 },
                      ],
                    })
                  }
                  className="text-xs text-stone-500 underline hover:text-stone-800"
                >
                  + Add line
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <Field label="Subtotal" type="number" value={data.subtotal} onChange={(v) => update({ subtotal: num(v) })} />
              <Field label="GST %" type="number" value={data.gstRate} onChange={(v) => update({ gstRate: num(v) })} />
              <Field label="GST amount" type="number" value={data.gstAmount} onChange={(v) => update({ gstAmount: num(v) })} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Total" type="number" value={data.total} onChange={(v) => update({ total: num(v) })} />
              <Field label="Currency" value={data.currency} onChange={(v) => update({ currency: v })} />
              <div>
                <label className={labelCls}>Reverse charge (RCM)</label>
                <label className="flex h-9 items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={data.reverseCharge}
                    onChange={(e) => update({ reverseCharge: e.target.checked })}
                  />
                  Applies
                </label>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={save}
                disabled={stage === "saving"}
                className="rounded bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-50"
              >
                {stage === "saving" ? "Saving…" : "Save to ledger"}
              </button>
              <button
                onClick={() => {
                  setData(null);
                  setPreviewUrl(null);
                  setStage("idle");
                }}
                className="rounded border border-stone-300 px-4 py-2 text-sm text-stone-600 hover:bg-stone-50"
              >
                Discard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
