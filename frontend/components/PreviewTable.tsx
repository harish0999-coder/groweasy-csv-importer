"use client";

import type { RawRow } from "../lib/types";

interface PreviewTableProps {
  headers: string[];
  rows: RawRow[];
  maxHeightClass?: string;
}

export default function PreviewTable({ headers, rows, maxHeightClass = "max-h-[420px]" }: PreviewTableProps) {
  return (
    <div className={`data-scroll overflow-auto rounded-sm border border-wire/40 dark:border-wireLight/15 ${maxHeightClass}`}>
      <table className="w-full min-w-max border-collapse font-mono text-xs">
        <thead className="sticky top-0 z-10">
          <tr>
            <th className="sticky left-0 z-20 border-b border-r border-wire/40 bg-panelLight px-3 py-2 text-left font-semibold text-wire dark:border-wireLight/15 dark:bg-panel dark:text-wireLight/70">
              #
            </th>
            {headers.map((h) => (
              <th
                key={h}
                className="whitespace-nowrap border-b border-wire/40 bg-panelLight px-3 py-2 text-left font-semibold text-ink dark:border-wireLight/15 dark:bg-panel dark:text-paper"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="odd:bg-transparent even:bg-wire/[0.03] dark:even:bg-wireLight/[0.03]">
              <td className="sticky left-0 z-10 border-r border-wire/20 bg-paper px-3 py-1.5 text-wire/70 dark:border-wireLight/10 dark:bg-ink dark:text-wireLight/50">
                {i + 1}
              </td>
              {headers.map((h) => (
                <td key={h} className="whitespace-nowrap px-3 py-1.5 text-ink/80 dark:text-paper/80">
                  {row[h] || <span className="text-wire/40 dark:text-wireLight/30">—</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
