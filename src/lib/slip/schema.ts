import { z } from "zod";

const nullableText = z.preprocess(
  (value) =>
    typeof value === "string" && value.trim().length > 0 ? value.trim() : null,
  z.string().nullable(),
);

const nullableAmount = z.preprocess((value) => {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string" && value.trim().length > 0) {
    const digits = value.replace(/,/g, "").replace(/[^\d.-]/g, "");
    if (digits.length === 0) return null;
    const parsed = Number(digits);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}, z.number().nullable());

export const slipFieldsSchema = z.object({
  amount: nullableAmount,
  datetime: nullableText,
  senderName: nullableText,
  receiverName: nullableText,
  accountId: nullableText,
  refNo: nullableText,
  bank: nullableText,
  status: nullableText,
});

export type SlipFields = z.infer<typeof slipFieldsSchema>;

export const EMPTY_SLIP_FIELDS: SlipFields = {
  amount: null,
  datetime: null,
  senderName: null,
  receiverName: null,
  accountId: null,
  refNo: null,
  bank: null,
  status: null,
};

export const SLIP_FIELD_LABELS: Record<keyof SlipFields, string> = {
  amount: "จำนวนเงิน (บาท)",
  datetime: "วันเวลาโอน",
  senderName: "ชื่อผู้โอน",
  receiverName: "ชื่อผู้รับ",
  accountId: "เลขบัญชี / พร้อมเพย์",
  refNo: "เลขที่อ้างอิง",
  bank: "ธนาคาร",
  status: "สถานะรายการ",
};

export function parseSlipFields(input: unknown): SlipFields {
  const result = slipFieldsSchema.safeParse(input ?? {});
  return result.success ? result.data : { ...EMPTY_SLIP_FIELDS };
}

export const ocrResponseSchema = z.object({
  fields: slipFieldsSchema,
  confidence: z.number().min(0).max(1).nullable(),
  provider: z.string(),
  warnings: z.array(z.string()).default([]),
});

export type OcrResponse = z.infer<typeof ocrResponseSchema>;
