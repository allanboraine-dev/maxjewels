"use client";

import { useState, type ChangeEvent } from "react";
import { Download, CheckCircle2, AlertTriangle, Upload } from "lucide-react";
import type { CsvDryRunResult } from "@/lib/types";
import { formatZar } from "@/lib/format";

export function AdminCsvImporter() {
  const [csvText, setCsvText] = useState("");
  const [report, setReport] = useState<CsvDryRunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    setReport(null);
    setStatusMessage(null);
    setError(null);
  };

  const runDryRun = async () => {
    setRunning(true);
    setError(null);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/admin/csv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csv: csvText, mode: "dry-run" }),
      });
      const data = (await res.json()) as {
        report?: CsvDryRunResult;
        error?: string;
      };
      if (!res.ok || !data.report) {
        setError(data.error ?? "Dry-run failed.");
        return;
      }
      setReport(data.report);
    } catch {
      setError("Network error while running dry-run validation.");
    } finally {
      setRunning(false);
    }
  };

  const runCommit = async () => {
    setRunning(true);
    setError(null);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/admin/csv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csv: csvText, mode: "commit" }),
      });
      const data = (await res.json()) as {
        committed?: number;
        error?: string;
        report?: CsvDryRunResult;
      };
      if (!res.ok) {
        setError(data.error ?? "Commit failed.");
        return;
      }
      setStatusMessage(
        `Committed ${data.committed ?? 0} SKU row(s) successfully in batches.`
      );
      if (data.report) setReport(data.report);
    } catch {
      setError("Network error while committing CSV.");
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#D4AF37]">
            Bulk Operations
          </p>
          <h1 className="mt-1 font-display text-4xl text-[#E5E7EB]">
            CSV Catalog Importer
          </h1>
          <p className="mt-1 text-xs text-[#9CA3AF]">
            Supports UTF-8 & BOM files. Always run a dry-run diff before committing
            changes in batches.
          </p>
        </div>

        <a
          href="/api/admin/csv"
          className="btn-outline inline-flex items-center gap-2 px-4 py-2.5 text-xs uppercase tracking-[0.18em]"
        >
          <Download className="h-4 w-4 text-[#D4AF37]" />
          Download Template
        </a>
      </div>

      <div className="border hairline bg-[#13161D] p-6">
        <label
          htmlFor="csv-upload"
          className="block text-[10px] uppercase tracking-[0.2em] text-[#9CA3AF]"
        >
          Upload UTF-8 / BOM CSV File
        </label>
        <input
          id="csv-upload"
          type="file"
          accept=".csv,text/csv"
          onChange={(e) => void handleFileChange(e)}
          className="mt-2 block text-xs text-[#E5E7EB]"
        />

        <label
          htmlFor="csv-raw"
          className="mt-5 block text-[10px] uppercase tracking-[0.2em] text-[#9CA3AF]"
        >
          Or paste CSV rows directly
        </label>
        <textarea
          id="csv-raw"
          rows={8}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          placeholder="sku,product_slug,title,category_slug,finish,label,price_zar,stock_qty,description,image_urls,is_active,is_featured"
          className="mt-2 w-full border hairline bg-[#0B0C10] p-3 font-mono text-xs text-[#E5E7EB] focus:border-[#D4AF37] focus:outline-none"
        />

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={running || !csvText.trim()}
            onClick={() => void runDryRun()}
            className="btn-outline inline-flex items-center gap-2 px-5 py-2.5 text-xs uppercase tracking-[0.18em]"
          >
            <Upload className="h-4 w-4 text-[#D4AF37]" />
            Run Dry-Run Validation
          </button>

          <button
            type="button"
            disabled={
              running ||
              !report ||
              report.validRows.length === 0 ||
              report.errorRows.length > 0
            }
            onClick={() => void runCommit()}
            className="btn-gold px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.18em]"
          >
            Commit Valid Rows ({report?.validRows.length ?? 0})
          </button>
        </div>
      </div>

      {statusMessage ? (
        <div className="flex items-center gap-2 border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      ) : null}

      {error ? (
        <div className="flex items-center gap-2 border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-200">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {report ? (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="border hairline bg-[#13161D] p-4">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#9CA3AF]">
                Total Rows
              </p>
              <p className="mt-1 text-2xl tabular-nums text-[#E5E7EB]">
                {report.totalRows}
              </p>
            </div>
            <div className="border hairline bg-[#13161D] p-4">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#9CA3AF]">
                New SKUs (Insert)
              </p>
              <p className="mt-1 text-2xl tabular-nums text-[#D4AF37]">
                {report.inserts}
              </p>
            </div>
            <div className="border hairline bg-[#13161D] p-4">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#9CA3AF]">
                Existing SKUs (Update)
              </p>
              <p className="mt-1 text-2xl tabular-nums text-emerald-300">
                {report.updates}
              </p>
            </div>
            <div className="border hairline bg-[#13161D] p-4">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#9CA3AF]">
                Errors
              </p>
              <p className="mt-1 text-2xl tabular-nums text-red-300">
                {report.errorRows.length}
              </p>
            </div>
          </div>

          {report.errorRows.length > 0 ? (
            <div className="border border-red-500/30 bg-red-500/5 p-4">
              <h3 className="text-xs font-medium uppercase tracking-[0.2em] text-red-300">
                Validation Errors
              </h3>
              <ul className="mt-2 space-y-1 text-xs text-red-200">
                {report.errorRows.map((err, i) => (
                  <li key={`${err.rowNumber}-${i}`}>
                    Row {err.rowNumber} {err.sku ? `(${err.sku})` : ""}:{" "}
                    {err.message}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {report.validRows.length > 0 ? (
            <div className="overflow-x-auto border hairline bg-[#13161D]">
              <table className="w-full min-w-[700px] text-left text-xs">
                <thead className="border-b hairline bg-[#0B0C10]/60 text-[10px] uppercase tracking-[0.2em] text-[#9CA3AF]">
                  <tr>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3">Title & Option</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Stock</th>
                    <th className="px-4 py-3">Upsert Diff</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {report.validRows.map((row) => (
                    <tr key={row.sku}>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 text-[10px] uppercase tracking-[0.16em] ${
                            row.action === "insert"
                              ? "bg-[#D4AF37]/20 text-[#D4AF37]"
                              : "bg-emerald-500/15 text-emerald-300"
                          }`}
                        >
                          {row.action}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-[#E5E7EB]">{row.sku}</td>
                      <td className="px-4 py-3 text-[#E5E7EB]">
                        {row.title} — {row.label}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-[#E5E7EB]">
                        {formatZar(row.priceCentsZar)}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-[#E5E7EB]">
                        {row.stockQty}
                      </td>
                      <td className="px-4 py-3 text-[#9CA3AF]">
                        {row.diffSummary.join(" · ")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
