import type { CreationEvent, ImageAsset } from "@/lib/creation/types";
import type {
  CreationAgentSet,
  ImagePlannerAgent,
  ImageResolverAgent,
  OutlineAgent,
  TitleAgent,
  WriterAgent,
} from "./types";

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function createEvent(
  stage: CreationEvent["stage"],
  message: string,
): CreationEvent {
  return {
    id: crypto.randomUUID(),
    stage,
    message,
    createdAt: new Date().toISOString(),
  };
}

function emit(
  stage: CreationEvent["stage"],
  message: string,
  onEvent?: (event: CreationEvent) => void,
) {
  onEvent?.(createEvent(stage, message));
}

function normalize(value: string, fallback: string) {
  return value.trim() || fallback;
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

export const mockTitleAgent: TitleAgent = {
  async run(input, context) {
    const topic = normalize(input.topic, "企业 AI 内容创作");
    const style = normalize(input.style, "专业、清晰、可落地");

    emit("titles", "标题智能体开始分析选题和文章风格。", context?.onEvent);
    await delay(450);
    emit("titles", "正在生成差异化标题候选。", context?.onEvent);
    await delay(550);

    const candidates = [
      {
        id: crypto.randomUUID(),
        title: `如何用 ${topic} 打造可复制的增长飞轮`,
        reason: `突出方法论和业务结果，适合${style}风格。`,
        score: 92,
      },
      {
        id: crypto.randomUUID(),
        title: `${topic} 实战指南：从流程设计到规模化落地`,
        reason: "强调实践路径，便于后续展开结构化大纲。",
        score: 89,
      },
      {
        id: crypto.randomUUID(),
        title: `企业为什么需要重新设计 ${topic} 工作流`,
        reason: "从问题意识切入，适合做观点型深度文章。",
        score: 86,
      },
      {
        id: crypto.randomUUID(),
        title: `${topic} 的三阶段落地框架`,
        reason: "标题短、结构感强，适合管理层快速理解。",
        score: 84,
      },
    ];

    emit("titles", "标题候选生成完成，等待用户选择。", context?.onEvent);
    return { candidates };
  },
};

export const mockOutlineAgent: OutlineAgent = {
  async run(input, context) {
    const direction = normalize(input.direction, "突出业务价值、实施路径和风险控制");

    emit("outline", "大纲智能体读取标题和创作方向。", context?.onEvent);
    await delay(500);
    emit("outline", "正在拆解文章结构和关键论点。", context?.onEvent);
    await delay(650);

    const outline = [
      {
        id: crypto.randomUUID(),
        heading: "开篇：为什么现在需要系统化内容创作",
        bullets: [
          `用一个具体业务场景引出“${input.topic}”的价值`,
          "说明传统内容生产在效率、质量和一致性上的痛点",
          `承接创作方向：${direction}`,
        ],
      },
      {
        id: crypto.randomUUID(),
        heading: "核心框架：从选题到成稿的三阶段工作流",
        bullets: [
          "标题候选阶段：用多个角度探索表达方式",
          "大纲共创阶段：让用户保留结构控制权",
          "正文与配图阶段：把内容生产变成可观察流程",
        ],
      },
      {
        id: crypto.randomUUID(),
        heading: "落地路径：如何把 AI 能力接入团队流程",
        bullets: [
          "先用 MVP 跑通单用户闭环",
          "保留 Provider 和 Strategy 接口，避免绑定单一服务",
          "通过事件流记录每一步生成过程",
        ],
      },
      {
        id: crypto.randomUUID(),
        heading: "结尾：从工具到内容生产系统",
        bullets: [
          "总结效率、质量、可扩展性三个收益",
          "强调人机协作不是替代编辑，而是增强决策",
          "给出下一步可执行建议",
        ],
      },
    ];

    emit("outline", "结构化大纲生成完成，可进入人工编辑。", context?.onEvent);
    return { outline };
  },
};

export const mockWriterAgent: WriterAgent = {
  async run(input, context) {
    emit("article", "正文智能体开始基于大纲生成 Markdown。", context?.onEvent);
    await delay(500);

    const sectionMarkdown = input.outline
      .map((section) => {
        const bullets = section.bullets
          .filter(Boolean)
          .map((bullet) => `- ${bullet}`)
          .join("\n");

        return `## ${section.heading}\n\n${bullets}\n\n围绕以上要点，文章需要保持“${input.style}”的表达方式，并把抽象能力落到具体流程、角色分工和交付物上。`;
      })
      .join("\n\n");

    const markdown = `# ${input.selectedTitle}

{{image:image-hero}}

本文围绕“${input.topic}”展开，目标是说明一个企业级 AI 内容创作平台如何通过清晰的阶段设计，把创意输入转化为可编辑、可追踪、可交付的图文内容。

${sectionMarkdown}

{{image:image-framework}}

## 行动建议

1. 先用单用户 MVP 跑通完整创作流程。
2. 为标题、大纲、正文和配图分别保留可替换接口。
3. 在每个智能体阶段记录事件，后续再升级为真实流式输出。

这套流程的关键不是一次性追求复杂能力，而是让内容生产从黑盒生成变成可控制、可观察、可迭代的工作台。`;

    return { markdown };
  },
};

export const mockImagePlannerAgent: ImagePlannerAgent = {
  async run(input, context) {
    emit("article", "图片规划智能体正在分析正文配图需求。", context?.onEvent);
    await delay(300);

    const hasFrameworkSlot = input.markdown.includes("{{image:image-framework}}");

    const requirements = [
      {
        id: crypto.randomUUID(),
        slot: "image-hero",
        prompt: "内容创作工作流概念图",
        alt: "AI 内容创作工作流概念图",
        placement: "hero" as const,
      },
      ...(hasFrameworkSlot
        ? [
            {
              id: crypto.randomUUID(),
              slot: "image-framework",
              prompt: "标题、大纲、正文三阶段协作框架",
              alt: "标题、大纲、正文三阶段协作框架",
              placement: "inline" as const,
            },
          ]
        : []),
    ];

    return { requirements };
  },
};

export const mockImageResolverAgent: ImageResolverAgent = {
  async run(input, context) {
    emit("article", "图片解析智能体正在生成 mock SVG 配图资产。", context?.onEvent);
    await delay(300);

    const imageAssets: ImageAsset[] = input.requirements.map((requirement) => ({
      id: crypto.randomUUID(),
      slot: requirement.slot,
      url: svgDataUrl(
        requirement.placement === "hero" ? "内容创作工作流" : "三阶段协作框架",
        requirement.placement === "hero"
          ? "Mock SVG Concept Strategy"
          : "Title · Outline · Article",
      ),
      alt: requirement.alt,
      strategy: "mock-svg-concept",
    }));

    emit("article", "Markdown 正文和 mock 配图资产生成完成。", context?.onEvent);
    return { imageAssets };
  },
};

export const mockCreationAgents: CreationAgentSet = {
  titleAgent: mockTitleAgent,
  outlineAgent: mockOutlineAgent,
  writerAgent: mockWriterAgent,
  imagePlannerAgent: mockImagePlannerAgent,
  imageResolverAgent: mockImageResolverAgent,
};
