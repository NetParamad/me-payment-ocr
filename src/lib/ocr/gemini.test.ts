import { describe, expect, it, vi } from "vitest";
import { createGeminiProvider, GEMINI_DEFAULT_MODEL } from "./gemini";

const image = { bytes: new Uint8Array([1, 2, 3]), mimeType: "image/png" };

function providerResponse(content: string) {
  return Response.json({
    candidates: [{ content: { parts: [{ text: content }] } }],
  });
}

describe("createGeminiProvider", () => {
  it("parses slip fields from the model reply", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      providerResponse(
        JSON.stringify({
          amount: 250.75,
          refNo: "ABC1234567890",
          senderName: "สมชาย",
          confidence: 0.81,
          warnings: ["เลข ref อ่านไม่ชัด"],
        }),
      ),
    );

    const provider = createGeminiProvider({ apiKey: "k", fetchImpl });
    const result = await provider.extract(image);

    expect(result.fields.amount).toBe(250.75);
    expect(result.fields.refNo).toBe("ABC1234567890");
    expect(result.confidence).toBe(0.81);
    expect(result.warnings).toHaveLength(1);
  });

  it("calls the configured model and pins JSON mode", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(providerResponse("{}"));

    await createGeminiProvider({
      apiKey: "k",
      model: "gemini-3.8-flash",
      fetchImpl,
    }).extract(image);

    const [url, init] = fetchImpl.mock.calls[0];
    expect(String(url)).toContain("/models/gemini-3.8-flash:generateContent");
    const body = JSON.parse(String(init.body));
    expect(body.generationConfig.responseMimeType).toBe("application/json");
    expect(body.contents[0].parts[0].inline_data.data).toBeDefined();
  });

  it("surfaces the upstream error message on 404", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      Response.json(
        {
          error: {
            code: 404,
            status: "NOT_FOUND",
            message:
              "This model models/gemini-2.5-flash is no longer available to new users. Please update your code to use models/gemini-3.8-flash.",
          },
        },
        { status: 404 },
      ),
    );

    const provider = createGeminiProvider({ apiKey: "k", fetchImpl });
    await expect(provider.extract(image)).rejects.toThrow(
      /404[\s\S]*gemini-3\.8-flash/,
    );
  });

  it("defaults to a currently served model", () => {
    expect(GEMINI_DEFAULT_MODEL).toBe("gemini-3.8-flash");
  });
});
