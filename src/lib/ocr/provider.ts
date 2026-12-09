import type { SlipFields } from "@/lib/slip/schema";

export type SlipImage = {
  bytes: Uint8Array;
  mimeType: string;
};

export type OcrExtraction = {
  fields: SlipFields;
  confidence: number | null;
  warnings: string[];
};

export type OcrProvider = {
  name: string;
  extract(image: SlipImage): Promise<OcrExtraction>;
};

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export function validateImage(
  file: { type: string; size: number },
): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_TYPES)[number])) {
    return "รองรับเฉพาะไฟล์รูปภาพ JPG, PNG หรือ WEBP";
  }
  if (file.size <= 0) {
    return "ไฟล์รูปภาพว่างเปล่า";
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return "ไฟล์ใหญ่เกิน 8 MB กรุณาลดขนาดรูปแล้วลองใหม่";
  }
  return null;
}

/** Pull the first JSON object out of a model reply, tolerating code fences. */
export function extractJsonObject(text: string): unknown {
  const cleaned = text.replace(/```(?:json)?/gi, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end <= start) {
    throw new Error("ไม่พบข้อมูล JSON ในผลลัพธ์ OCR");
  }
  return JSON.parse(cleaned.slice(start, end + 1));
}
