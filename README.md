[EN](README.md) | [TH](README.th.md)

<h1 align="center">Payment OCR</h1>

<p align="center">
  A single-screen Thai payment-slip reader: OCR extraction, a 0–100 trust score, and duplicate detection.
</p>

<p align="center">
  <a href="https://github.com/NetParamad/me-payment-ocr"><strong>github.com/NetParamad/me-payment-ocr</strong></a>
</p>

<p align="center">
  <a href="#overview">Overview</a> ·
  <a href="#features">Features</a> ·
  <a href="#tech-stack">Tech stack</a> ·
  <a href="#project-structure">Structure</a> ·
  <a href="#getting-started">Getting started</a> ·
  <a href="#environment-variables">Environment</a> ·
  <a href="#usage">Usage</a> ·
  <a href="#notes">Notes</a>
</p>

---

## Overview

**Payment OCR** reads Thai bank and PromptPay transfer slips. Drop in a slip image (or paste it from the clipboard) and a server-side Next.js route handler sends it to Google Gemini vision (or a mock provider when no key is configured), which extracts eight fields: amount, date/time, sender, receiver, account or PromptPay ID, reference number, bank, and status. Missing or unreadable values come back as `null` rather than an error, and the extracted fields are shown read-only for review.

Next to the fields, the app shows a **0–100 trust score**. It starts at 100 and subtracts points for checks that fail — amount range, date plausibility, reference format, transaction status, sender/receiver consistency, OCR confidence, and image quality. The score maps to one of three badges: **ปกติ** (≥ 80), **น่าสงสัย** (40–79), or **ผิดปกติ** (< 40), with the failed checks listed as reasons. The score is computed when OCR finishes and is tied to that result.

Duplicate detection is deliberately local. The app hashes the original image bytes with SHA-256 and keeps the hashes in `localStorage` (up to 100 entries). Uploading the exact same image again shows a warning with the first-seen timestamp; a **clear history** control resets the index. There is no auth and no database — the extracted data lives only in the current page.

