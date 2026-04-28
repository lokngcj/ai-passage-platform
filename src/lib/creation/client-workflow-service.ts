import type {
  ArticleDraft,
  CreationEvent,
  CreationInput,
  OutlineSection,
  TitleCandidate,
} from "./types";

type ApiResponse<T> = {
  source: "llm" | "mock" | "mock-fallback";
  data: T;
  events: CreationEvent[];
};

type ArticleStreamMessage =
  | {
      type: "event";
      event: CreationEvent;
    }
  | {
      type: "markdown_delta";
      delta: string;
    }
  | {
      type: "article";
      source: "llm" | "mock" | "mock-fallback";
      article: ArticleDraft;
    }
  | {
      type: "error";
      message: string;
    };

async function postJson<T>(url: string, body: unknown): Promise<ApiResponse<T>> {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}.`);
  }

  return (await response.json()) as ApiResponse<T>;
}

export const clientCreationWorkflow = {
  async generateTitleCandidates(
    input: Pick<CreationInput, "topic" | "style">,
    onEvent?: (event: CreationEvent) => void,
  ): Promise<TitleCandidate[]> {
    const response = await postJson<TitleCandidate[]>(
      "/api/workflow/titles",
      input,
    );

    response.events.forEach((event) => onEvent?.(event));
    return response.data;
  },

  async generateOutline(
    input: CreationInput & { selectedTitle: string },
    onEvent?: (event: CreationEvent) => void,
  ): Promise<OutlineSection[]> {
    const response = await postJson<OutlineSection[]>(
      "/api/workflow/outline",
      input,
    );

    response.events.forEach((event) => onEvent?.(event));
    return response.data;
  },

  async streamArticle(
    input: CreationInput & {
      selectedTitle: string;
      outline: OutlineSection[];
    },
    handlers: {
      onEvent?: (event: CreationEvent) => void;
      onMarkdownDelta?: (delta: string) => void;
    } = {},
  ): Promise<ArticleDraft> {
    const response = await fetch("/api/workflow/article", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    });

    if (!response.ok || !response.body) {
      throw new Error(`Streaming request failed with status ${response.status}.`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let finalArticle: ArticleDraft | null = null;

    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        if (!line.trim()) {
          continue;
        }

        const message = JSON.parse(line) as ArticleStreamMessage;

        if (message.type === "event") {
          handlers.onEvent?.(message.event);
        }

        if (message.type === "markdown_delta") {
          handlers.onMarkdownDelta?.(message.delta);
        }

        if (message.type === "article") {
          finalArticle = message.article;
        }

        if (message.type === "error") {
          throw new Error(message.message);
        }
      }
    }

    if (!finalArticle) {
      throw new Error("Streaming request ended without a final article.");
    }

    return finalArticle;
  },
};
