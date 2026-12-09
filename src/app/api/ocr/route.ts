import type { NextRequest } from "next/server";
import { resolveProvider } from "@/lib/ocr";
import { validateImage } from "@/lib/ocr/provider";
import { clientKey, getRateLimiter } from "@/lib/ocr/rate-limit";

function badRequest(message: string) {
  return Response.json({ error: message }, { status: 400 });
}

export async function POST(request: NextRequest) {
  const limit = getRateLimiter().check(clientKey(request.headers));
  if (!limit.allowed) {
    return Response.json(
      {
        error: `อ่านสลิปบ่อยเกินไป กรุณารอ ${limit.retryAfterSeconds} วินาทีแล้วลองใหม่`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("multipart/form-data")) {
    return badRequest("ต้องส่งรูปภาพเป็น multipart/form-data");
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return badRequest("อ่านข้อมูลที่ส่งมาไม่ได้");
  }

  const image = formData.get("image");
  if (!(image instanceof File)) {
    return badRequest("ไม่พบไฟล์รูปภาพในช่อง image");
  }

  const invalid = validateImage(image);
  if (invalid) {
    return badRequest(invalid);
  }

  const provider = resolveProvider();

  try {
    const bytes = new Uint8Array(await image.arrayBuffer());
    const extraction = await provider.extract({
      bytes,
      mimeType: image.type || "image/jpeg",
    });

    return Response.json({
      fields: extraction.fields,
      confidence: extraction.confidence,
      provider: provider.name,
      warnings: extraction.warnings,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "อ่านสลิปไม่สำเร็จ";
    return Response.json({ error: message }, { status: 502 });
  }
}
