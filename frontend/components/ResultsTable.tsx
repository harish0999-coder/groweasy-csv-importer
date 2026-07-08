"use client";

import { useState } from "react";
import { CRM_FIELD_ORDER, type SkippedRecord, type SuccessRecord } from "../lib/types";

interface ResultsTableProps {
  success: SuccessRecord[];
  skipped: SkippedRecord[];
}

const FIELD_LABELS: Record<string, string> = {
  created_at: "Created",
  name: "Name",
  email: "Email",
  country_code: "Code",
  mobile_without_country_code: "Mobile",
  company: "Company",
  city: "City",
  state: "State",
  country: "Country",
  lead_owner: "Owner",
  crm_status: "Status",
  crm_note: "Note",
  data_source: "Source",
  possession_time: "Possession",
  description: "Description",
};

const STATUS_COLORS: Record<string, string> = {
  GOOD_LEAD_FOLLOW_UP: "text-ok border-ok/40 bg-ok/10",
  DID_NOT_CONNECT: "text-skip border-skip/40 bg-skip/10",
  BAD_LEAD: "text-warn border-warn/40 bg-warn/10",
  SALE_DONE: "text-signal border-signal/40 bg-signal/10",
};

export default function ResultsTable({ success, skipped }: ResultsTableProps) {
  const [tab, setTab] = useState<"imported" | "skipped">("imported");

  return (
    <div className="animate-riseIn">
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Total rows" value={success.length + skipped.length} />
        <StatCard label="Imported" value={success.length} tone="ok" />
        <StatCard label="Skipped" value={skipped.length} tone="warn" />
        <StatCard
          label="Success rate"
          value={
            success.length + skipped.length > 0
              ? `${Math.round((success.length / (success.length + skipped.length)) * 100)}%`
              : "—"
          }
        />
      </div>

      <div className="mb-3 flex gap-1 border-b border-wire/30 dark:border-wireLight/15">
        <TabButton active={tab === "imported"} onClick={() => setTab("imported")}>
          Imported ({success.length})
        </TabButton>
        <TabButton active={tab === "skipped"} onClick={() => setTab("skipped")}>
          Skipped ({skipped.length})
        </TabButton>
      </div>

      {tab === "imported" ? (
        <div className="data-scroll max-h-[480px] overflow-auto rounded-sm border border-wire/40 dark:border-wireLight/15">
          <table className="w-full min-w-max border-collapse font-mono text-xs">
            <thead className="sticky top-0 z-10">
              <tr>
                <th className="sticky left-0 z-20 border-b border-r border-wire/40 bg-panelLight px-3 py-2 text-left font-semibold text-wire dark:border-wireLight/15 dark:bg-panel dark:text-wireLight/70">
                  #
                </th>
                {CRM_FIELD_ORDER.map((f) => (
                  <th
                    key={f}
                    className="whitespace-nowrap border-b border-wire/40 bg-panelLight px-3 py-2 text-left font-semibold text-ink dark:border-wireLight/15 dark:bg-panel dark:text-paper"
                  >
                    {FIELD_LABELS[f]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {success.map((rec, i) => (
                <tr key={rec.sourceIndex} className="odd:bg-transparent even:bg-wire/[0.03] dark:even:bg-wireLight/[0.03]">
                  <td className="sticky left-0 z-10 border-r border-wire/20 bg-paper px-3 py-1.5 text-wire/70 dark:border-wireLight/10 dark:bg-ink dark:text-wireLight/50">
                    {i + 1}
                  </td>
                  {CRM_FIELD_ORDER.map((f) => (
                    <td key={f} className="whitespace-nowrap px-3 py-1.5 text-ink/80 dark:text-paper/80">
                      {f === "crm_status" && rec[f] ? (
                        <span
                          className={`rounded-sm border px-1.5 py-0.5 text-[10px] font-semibold ${
                            STATUS_COLORS[rec[f]] || "text-wire border-wire/40"
                          }`}
                        >
                          {rec[f]}
                        </span>
                      ) : (
                        rec[f] || <span className="text-wire/40 dark:text-wireLight/30">—</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="data-scroll max-h-[480px] overflow-auto rounded-sm border border-wire/40 dark:border-wireLight/15">
          <table className="w-full min-w-max border-collapse font-mono text-xs">
            <thead className="sticky top-0 z-10">
              <tr>
                <th className="border-b border-wire/40 bg-panelLight px-3 py-2 text-left font-semibold text-ink dark:border-wireLight/15 dark:bg-panel dark:text-paper">
                  Row
                </th>
                <th className="border-b border-wire/40 bg-panelLight px-3 py-2 text-left font-semibold text-ink dark:border-wireLight/15 dark:bg-panel dark:text-paper">
                  Reason
                </th>
                <th className="border-b border-wire/40 bg-panelLight px-3 py-2 text-left font-semibold text-ink dark:border-wireLight/15 dark:bg-panel dark:text-paper">
                  Raw data
                </th>
              </tr>
            </thead>
            <tbody>
              {skipped.map((s) => (
                <tr key={s.sourceIndex} className="odd:bg-transparent even:bg-wire/[0.03] dark:even:bg-wireLight/[0.03]">
                  <td className="px-3 py-1.5 text-wire/70 dark:text-wireLight/50">{s.sourceIndex + 1}</td>
                  <td className="px-3 py-1.5 text-warn">{s.reason}</td>
                  <td className="max-w-[420px] truncate px-3 py-1.5 text-ink/70 dark:text-paper/70">
                    {JSON.stringify(s.rawRow)}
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

function StatCard({ label, value, tone }: { label: string; value: string | number; tone?: "ok" | "warn" }) {
  const toneClass = tone === "ok" ? "text-ok" : tone === "warn" ? "text-warn" : "text-signal";
  return (
    <div className="rounded-sm border border-wire/30 bg-panelLight px-4 py-3 dark:border-wireLight/15 dark:bg-panel">
      <p className="font-mono text-[10px] uppercase tracking-wider text-wire/60 dark:text-wireLight/50">{label}</p>
      <p className={`mt-1 font-display text-2xl ${toneClass}`}>{value}</p>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`-mb-px border-b-2 px-3 py-2 font-mono text-xs uppercase tracking-wider transition-colors ${
        active
          ? "border-signal text-signal"
          : "border-transparent text-wire/60 hover:text-ink dark:text-wireLight/50 dark:hover:text-paper"
      }`}
    >
      {children}
    </button>
  );
}
