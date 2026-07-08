import { parse } from "csv-parse/sync";
import type { RawRow } from "../types/crm";

export interface ParsedCsv {
  headers: string[];
  rows: RawRow[];
}

const MAX_ROWS = 5000;

/**
 * Parses a raw CSV buffer into headers + row objects.
 * Does NOT do any AI mapping - purely structural parsing for preview.
 */
export function parseCsvBuffer(buffer: Buffer): ParsedCsv {
  const text = buffer.toString("utf-8").replace(/^\uFEFF/, ""); // strip BOM

  let records: Record<string, string>[];
  try {
    records = parse(text, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      relax_column_count: true,
      bom: true,
    });
  } catch (err) {
    throw new Error(
      `Could not parse CSV file. Please check it is a valid, comma-separated CSV. (${
        err instanceof Error ? err.message : "unknown error"
      })`
    );
  }

  if (records.length === 0) {
    throw new Error("The CSV file has no data rows.");
  }

  if (records.length > MAX_ROWS) {
    throw new Error(
      `CSV has ${records.length} rows, which exceeds the ${MAX_ROWS} row limit for a single import.`
    );
  }

  const headers = Object.keys(records[0]);

  return { headers, rows: records };
}
