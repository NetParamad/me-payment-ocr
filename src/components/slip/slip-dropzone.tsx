"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, RotateCcw, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type SlipDropzoneProps = {
  previewUrl: string | null;
  fileName: string | null;
  busy: boolean;
  onFile: (file: File) => void;
  onClear: () => void;
};

export function SlipDropzone({
  previewUrl,
  fileName,
  busy,
  onFile,
  onClear,
}: SlipDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function pick(files: FileList | null) {
    const file = files?.[0];
    if (file) onFile(file);
  }

  return (
    <div className="space-y-3">
      {/*
        The picker is opened by the visible button below. `hidden` keeps the
        native input out of the tab order and the accessibility tree while
        still allowing programmatic clicks.
      */}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(event) => {
          pick(event.target.files);
          event.target.value = "";
        }}
        disabled={busy}
      />

      {previewUrl ? (
        <div className="relative flex min-h-24 items-center justify-center overflow-hidden rounded-md border border-zinc-300 bg-zinc-100/60 dark:border-zinc-600 dark:bg-zinc-800/40">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt={`ตัวอย่างสลิป ${fileName ?? ""}`}
            className="mx-auto max-h-72 w-auto object-contain"
          />
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/80 via-black/45 to-transparent p-2 text-xs text-white">
            <span className="truncate drop-shadow-sm">{fileName}</span>
            <Button
              type="button"
              variant="outline"
              onClick={onClear}
              disabled={busy}
              className="min-h-11 shrink-0 border-zinc-300 bg-white px-3 text-xs text-zinc-700 hover:bg-zinc-100 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <RotateCcw data-icon="inline-start" />
              เปลี่ยนรูป
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragEnter={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={(event) => {
            // Ignore leaves into child elements so the highlighted state does
            // not flicker while dragging over the copy inside the button.
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
              setDragging(false);
            }
          }}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            pick(event.dataTransfer.files);
          }}
          disabled={busy}
          aria-label="อัปโหลดรูปสลิป"
          aria-describedby="upload-help"
          className={cn(
            "flex w-full flex-col items-center justify-center gap-3 rounded-md border border-dashed border-zinc-300 bg-white px-4 py-10 text-center transition-colors",
            "hover:border-zinc-400 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500",
            "disabled:pointer-events-none disabled:opacity-60 motion-reduce:transition-none",
            "dark:border-zinc-600 dark:bg-zinc-800/40 dark:hover:border-zinc-500 dark:hover:bg-zinc-800",
            dragging && "border-blue-500 bg-zinc-50 dark:border-blue-500 dark:bg-zinc-800",
          )}
        >
          <span className="flex size-11 items-center justify-center rounded-full bg-zinc-50 ring-1 ring-zinc-200 dark:bg-zinc-800 dark:ring-zinc-700">
            {busy ? (
              <Loader2 className="size-5 animate-spin" aria-hidden="true" />
            ) : (
              <ImagePlus className="size-5" aria-hidden="true" />
            )}
          </span>
          <span className="space-y-1">
            <span className="block text-sm font-medium">
              {busy ? "กำลังอ่านสลิป…" : "ลากรูปสลิปมาวาง หรือคลิกเพื่อเลือก"}
            </span>
            <span id="upload-help" className="block text-xs text-muted-foreground">
              รองรับ JPG, PNG, WEBP ไม่เกิน 8 MB — หรือกด Ctrl/⌘ + V เพื่อวางรูป
            </span>
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Upload className="size-3" aria-hidden="true" />
            ใช้ได้ทั้งสลิปธนาคารและพร้อมเพย์
          </span>
        </button>
      )}
    </div>
  );
}
