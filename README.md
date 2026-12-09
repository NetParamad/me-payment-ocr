# me-payment-ocr

อ่านสลิปโอนเงินธนาคารไทยด้วย OCR, ให้คะแนนความน่าเชื่อถือของข้อมูล, และเตือนเมื่อเจอรูปสลิปซ้ำในเบราว์เซอร์เดียวกัน

หน้าตาอ้างอิงจาก [Half & Half](https://tool-promptpay-generator.vercel.app/) — การ์ดเดียวกลางจอ, zinc palette, Noto Sans Thai, light/dark

## Stack

Next.js 16 (App Router, Turbopack, Cache Components) · React 19 · TypeScript strict · Tailwind v4 · shadcn/ui · Zod · Vitest · Playwright

## Getting started

```bash
pnpm install
cp .env.example .env.local   # ใส่ API key ฝั่งเซิร์ฟเวอร์
pnpm dev
```

ไม่มี key = ใช้ mock provider อัตโนมัติ หน้าเว็บจะระบุชัดว่าเป็นข้อมูลตัวอย่าง

## OCR providers

Token/API key อยู่ฝั่งเซิร์ฟเวอร์เท่านั้น — ใช้ Google Gemini vision ผ่าน `GEMINI_API_KEY`

| Env | Default | ความหมาย |
| --- | --- | --- |
| `GEMINI_API_KEY` | — | คีย์จาก Google AI Studio |
| `GEMINI_OCR_MODEL` | `gemini-3.8-flash` | โมเดลที่ใช้ (`gemini-3.5-flash-lite` ถ้าต้องการถูกกว่า) |
| `OCR_PROVIDER` | ว่าง | `mock` เพื่อบังคับโหมดตัวอย่าง |

ไม่มี key → mock provider อัตโนมัติ

## Rate limit

`POST /api/ocr` จำกัดต่อ IP แบบ sliding window

| Env | Default | ความหมาย |
| --- | --- | --- |
| `OCR_RATE_LIMIT_MAX` | 10 | จำนวน request สูงสุดต่อ window |
| `OCR_RATE_LIMIT_WINDOW_MS` | 60000 | ความยาว window (ms) |

เกิน limit → `429` พร้อม header `Retry-After` (วินาที)

ตัวนับอยู่ใน memory ของ process — ถ้า deploy หลาย instance แต่ละตัวนับแยก ต้องใช้ Redis ถ้าต้องการ limit รวมทั้งระบบ

## How the verdict works

`src/lib/slip/verdict.ts` เริ่มที่ 100 คะแนน แล้วหักตาม check ที่ไม่ผ่าน (ยอดเงิน, วันเวลา, เลข ref, สถานะ, ความสอดคล้องชื่อ, OCR confidence, คุณภาพรูป) แบ่ง bucket: `>= 80` ปกติ, `40–79` น่าสงสัย, `< 40` ผิดปกติ

เป็น heuristic จากรูปและรูปแบบข้อมูล ไม่ใช่การยืนยันจากธนาคาร

## Duplicate detection

SHA-256 ของไฟล์รูป เก็บใน `localStorage` (สูงสุด 100 รายการ, ไม่มี DB) จับได้เฉพาะรูปเดิมเป๊ะ รูปที่ถูกแก้หรือบีบอัดใหม่จะหลุด

## Scripts

```bash
pnpm test        # Vitest
pnpm e2e         # Playwright (mock provider)
pnpm lint
pnpm typecheck
pnpm build
```

## Docs

- `SPEC.md` — decisions และสถาปัตยกรรม v1
- `.scratch/payment-ocr/issues/` — tickets ที่ใช้ build
