# GrowEasy CSV Importer

An AI-powered CSV importer that maps CRM lead exports — Facebook Lead Ads, Google Ads, real-estate
CRMs, Excel sheets, or hand-built spreadsheets — onto the GrowEasy CRM schema automatically, no
matter how the source columns are named or laid out.

Built for the **Software Developer (Intern)** assignment.

## How it works

```
 ┌────────────┐    upload CSV     ┌──────────────────┐   AI mapping (batched)   ┌──────────────┐
 │  Next.js    │ ───────────────▶ │  Express backend  │ ───────────────────────▶│  Gemini API  │
 │  frontend   │ ◀─────────────── │  (parse + extract) │ ◀───────────────────────│              │
 └────────────┘   preview / JSON  └──────────────────┘      mapped CRM JSON     └──────────────┘
```

1. **Upload** — user drags/picks a `.csv`. The file is sent to the backend, which parses it
   structurally (no AI yet) and returns headers + rows.
2. **Preview** — the frontend renders a sticky-header, scrollable table of the raw rows exactly as
   uploaded.
3. **Confirm import** — only on click does the frontend start sending data to the AI. Rows are split
   into batches of 15 and sent to `POST /api/extract/batch` one batch at a time, so the UI can show
   live progress and retry only the batches that fail.
4. **Results** — imported (successfully mapped) and skipped records are shown in separate tables,
   with totals and a success rate.

## Repository structure

```
groweasy-csv-importer/
├── backend/     Node.js + Express + TypeScript API
└── frontend/    Next.js 14 (App Router) + TypeScript + Tailwind
```

## Backend

**Endpoints**

| Method | Route                | Purpose                                                            |
|--------|-----------------------|---------------------------------------------------------------------|
| GET    | `/api/health`         | Health check                                                        |
| POST   | `/api/parse`           | Accepts a CSV file (`multipart/form-data`, field `file`), returns structural preview — no AI |
| POST   | `/api/extract/batch`   | Accepts `{ rows: RawRow[], startIndex: number }`, runs AI field mapping on that batch, returns `{ success, skipped }` |

**AI mapping logic** lives in `backend/src/services/aiExtraction.ts`. It:
- Sends each batch to Gemini with a schema-mapping system prompt, using `responseMimeType: "application/json"` for reliable structured output.
- Enforces the allowed `crm_status` and `data_source` enums server-side (any value outside the
  allowed list is coerced to blank, even if the model returns something else).
- Merges multiple emails/phone numbers into `crm_note`, keeping the first as the primary value.
- Skips rows with neither an email nor a mobile number, with the skip reason preserved.
- Retries a failed batch (network error, malformed JSON, rate limit) up to twice with exponential
  backoff before surfacing the failure to the frontend, which then offers its own retry pass.

### Setup

```bash
cd backend
cp .env.example .env      # add your GEMINI_API_KEY
npm install
npm run dev                # http://localhost:4000
```

### Deploy (Render, Railway, or similar)

1. Push this repo to GitHub.
2. Create a new **Web Service**, root directory `backend`.
3. Build command: `npm install && npm run build`
4. Start command: `npm start`
5. Environment variables: `GEMINI_API_KEY`, `FRONTEND_ORIGIN` (your deployed frontend URL).

A `Dockerfile` is also included under `backend/` if you'd rather deploy as a container.

## Frontend

Next.js 14 App Router, TypeScript, Tailwind. Key pieces:
- `components/UploadZone.tsx` — drag & drop + file picker.
- `components/PreviewTable.tsx` — sticky-header, horizontally + vertically scrollable raw preview.
- `components/ProgressBar.tsx` — live batch-by-batch progress log while AI mapping runs.
- `components/ResultsTable.tsx` — imported vs. skipped tabs, with summary stats.
- Dark mode toggle (persisted to `localStorage`, respects system preference on first load).

### Setup

```bash
cd frontend
cp .env.example .env.local   # point NEXT_PUBLIC_API_BASE_URL at your backend
npm install
npm run dev                   # http://localhost:3000
```

### Deploy (Vercel)

1. Import the repo into Vercel, set the project root to `frontend`.
2. Environment variable: `NEXT_PUBLIC_API_BASE_URL` = your deployed backend URL.
3. Deploy.

## Environment variables

**backend/.env**
```
GEMINI_API_KEY=AIzaSy-...
GEMINI_MODEL=gemini-2.5-flash   # optional override
PORT=4000
FRONTEND_ORIGIN=https://your-frontend.vercel.app
```

**frontend/.env.local**
```
NEXT_PUBLIC_API_BASE_URL=https://your-backend.onrender.com
```

## Design decisions

- **Batched, client-orchestrated AI calls** rather than one giant request: keeps individual API
  calls small and fast, enables real incremental progress reporting, and means only the failed
  batch needs retrying rather than the whole file.
- **Enum values are validated server-side after the model responds**, not just requested in the
  prompt — the model is a suggestion, the code is the source of truth for what's a valid
  `crm_status` or `data_source`.
- **Parsing and AI mapping are separate steps/endpoints**, matching the spec's requirement that no
  AI processing happens before the user explicitly confirms the import.
- **TypeScript end-to-end** with shared field-order/schema constants on both sides for type safety
  and to avoid frontend/backend drift.

## Local testing without a real API key

The backend will return a clear `502` error naming the missing/invalid key if `GEMINI_API_KEY`
isn't set — the frontend surfaces this in the batch log so it's obvious what to fix.

## Position applied for

Software Developer Intern
