import { createGeminiProvider } from "./gemini";
import { createMockProvider } from "./mock";
import type { OcrProvider } from "./provider";

function text(value: string | undefined): string {
  return value?.trim() ?? "";
}

export function resolveProvider(env: NodeJS.ProcessEnv = process.env): OcrProvider {
  const preferred = text(env.OCR_PROVIDER).toLowerCase();
  const geminiKey = text(env.GEMINI_API_KEY);

  if (preferred === "mock") return createMockProvider();
  if (geminiKey) return createGeminiProvider({ apiKey: geminiKey });

  return createMockProvider();
}
