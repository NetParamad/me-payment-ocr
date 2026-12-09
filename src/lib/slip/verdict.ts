import type { SlipFields } from "./schema";

export type VerdictBucket = "ok" | "suspicious" | "invalid";

export type VerdictCheck = {
  id: string;
  label: string;
  passed: boolean;
  weight: number;
};

export type Verdict = {
  score: number;
  bucket: VerdictBucket;
  checks: VerdictCheck[];
  reasons: string[];
};

export type ImageFlags = {
  lowResolution?: boolean;
  blurry?: boolean;
  screenshotted?: boolean;
};

export type VerdictInput = {
  fields: SlipFields;
  confidence?: number | null;
  imageFlags?: ImageFlags;
  now?: Date;
};

const MAX_AGE_MS = 2 * 365 * 24 * 60 * 60 * 1000;
const MAX_AMOUNT = 10_000_000;
const REF_PATTERN = /^[A-Z0-9]{10,30}$/;
const FAILURE_WORDS = /fail|failed|unsuccess|ล้มเหลว|ไม่สำเร็จ|ยกเลิก|cancel/i;

function hasValue(value: string | null): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

function checkRef(refNo: string | null): boolean {
  if (!hasValue(refNo)) return false;
  const compact = refNo!.replace(/[\s-]/g, "").toUpperCase();
  return REF_PATTERN.test(compact);
}

function checkDatetime(datetime: string | null, now: Date): boolean {
  if (!hasValue(datetime)) return false;
  const parsed = new Date(datetime!.replace(" ", "T"));
  if (Number.isNaN(parsed.getTime())) return false;
  const diff = now.getTime() - parsed.getTime();
  return diff >= -5 * 60 * 1000 && diff <= MAX_AGE_MS;
}

export function evaluateSlip(input: VerdictInput): Verdict {
  const { fields, confidence = null, imageFlags = {}, now = new Date() } = input;

  const populated = Object.values(fields).filter(
    (value) => value !== null && value !== "",
  ).length;

  const checks: VerdictCheck[] = [
    {
      id: "extraction",
      label: "อ่านข้อมูลจากสลิปได้",
      passed: populated >= 2,
      weight: 25,
    },
    {
      id: "amount",
      label: "จำนวนเงินถูกต้องตามช่วงที่สมเหตุสมผล",
      passed:
        typeof fields.amount === "number" &&
        fields.amount > 0 &&
        fields.amount <= MAX_AMOUNT,
      weight: 20,
    },
    {
      id: "datetime",
      label: "วันเวลาอยู่ในช่วงที่สมเหตุสมผล",
      passed: checkDatetime(fields.datetime, now),
      weight: 15,
    },
    {
      id: "ref",
      label: "เลขที่อ้างอิงมีรูปแบบถูกต้อง",
      passed: checkRef(fields.refNo),
      weight: 15,
    },
    {
      id: "status",
      label: "สถานะรายการไม่ได้ระบุว่าล้มเหลว",
      passed: hasValue(fields.status) && !FAILURE_WORDS.test(fields.status!),
      weight: 10,
    },
    {
      id: "identity",
      label: "มีข้อมูลผู้โอนหรือผู้รับอย่างน้อยหนึ่งฝ่าย",
      passed: hasValue(fields.senderName) || hasValue(fields.receiverName),
      weight: 5,
    },
    {
      id: "identity-distinct",
      label: "ผู้โอนและผู้รับไม่ใช่คนเดียวกัน",
      passed:
        !hasValue(fields.senderName) ||
        !hasValue(fields.receiverName) ||
        fields.senderName !== fields.receiverName,
      weight: 5,
    },
    {
      id: "confidence",
      label: "ความมั่นใจของ OCR อยู่ในระดับที่ยอมรับได้",
      passed: confidence === null || confidence >= 0.6,
      weight: 10,
    },
    {
      id: "image-quality",
      label: "คุณภาพรูปไม่บ่งชี้การตัดต่อหรือความละเอียดต่ำ",
      passed: !(
        imageFlags.lowResolution ||
        imageFlags.blurry ||
        imageFlags.screenshotted
      ),
      weight: 5,
    },
  ];

  const score = Math.max(
    0,
    100 -
      checks
        .filter((check) => !check.passed)
        .reduce((total, check) => total + check.weight, 0),
  );

  const bucket: VerdictBucket =
    score >= 80 ? "ok" : score >= 40 ? "suspicious" : "invalid";

  return {
    score,
    bucket,
    checks,
    reasons: checks.filter((check) => !check.passed).map((check) => check.label),
  };
}

export const VERDICT_COPY: Record<
  VerdictBucket,
  { label: string; description: string }
> = {
  ok: {
    label: "ปกติ",
    description: "ข้อมูลครบและสอดคล้องกันตามเกณฑ์ตรวจสอบ",
  },
  suspicious: {
    label: "น่าสงสัย",
    description: "มีบางอย่างไม่สอดคล้อง ควรตรวจสอบกับธนาคารอีกครั้ง",
  },
  invalid: {
    label: "ผิดปกติ",
    description: "ข้อมูลส่วนใหญ่ไม่ผ่านเกณฑ์ อาจเป็นสลิปปลอมหรืออ่านไม่ครบ",
  },
};
