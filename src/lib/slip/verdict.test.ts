import { describe, expect, it } from "vitest";
import { EMPTY_SLIP_FIELDS, parseSlipFields } from "./schema";
import { evaluateSlip } from "./verdict";

const NOW = new Date("2026-12-09T12:00:00+07:00");

const GOOD_SLIP = {
  amount: 1250.5,
  datetime: "2026-12-09T09:30:00+07:00",
  senderName: "สมชาย ใจดี",
  receiverName: "ร้านกาแฟ บ้านทุ่ง",
  accountId: "0812345678",
  refNo: "012345678901234567",
  bank: "กสิกรไทย",
  status: "สำเร็จ",
};

describe("parseSlipFields", () => {
  it("keeps a complete slip intact", () => {
    expect(parseSlipFields(GOOD_SLIP)).toEqual(GOOD_SLIP);
  });

  it("normalises missing, blank and numeric-string values", () => {
    expect(
      parseSlipFields({ amount: "1,250.50", senderName: "   ", bank: null }),
    ).toEqual({
      ...EMPTY_SLIP_FIELDS,
      amount: 1250.5,
      bank: null,
    });
  });

  it("returns an empty slip for garbage input", () => {
    expect(parseSlipFields({ amount: "abc", datetime: 42 })).toEqual(
      EMPTY_SLIP_FIELDS,
    );
  });
});

describe("evaluateSlip", () => {
  it("scores a clean slip as normal", () => {
    const verdict = evaluateSlip({ fields: parseSlipFields(GOOD_SLIP), now: NOW });
    expect(verdict.score).toBe(100);
    expect(verdict.bucket).toBe("ok");
    expect(verdict.reasons).toHaveLength(0);
  });

  it("fails an all-null slip", () => {
    const verdict = evaluateSlip({ fields: EMPTY_SLIP_FIELDS, now: NOW });
    expect(verdict.bucket).toBe("invalid");
    expect(verdict.score).toBeLessThan(40);
  });

  it("flags a malformed reference", () => {
    const verdict = evaluateSlip({
      fields: { ...parseSlipFields(GOOD_SLIP), refNo: "REF 001" },
      now: NOW,
    });
    expect(verdict.checks.find((c) => c.id === "ref")?.passed).toBe(false);
    expect(verdict.score).toBe(85);
  });

  it("flags a future datetime", () => {
    const verdict = evaluateSlip({
      fields: { ...parseSlipFields(GOOD_SLIP), datetime: "2026-12-20T09:30:00+07:00" },
      now: NOW,
    });
    expect(verdict.checks.find((c) => c.id === "datetime")?.passed).toBe(false);
  });

  it("flags sender and receiver being the same person", () => {
    const verdict = evaluateSlip({
      fields: { ...parseSlipFields(GOOD_SLIP), receiverName: "สมชาย ใจดี" },
      now: NOW,
    });
    expect(
      verdict.checks.find((c) => c.id === "identity-distinct")?.passed,
    ).toBe(false);
  });

  it("subtracts points for low OCR confidence and bad image", () => {
    const verdict = evaluateSlip({
      fields: parseSlipFields(GOOD_SLIP),
      confidence: 0.2,
      imageFlags: { blurry: true },
      now: NOW,
    });
    expect(verdict.score).toBe(85);
    expect(verdict.bucket).toBe("ok");
  });

  it("flags a failed status", () => {
    const verdict = evaluateSlip({
      fields: { ...parseSlipFields(GOOD_SLIP), status: "รายการล้มเหลว" },
      now: NOW,
    });
    expect(verdict.checks.find((c) => c.id === "status")?.passed).toBe(false);
  });
});
