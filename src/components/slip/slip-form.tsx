"use client";

import { useState } from "react";
import { PencilLine } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { fromDateTimeLocal, toDateTimeLocal } from "@/lib/datetime";
import { SLIP_FIELD_LABELS, type SlipFields } from "@/lib/slip/schema";

type SlipFormProps = {
  fields: SlipFields;
  onChange: (patch: Partial<SlipFields>) => void;
  disabled?: boolean;
};

const TEXT_FIELDS = [
  "senderName",
  "receiverName",
  "accountId",
  "refNo",
  "bank",
  "status",
] as const;

function parseAmount(value: string): number | null {
  const cleaned = value.replace(/,/g, "").trim();
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

export function SlipForm({ fields, onChange, disabled }: SlipFormProps) {
  // Keep the raw text so a trailing decimal point is not swallowed while typing.
  const [amountText, setAmountText] = useState(() => fields.amount?.toString() ?? "");

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <p className="flex items-start gap-1.5 text-xs text-muted-foreground sm:col-span-2">
        <PencilLine className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
        ข้อมูลจาก OCR — แก้ไขได้หากอ่านไม่ถูก ระบบจะคำนวณผลตรวจใหม่ทันที
      </p>

      <div className="space-y-2 sm:col-span-2">
        <Label
          htmlFor="field-amount"
          className="font-normal text-zinc-600 dark:text-zinc-300"
        >
          {SLIP_FIELD_LABELS.amount}
        </Label>
        <Input
          id="field-amount"
          type="text"
          inputMode="decimal"
          placeholder="0.00"
          value={amountText}
          onChange={(event) => {
            setAmountText(event.target.value);
            onChange({ amount: parseAmount(event.target.value) });
          }}
          disabled={disabled}
        />
      </div>

      <div className="space-y-2">
        <Label
          htmlFor="field-datetime"
          className="font-normal text-zinc-600 dark:text-zinc-300"
        >
          {SLIP_FIELD_LABELS.datetime}
        </Label>
        <Input
          id="field-datetime"
          type="datetime-local"
          value={toDateTimeLocal(fields.datetime)}
          onChange={(event) =>
            onChange({ datetime: fromDateTimeLocal(event.target.value) })
          }
          disabled={disabled}
        />
      </div>

      {TEXT_FIELDS.map((key) => (
        <div key={key} className="space-y-2">
          <Label
            htmlFor={`field-${key}`}
            className="font-normal text-zinc-600 dark:text-zinc-300"
          >
            {SLIP_FIELD_LABELS[key]}
          </Label>
          <Input
            id={`field-${key}`}
            value={fields[key] ?? ""}
            onChange={(event) =>
              onChange({ [key]: event.target.value === "" ? null : event.target.value })
            }
            disabled={disabled}
            placeholder="—"
          />
        </div>
      ))}
    </div>
  );
}
