import { parseJsonObject } from "./json";
import type {
  AIProvider,
  GenerateJsonInput,
  GenerateTextInput,
  StreamTextInput,
} from "./provider";

type ChatCompletionResponse = {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
};

type ChatCompletionChunk = {
  choices?: Array<{
    delta?: {
      content?: string | null;
    };
  }>;
};

type OpenAIProviderOptions = {
  apiKey: string;
  baseUrl: string;
  model: string;
  timeoutMs: number;
};

export class AIProviderError extends Error {
  constructor(
    message: string,
    public readonly cause?: unknown,
  ) {
    super(message);
    this.name = "AIProviderError";
  }
}

function withTimeout(signal: AbortSignal | undefined, timeoutMs: number) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  signal?.addEventListener("abort", () => controller.abort(), { once: true });

  return {
    signal: controller.signal,
    clear: () => clearTimeout(timer),
  };
}

function createEndpoint(baseUrl: string) {
  return `${baseUrl.replace(/\/$/, "")}/chat/completions`;
}

export class OpenAICompatibleProvider implements AIProvider {
  readonly name = "openai-compatible";

  constructor(private readonly options: OpenAIProviderOptions) {}

  async generateText(input: GenerateTextInput): Promise<string> {
    const response = await this.createChatCompletion(input);
    const text = response.choices?.[0]?.message?.content;

    if (!text) {
      throw new AIProviderError("LLM response did not include message content.");
    }

    return text;
  }

  async generateJson<T>(input: GenerateJsonInput): Promise<T> {
    try {
      const text = await this.createChatCompletionText(input, {
        response_format: { type: "json_object" },
      });
      return parseJsonObject<T>(text);
    } catch (error) {
      console.warn(
        "[ai-provider] JSON mode failed, retrying without response_format.",
        error,
      );
      const text = await this.generateText(input);
      return parseJsonObject<T>(text);
    }
  }

  async *streamText(input: StreamTextInput): AsyncIterable<string> {
    const timeout = withTimeout(input.signal, this.options.timeoutMs);

    try {
      const response = await fetch(createEndpoint(this.options.baseUrl), {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.options.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: this.options.model,
          messages: input.messages,
          temperature: input.temperature ?? 0.7,
          stream: true,
          stream_options: {
            include_usage: false,
          },
        }),
        signal: timeout.signal,
      });

      if (!response.ok || !response.body) {
        throw new AIProviderError(
          `LLM streaming request failed with status ${response.status}.`,
        );
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop() ?? "";

        for (const part of parts) {
          const dataLines = part
            .split("\n")
            .filter((line) => line.startsWith("data:"))
            .map((line) => line.replace(/^data:\s*/, "").trim());

          for (const data of dataLines) {
            if (!data || data === "[DONE]") {
              continue;
            }

            const parsed = JSON.parse(data) as ChatCompletionChunk;
            const delta = parsed.choices?.[0]?.delta?.content;

            if (delta) {
              yield delta;
            }
          }
        }
      }
    } catch (error) {
      throw new AIProviderError("LLM streaming request failed.", error);
    } finally {
      timeout.clear();
    }
  }

  private async createChatCompletion(
    input: GenerateTextInput,
  ): Promise<ChatCompletionResponse> {
    return this.createChatCompletionRequest(input);
  }

  private async createChatCompletionText(
    input: GenerateTextInput,
    extraBody: Record<string, unknown>,
  ) {
    const response = await this.createChatCompletionRequest(input, extraBody);
    const text = response.choices?.[0]?.message?.content;

    if (!text) {
      throw new AIProviderError("LLM response did not include message content.");
    }

    return text;
  }

  private async createChatCompletionRequest(
    input: GenerateTextInput,
    extraBody: Record<string, unknown> = {},
  ): Promise<ChatCompletionResponse> {
    const timeout = withTimeout(input.signal, this.options.timeoutMs);

    try {
      const response = await fetch(createEndpoint(this.options.baseUrl), {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.options.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: this.options.model,
          messages: input.messages,
          temperature: input.temperature ?? 0.7,
          ...extraBody,
        }),
        signal: timeout.signal,
      });

      if (!response.ok) {
        const body = await response.text();
        throw new AIProviderError(
          `LLM request failed with status ${response.status}: ${body.slice(0, 500)}`,
        );
      }

      return (await response.json()) as ChatCompletionResponse;
    } catch (error) {
      if (error instanceof AIProviderError) {
        throw error;
      }

      throw new AIProviderError("LLM request failed.", error);
    } finally {
      timeout.clear();
    }
  }
}
