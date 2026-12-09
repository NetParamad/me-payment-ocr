[EN](README.md) | [TH](README.th.md)

<h1 align="center">Payment OCR</h1>

<p align="center">
  เว็บอ่านสลิปโอนเงินธนาคารไทยหน้าเดียว: OCR ดึงข้อมูล ให้คะแนนความน่าเชื่อถือ 0–100 และเตือนสลิปซ้ำ
</p>

<p align="center">
  <a href="https://github.com/NetParamad/me-payment-ocr"><strong>github.com/NetParamad/me-payment-ocr</strong></a>
</p>

<p align="center">
  <a href="#ภาพรวม">ภาพรวม</a> ·
  <a href="#ฟีเจอร์">ฟีเจอร์</a> ·
  <a href="#เทคโนโลยีที่ใช้">เทคโนโลยี</a> ·
  <a href="#โครงสร้างโปรเจกต์">โครงสร้าง</a> ·
  <a href="#เริ่มต้นใช้งาน">เริ่มต้นใช้งาน</a> ·
  <a href="#ตัวแปรสภาพแวดล้อม">ตัวแปรสภาพแวดล้อม</a> ·
  <a href="#วิธีใช้งาน">วิธีใช้งาน</a> ·
  <a href="#หมายเหตุ">หมายเหตุ</a>
</p>

---

## ภาพรวม

**Payment OCR** ใช้อ่านสลิปโอนเงินของธนาคารไทยและพร้อมเพย์ ผู้อัปโหลดรูปสลิป (หรือวางจากคลิปบอร์ด) แล้ว route handler ฝั่งเซิร์ฟเวอร์ของ Next.js จะส่งรูปไปให้ Google Gemini vision (หรือ mock provider เมื่อไม่มี key) ดึงข้อมูลแปดฟิลด์ ได้แก่ จำนวนเงิน, วันเวลา, ผู้โอน, ผู้รับ, เลขบัญชี/พร้อมเพย์, เลขที่อ้างอิง, ธนาคาร และสถานะรายการ ค่าที่หายหรืออ่านไม่ได้จะถูกคืนเป็น `null` ไม่ใช่ error และฟิลด์ที่ดึงได้จะแสดงแบบอ่านอย่างเดียวเพื่อให้ตรวจสอบ

ถัดจากฟอร์มจะมี **คะแนนความน่าเชื่อถือ 0–100** เริ่มที่ 100 แล้วหักคะแนนตาม check ที่ไม่ผ่าน — ช่วงจำนวนเงิน, ความสมเหตุสมผลของวันเวลา, รูปแบบเลขที่อ้างอิง, สถานะรายการ, ความสอดคล้องของผู้โอน/ผู้รับ, ความมั่นใจของ OCR และคุณภาพรูป คะแนนจะถูกแบ่งเป็นสามระดับ: **ปกติ** (≥ 80), **น่าสงสัย** (40–79) และ **ผิดปกติ** (< 40) พร้อมแสดงเหตุผลของ check ที่ไม่ผ่าน คะแนนจะถูกคำนวณเมื่อ OCR เสร็จและผูกกับผลลัพธ์นั้น

การตรวจสลิปซ้ำตั้งใจให้อยู่แค่ในเครื่อง เบราว์เซอร์จะแฮชไฟล์รูปต้นฉบับด้วย SHA-256 แล้วเก็บไว้ใน `localStorage` (สูงสุด 100 รายการ) ถ้าอัปโหลดรูปเดิมซ้ำจะขึ้นคำเตือนพร้อมเวลาที่เคยเห็นครั้งแรก และมีปุ่ม **ล้างประวัติ** สำหรับล้าง index นี้ ไม่มีระบบล็อกอินและไม่มีฐานข้อมูล ข้อมูลที่ดึงได้จะอยู่ในหน้าปัจจุบันเท่านั้น

