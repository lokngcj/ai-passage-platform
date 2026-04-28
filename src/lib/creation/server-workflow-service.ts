import "server-only";

import {
  createLLMImagePlannerAgent,
  createLLMImageResolverAgent,
  createLLMOutlineAgent,
  createLLMTitleAgent,
  createLLMWriterAgent,
} from "@/lib/agents/llm-agents";
import type { CreationAgentSet } from "@/lib/agents/types";
import { createServerAIProvider } from "@/lib/ai/server-provider";
import type {
  ArticleDraft,
  CreationEvent,
  CreationInput,
  OutlineSection,
} from "./types";

export type WorkflowSource = "llm" | "mock" | "mock-fallback";

export type ServerWorkflowResult<T> = {
  source: WorkflowSource;
  data: T;
};

export type ArticleStreamHandlers = {
  onEvent?: (event: CreationEvent) => void;
  onMarkdownDelta?: (delta: string) => void | Promise<void>;
};

function createLLMAgents(): CreationAgentSet | null {
  const provider = createServerAIProvider();

  if (!provider) {
    return null;
  }

  return {
    titleAgent: createLLMTitleAgent(provider),
    outlineAgent: createLLMOutlineAgent(provider),
    writerAgent: createLLMWriterAgent(provider),
    imagePlannerAgent: createLLMImagePlannerAgent(provider),
    imageResolverAgent: createLLMImageResolverAgent(),
  };
}

async function runWithFallback<T>({
  runLLM,
  runMock,
  operation,
}: {
  runLLM: (agents: CreationAgentSet) => Promise<T>;
  runMock: () => Promise<T>;
  operation: string;
}): Promise<ServerWorkflowResult<T>> {
  const agents = createLLMAgents();

  if (!agents) {
    console.info(`[workflow] ${operation}: AI provider not configured; using mock.`);
    return {
      source: "mock",
      data: await runMock(),
    };
  }

  try {
    console.info(`[workflow] ${operation}: using LLM provider.`);
    return {
      source: "llm",
      data: await runLLM(agents),
    };
  } catch (error) {
    console.error(`[workflow] ${operation}: LLM failed; falling back to mock.`, error);
    return {
      source: "mock-fallback",
      data: await runMock(),
    };
  }
}

export async function generateTitleCandidatesOnServer(
  input: Pick<CreationInput, "topic" | "style">,
  onEvent?: (event: CreationEvent) => void,
) {
  const { mockCreationWorkflow } = await import("./workflow-service");

  return runWithFallback({
    operation: "generateTitleCandidates",
    runLLM: async (agents) => {
      const output = await agents.titleAgent.run(input, { onEvent });
      return output.candidates;
    },
    runMock: () => mockCreationWorkflow.generateTitleCandidates(input, onEvent),
  });
}

export async function generateOutlineOnServer(
  input: CreationInput & { selectedTitle: string },
  onEvent?: (event: CreationEvent) => void,
) {
  const { mockCreationWorkflow } = await import("./workflow-service");

  return runWithFallback({
    operation: "generateOutline",
    runLLM: async (agents) => {
      const output = await agents.outlineAgent.run(input, { onEvent });
      return output.outline;
    },
    runMock: () => mockCreationWorkflow.generateOutline(input, onEvent),
  });
}

export async function streamArticleOnServer(
  input: CreationInput & {
    selectedTitle: string;
    outline: OutlineSection[];
  },
  handlers: ArticleStreamHandlers = {},
): Promise<ServerWorkflowResult<ArticleDraft>> {
  const { mockCreationWorkflow } = await import("./workflow-service");
  const agents = createLLMAgents();

  if (!agents) {
    console.info("[workflow] streamArticle: AI provider not configured; using mock.");
    const article = await mockCreationWorkflow.generateArticle(input, handlers.onEvent);
    await streamMarkdownChunks(article.markdown, handlers.onMarkdownDelta);
    return {
      source: "mock",
      data: article,
    };
  }

  try {
    console.info("[workflow] streamArticle: using LLM provider.");
    let markdown = "";

    if (!agents.writerAgent.stream) {
      const output = await agents.writerAgent.run(input, {
        onEvent: handlers.onEvent,
      });
      markdown = output.markdown;
      await streamMarkdownChunks(markdown, handlers.onMarkdownDelta);
    } else {
      for await (const delta of agents.writerAgent.stream(input, {
        onEvent: handlers.onEvent,
      })) {
        markdown += delta;
        await handlers.onMarkdownDelta?.(delta);
      }
    }

    const plannerOutput = await agents.imagePlannerAgent.run(
      { markdown },
      { onEvent: handlers.onEvent },
    );
    const resolverOutput = await agents.imageResolverAgent.run(
      { requirements: plannerOutput.requirements },
      { onEvent: handlers.onEvent },
    );

    return {
      source: "llm",
      data: {
        markdown,
        imageAssets: resolverOutput.imageAssets,
      },
    };
  } catch (error) {
    console.error("[workflow] streamArticle: LLM failed; falling back to mock.", error);
    const article = await mockCreationWorkflow.generateArticle(input, handlers.onEvent);
    await streamMarkdownChunks(article.markdown, handlers.onMarkdownDelta);
    return {
      source: "mock-fallback",
      data: article,
    };
  }
}

async function streamMarkdownChunks(
  markdown: string,
  onMarkdownDelta?: (delta: string) => void | Promise<void>,
) {
  const chunks = markdown.match(/[\s\S]{1,180}/g) ?? [];

  for (const chunk of chunks) {
    await onMarkdownDelta?.(chunk);
  }
}
