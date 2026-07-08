import type { BatchOutcome, ParseResponse, RawRow } from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000";

export async function uploadCsv(file: File): Promise<ParseResponse> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${API_BASE}/api/parse`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Failed to parse CSV." }));
    throw new Error(body.error || "Failed to parse CSV.");
  }
  return res.json();
}

export async function extractBatch(rows: RawRow[], startIndex: number): Promise<BatchOutcome> {
  const res = await fetch(`${API_BASE}/api/extract/batch`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rows, startIndex }),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "AI extraction failed." }));
    throw new Error(body.error || "AI extraction failed.");
  }
  return res.json();
}
