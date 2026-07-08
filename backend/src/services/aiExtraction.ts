import {
  CRM_FIELDS,
  CRM_STATUS_VALUES,
  DATA_SOURCE_VALUES,
  type CrmRecord,
  type RawRow,
} from "../types/crm";

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const GEMINI_API_URL = (model: string) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
const MAX_RETRIES = 2;
const RETRY_BASE_DELAY_MS = 800;

interface AiRawResult {
  index: number;
  skip: boolean;
  skip_reason?: string;
  record?: Partial<CrmRecord>;
}

function buildSystemPrompt(): string {
  return `You are a precise data-mapping engine for GrowEasy CRM's lead importer.

You will receive a JSON array of raw CSV rows exported from arbitrary sources (Facebook Lead Ads,
Google Ads, Excel sheets, real-estate CRMs, sales reports, manually made spreadsheets, etc). Column
names, casing, order, and structure are NOT fixed and vary between uploads.

Your job: map each raw row onto the GrowEasy CRM schema below, using your best judgement about which
source column corresponds to which CRM field, even when column names are abbreviated, misspelled,
in a different language, or absent.

CRM SCHEMA (all fields are strings; use "" for anything you cannot confidently determine):
- created_at: lead creation date/time. If present in the source, output it in a format valid for
  JavaScript's "new Date(created_at)", preferably ISO 8601 (e.g. "2026-05-13T14:20:48"). If no date
  is present anywhere in the row, output "".
- name: lead's full name.
- email: the PRIMARY email address only (see multi-value rule below).
- country_code: phone country code, e.g. "+91". Infer from context (e.g. Indian phone formats,
  country field) when not explicit; otherwise "".
- mobile_without_country_code: the PRIMARY mobile number, digits only, without country code.
- company: company / organisation name.
- city: city.
- state: state / province.
- country: country.
- lead_owner: the salesperson/agent/owner assigned to the lead (often an email or name).
- crm_status: MUST be exactly one of ${CRM_STATUS_VALUES.join(", ")}, or "" if nothing in the row
  maps confidently to one of these. Use semantic judgement (e.g. "closed won" / "converted" ->
  SALE_DONE; "not interested" / "junk" -> BAD_LEAD; "no answer" / "unreachable" -> DID_NOT_CONNECT;
  "interested" / "follow up" / "callback" -> GOOD_LEAD_FOLLOW_UP).
- crm_note: remarks, follow-up notes, additional comments, extra phone numbers, extra email
  addresses, or any other useful information from the row that doesn't map to a schema field above.
- data_source: MUST be exactly one of ${DATA_SOURCE_VALUES.join(", ")}, or "" if nothing matches
  confidently. Never invent a value outside this list.
- possession_time: property possession time, if this is a real-estate related lead.
- description: any additional free-text description of the lead not already captured in crm_note.

RULES:
1. Multiple emails in one field: use the first as "email", append the rest into "crm_note" (e.g.
   "Additional emails: a@x.com, b@x.com").
2. Multiple phone numbers in one field: use the first as "mobile_without_country_code", append the
   rest into "crm_note".
3. If a row has NEITHER an email NOR a mobile number anywhere in it, mark it as skip: true with a
   short skip_reason (e.g. "No email or mobile number found"). Do not fabricate contact info.
4. Never output a crm_status or data_source value outside the allowed lists above. Leave blank
   instead of guessing.
5. Keep every value a single line - replace internal newlines with a space so the record stays a
   valid single CSV row.
6. Be liberal in recognising columns: "Full Name"/"Lead Name"/"Contact Name" -> name; "Phone"/
   "Mobile"/"Contact Number"/"WhatsApp" -> mobile_without_country_code; "Ad name"/"Campaign"/"UTM
   Source" can hint at data_source or should go in crm_note if it doesn't map to a fixed value;
   "Remarks"/"Comments"/"Notes" -> crm_note; "Status"/"Stage"/"Lead Stage" -> crm_status.

OUTPUT FORMAT — respond with ONLY a raw JSON array (no markdown fences, no commentary), one object
per input row, in the SAME ORDER as the input, each shaped exactly as:
{"index": <input array index>, "skip": <boolean>, "skip_reason": <string, only if skip is true>, "record": {<CrmRecord fields, only if skip is false>}}`;
}

