import type { OcrExtraction, OcrProvider } from "./provider";

/**
 * Deterministic stand-in used when no provider key is configured.
 * It keeps the whole flow testable without network access or credentials.
 */
export function createMockProvider(): OcrProvider {
  return {
    name: "mock",
    async extract(): Promise<OcrExtraction> {
      const now = new Date();
      const ranAt = new Date(now.getTime() - 60 * 60 * 1000)
        .toISOString()
        .replace("Z", "+00:00");

      return {
        fields: {
          amount: 1250.5,
          datetime: ranAt,
          senderName: "สมชาย ใจดี",
          receiverName: "ร้านกาแฟ บ้านทุ่ง",
          accountId: "0812345678",
          refNo: "012345678901234567",
          bank: "กสิกรไทย",
          status: "สำเร็จ",
        },
        confidence: 0.86,
        warnings: ["ตัวอย่างข้อมูลจาก mock provider — ยังไม่ได้เชื่อม OCR จริง"],
      };
    },
  };
}
