"use client";

import { useCallback, useMemo, useState } from "react";
import UploadZone from "../components/UploadZone";
import PreviewTable from "../components/PreviewTable";
import ProgressBar from "../components/ProgressBar";
import ResultsTable from "../components/ResultsTable";
import { extractBatch, uploadCsv } from "../lib/api";
import type { ParseResponse, SkippedRecord, Stage, SuccessRecord } from "../lib/types";

const BATCH_SIZE = 15;
const MAX_BATCH_RETRIES = 2;

const STAGES: { key: Stage; label: string }[] = [
  { key: "upload", label: "Upload" },
  { key: "preview", label: "Preview" },
  { key: "processing", label: "AI mapping" },
  { key: "results", label: "Results" },
];

interface LogLine {
  batch: number;
  status: "pending" | "done" | "failed" | "retrying";
  detail: string;
}

export default function Home() {
  const [stage, setStage] = useState<Stage>("upload");
  const [isDark, setIsDark] = useState(
    () => typeof document !== "undefined" && document.documentElement.classList.contains("dark")
  );

  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ParseResponse | null>(null);

  const [log, setLog] = useState<LogLine[]>([]);
  const [completedBatches, setCompletedBatches] = useState(0);
  const [successRecords, setSuccessRecords] = useState<SuccessRecord[]>([]);
  const [skippedRecords, setSkippedRecords] = useState<SkippedRecord[]>([]);

  const totalBatches = parsed ? Math.ceil(parsed.rows.length / BATCH_SIZE) : 0;

  const toggleDark = useCallback(() => {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("groweasy-theme", next ? "dark" : "light");
    } catch {
      // ignore storage errors (e.g. private browsing)
    }
    setIsDark(next);
  }, []);

  const handleFileSelected = useCallback(async (file: File) => {
    setUploadError(null);
    setIsUploading(true);
    try {
      const result = await uploadCsv(file);
      setParsed(result);
      setStage("preview");
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Failed to upload CSV.");
    } finally {
      setIsUploading(false);
    }
  }, []);

  const handleConfirmImport = useCallback(async () => {
    if (!parsed) return;
    setStage("processing");
    setCompletedBatches(0);
    setSuccessRecords([]);
    setSkippedRecords([]);

    const batches: { rows: typeof parsed.rows; startIndex: number; batchNum: number }[] = [];
    for (let i = 0; i < parsed.rows.length; i += BATCH_SIZE) {
      batches.push({
        rows: parsed.rows.slice(i, i + BATCH_SIZE),
        startIndex: i,
        batchNum: batches.length + 1,
      });
    }

    setLog(batches.map((b) => ({ batch: b.batchNum, status: "pending", detail: "queued" })));

    const allSuccess: SuccessRecord[] = [];
    const allSkipped: SkippedRecord[] = [];

    for (const batch of batches) {
      let attempt = 0;
      let done = false;

      while (!done && attempt <= MAX_BATCH_RETRIES) {
        try {
          if (attempt > 0) {
            setLog((prev) =>
              prev.map((l) =>
                l.batch === batch.batchNum ? { ...l, status: "retrying", detail: `retry ${attempt}` } : l
              )
            );
          }
          const outcome = await extractBatch(batch.rows, batch.startIndex);
          allSuccess.push(...outcome.success);
          allSkipped.push(...outcome.skipped);
          setLog((prev) =>
            prev.map((l) =>
              l.batch === batch.batchNum
                ? { ...l, status: "done", detail: `${outcome.success.length} mapped, ${outcome.skipped.length} skipped` }
                : l
            )
          );
          done = true;
        } catch (err) {
          attempt++;
          if (attempt > MAX_BATCH_RETRIES) {
            const reason = err instanceof Error ? err.message : "AI extraction failed";
            batch.rows.forEach((row, i) => {
              allSkipped.push({ sourceIndex: batch.startIndex + i, reason, rawRow: row });
            });
            setLog((prev) =>
              prev.map((l) => (l.batch === batch.batchNum ? { ...l, status: "failed", detail: reason } : l))
            );
            done = true;
          }
        }
      }

      setCompletedBatches((c) => c + 1);
    }

    setSuccessRecords(allSuccess);
    setSkippedRecords(allSkipped);
    setStage("results");
  }, [parsed]);

  const handleReset = useCallback(() => {
    setStage("upload");
    setParsed(null);
    setUploadError(null);
    setLog([]);
    setCompletedBatches(0);
    setSuccessRecords([]);
    setSkippedRecords([]);
  }, []);

  const currentStageIndex = useMemo(() => STAGES.findIndex((s) => s.key === stage), [stage]);

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-10 sm:px-8 sm:py-14">
      <header className="mb-10 flex items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-signal">GrowEasy · Lead Import</p>
          <h1 className="mt-1 font-display text-3xl tracking-tight sm:text-4xl">CSV → CRM, mapped by AI</h1>
          <p className="mt-2 max-w-lg font-body text-sm text-wire/70 dark:text-wireLight/60">
            Upload a lead export in any layout — Facebook, Google Ads, Excel, or a manual sheet — and the
            pipeline maps it onto the GrowEasy schema automatically.
          </p>
        </div>
        <button
          onClick={toggleDark}
          aria-label="Toggle dark mode"
          className="shrink-0 rounded-sm border border-wire/30 p-2 text-ink transition-colors hover:border-signal hover:text-signal dark:border-wireLight/20 dark:text-paper"
        >
          {isDark ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="12" cy="12" r="4.5" />
              <path d="M12 2v2M12 20v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2 12h2M20 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" strokeLinecap="round" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M21 12.6A9 9 0 1111.4 3a7.2 7.2 0 009.6 9.6z" strokeLinejoin="round" />
            </svg>
          )}
        </button>
      </header>

      <ol className="mb-10 flex flex-wrap gap-x-6 gap-y-2 font-mono text-xs uppercase tracking-wider">
        {STAGES.map((s, i) => (
          <li
            key={s.key}
            className={`flex items-center gap-2 ${
              i <= currentStageIndex ? "text-ink dark:text-paper" : "text-wire/40 dark:text-wireLight/30"
            }`}
          >
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-full border text-[10px] ${
                i <= currentStageIndex ? "border-signal text-signal" : "border-wire/30 dark:border-wireLight/20"
              }`}
            >
              {i + 1}
            </span>
            {s.label}
          </li>
        ))}
      </ol>

      {stage === "upload" && (
        <UploadZone onFileSelected={handleFileSelected} isLoading={isUploading} error={uploadError} />
      )}

      {stage === "preview" && parsed && (
        <div className="animate-riseIn space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-display text-lg">{parsed.fileName}</p>
              <p className="font-mono text-xs text-wire/60 dark:text-wireLight/50">
                {parsed.totalRows} rows · {parsed.headers.length} columns detected · no AI processing yet
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleReset}
                className="rounded-sm border border-wire/30 px-4 py-2 font-mono text-xs uppercase tracking-wider text-wire/70 transition-colors hover:border-warn hover:text-warn dark:border-wireLight/20 dark:text-wireLight/60"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmImport}
                className="rounded-sm bg-signal px-5 py-2 font-mono text-xs uppercase tracking-wider text-ink transition-opacity hover:opacity-90"
              >
                Confirm import
              </button>
            </div>
          </div>
          <PreviewTable headers={parsed.headers} rows={parsed.rows} />
        </div>
      )}

      {stage === "processing" && (
        <ProgressBar totalBatches={totalBatches} completedBatches={completedBatches} log={log} />
      )}

      {stage === "results" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-display text-lg">Import complete</p>
            <button
              onClick={handleReset}
              className="rounded-sm border border-wire/30 px-4 py-2 font-mono text-xs uppercase tracking-wider text-wire/70 transition-colors hover:border-signal hover:text-signal dark:border-wireLight/20 dark:text-wireLight/60"
            >
              Import another file
            </button>
          </div>
          <ResultsTable success={successRecords} skipped={skippedRecords} />
        </div>
      )}

      <footer className="mt-16 border-t border-wire/20 pt-6 font-mono text-[11px] text-wire/50 dark:border-wireLight/10 dark:text-wireLight/40">
        GrowEasy CSV Importer — built for the Software Developer assignment.
      </footer>
    </main>
  );
}
