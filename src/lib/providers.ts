import type { AIProviderId, ProviderConfig } from "@/types/workflow";

export const AI_PROVIDER_IDS: AIProviderId[] = [
  "google",
  "chatgpt",
  "muse",
  "grok",
];

export function createDefaultProviders(): Record<AIProviderId, ProviderConfig> {
  return {
    google: {
      id: "google",
      name: "Google Gemini",
      shortName: "Google",
      description: "适合长文深度推理、结构化大纲与多模态图文理解",
      protocol: "gemini",
      apiKey: "",
      baseUrl: "https://generativelanguage.googleapis.com/v1beta",
      model: "gemini-2.5-flash",
      suggestedModels: ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-2.0-flash"],
      webUrl: "https://gemini.google.com",
      enabled: true,
    },
    chatgpt: {
      id: "chatgpt",
      name: "ChatGPT (OpenAI)",
      shortName: "ChatGPT",
      description: "通用写作与爆款标题润色稳定，兼容标准 OpenAI 接口",
      protocol: "openai-compatible",
      apiKey: "",
      baseUrl: "https://api.openai.com/v1",
      model: "gpt-4o",
      suggestedModels: ["gpt-4o", "gpt-4.1", "o3-mini"],
      webUrl: "https://chatgpt.com",
      enabled: true,
    },
    muse: {
      id: "muse",
      name: "Muse (useapi.net 中转)",
      shortName: "Muse",
      description:
        "填入 useapi.net 的 USEAPI_TOKEN 即可调 Muse 网页版出图出视频（useapi 需 $15/月，建议仅绑小号）",
      protocol: "openai-compatible",
      apiKey: "",
      baseUrl: "https://api.useapi.net/v1/muse",
      model: "muse-video",
      suggestedModels: ["muse-video", "muse-image", "muse-pro"],
      webUrl: "https://useapi.net",
      enabled: true,
    },
    grok: {
      id: "grok",
      name: "Grok (xAI)",
      shortName: "Grok",
      description: "贴合 X 平台实时热点语境，适合行业新闻与爆款长贴",
      protocol: "openai-compatible",
      apiKey: "",
      baseUrl: "https://api.x.ai/v1",
      model: "grok-3",
      suggestedModels: ["grok-3", "grok-3-mini", "grok-2-latest"],
      webUrl: "https://grok.com",
      enabled: true,
    },
  };
}

export interface ProviderValidationResult {
  valid: boolean;
  reason?: string;
}

export function validateProviderConfig(
  config: ProviderConfig
): ProviderValidationResult {
  if (!config.apiKey.trim()) {
    return { valid: false, reason: "未填写 API Key" };
  }
  if (!config.baseUrl.trim()) {
    return { valid: false, reason: "未填写 Base URL" };
  }
  try {
    const parsed = new URL(config.baseUrl.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { valid: false, reason: "Base URL 必须以 http:// 或 https:// 开头" };
    }
  } catch {
    return { valid: false, reason: "Base URL 格式无效" };
  }
  if (!config.model.trim()) {
    return { valid: false, reason: "未指定模型名称" };
  }
  return { valid: true };
}

export function maskApiKey(apiKey: string): string {
  const trimmed = apiKey.trim();
  if (!trimmed) return "未配置";
  if (trimmed.length <= 8) return "••••••••";
  return `${trimmed.slice(0, 4)}••••${trimmed.slice(-4)}`;
}