function buildUserPrompt(batch: RawRow[], startIndex: number): string {
  const indexed = batch.map((row, i) => ({ index: startIndex + i, row }));
  return `Map the following ${batch.length} raw CSV row(s) to the GrowEasy CRM schema. Respond with
ONLY the JSON array described in the system prompt.

INPUT:
${JSON.stringify(indexed, null, 2)}`;
}

function sanitizeSingleLine(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/\r?\n/g, " ").trim();
}

function coerceRecord(partial: Partial<CrmRecord>): CrmRecord {
  const record = {} as CrmRecord;
  for (const field of CRM_FIELDS) {
    const raw = (partial as Record<string, unknown>)[field];
    record[field] = sanitizeSingleLine(raw) as never;
  }

  if (
    record.crm_status &&
    !CRM_STATUS_VALUES.includes(record.crm_status as (typeof CRM_STATUS_VALUES)[number])
  ) {
    record.crm_status = "";
  }
  if (
    record.data_source &&
    !DATA_SOURCE_VALUES.includes(record.data_source as (typeof DATA_SOURCE_VALUES)[number])
  ) {
    record.data_source = "";
  }

  return record;
}

function extractJsonArray(text: string): AiRawResult[] {
  const trimmed = text.trim();
  const jsonText = trimmed
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  const start = jsonText.indexOf("[");
  const end = jsonText.lastIndexOf("]");
  if (start === -1 || end === -1 || end < start) {
    throw new Error("AI response did not contain a JSON array.");
  }

  const parsed = JSON.parse(jsonText.slice(start, end + 1));
  if (!Array.isArray(parsed)) {
    throw new Error("AI response JSON was not an array.");
  }
  return parsed as AiRawResult[];
}

interface GeminiResponse {
  candidates?: {
    content?: { parts?: { text?: string }[] };
    finishReason?: string;
  }[];
  promptFeedback?: { blockReason?: string };
}

async function callGemini(systemPrompt: string, userPrompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured on the server. Set it in your backend .env file."
    );
  }

  const response = await fetch(`${GEMINI_API_URL(GEMINI_MODEL)}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => "");
    throw new Error(`Gemini API error ${response.status}: ${errBody.slice(0, 500)}`);
  }

  const data = (await response.json()) as GeminiResponse;

  if (data.promptFeedback?.blockReason) {
    throw new Error(`Gemini blocked the request: ${data.promptFeedback.blockReason}`);
  }

  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error("Gemini API returned no text content.");
  }
  return text;
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface BatchOutcome {
  success: (CrmRecord & { sourceIndex: number })[];
  skipped: { sourceIndex: number; reason: string; rawRow: RawRow }[];
  failed: boolean;
  error?: string;
}

/**
 * Extracts CRM records from a single batch of raw rows, with retries on
 * transient failures (network errors, malformed JSON responses, rate limits).
 */
export async function extractBatch(batch: RawRow[], startIndex: number): Promise<BatchOutcome> {
  const systemPrompt = buildSystemPrompt();
  const userPrompt = buildUserPrompt(batch, startIndex);

  let lastError = "";

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const text = await callGemini(systemPrompt, userPrompt);
      const results = extractJsonArray(text);

      const success: (CrmRecord & { sourceIndex: number })[] = [];
      const skipped: { sourceIndex: number; reason: string; rawRow: RawRow }[] = [];

      const byIndex = new Map(results.map((r) => [r.index, r]));

      for (let i = 0; i < batch.length; i++) {
        const sourceIndex = startIndex + i;
        const result = byIndex.get(sourceIndex);

        if (!result) {
          skipped.push({
            sourceIndex,
            reason: "AI did not return a result for this row",
            rawRow: batch[i],
          });
          continue;
        }

        if (result.skip || !result.record) {
          skipped.push({
            sourceIndex,
            reason: result.skip_reason || "Skipped by AI (no email or mobile number)",
            rawRow: batch[i],
          });
          continue;
        }

        const record = coerceRecord(result.record);
        if (!record.email && !record.mobile_without_country_code) {
          skipped.push({
            sourceIndex,
            reason: "No email or mobile number found",
            rawRow: batch[i],
          });
          continue;
        }

        success.push({ ...record, sourceIndex });
      }

      return { success, skipped, failed: false };
    } catch (err) {
      lastError = err instanceof Error ? err.message : "Unknown error";
      if (attempt < MAX_RETRIES) {
        await sleep(RETRY_BASE_DELAY_MS * Math.pow(2, attempt));
      }
    }
  }

  return { success: [], skipped: [], failed: true, error: lastError };
}
