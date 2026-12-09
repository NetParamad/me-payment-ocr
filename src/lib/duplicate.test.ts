// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const store = new Map<string, string>();
vi.stubGlobal("window", {
  localStorage: {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  },
});

const { clearSeenSlips, findSeenSlip, hashImageBytes, readSeenSlips, rememberSlip } =
  await import("./duplicate");

beforeEach(() => {
  store.clear();
});

describe("duplicate detection", () => {
  it("hashes the same bytes to the same value", async () => {
    const bytes = new Uint8Array([1, 2, 3, 4]).buffer;
    const first = await hashImageBytes(bytes);
    const second = await hashImageBytes(bytes);
    expect(first).toBe(second);
    expect(first).toMatch(/^[a-f0-9]{64}$/);
  });

  it("hashes different bytes differently", async () => {
    const a = await hashImageBytes(new Uint8Array([1, 2, 3]).buffer);
    const b = await hashImageBytes(new Uint8Array([4, 5, 6]).buffer);
    expect(a).not.toBe(b);
  });

  it("remembers a slip once and reports it on the second sighting", async () => {
    const hash = await hashImageBytes(new Uint8Array([9, 9]).buffer);
    expect(findSeenSlip(hash)).toBeNull();

    rememberSlip(hash, "slip.png", new Date("2026-12-09T10:00:00Z"));
    const seen = findSeenSlip(hash);
    expect(seen?.file).toBe("slip.png");
    expect(seen?.firstSeenAt).toBe("2026-12-09T10:00:00.000Z");
  });

  it("does not store the same hash twice", async () => {
    const hash = await hashImageBytes(new Uint8Array([7]).buffer);
    rememberSlip(hash, "a.png");
    rememberSlip(hash, "b.png");
    expect(readSeenSlips()).toHaveLength(1);
  });

  it("clears the index", async () => {
    const hash = await hashImageBytes(new Uint8Array([5]).buffer);
    rememberSlip(hash, "slip.png");
    clearSeenSlips();
    expect(readSeenSlips()).toHaveLength(0);
  });
});
