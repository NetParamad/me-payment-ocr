"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { downscaleImage, readImageSize } from "@/lib/image";
import {
  clearSeenSlips,
  findSeenSlip,
  hashImageBytes,
  rememberSlip,
  type SeenSlip,
} from "@/lib/duplicate";
import { validateImage } from "@/lib/ocr/provider";
import { ocrResponseSchema, type SlipFields } from "@/lib/slip/schema";
import { evaluateSlip, type ImageFlags } from "@/lib/slip/verdict";
import { SlipDropzone } from "./slip-dropzone";
import { SlipForm } from "./slip-form";
import { VerdictPanel } from "./verdict-panel";

export function SlipWorkspace() {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [fields, setFields] = useState<SlipFields | null>(null);
  const [confidence, setConfidence] = useState<number | null>(null);
  const [provider, setProvider] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [duplicate, setDuplicate] = useState<SeenSlip | null>(null);
  const [imageFlags, setImageFlags] = useState<ImageFlags>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [historyCleared, setHistoryCleared] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const objectUrlRef = useRef<string | null>(null);
  const busyRef = useRef(false);
  const announceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handleFileRef = useRef<(file: File) => void>(() => {});

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
      if (announceTimerRef.current) clearTimeout(announceTimerRef.current);
    };
  }, []);

  function announce(message: string) {
    if (announceTimerRef.current) clearTimeout(announceTimerRef.current);
    setAnnouncement(message);
    // Clear the live region so a later edit cannot leave a stale score behind.
    announceTimerRef.current = setTimeout(() => setAnnouncement(""), 5000);
  }

  function reset() {
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    objectUrlRef.current = null;
    setPreviewUrl(null);
    setFileName(null);
    setFields(null);
    setConfidence(null);
    setProvider(null);
    setWarnings([]);
    setDuplicate(null);
    setImageFlags({});
    setError(null);
    if (announceTimerRef.current) clearTimeout(announceTimerRef.current);
    setAnnouncement("");
  }

  async function handleFile(file: File) {
    if (busyRef.current) return;

    const invalid = validateImage(file);
    if (invalid) {
      setError(invalid);
      return;
    }

    busyRef.current = true;
    setBusy(true);
    setError(null);
    setFields(null);
    setWarnings([]);
    setProvider(null);
    setConfidence(null);
    setHistoryCleared(false);
    if (announceTimerRef.current) clearTimeout(announceTimerRef.current);
    setAnnouncement("");

    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    setPreviewUrl(url);
    setFileName(file.name || "slip.jpg");

    try {
      const [size, hash] = await Promise.all([
        readImageSize(file),
        file.arrayBuffer().then(hashImageBytes),
      ]);

      const flags: ImageFlags = {
        lowResolution: size.width > 0 && Math.max(size.width, size.height) < 700,
      };
      setImageFlags(flags);

      const seen = findSeenSlip(hash);
      setDuplicate(seen);

      const upload = await downscaleImage(file);
      const body = new FormData();
      body.append("image", upload);

      const response = await fetch("/api/ocr", { method: "POST", body });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          payload?.error ?? "อ่านสลิปไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
        );
      }

      const parsed = ocrResponseSchema.parse(payload);
      setFields(parsed.fields);
      setConfidence(parsed.confidence);
      setProvider(parsed.provider);
      setWarnings(parsed.warnings);
      announce(
        `อ่านสลิปเสร็จแล้ว ผลตรวจ ${evaluateSlip({ fields: parsed.fields, confidence: parsed.confidence, imageFlags: flags }).score} จาก 100`,
      );
      rememberSlip(hash, file.name || "slip.jpg");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "อ่านสลิปไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
      );
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  useEffect(() => {
    handleFileRef.current = handleFile;
  });

  useEffect(() => {
    function onPaste(event: ClipboardEvent) {
      const item = Array.from(event.clipboardData?.items ?? []).find((entry) =>
        entry.type.startsWith("image/"),
      );
      const file = item?.getAsFile();
      if (file) {
        event.preventDefault();
        handleFileRef.current(file);
      }
    }

    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  const verdict = useMemo(() => {
    if (!fields) return null;
    return evaluateSlip({ fields, confidence, imageFlags });
  }, [fields, confidence, imageFlags]);

  function updateFields(patch: Partial<SlipFields>) {
    setFields((current) => (current ? { ...current, ...patch } : current));
  }

  function clearHistory() {
    clearSeenSlips();
    setDuplicate(null);
    setHistoryCleared(true);
  }

  return (
    <div className="space-y-4">
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>

      {busy ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-700 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-300"
        >
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          กำลังอ่านสลิปอยู่ กรุณารอสักครู่…
        </div>
      ) : null}

      <SlipDropzone
        previewUrl={previewUrl}
        fileName={fileName}
        busy={busy}
        onFile={handleFile}
        onClear={reset}
      />

      {error ? (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertTitle>อ่านสลิปไม่สำเร็จ</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {fields && verdict ? (
        <>
          <VerdictPanel
            verdict={verdict}
            provider={provider}
            confidence={confidence}
            warnings={warnings}
            duplicate={duplicate}
          />

          <Alert role="note">
            <AlertCircle />
            <AlertTitle>โปรดอ่านก่อนเชื่อผล</AlertTitle>
            <AlertDescription>
              ผลตรวจนี้คำนวณจากรูปภาพและรูปแบบข้อมูลเท่านั้น ไม่ใช่การยืนยันจากธนาคาร
              และไม่สามารถยืนยันตัวตนผู้โอนได้จริง
            </AlertDescription>
          </Alert>

          <section aria-labelledby="extracted-heading" className="space-y-3">
            <h2
              id="extracted-heading"
              className="text-xs font-medium tracking-wide text-zinc-500 uppercase dark:text-zinc-400"
            >
              <span lang="en">Extracted data</span>{" "}
              <span className="normal-case">(ข้อมูลจากสลิป)</span>
            </h2>
            <SlipForm fields={fields} onChange={updateFields} disabled={busy} />
          </section>
        </>
      ) : null}

      {!fields && !busy && previewUrl && !error ? (
        <p className="text-center text-xs text-muted-foreground">
          ถ้าข้อมูลไม่ขึ้น ให้กดเปลี่ยนรูปแล้วลองใหม่
        </p>
      ) : null}

      <div className="space-y-1 text-center">
        <p className="text-xs text-muted-foreground">
          รูปจะถูกส่งไปยังผู้ให้บริการ OCR (Google Gemini เมื่อเปิดใช้งาน)
          และไม่ถูกเก็บไว้บนเซิร์ฟเวอร์ของเรา
        </p>
        <button
          type="button"
          onClick={clearHistory}
          className="inline-flex min-h-6 items-center px-1 text-xs text-muted-foreground underline underline-offset-2 transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
        >
          ล้างประวัติการตรวจในเครื่องนี้
        </button>
        {historyCleared ? (
          <p role="status" className="text-xs text-emerald-700 dark:text-emerald-400">
            ล้างประวัติการตรวจแล้ว
          </p>
        ) : null}
      </div>
    </div>
  );
}
