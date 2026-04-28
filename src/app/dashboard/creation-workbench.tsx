"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { clientCreationWorkflow } from "@/lib/creation/client-workflow-service";
import type {
  ArticleDraft,
  CreationEvent,
  OutlineSection,
  StageStatus,
  TitleCandidate,
} from "@/lib/creation/types";

const storageKey = "ai-content-platform:mock-workbench:v1";

type StageState = {
  titles: StageStatus;
  outline: StageStatus;
  article: StageStatus;
};

type PersistedState = {
  topic: string;
  style: string;
  direction: string;
  titleCandidates: TitleCandidate[];
  selectedTitleId: string;
  outline: OutlineSection[];
  article: ArticleDraft | null;
  events: CreationEvent[];
  stages: StageState;
};

const initialStages: StageState = {
  titles: "idle",
  outline: "idle",
  article: "idle",
};

const initialState: PersistedState = {
  topic: "",
  style: "专业、清晰、可落地",
  direction: "",
  titleCandidates: [],
  selectedTitleId: "",
  outline: [],
  article: null,
  events: [],
  stages: initialStages,
};

const statusLabel: Record<StageStatus, string> = {
  idle: "未开始",
  generating: "生成中",
  completed: "已完成",
  editable: "可编辑",
};

function StatusPill({ status }: { status: StageStatus }) {
  const className =
    status === "generating"
      ? "border-amber-200 bg-amber-50 text-amber-800"
      : status === "completed"
        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
        : status === "editable"
          ? "border-cyan-200 bg-cyan-50 text-cyan-800"
          : "border-slate-200 bg-slate-50 text-slate-600";

  return (
    <span
      className={`inline-flex min-h-7 items-center rounded-full border px-3 text-xs font-medium ${className}`}
    >
      {statusLabel[status]}
    </span>
  );
}

function SectionHeader({
  title,
  description,
  status,
}: {
  title: string;
  description: string;
  status: StageStatus;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h2 className="text-base font-semibold text-slate-950">{title}</h2>
        <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>
      </div>
      <StatusPill status={status} />
    </div>
  );
}

function updateSection(
  outline: OutlineSection[],
  sectionId: string,
  patch: Partial<OutlineSection>,
) {
  return outline.map((section) =>
    section.id === sectionId ? { ...section, ...patch } : section,
  );
}

function MarkdownPreview({
  markdown,
  images,
}: {
  markdown: string;
  images: ArticleDraft["imageAssets"];
}) {
  const imageBySlot = useMemo(
    () => new Map(images.map((image) => [image.slot, image])),
    [images],
  );

  return (
    <article className="space-y-5 text-slate-700">
      {markdown.split(/\n{2,}/).map((block, index) => {
        const imageSlot = block.match(/^\{\{image:([\w-]+)\}\}$/)?.[1];

        if (imageSlot) {
          const image = imageBySlot.get(imageSlot);

          if (!image) {
            return (
              <div
                key={`${block}-${index}`}
                className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-500"
              >
                缺少配图资产：{imageSlot}
              </div>
            );
          }

          return (
            <figure
              key={image.id}
              className="overflow-hidden rounded-lg border border-slate-200 bg-white"
            >
              <Image
                src={image.url}
                alt={image.alt}
                width={960}
                height={540}
                unoptimized
                className="aspect-video w-full object-cover"
              />
              <figcaption className="border-t border-slate-200 px-4 py-3 text-xs text-slate-500">
                {image.alt} · {image.strategy}
              </figcaption>
            </figure>
          );
        }

        if (block.startsWith("# ")) {
          return (
            <h1
              key={`${block}-${index}`}
              className="text-2xl font-semibold leading-tight text-slate-950"
            >
              {block.replace("# ", "")}
            </h1>
          );
        }

        if (block.startsWith("## ")) {
          return (
            <h2
              key={`${block}-${index}`}
              className="pt-3 text-lg font-semibold text-slate-950"
            >
              {block.replace("## ", "")}
            </h2>
          );
        }

        if (block.startsWith("- ")) {
          return (
            <ul
              key={`${block}-${index}`}
              className="list-disc space-y-2 pl-5 text-sm leading-6"
            >
              {block.split("\n").map((item) => (
                <li key={item}>{item.replace("- ", "")}</li>
              ))}
            </ul>
          );
        }

        if (/^\d+\./.test(block)) {
          const orderedItems = block.split("\n").filter(Boolean);

          if (orderedItems.length > 1) {
            return (
              <ol
                key={`${block}-${index}`}
                className="list-decimal space-y-2 pl-5 text-sm leading-6"
              >
                {orderedItems.map((item) => (
                  <li key={item}>{item.replace(/^\d+\.\s*/, "")}</li>
                ))}
              </ol>
            );
          }

          return (
            <p key={`${block}-${index}`} className="text-sm leading-7">
              {block}
            </p>
          );
        }

        return (
          <p key={`${block}-${index}`} className="text-sm leading-7">
            {block}
          </p>
        );
      })}
    </article>
  );
}

