import { Router } from "express";
import { extractBatch } from "../services/aiExtraction";
import { ApiError } from "../middleware/errorHandler";
import type { RawRow } from "../types/crm";

const router = Router();

const MAX_BATCH_SIZE = 30;

// POST /api/extract/batch
// Body: { rows: RawRow[], startIndex: number }
// Processes ONE batch through the AI model and returns mapped/skipped records.
// The frontend is responsible for slicing the full CSV into batches and
// calling this endpoint sequentially, which enables real incremental
// progress reporting and per-batch retries.
router.post("/extract/batch", async (req, res, next) => {
  try {
    const { rows, startIndex } = req.body as { rows?: RawRow[]; startIndex?: number };

    if (!Array.isArray(rows) || rows.length === 0) {
      throw new ApiError(400, "Request body must include a non-empty 'rows' array.");
    }
    if (typeof startIndex !== "number" || startIndex < 0) {
      throw new ApiError(400, "Request body must include a numeric 'startIndex'.");
    }
    if (rows.length > MAX_BATCH_SIZE) {
      throw new ApiError(400, `A single batch cannot exceed ${MAX_BATCH_SIZE} rows.`);
    }

    const outcome = await extractBatch(rows, startIndex);

    if (outcome.failed) {
      res.status(502).json({ error: outcome.error || "AI extraction failed for this batch." });
      return;
    }

    res.json(outcome);
  } catch (err) {
    next(err instanceof ApiError ? err : new ApiError(500, (err as Error).message));
  }
});

export default router;
