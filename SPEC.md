# Payment OCR — Spec v1

Thai payment-slip reader that extracts slip fields, scores how trustworthy the slip looks, and flags duplicate images. UI borrows the visual language of the PromptPay "Half & Half" tool: one centered card, zinc palette, Noto Sans Thai, light/dark.

## Decisions (settled)

| # | Decision |
| --- | --- |
| 1 | Job = (a) OCR extraction + (c) fake/duplicate detection. No split-bill QR in v1. |
| 2 | Input = file upload, drag-and-drop, and clipboard paste. No camera. |
| 3 | OCR runs server-side through a Next route handler; API key stays server-only. |
| 4 | Fields: amount, datetime, sender name, receiver name, account/PromptPay id, ref no, bank, status. Missing = `null`, never an error. |
| 5 | No auth, no database. State lives in memory. |
| 6 | Single screen, mobile-first, Thai UI. |
| 7 | Verdict = heuristic 0–100 score + badge "ปกติ / น่าสงสัย / ผิดปกติ", always labelled as not a bank confirmation. |
| 8 | Duplicate detection = SHA-256 of image bytes, index in `localStorage`. |
| 9 | OCR runs on Google Gemini vision, configured on the server through `GEMINI_API_KEY`; the client never handles keys. Mock provider when no key exists. |
| 10 | No PromptPay QR generation in v1. |
| 11 | UI = reference style; single accent color only on verdict badges. |
| 12 | Next.js App Router, TS strict, Tailwind v4, shadcn, pnpm, Zod, Vitest, Playwright. |
| 13 | Any Thai bank slip; `bank` is a free string, not an enum. |
| 14 | Extracted fields are read-only; the verdict is computed from the OCR result and does not change after extraction. |
| 15 | `/api/ocr` is rate limited per IP (sliding window, default 10 requests/minute) and returns 429 with `Retry-After`. |
| 16 | One slip per upload. |

## Architecture

```
src/
  app/
    page.tsx                 single screen (client)
    layout.tsx               fonts, theme bootstrap
    api/ocr/route.ts         POST multipart image -> SlipExtraction
  components/
    slip/slip-workspace.tsx  orchestrates upload -> OCR -> form -> verdict
    slip/slip-dropzone.tsx   file input + drag + paste
    slip/slip-form.tsx       read-only extracted fields
    slip/verdict-panel.tsx   score, badge, reasons
    theme-toggle.tsx
  lib/
    slip/schema.ts           Zod schema + types
    slip/verdict.ts          pure scoring function
    slip/image.ts            client-side downscale
    ocr/provider.ts          provider interface + validation
    ocr/gemini.ts
    ocr/mock.ts
    ocr/rate-limit.ts        per-IP sliding window
    duplicate.ts             SHA-256 + localStorage index
```

## Verdict scoring

Start 100, subtract per failed check, floor at 0. Buckets: `>= 80` ปกติ, `40–79` น่าสงสัย, `< 40` ผิดปกติ.

Checks:

- `ref` format looks like a Thai slip reference (`^[A-Z0-9]{10,30}$`, no spaces).
- `amount` > 0 and ≤ 10,000,000.
- `datetime` parses and is not in the future, not older than 2 years.
- `status` present and not a failure word.
- Consistency: sender ≠ receiver name; at least one identity field present.
- OCR confidence below threshold subtracts points.
- Image quality flags (blur/low resolution) subtract points.
- All-null extraction = hard fail.

Every check returns `{ id, label, passed, weight }` so the UI can list reasons.

## OCR contract

`POST /api/ocr` with `multipart/form-data` field `image` (jpg/png/webp, ≤ 8 MB).

Rate limit: sliding window per client IP, `OCR_RATE_LIMIT_MAX` requests per `OCR_RATE_LIMIT_WINDOW_MS` (default 10 / 60 s). Over the limit → 429 with `Retry-After`. The counter lives in process memory, so each instance budgets separately.

Provider resolution: `GEMINI_API_KEY` → mock.

200:

```json
{
  "fields": { "...": "SlipFields" },
  "confidence": 0.87,
  "provider": "gemini",
  "warnings": []
}
```

400 for missing/oversized/wrong-type file; 502 when the provider fails. No key → mock provider (clearly marked in `provider`).

## Non-goals v1

Auth, DB/history, batch upload, QR generation, bank API verification, camera capture, i18n beyond Thai.