export function CreationWorkbench() {
  const [state, setState] = useState<PersistedState>(initialState);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const stored = window.localStorage.getItem(storageKey);

      if (stored) {
        try {
          setState({ ...initialState, ...JSON.parse(stored) });
        } catch {
          window.localStorage.removeItem(storageKey);
        }
      }

      setIsHydrated(true);
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (isHydrated) {
      window.localStorage.setItem(storageKey, JSON.stringify(state));
    }
  }, [isHydrated, state]);

  const selectedTitle = state.titleCandidates.find(
    (candidate) => candidate.id === state.selectedTitleId,
  );

  function addEvent(event: CreationEvent) {
    setState((current) => ({
      ...current,
      events: [event, ...current.events].slice(0, 20),
    }));
  }

  async function generateTitles() {
    if (!state.topic.trim()) {
      return;
    }

    setState((current) => ({
      ...current,
      selectedTitleId: "",
      outline: [],
      article: null,
      titleCandidates: [],
      stages: {
        titles: "generating",
        outline: "idle",
        article: "idle",
      },
    }));

    const titles = await clientCreationWorkflow.generateTitleCandidates(
      { topic: state.topic, style: state.style },
      addEvent,
    );

    setState((current) => ({
      ...current,
      titleCandidates: titles,
      stages: {
        ...current.stages,
        titles: "completed",
      },
    }));
  }

  function selectTitle(titleId: string) {
    setState((current) => ({
      ...current,
      selectedTitleId: titleId,
      outline: [],
      article: null,
      stages: {
        ...current.stages,
        titles: "completed",
        outline: "idle",
        article: "idle",
      },
    }));
  }

  async function generateOutline() {
    if (!selectedTitle) {
      return;
    }

    setState((current) => ({
      ...current,
      outline: [],
      article: null,
      stages: {
        ...current.stages,
        outline: "generating",
        article: "idle",
      },
    }));

    const outline = await clientCreationWorkflow.generateOutline(
      {
        topic: state.topic,
        style: state.style,
        direction: state.direction,
        selectedTitle: selectedTitle.title,
      },
      addEvent,
    );

    setState((current) => ({
      ...current,
      outline,
      stages: {
        ...current.stages,
        outline: "editable",
      },
    }));
  }

  async function generateArticle() {
    if (!selectedTitle || state.outline.length === 0) {
      return;
    }

    setState((current) => ({
      ...current,
      article: {
        markdown: "",
        imageAssets: [],
      },
      stages: {
        ...current.stages,
        article: "generating",
      },
    }));

    const article = await clientCreationWorkflow.streamArticle(
      {
        topic: state.topic,
        style: state.style,
        direction: state.direction,
        selectedTitle: selectedTitle.title,
        outline: state.outline,
      },
      {
        onEvent: addEvent,
        onMarkdownDelta: (delta) => {
          setState((current) => ({
            ...current,
            article: {
              markdown: `${current.article?.markdown ?? ""}${delta}`,
              imageAssets: current.article?.imageAssets ?? [],
            },
          }));
        },
      },
    );

    setState((current) => ({
      ...current,
      article,
      stages: {
        ...current.stages,
        outline: "completed",
        article: "completed",
      },
    }));
  }

  function resetWorkbench() {
    setState(initialState);
    window.localStorage.removeItem(storageKey);
  }

  return (
    <main className="min-h-dvh bg-slate-100 text-slate-950">
      <div className="mx-auto flex w-full max-w-[1480px] flex-col gap-6 px-4 py-5 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium text-cyan-700">
              AI Content Studio
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-normal text-slate-950 sm:text-3xl">
              企业级 AI 内容创作工作台
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              使用 mock 智能体跑通标题、大纲、正文和配图占位符的三阶段创作流程。
            </p>
          </div>
          <button
            type="button"
            onClick={resetWorkbench}
            className="inline-flex min-h-11 items-center justify-center rounded-md border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2"
          >
            重置工作台
          </button>
        </header>

        <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)_420px]">
          <aside className="space-y-6">
            <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <SectionHeader
                title="1. 创作输入"
                description="输入选题和文章风格，作为后续 mock 智能体的上下文。"
                status="editable"
              />
              <div className="mt-5 space-y-5">
                <label className="block">
                  <span className="text-sm font-medium text-slate-800">
                    选题
                  </span>
                  <textarea
                    value={state.topic}
                    onChange={(event) =>
                      setState((current) => ({
                        ...current,
                        topic: event.target.value,
                      }))
                    }
                    rows={4}
                    className="mt-2 w-full resize-none rounded-md border border-slate-300 bg-white px-3 py-3 text-sm leading-6 text-slate-950 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
                    placeholder="例如：企业如何用 AI 提升内容生产效率"
                  />
                </label>

                <label className="block">
                  <span className="text-sm font-medium text-slate-800">
                    文章风格
                  </span>
                  <input
                    value={state.style}
                    onChange={(event) =>
                      setState((current) => ({
                        ...current,
                        style: event.target.value,
                      }))
                    }
                    className="mt-2 min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-950 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
                  />
                </label>

                <button
                  type="button"
                  onClick={generateTitles}
                  disabled={
                    !state.topic.trim() || state.stages.titles === "generating"
                  }
                  className="inline-flex min-h-11 w-full items-center justify-center rounded-md bg-slate-950 px-4 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  {state.stages.titles === "generating"
                    ? "生成标题中"
                    : "生成标题候选"}
                </button>
              </div>
            </section>

            <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <SectionHeader
                title="事件流"
                description="为后续替换成真实 AI 流式输出保留边界。"
                status={state.events.length > 0 ? "completed" : "idle"}
              />
              <div className="mt-5 max-h-[360px] space-y-3 overflow-auto pr-1">
                {state.events.length === 0 ? (
                  <p className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-4 text-sm leading-6 text-slate-500">
                    暂无事件。开始生成后，这里会显示 mock 智能体的阶段日志。
                  </p>
                ) : (
                  state.events.map((event) => (
                    <div
                      key={event.id}
                      className="rounded-md border border-slate-200 bg-slate-50 p-3"
                    >
                      <p className="text-xs font-medium uppercase tracking-wide text-cyan-700">
                        {event.stage}
                      </p>
                      <p className="mt-1 text-sm leading-6 text-slate-700">
                        {event.message}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </section>
          </aside>

          <section className="space-y-6">
            <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <SectionHeader
                title="2. 标题候选"
                description="生成 3 到 5 个标题候选，选择一个作为后续创作主标题。"
                status={state.stages.titles}
              />
              <div className="mt-5 grid gap-3">
                {state.titleCandidates.length === 0 ? (
                  <p className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-4 text-sm leading-6 text-slate-500">
                    输入选题后生成标题候选。
                  </p>
                ) : (
                  state.titleCandidates.map((candidate) => {
                    const isSelected = candidate.id === state.selectedTitleId;

                    return (
                      <button
                        key={candidate.id}
                        type="button"
                        onClick={() => selectTitle(candidate.id)}
                        className={`rounded-md border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-cyan-500 ${
                          isSelected
                            ? "border-cyan-500 bg-cyan-50"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <h3 className="text-sm font-semibold leading-6 text-slate-950">
                            {candidate.title}
                          </h3>
                          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                            {candidate.score}
                          </span>
                        </div>
                        <p className="mt-2 text-sm leading-6 text-slate-500">
                          {candidate.reason}
                        </p>
                      </button>
                    );
                  })
                )}
              </div>

              <label className="mt-5 block">
                <span className="text-sm font-medium text-slate-800">
                  补充创作方向
                </span>
                <textarea
                  value={state.direction}
                  onChange={(event) =>
                    setState((current) => ({
                      ...current,
                      direction: event.target.value,
                    }))
                  }
                  rows={3}
                  className="mt-2 w-full resize-none rounded-md border border-slate-300 bg-white px-3 py-3 text-sm leading-6 text-slate-950 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
                  placeholder="例如：更偏 B2B SaaS 视角，强调可观测性和团队协作"
                />
              </label>

              <button
                type="button"
                onClick={generateOutline}
                disabled={!selectedTitle || state.stages.outline === "generating"}
                className="mt-5 inline-flex min-h-11 items-center justify-center rounded-md bg-cyan-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-cyan-700 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {state.stages.outline === "generating"
                  ? "生成大纲中"
                  : "生成结构化大纲"}
              </button>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <SectionHeader
                title="3. 结构化大纲"
                description="大纲生成后可以直接编辑，正文会使用当前编辑结果。"
                status={state.stages.outline}
              />
              <div className="mt-5 space-y-4">
                {state.outline.length === 0 ? (
                  <p className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-4 text-sm leading-6 text-slate-500">
                    选择标题后生成大纲。
                  </p>
                ) : (
                  state.outline.map((section, index) => (
                    <div
                      key={section.id}
                      className="rounded-md border border-slate-200 bg-slate-50 p-4"
                    >
                      <label className="block">
                        <span className="text-xs font-medium text-slate-500">
                          章节 {index + 1}
                        </span>
                        <input
                          value={section.heading}
                          onChange={(event) =>
                            setState((current) => ({
                              ...current,
                              outline: updateSection(current.outline, section.id, {
                                heading: event.target.value,
                              }),
                              stages: {
                                ...current.stages,
                                outline: "editable",
                                article: "idle",
                              },
                              article: null,
                            }))
                          }
                          className="mt-2 min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-950 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
                        />
                      </label>
                      <label className="mt-3 block">
                        <span className="text-xs font-medium text-slate-500">
                          要点，每行一条
                        </span>
                        <textarea
                          value={section.bullets.join("\n")}
                          onChange={(event) =>
                            setState((current) => ({
                              ...current,
                              outline: updateSection(current.outline, section.id, {
                                bullets: event.target.value
                                  .split("\n")
                                  .map((item) => item.trim())
                                  .filter(Boolean),
                              }),
                              stages: {
                                ...current.stages,
                                outline: "editable",
                                article: "idle",
                              },
                              article: null,
                            }))
                          }
                          rows={4}
                          className="mt-2 w-full resize-none rounded-md border border-slate-300 bg-white px-3 py-3 text-sm leading-6 text-slate-950 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
                        />
                      </label>
                    </div>
                  ))
                )}
              </div>

              <button
                type="button"
                onClick={generateArticle}
                disabled={
                  !selectedTitle ||
                  state.outline.length === 0 ||
                  state.stages.article === "generating"
                }
                className="mt-5 inline-flex min-h-11 items-center justify-center rounded-md bg-slate-950 px-4 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {state.stages.article === "generating"
                  ? "生成正文中"
                  : "生成 Markdown 正文与配图"}
              </button>
            </div>
          </section>

          <aside className="space-y-6">
            <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <SectionHeader
                title="4. 最终图文内容"
                description="Markdown 中保留配图占位符，预览区渲染为 mock 图文内容。"
                status={state.stages.article}
              />
              <div className="mt-5">
                {state.article ? (
                  <MarkdownPreview
                    markdown={state.article.markdown}
                    images={state.article.imageAssets}
                  />
                ) : (
                  <p className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-4 text-sm leading-6 text-slate-500">
                    完成大纲编辑后生成正文，这里会展示最终图文内容。
                  </p>
                )}
              </div>
            </section>

            <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <SectionHeader
                title="Markdown 源文"
                description="保留占位符，后续可交给真实图片策略替换。"
                status={state.article ? "completed" : "idle"}
              />
              <pre className="mt-5 max-h-[420px] overflow-auto whitespace-pre-wrap rounded-md bg-slate-950 p-4 text-xs leading-6 text-slate-100">
                {state.article?.markdown || "尚未生成 Markdown。"}
              </pre>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
