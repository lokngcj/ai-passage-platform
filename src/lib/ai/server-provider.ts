import "server-only";

import { OpenAICompatibleProvider } from "./openai-provider";
import type { AIProvider } from "./provider";

function readInt(value: string | undefined, fallback: number) {
  if (!value) {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function createServerAIProvider(): AIProvider | null {
  const provider = process.env.AI_PROVIDER || "openai-compatible";
  const apiKey = process.env.AI_API_KEY;

  if (provider === "mock" || !apiKey) {
    return null;
  }

  if (provider !== "openai-compatible" && provider !== "openai") {
    console.warn(`[ai-provider] Unsupported AI_PROVIDER "${provider}", using fallback.`);
    return null;
  }

  return new OpenAICompatibleProvider({
    apiKey,
    baseUrl: process.env.AI_BASE_URL || "https://api.openai.com/v1",
    model: process.env.AI_MODEL || "gpt-4o-mini",
    timeoutMs: readInt(process.env.AI_TIMEOUT_MS, 30_000),
  });
}