หน้าตาอ้างอิงจาก [Half & Half | PromptPay](https://tool-promptpay-generator.vercel.app) — การ์ดเดียวกลางจอ, zinc palette, Noto Sans Thai, light/dark

## ฟีเจอร์

- **อัปโหลดได้สามทาง** — เลือกไฟล์, ลากมาวาง, หรือวางจากคลิปบอร์ด (`Ctrl/⌘ + V`)
- **OCR ฝั่งเซิร์ฟเวอร์** — route handler ของ Next.js เรียก Gemini vision โดย `GEMINI_API_KEY` ไม่เคยถูกส่งไปฝั่งเบราว์เซอร์
- **Mock provider** — ถ้าไม่มี key (หรือตั้ง `OCR_PROVIDER=mock`) จะคืนข้อมูลตัวอย่างคงที่ และระบุชัดว่าเป็น mock
- **แปดฟิลด์แบบมีโครงสร้าง** — จำนวนเงิน, วันเวลา, ผู้โอน, ผู้รับ, เลขบัญชี/พร้อมเพย์, เลขที่อ้างอิง, ธนาคาร และสถานะ; ค่าที่ไม่มีจะเป็น `null`
- **แสดงผล OCR แบบอ่านอย่างเดียว** — ค่าที่ดึงได้แสดงไว้ให้ตรวจสอบ และ verdict คำนวณจากผล OCR
- **คะแนนความน่าเชื่อถือแบบถ่วงน้ำหนัก** — heuristic 0–100 พร้อมเหตุผลราย check, สามระดับความรุนแรง และคำเตือนถาวรว่าไม่ใช่การยืนยันจากธนาคาร
- **เตือนสลิปซ้ำ** — SHA-256 ของไบต์รูปใน `localStorage` สูงสุด 100 รายการ พร้อมปุ่มล้างประวัติ
- **ปรับขนาดรูปฝั่งไคลเอนต์** — ย่อไม่เกิน 1600 px แล้วแปลงเป็น JPEG (คุณภาพ 0.85) ก่อนอัปโหลด; รูปเล็กจะส่งไปตามเดิม
- **Rate limit ต่อ IP** — sliding window บน `POST /api/ocr` คืน 429 พร้อม `Retry-After` เมื่อเกิน
- **ธีมสว่าง/มืด** — จำค่าใน `localStorage` และตั้งค่าก่อนวาดหน้าจอ จึงไม่เห็นธีมผิดก่อนโหลด (FOUC)
- **UI ภาษาไทยที่เข้าถึงได้** — Noto Sans Thai, ARIA live region, label ครบ, focus ที่มองเห็น และรองรับ reduced motion
- **ไม่มีฐานข้อมูล** — ไม่มี auth, ไม่เก็บประวัติ, ไม่มี storage ฝั่งเซิร์ฟเวอร์

## เทคโนโลยีที่ใช้

| ส่วนงาน | เทคโนโลยี |
| --- | --- |
| เฟรมเวิร์ก | [Next.js 16](https://nextjs.org) (App Router, Turbopack, Cache Components, partial prefetching) |
| UI | [React 19](https://react.dev) |
| ภาษา | TypeScript 5 (`strict`) |
| ตกแต่ง | [Tailwind CSS 4](https://tailwindcss.com) |
| คอมโพเนนต์ | [shadcn/ui](https://ui.shadcn.com) (radix-nova) + [Radix UI](https://www.radix-ui.com) |
| ตรวจสอบข้อมูล | [Zod 4](https://zod.dev) |
| OCR | [Google Gemini vision](https://ai.google.dev/gemini-api/docs/image-understanding) |
| ไอคอน | [`lucide-react`](https://lucide.dev) |
| ฟอนต์ | Noto Sans Thai + Geist Mono ผ่าน `next/font` |
| Unit tests | [Vitest 5](https://vitest.dev) + Testing Library + jsdom |
| E2E tests | [Playwright](https://playwright.dev) (Chromium) |
| Lint | ESLint 10 + `eslint-config-next` |
| CI | GitHub Actions (`typecheck`, `lint`, `test`, `build`) |
| ตัวจัดการแพ็กเกจ | [pnpm](https://pnpm.io) 12.26 (`packageManager`) |

## โครงสร้างโปรเจกต์

```
me-payment-ocr/
├── src/
│   ├── app/
│   │   ├── layout.tsx              # ฟอนต์, metadata, bootstrap ธีม (กัน FOUC)
│   │   ├── page.tsx                # โครงหน้าเดียว: การ์ดกลางจอ + grid
│   │   ├── globals.css             # จุดเข้า Tailwind, zinc tokens, line-height ภาษาไทย
│   │   └── api/ocr/route.ts        # POST multipart image -> OCR + rate limit
│   ├── components/
│   │   ├── slip/
│   │   │   ├── slip-workspace.tsx  # ประสาน upload -> OCR -> form -> verdict
│   │   │   ├── slip-dropzone.tsx   # อัปโหลดด้วยคลิก / ลาก / วาง + preview
│   │   │   ├── slip-form.tsx       # ฟิลด์ที่ดึงได้แบบอ่านอย่างเดียว
│   │   │   └── verdict-panel.tsx   # คะแนน, badge, เหตุผล, warnings, duplicate
│   │   ├── ui/                     # shadcn/ui primitives
│   │   ├── grid-background.tsx
│   │   └── theme-toggle.tsx
│   └── lib/
│       ├── ocr/
│       │   ├── index.ts            # เลือก provider: Gemini -> mock
│       │   ├── provider.ts         # interface, guard รูป, แกะ JSON
│       │   ├── gemini.ts           # adapter ของ Gemini vision
│       │   ├── mock.ts             # ข้อมูลตัวอย่างแบบกำหนดตายตัว
│       │   ├── prompt.ts           # prompt สำหรับดึงข้อมูลสลิป
│       │   └── rate-limit.ts       # sliding window ต่อ IP
│       ├── slip/
│       │   ├── schema.ts           # Zod schema ของฟิลด์ + response
│       │   └── verdict.ts          # ฟังก์ชันให้คะแนน 0–100 แบบ pure
│       ├── duplicate.ts            # SHA-256 + index ใน localStorage
│       ├── image.ts                # ย่อรูปและอ่านขนาดฝั่งไคลเอนต์
│       ├── datetime.ts             # แปลง datetime-local <-> ISO
│       └── utils.ts
├── e2e/
│   ├── fixtures/slip.png           # รูปสลิปสังเคราะห์ที่ Playwright ใช้
│   └── slip.spec.ts                # happy path: OCR, ฟิลด์อ่านอย่างเดียว, สลิปซ้ำ
├── scripts/make-fixture.mjs        # สร้าง fixture ของ e2e ใหม่
├── .github/workflows/ci.yml        # typecheck + lint + test + build
├── SPEC.md                         # การตัดสินใจ, สถาปัตยกรรม, contract ของ v1
├── next.config.ts                  # Cache Components, partial prefetching, Turbopack CSS
├── components.json                 # ตั้งค่า shadcn/ui
├── vitest.config.mts               # ตั้งค่า unit test (jsdom)
├── playwright.config.ts            # ตั้งค่า e2e (Chromium, mock provider)
├── eslint.config.mjs               # ESLint flat config
└── package.json                    # script และ dependencies
```

## เริ่มต้นใช้งาน

ความต้องการ: **Node.js >= 20.9** (ขั้นต่ำของ Next.js 16; CI ใช้ Node 22) และ **pnpm 12.26** (`packageManager`)

```bash
pnpm install
cp .env.example .env.local   # ใส่ GEMINI_API_KEY ถ้าต้องการ OCR จริง
pnpm dev
```

เปิด URL ที่ Next.js แสดง (ค่าเริ่มต้น http://localhost:3000) ถ้าไม่มี key แอปจะใช้ mock provider อัตโนมัติและระบุไว้ในผลลัพธ์

`pnpm build` สร้าง production build และ `pnpm start` เสิร์ฟ build นั้น

### คำสั่งสคริปต์

| คำสั่ง | คำอธิบาย |
| --- | --- |
| `pnpm dev` | เปิด dev server ของ Next.js (Turbopack) |
| `pnpm build` | สร้าง build สำหรับ production |
| `pnpm start` | เสิร์ฟ production build |
| `pnpm lint` | รัน ESLint |
| `pnpm test` | รัน Vitest หนึ่งครั้ง |
| `pnpm test:watch` | รัน Vitest แบบ watch |
| `pnpm typecheck` | รัน `tsc --noEmit` |
| `pnpm e2e` | รัน happy path ของ Playwright ด้วย mock provider |

บน clone ใหม่ ให้รัน `pnpm exec next typegen` หนึ่งครั้งก่อน `pnpm typecheck`; CI ทำให้อัตโนมัติ

## ตัวแปรสภาพแวดล้อม

ตัวแปรทั้งหมดอยู่ฝั่งเซิร์ฟเวอร์ เบราว์เซอร์ไม่ได้รับ key

| ตัวแปร | ค่าเริ่มต้น | ความหมาย |
| --- | --- | --- |
| `GEMINI_API_KEY` | — | คีย์จาก Google AI Studio ถ้ามีจะใช้ Gemini |
| `GEMINI_OCR_MODEL` | `gemini-3.8-flash` | ชื่อโมเดล; `gemini-3.5-flash-lite` เป็นตัวเลือกที่ถูกกว่า |
| `OCR_PROVIDER` | ไม่ตั้ง | ใส่ `mock` เพื่อบังคับข้อมูลตัวอย่าง; ไม่ใส่ = Gemini เมื่อมี key, mock เมื่อไม่มี |
| `OCR_RATE_LIMIT_MAX` | `10` | จำนวน request `/api/ocr` สูงสุดต่อ IP ต่อ window |
| `OCR_RATE_LIMIT_WINDOW_MS` | `60000` | ความยาว sliding window (ms) |

## วิธีใช้งาน

1. **อัปโหลดสลิป** — คลิก dropzone, ลากรูปมาวาง, หรือวางรูปจากคลิปบอร์ด
2. **รอ OCR** — คำขอไปที่ `/api/ocr` แล้วฟิลด์ที่ดึงได้จะแสดงเมื่อเสร็จ
3. **ดูผลตรวจ** — ตรวจคะแนน, badge และ check ที่ไม่ผ่าน พร้อมคำเตือนว่าไม่ใช่การยืนยันจากธนาคาร
4. **ตรวจสอบข้อมูล** — ฟิลด์ที่ดึงได้เป็นแบบอ่านอย่างเดียว; ถ้าข้อมูลขาดหรืออ่านไม่ชัด ให้อัปโหลดรูปที่ชัดขึ้น
5. **ระวังสลิปซ้ำ** — ถ้าไบต์รูปเดิมเคยถูกตรวจในเบราว์เซอร์นี้ จะมีคำเตือน; กด **ล้างประวัติ** เพื่อล้าง index ในเครื่อง
6. **ถ้าไม่มี key** — mock provider จะคืนข้อมูลตัวอย่างคงที่ และ panel จะระบุว่าเป็น mock

## หมายเหตุ

- **เป็น heuristic ไม่ใช่การยืนยัน** — คะแนนมาจากรูปและรูปแบบข้อความ ไม่สามารถพิสูจน์ได้ว่าโอนจริงหรือใครเป็นผู้โอน ควรตรวจสอบกับธนาคารเสมอ
- **ตรวจสลิปซ้ำแบบตรงไบต์** — แฮชจากไบต์ต้นฉบับ รูปที่ถูกบีบอัดใหม่ ครอป หรือถ่ายใหม่จะไม่ตรงกัน
- **Rate limiter อยู่ระดับ process** — ตัวนับอยู่ใน memory ถ้า deploy หลาย instance แต่ละตัวนับแยก ต้องใช้ shared store เช่น Redis หากต้องการ limit รวมทั้งระบบ
- **ความเป็นส่วนตัว** — รูปถูกส่งไปยังผู้ให้บริการ OCR ที่ตั้งค่าไว้ (Gemini เมื่อเปิดใช้) และแอปนี้ไม่เก็บรูปไว้; แฮชสำหรับตรวจซ้ำอยู่ใน `localStorage` ของเบราว์เซอร์ ไม่มี analytics หรือฐานข้อมูล
- **หนึ่งสลิปต่อการอัปโหลด** — batch upload, ถ่ายจากกล้อง, สร้าง QR และตรวจกับ API ธนาคาร อยู่นอกขอบเขต v1
- **Mock mode ระบุชัดเจน** — อย่าถือข้อมูลตัวอย่างเป็นผล OCR จริง
- **เอกสาร** — การตัดสินใจ, contract ของ OCR และ non-goals อยู่ใน [SPEC.md](SPEC.md); ticket ที่ใช้ build อยู่ใน `.scratch/payment-ocr/issues/` ซึ่งเป็นไฟล์ภายในเครื่องและถูก gitignore
