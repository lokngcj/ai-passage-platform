import "server-only";

import type { AIProvider } from "@/lib/ai/provider";
import type { ImageAsset, ImageRequirement } from "@/lib/creation/types";
import type {
  ImagePlannerAgent,
  ImageResolverAgent,
  OutlineAgent,
  TitleAgent,
  WriterAgent,
} from "./types";

type TitleAgentJson = {
  candidates: Array<{
    title: string;
    reason: string;
    score: number;
  }>;
};

type OutlineAgentJson = {
  outline: Array<{
    heading: string;
    bullets: string[];
  }>;
};

type ImagePlannerJson = {
  requirements: Array<{
    slot: string;
    prompt: string;
    alt: string;
    placement: "hero" | "inline";
  }>;
};

function clampTitleCandidates(value: TitleAgentJson) {
  return value.candidates.slice(0, 5).map((candidate) => ({
    id: crypto.randomUUID(),
    title: candidate.title,
    reason: candidate.reason,
    score: Math.max(0, Math.min(100, Math.round(candidate.score))),
  }));
}

function escapeXml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function svgDataUrl(title: string, subtitle: string) {
  const safeTitle = escapeXml(title);
  const safeSubtitle = escapeXml(subtitle);
  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540" role="img" aria-label="${safeTitle}">
  <rect width="960" height="540" fill="#0f172a"/>
  <rect x="56" y="56" width="848" height="428" rx="24" fill="#f8fafc"/>
  <circle cx="790" cy="146" r="52" fill="#22d3ee" opacity="0.9"/>
  <rect x="112" y="126" width="470" height="28" rx="14" fill="#0f172a"/>
  <rect x="112" y="184" width="610" height="18" rx="9" fill="#64748b"/>
  <rect x="112" y="228" width="520" height="18" rx="9" fill="#94a3b8"/>
  <rect x="112" y="312" width="168" height="88" rx="16" fill="#e0f2fe"/>
  <rect x="310" y="312" width="168" height="88" rx="16" fill="#dcfce7"/>
  <rect x="508" y="312" width="168" height="88" rx="16" fill="#fef3c7"/>
  <text x="112" y="470" fill="#0f172a" font-family="Arial, sans-serif" font-size="28" font-weight="700">${safeTitle}</text>
  <text x="112" y="505" fill="#475569" font-family="Arial, sans-serif" font-size="18">${safeSubtitle}</text>
</svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function createLLMTitleAgent(provider: AIProvider): TitleAgent {
  return {
    async run(input, context) {
      context?.onEvent?.({
        id: crypto.randomUUID(),
        stage: "titles",
        message: "真实标题智能体开始生成标题候选。",
        createdAt: new Date().toISOString(),
      });

      const json = await provider.generateJson<TitleAgentJson>({
        temperature: 0.7,
        messages: [
          {
            role: "system",
            content:
              "你是企业级内容平台的标题智能体。只返回 JSON，不要返回 Markdown。",
          },
          {
            role: "user",
            content: `根据选题和文章风格生成 3 到 5 个中文标题候选。JSON 格式：{"candidates":[{"title":"...","reason":"...","score":90}]}。\n选题：${input.topic}\n风格：${input.style}`,
          },
        ],
      });

      const candidates = clampTitleCandidates(json);

      if (candidates.length < 3) {
        throw new Error("TitleAgent returned fewer than 3 candidates.");
      }

      context?.onEvent?.({
        id: crypto.randomUUID(),
        stage: "titles",
        message: "真实标题候选生成完成。",
        createdAt: new Date().toISOString(),
      });

      return { candidates };
    },
  };
}

export function createLLMOutlineAgent(provider: AIProvider): OutlineAgent {
  return {
    async run(input, context) {
      context?.onEvent?.({
        id: crypto.randomUUID(),
        stage: "outline",
        message: "真实大纲智能体开始生成结构化大纲。",
        createdAt: new Date().toISOString(),
      });

      const json = await provider.generateJson<OutlineAgentJson>({
        temperature: 0.5,
        messages: [
          {
            role: "system",
            content:
              "你是企业级内容平台的大纲智能体。只返回 JSON，不要返回 Markdown。",
          },
          {
            role: "user",
            content: `根据标题、选题、风格和补充方向生成 4 个左右的结构化文章大纲。JSON 格式：{"outline":[{"heading":"...","bullets":["..."]}]}。\n选题：${input.topic}\n标题：${input.selectedTitle}\n风格：${input.style}\n补充方向：${input.direction || "无"}`,
          },
        ],
      });

      const outline = json.outline.map((section) => ({
        id: crypto.randomUUID(),
        heading: section.heading,
        bullets: section.bullets,
      }));

      if (outline.length === 0) {
        throw new Error("OutlineAgent returned an empty outline.");
      }

      context?.onEvent?.({
        id: crypto.randomUUID(),
        stage: "outline",
        message: "真实结构化大纲生成完成。",
        createdAt: new Date().toISOString(),
      });

      return { outline };
    },
  };
}

export function createLLMWriterAgent(provider: AIProvider): WriterAgent {
  return {
    async run(input, context) {
      let markdown = "";

      for await (const delta of this.stream?.(input, context) ?? []) {
        markdown += delta;
      }

      return { markdown };
    },

    async *stream(input, context) {
      context?.onEvent?.({
        id: crypto.randomUUID(),
        stage: "article",
        message: "真实正文智能体开始流式生成 Markdown。",
        createdAt: new Date().toISOString(),
      });

      const outlineText = input.outline
        .map(
          (section, index) =>
            `${index + 1}. ${section.heading}\n${section.bullets.map((bullet) => `- ${bullet}`).join("\n")}`,
        )
        .join("\n\n");

      yield* provider.streamText({
        temperature: 0.7,
        messages: [
          {
            role: "system",
            content:
              "你是企业级内容平台的正文写作智能体。输出中文 Markdown。必须保留两个配图占位符：开头附近放 {{image:image-hero}}，中后段放 {{image:image-framework}}。不要解释你的行为。",
          },
          {
            role: "user",
            content: `请根据以下信息生成一篇完整 Markdown 文章。\n选题：${input.topic}\n标题：${input.selectedTitle}\n风格：${input.style}\n补充方向：${input.direction || "无"}\n大纲：\n${outlineText}`,
          },
        ],
      });
    },
  };
}

export function createLLMImagePlannerAgent(provider: AIProvider): ImagePlannerAgent {
  return {
    async run(input, context) {
      context?.onEvent?.({
        id: crypto.randomUUID(),
        stage: "article",
        message: "真实配图规划智能体开始分析正文。",
        createdAt: new Date().toISOString(),
      });

      const json = await provider.generateJson<ImagePlannerJson>({
        temperature: 0.3,
        messages: [
          {
            role: "system",
            content:
              "你是企业级内容平台的配图规划智能体。只返回 JSON，不要返回 Markdown。",
          },
          {
            role: "user",
            content: `分析正文中的 {{image:slot}} 占位符，为每个占位符生成配图需求。JSON 格式：{"requirements":[{"slot":"image-hero","prompt":"...","alt":"...","placement":"hero"}]}。placement 只能是 hero 或 inline。\n正文：\n${input.markdown}`,
          },
        ],
      });

      const requirements: ImageRequirement[] = json.requirements.map((item) => ({
        id: crypto.randomUUID(),
        slot: item.slot,
        prompt: item.prompt,
        alt: item.alt,
        placement: item.placement,
      }));

      return { requirements };
    },
  };
}

export function createLLMImageResolverAgent(): ImageResolverAgent {
  return {
    async run(input, context) {
      context?.onEvent?.({
        id: crypto.randomUUID(),
        stage: "article",
        message: "配图解析智能体使用 mock SVG fallback 生成图片资产。",
        createdAt: new Date().toISOString(),
      });

      const imageAssets: ImageAsset[] = input.requirements.map((requirement) => ({
        id: crypto.randomUUID(),
        slot: requirement.slot,
        url: svgDataUrl(requirement.prompt, "LLM planned · Mock SVG resolved"),
        alt: requirement.alt,
        strategy: "mock-svg-concept",
      }));

      return { imageAssets };
    },
  };
}
