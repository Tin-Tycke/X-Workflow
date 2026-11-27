import { describe, expect, it } from "vitest";
import {
  AI_PROVIDER_IDS,
  createDefaultProviders,
  maskApiKey,
  validateProviderConfig,
} from "@/lib/providers";

describe("providers config and validation", () => {
  it("provides defaults for google, chatgpt, muse, and grok", () => {
    const providers = createDefaultProviders();
    expect(AI_PROVIDER_IDS).toEqual(["google", "chatgpt", "muse", "grok"]);
    expect(providers.google.protocol).toBe("gemini");
    expect(providers.chatgpt.protocol).toBe("openai-compatible");
    expect(providers.muse.protocol).toBe("openai-compatible");
    expect(providers.grok.protocol).toBe("openai-compatible");
    expect(providers.grok.baseUrl).toBe("https://api.x.ai/v1");
  });

  it("validates provider configuration fields", () => {
    const providers = createDefaultProviders();
    expect(validateProviderConfig(providers.google).valid).toBe(false);

    const validConfig = {
      ...providers.chatgpt,
      apiKey: "sk-test-1234567890",
    };
    expect(validateProviderConfig(validConfig)).toEqual({ valid: true });

    const invalidUrlConfig = {
      ...validConfig,
      baseUrl: "not-a-valid-url",
    };
    expect(validateProviderConfig(invalidUrlConfig).valid).toBe(false);

    const emptyModelConfig = {
      ...validConfig,
      model: "   ",
    };
    expect(validateProviderConfig(emptyModelConfig).valid).toBe(false);
  });

  it("masks API keys safely", () => {
    expect(maskApiKey("")).toBe("未配置");
    expect(maskApiKey("short")).toBe("••••••••");
    expect(maskApiKey("sk-1234567890abcd")).toBe("sk-1••••abcd");
  });
});
