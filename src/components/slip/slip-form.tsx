"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toDateTimeLocal } from "@/lib/datetime";
import { SLIP_FIELD_LABELS, type SlipFields } from "@/lib/slip/schema";

type SlipFormProps = {
  fields: SlipFields;
};

const TEXT_FIELDS = [
  "senderName",
  "receiverName",
  "accountId",
  "refNo",
  "bank",
  "status",
] as const;

export function SlipForm({ fields }: SlipFormProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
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
          value={fields.amount?.toString() ?? ""}
          readOnly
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
          readOnly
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
            readOnly
            placeholder="—"
          />
        </div>
      ))}
    </div>
  );
}
