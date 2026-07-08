"use client";

interface LogLine {
  batch: number;
  status: "pending" | "done" | "failed" | "retrying";
  detail: string;
}

interface ProgressBarProps {
  totalBatches: number;
  completedBatches: number;
  log: LogLine[];
}

export default function ProgressBar({ totalBatches, completedBatches, log }: ProgressBarProps) {
  const pct = totalBatches === 0 ? 0 : Math.round((completedBatches / totalBatches) * 100);

  return (
    <div className="animate-riseIn rounded-sm border border-wire/30 bg-panelLight p-6 dark:border-wireLight/15 dark:bg-panel">
      <div className="mb-4 flex items-center justify-between">
        <p className="font-display text-lg tracking-tight">Mapping leads onto GrowEasy CRM schema…</p>
        <p className="font-mono text-sm text-signal">{pct}%</p>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-sm bg-wire/15 dark:bg-wireLight/10">
        <div
          className="h-full bg-signal transition-[width] duration-300 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>

      <p className="mt-2 font-mono text-xs text-wire/60 dark:text-wireLight/50">
        Batch {Math.min(completedBatches + 1, totalBatches)} of {totalBatches}
      </p>

      <div className="data-scroll mt-4 max-h-40 overflow-auto rounded-sm border border-wire/20 bg-paper/60 p-3 font-mono text-[11px] leading-relaxed dark:border-wireLight/10 dark:bg-ink/40">
        {log.map((l) => (
          <div key={l.batch} className="flex items-center gap-2">
            <span
              className={
                l.status === "done"
                  ? "text-ok"
                  : l.status === "failed"
                  ? "text-warn"
                  : l.status === "retrying"
                  ? "text-signal animate-pulseBar"
                  : "text-wire/40 dark:text-wireLight/30"
              }
            >
              {l.status === "done" ? "✓" : l.status === "failed" ? "✕" : l.status === "retrying" ? "↻" : "·"}
            </span>
            <span className="text-ink/70 dark:text-paper/70">
              Batch {l.batch}: {l.detail}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
