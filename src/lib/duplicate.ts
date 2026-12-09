const STORAGE_KEY = "payment-ocr:seen-slips";
const MAX_ENTRIES = 100;

export type SeenSlip = {
  hash: string;
  firstSeenAt: string;
  file: string;
};

function storage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export async function hashImageBytes(bytes: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function readSeenSlips(): SeenSlip[] {
  const store = storage();
  if (!store) return [];
  const raw = store.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SeenSlip[]) : [];
  } catch {
    return [];
  }
}

export function findSeenSlip(hash: string): SeenSlip | null {
  return readSeenSlips().find((slip) => slip.hash === hash) ?? null;
}

export function rememberSlip(
  hash: string,
  fileName: string,
  now: Date = new Date(),
): SeenSlip[] {
  const store = storage();
  if (!store) return [];
  const existing = readSeenSlips().filter((slip) => slip.hash !== hash);
  const next = [
    { hash, file: fileName, firstSeenAt: now.toISOString() },
    ...existing,
  ].slice(0, MAX_ENTRIES);
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Private mode or quota exceeded: duplicate tracking is best-effort.
  }
  return next;
}

export function clearSeenSlips(): void {
  storage()?.removeItem(STORAGE_KEY);
}
