import { Router } from "express";
import multer from "multer";
import { parseCsvBuffer } from "../services/csvParser";
import { ApiError } from "../middleware/errorHandler";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB, matches product spec
  fileFilter: (_req, file, cb) => {
    const isCsv =
      file.mimetype === "text/csv" ||
      file.mimetype === "application/vnd.ms-excel" ||
      file.originalname.toLowerCase().endsWith(".csv");
    if (!isCsv) {
      cb(new ApiError(400, "Only .csv files are supported."));
      return;
    }
    cb(null, true);
  },
});

// POST /api/parse - accepts a CSV file, returns structural preview (no AI).
router.post("/parse", upload.single("file"), (req, res, next) => {
  try {
    if (!req.file) {
      throw new ApiError(400, "No file uploaded. Use form field name 'file'.");
    }
    const parsed = parseCsvBuffer(req.file.buffer);
    res.json({
      headers: parsed.headers,
      rows: parsed.rows,
      totalRows: parsed.rows.length,
      fileName: req.file.originalname,
    });
  } catch (err) {
    next(err instanceof ApiError ? err : new ApiError(400, (err as Error).message));
  }
});

export default router;
