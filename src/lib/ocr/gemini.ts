import { parseSlipFields } from "@/lib/slip/schema";
import {
  extractJsonObject,
  type OcrExtraction,
  type OcrProvider,
  type SlipImage,
} from "./provider";
import { SLIP_EXTRACTION_PROMPT } from "./prompt";

export const GEMINI_DEFAULT_MODEL = "gemini-3.8-flash";

type GeminiOptions = {
  apiKey: string;
  model?: string;
  fetchImpl?: typeof fetch;
};

export function createGeminiProvider({
  apiKey,
  model = process.env.GEMINI_OCR_MODEL?.trim() || GEMINI_DEFAULT_MODEL,
  fetchImpl = fetch,
}: GeminiOptions): OcrProvider {
  return {
    name: "gemini",
    async extract(image: SlipImage): Promise<OcrExtraction> {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

      const response = await fetchImpl(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  inline_data: {
                    mime_type: image.mimeType,
                    data: Buffer.from(image.bytes).toString("base64"),
                  },
                },
                { text: SLIP_EXTRACTION_PROMPT },
              ],
            },
          ],
          generationConfig: {
            temperature: 0,
            responseMimeType: "application/json",
          },
        }),
        signal: AbortSignal.timeout(60_000),
      });

      if (!response.ok) {
        const detail = await response
          .json()
          .then((body) =>
            typeof body?.error?.message === "string" ? body.error.message : "",
          )
          .catch(() => "");
        throw new Error(
          `Gemini ตอบกลับผิดพลาด (${response.status})${detail ? `: ${detail}` : ""}`,
        );
      }

      const payload = (await response.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const text = payload.candidates?.[0]?.content?.parts
        ?.map((part) => part.text ?? "")
        .join("")
        .trim();
      if (!text) {
        throw new Error("Gemini ไม่ส่งข้อความกลับมา");
      }

      const raw = extractJsonObject(text) as Record<string, unknown>;
      const confidence =
        typeof raw.confidence === "number" ? raw.confidence : null;
      const warnings = Array.isArray(raw.warnings)
        ? raw.warnings.filter((item): item is string => typeof item === "string")
        : [];

      return {
        fields: parseSlipFields(raw),
        confidence,
        warnings,
      };
    },
  };
}