The interface borrows the visual language of [Half & Half | PromptPay](https://tool-promptpay-generator.vercel.app): one centered card, zinc palette, Noto Sans Thai, light/dark themes.

## Features

- **Three ways to upload** — file picker, drag-and-drop, or clipboard paste (`Ctrl/⌘ + V`).
- **Server-side OCR** — the Next.js route handler calls Gemini vision; `GEMINI_API_KEY` never reaches the browser.
- **Mock provider** — with no key (or `OCR_PROVIDER=mock`) the app returns fixed sample data and labels it as mock.
- **Eight structured fields** — amount, datetime, sender, receiver, account/PromptPay ID, reference, bank, status; absent values become `null`.
- **Read-only extraction** — extracted values are displayed for review; the verdict is computed from the OCR result.
- **Weighted trust score** — 0–100 heuristic with per-check reasons, three severity buckets, and a permanent “not a bank confirmation” disclaimer.
- **Duplicate warning** — SHA-256 of image bytes in `localStorage`, capped at 100 entries, with a clear-history control.
- **Client-side image optimisation** — downscales to at most 1600 px and re-encodes as JPEG (quality 0.85) before upload; small images pass through untouched.
- **Per-IP rate limiting** — sliding window on `POST /api/ocr`, returning 429 with `Retry-After` when exceeded.
- **Light/dark theme** — remembered in `localStorage` and applied before paint so there is no flash of the wrong theme.
- **Thai-first accessible UI** — Noto Sans Thai, ARIA live regions, labelled controls, visible focus styles, and reduced-motion support.
- **No database** — no auth, no history, no server-side storage.

## Tech stack

| Area | Technology |
| --- | --- |
| Framework | [Next.js 16](https://nextjs.org) (App Router, Turbopack, Cache Components, partial prefetching) |
| UI | [React 19](https://react.dev) |
| Language | TypeScript 5 (`strict`) |
| Styling | [Tailwind CSS 4](https://tailwindcss.com) |
| Components | [shadcn/ui](https://ui.shadcn.com) (radix-nova) + [Radix UI](https://www.radix-ui.com) |
| Validation | [Zod 4](https://zod.dev) |
| OCR | [Google Gemini vision](https://ai.google.dev/gemini-api/docs/image-understanding) |
| Icons | [`lucide-react`](https://lucide.dev) |
| Fonts | Noto Sans Thai + Geist Mono via `next/font` |
| Unit tests | [Vitest 5](https://vitest.dev) + Testing Library + jsdom |
| E2E tests | [Playwright](https://playwright.dev) (Chromium) |
| Lint | ESLint 10 + `eslint-config-next` |
| CI | GitHub Actions (`typecheck`, `lint`, `test`, `build`) |
| Package manager | [pnpm](https://pnpm.io) 12.26 (`packageManager`) |

## Project structure

```
me-payment-ocr/
├── src/
│   ├── app/
│   │   ├── layout.tsx              # Fonts, metadata, theme bootstrap (no FOUC)
│   │   ├── page.tsx                # Single-screen shell: centered card + grid
│   │   ├── globals.css             # Tailwind entry, zinc tokens, Thai line-height
│   │   └── api/ocr/route.ts        # POST multipart image -> OCR + rate limit
│   ├── components/
│   │   ├── slip/
│   │   │   ├── slip-workspace.tsx  # upload -> OCR -> form -> verdict orchestration
│   │   │   ├── slip-dropzone.tsx   # click / drag / paste upload + preview
│   │   │   ├── slip-form.tsx       # read-only extracted fields
│   │   │   └── verdict-panel.tsx   # score, badge, reasons, warnings, duplicate
│   │   ├── ui/                     # shadcn/ui primitives
│   │   ├── grid-background.tsx
│   │   └── theme-toggle.tsx
│   └── lib/
│       ├── ocr/
│       │   ├── index.ts            # provider resolution: Gemini -> mock
│       │   ├── provider.ts         # interface, image guards, JSON extraction
│       │   ├── gemini.ts           # Gemini vision adapter
│       │   ├── mock.ts             # deterministic sample data
│       │   ├── prompt.ts           # slip extraction prompt
│       │   └── rate-limit.ts       # per-IP sliding window
│       ├── slip/
│       │   ├── schema.ts           # Zod slip fields + OCR response schema
│       │   └── verdict.ts          # pure 0–100 scoring function
│       ├── duplicate.ts            # SHA-256 + localStorage index
│       ├── image.ts                # client-side downscale + dimensions
│       ├── datetime.ts             # datetime-local <-> ISO helpers
│       └── utils.ts
├── e2e/
│   ├── fixtures/slip.png           # synthetic slip used by Playwright
│   └── slip.spec.ts                # happy path: OCR, read-only fields, duplicate
├── scripts/make-fixture.mjs        # regenerates the e2e fixture
├── .github/workflows/ci.yml        # typecheck + lint + test + build
├── SPEC.md                         # v1 decisions, architecture, contract
├── next.config.ts                  # Cache Components, partial prefetching, Turbopack CSS
├── components.json                 # shadcn/ui configuration
├── vitest.config.mts               # unit-test config (jsdom)
├── playwright.config.ts            # e2e config (Chromium, mock provider)
├── eslint.config.mjs               # ESLint flat config
└── package.json                    # scripts and dependencies
```

## Getting started

Requirements: **Node.js >= 20.9** (Next.js 16’s minimum; CI runs Node 22) and **pnpm 12.26** (`packageManager`).

```bash
pnpm install
cp .env.example .env.local   # add GEMINI_API_KEY for real OCR
pnpm dev
```

Open the URL printed by Next.js (http://localhost:3000 by default). With no key, the app automatically uses the mock provider and labels the result accordingly.

`pnpm build` produces a production build; `pnpm start` serves it.

### Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the Next.js dev server (Turbopack) |
| `pnpm build` | Build for production |
| `pnpm start` | Serve the production build |
| `pnpm lint` | Run ESLint |
| `pnpm test` | Run the Vitest suite once |
| `pnpm test:watch` | Run Vitest in watch mode |
| `pnpm typecheck` | Run `tsc --noEmit` |
| `pnpm e2e` | Run the Playwright happy path against the mock provider |

On a fresh clone, run `pnpm exec next typegen` once before `pnpm typecheck`; CI does this automatically.

## Environment variables

All variables are server-side. The browser never receives a key.

| Variable | Default | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | — | Google AI Studio key. When present, Gemini is used. |
| `GEMINI_OCR_MODEL` | `gemini-3.8-flash` | Model name; `gemini-3.5-flash-lite` is the cheaper option. |
| `OCR_PROVIDER` | unset | Set to `mock` to force sample data; otherwise Gemini when a key exists, mock otherwise. |
| `OCR_RATE_LIMIT_MAX` | `10` | Maximum `/api/ocr` requests per IP per window. |
| `OCR_RATE_LIMIT_WINDOW_MS` | `60000` | Sliding-window length in milliseconds. |

## Usage

1. **Upload a slip** — click the dropzone, drag an image onto it, or paste an image from the clipboard.
2. **Wait for OCR** — the request goes to `/api/ocr`; the extracted fields appear when it finishes.
3. **Review the verdict** — check the score, badge, and any failed checks. The disclaimer reminds you this is not a bank confirmation.
4. **Review the fields** — extracted values are read-only; if something is missing or unclear, upload a clearer image.
5. **Watch for duplicates** — the same image bytes seen before in this browser trigger a warning. Use **clear history** to reset the local index.
6. **Without a key** — the mock provider returns fixed sample data; the panel labels it as mock.

## Notes

- **Heuristic, not verification** — the score is derived from the image and text patterns. It cannot prove a transfer happened or identify the sender; always verify with the bank.
- **Duplicate detection is exact-match** — it hashes the original bytes, so recompressed, cropped, or re-photographed slips will not match.
- **The rate limiter is per process** — counters live in memory; a multi-instance deployment budgets each instance separately. Use a shared store such as Redis for a global limit.
- **Privacy** — images are sent to the configured OCR provider (Gemini when enabled) and are not stored by this app. Duplicate hashes stay in the browser’s `localStorage`; there is no analytics or database.
- **One slip per upload** — batch upload, camera capture, QR generation, and bank API verification are out of scope for v1.
- **Mock mode is clearly labelled** — do not mistake the sample result for real OCR.
- **Docs** — settled decisions, the OCR contract, and non-goals live in [SPEC.md](SPEC.md). Build tickets in `.scratch/payment-ocr/issues/` are local and gitignored.
