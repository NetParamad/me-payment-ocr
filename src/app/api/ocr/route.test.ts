// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimiter } from "@/lib/ocr/rate-limit";
import { POST } from "./route";

function imageRequest(
  file: File | null,
  ip?: string,
): Request {
  const body = new FormData();
  if (file) body.append("image", file);
  const headers = ip ? { "x-forwarded-for": ip } : undefined;
  return new Request("http://localhost/api/ocr", {
    method: "POST",
    body,
    headers,
  });
}

function fixture(sizeBytes = 64): File {
  return new File([new Uint8Array(sizeBytes)], "slip.png", {
    type: "image/png",
  });
}

beforeEach(() => {
  vi.stubEnv("OCR_PROVIDER", "mock");
  vi.stubEnv("GEMINI_API_KEY", "");
  vi.stubEnv("OCR_RATE_LIMIT_MAX", "100");
  resetRateLimiter();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  resetRateLimiter();
});

describe("POST /api/ocr", () => {
  it("returns parsed fields from the mock provider", async () => {
    const response = await POST(imageRequest(fixture()) as never);
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.provider).toBe("mock");
    expect(body.fields.amount).toBe(1250.5);
    expect(body.fields.refNo).toMatch(/^[A-Z0-9]+$/);
    expect(Array.isArray(body.warnings)).toBe(true);
  });

  it("rejects a request without an image", async () => {
    const response = await POST(imageRequest(null) as never);
    expect(response.status).toBe(400);
  });

  it("rejects a non-image upload", async () => {
    const pdf = new File([new Uint8Array(32)], "slip.pdf", {
      type: "application/pdf",
    });
    const response = await POST(imageRequest(pdf) as never);
    expect(response.status).toBe(400);
    expect((await response.json()).error).toContain("JPG");
  });

  it("rejects an upload over the size limit", async () => {
    const huge = fixture(8 * 1024 * 1024 + 1);
    const response = await POST(imageRequest(huge) as never);
    expect(response.status).toBe(400);
  });

  it("returns 502 when the provider throws", async () => {
    vi.stubEnv("OCR_PROVIDER", "");
    vi.stubEnv("GEMINI_API_KEY", "test-key");

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("nope", { status: 500 }));

    const response = await POST(imageRequest(fixture()) as never);
    expect(response.status).toBe(502);
    expect(fetchSpy).toHaveBeenCalledOnce();
  });

  it("rate limits per IP with a Retry-After header", async () => {
    vi.stubEnv("OCR_RATE_LIMIT_MAX", "2");
    resetRateLimiter();

    const first = await POST(imageRequest(fixture(), "1.2.3.4") as never);
    const second = await POST(imageRequest(fixture(), "1.2.3.4") as never);
    const third = await POST(imageRequest(fixture(), "1.2.3.4") as never);

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(third.status).toBe(429);
    expect(Number(third.headers.get("Retry-After"))).toBeGreaterThan(0);

    const otherIp = await POST(imageRequest(fixture(), "5.6.7.8") as never);
    expect(otherIp.status).toBe(200);
  });
});
