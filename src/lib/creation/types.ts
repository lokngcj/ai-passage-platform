export type StageStatus = "idle" | "generating" | "completed" | "editable";

export type CreationStage = "input" | "titles" | "outline" | "article";

export type CreationEvent = {
  id: string;
  stage: CreationStage;
  message: string;
  createdAt: string;
};

export type TitleCandidate = {
  id: string;
  title: string;
  reason: string;
  score: number;
};

export type OutlineSection = {
  id: string;
  heading: string;
  bullets: string[];
};

export type ImageAsset = {
  id: string;
  slot: string;
  url: string;
  alt: string;
  strategy: "mock-svg-concept";
};

export type ImageRequirement = {
  id: string;
  slot: string;
  prompt: string;
  alt: string;
  placement: "hero" | "inline";
};

export type ArticleDraft = {
  markdown: string;
  imageAssets: ImageAsset[];
};

export type CreationInput = {
  topic: string;
  style: string;
  direction: string;
};

export type CreationWorkflow = {
  generateTitleCandidates(
    input: Pick<CreationInput, "topic" | "style">,
    onEvent?: (event: CreationEvent) => void,
  ): Promise<TitleCandidate[]>;
  generateOutline(
    input: CreationInput & { selectedTitle: string },
    onEvent?: (event: CreationEvent) => void,
  ): Promise<OutlineSection[]>;
  generateArticle(
    input: CreationInput & {
      selectedTitle: string;
      outline: OutlineSection[];
    },
    onEvent?: (event: CreationEvent) => void,
  ): Promise<ArticleDraft>;
};
