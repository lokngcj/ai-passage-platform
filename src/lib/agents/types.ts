import type {
  CreationEvent,
  CreationInput,
  ImageAsset,
  ImageRequirement,
  OutlineSection,
  TitleCandidate,
} from "@/lib/creation/types";

export type AgentEventHandler = (event: CreationEvent) => void;

export type AgentRunContext = {
  onEvent?: AgentEventHandler;
};

export type TitleAgentInput = Pick<CreationInput, "topic" | "style">;

export type TitleAgentOutput = {
  candidates: TitleCandidate[];
};

export type OutlineAgentInput = CreationInput & {
  selectedTitle: string;
};

export type OutlineAgentOutput = {
  outline: OutlineSection[];
};

export type WriterAgentInput = CreationInput & {
  selectedTitle: string;
  outline: OutlineSection[];
};

export type WriterAgentOutput = {
  markdown: string;
};

export type ImagePlannerAgentInput = {
  markdown: string;
};

export type ImagePlannerAgentOutput = {
  requirements: ImageRequirement[];
};

export type ImageResolverAgentInput = {
  requirements: ImageRequirement[];
};

export type ImageResolverAgentOutput = {
  imageAssets: ImageAsset[];
};

export type TitleAgent = {
  run(input: TitleAgentInput, context?: AgentRunContext): Promise<TitleAgentOutput>;
};

export type OutlineAgent = {
  run(
    input: OutlineAgentInput,
    context?: AgentRunContext,
  ): Promise<OutlineAgentOutput>;
};

export type WriterAgent = {
  run(input: WriterAgentInput, context?: AgentRunContext): Promise<WriterAgentOutput>;
  stream?(
    input: WriterAgentInput,
    context?: AgentRunContext,
  ): AsyncIterable<string>;
};

export type ImagePlannerAgent = {
  run(
    input: ImagePlannerAgentInput,
    context?: AgentRunContext,
  ): Promise<ImagePlannerAgentOutput>;
};

export type ImageResolverAgent = {
  run(
    input: ImageResolverAgentInput,
    context?: AgentRunContext,
  ): Promise<ImageResolverAgentOutput>;
};

export type CreationAgentSet = {
  titleAgent: TitleAgent;
  outlineAgent: OutlineAgent;
  writerAgent: WriterAgent;
  imagePlannerAgent: ImagePlannerAgent;
  imageResolverAgent: ImageResolverAgent;
};
