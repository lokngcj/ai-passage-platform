# 方案设计

更新时间：2026-04-26

## 推荐技术栈

- Next.js App Router + TypeScript
- Tailwind CSS
- Prisma ORM
- SQLite 用于本地开发，后续生产环境迁移 PostgreSQL
- AI Provider 抽象，默认 OpenAI-compatible provider
- 图片 Strategy 抽象，MVP 先实现低成本策略
- Stripe Billing + Checkout Sessions 用于 VIP 订阅

## 当前基础工程

当前仓库已经具备：

- `src/app/page.tsx`：根路径，直接跳转到 `/dashboard`。
- `src/app/dashboard/page.tsx`：Dashboard 页面入口。
- `src/app/dashboard/creation-workbench.tsx`：单用户 mock 创作工作台。
- `src/app/api/workflow/titles/route.ts`：标题生成 API。
- `src/app/api/workflow/outline/route.ts`：大纲生成 API。
- `src/app/api/workflow/article/route.ts`：正文生成流式 API。
- `src/app/layout.tsx`：全局布局与 metadata。
- `src/lib/creation/types.ts`：创作流程类型和 workflow 接口。
- `src/lib/creation/client-workflow-service.ts`：浏览器端 workflow service，只调用 API，不读取密钥。
- `src/lib/creation/workflow-service.ts`：统一 workflow service，编排多个 agent。
- `src/lib/creation/server-workflow-service.ts`：服务端 workflow，优先调用真实 AI，失败时 fallback mock。
- `src/lib/agents/types.ts`：Title、Outline、Writer、ImagePlanner、ImageResolver 的输入输出类型与接口。
- `src/lib/agents/mock-agents.ts`：五个 agent 的 mock 实现。
- `src/lib/agents/llm-agents.ts`：五个 agent 的 LLM-backed 实现。
- `src/lib/ai/provider.ts`：AIProvider 接口。
- `src/lib/ai/openai-provider.ts`：OpenAI-compatible Chat Completions provider，支持文本、JSON 和流式文本。
- `src/lib/ai/server-provider.ts`：从服务端环境变量创建 AIProvider。
- `prisma/schema.prisma`：SQLite datasource 和基础健康检查模型。
- `scripts/ensure-sqlite-db.mjs`：在 `prisma db push` 前确保 SQLite 文件存在。
- `.env.example`：本地环境变量模板。

## 数据模型设计目标

后续里程碑 2 会把 Prisma schema 扩展为 MVP 业务模型：

- `User`
- `ArticleProject`
- `TitleCandidate`
- `Outline`
- `Article`
- `ImageAsset`
- `AgentRun`
- `AgentEvent`
- `Subscription`
- `UsageQuota`

当前 `AppHealth` 只是用于验证 Prisma + SQLite 初始化的非业务模型。实现业务模型时可以替换或保留为健康检查表。

## 模块边界

计划中的模块边界：

- 前端页面：`/`、`/dashboard`、`/projects/[projectId]`、`/projects/[projectId]/preview`、`/billing`
- API 路由：项目、标题、大纲、文章、事件、Billing、Stripe webhook
- AI 模块：统一 Provider 接口和各阶段 Agent
- 图片模块：统一 Strategy 接口和具体图片策略
- 订阅模块：Stripe Checkout、webhook、配额服务
- 可观测性：`AgentRun` 和 `AgentEvent`

当前 mock 实现：

- 工作台使用浏览器 `localStorage` 存储单用户状态。
- 页面只调用 `clientCreationWorkflow`，不直接调用具体 agent 或读取密钥。
- `CreationWorkflow` 提供 `generateTitleCandidates`、`generateOutline`、`generateArticle`。
- `TitleAgent` 根据选题和风格生成标题候选。
- `OutlineAgent` 根据标题和补充方向生成结构化大纲。
- `WriterAgent` 根据大纲生成 Markdown 正文。
- `ImagePlannerAgent` 分析正文并生成配图需求。
- `ImageResolverAgent` 根据配图需求返回 mock SVG 图片资产。
- agent 通过 `onEvent` 回调模拟后续真实 AI 流式输出事件。
- Markdown 正文保留 `{{image:slot}}` 占位符，预览区将其映射为 mock SVG concept 图片。
- 阶段状态使用 `idle`、`generating`、`completed`、`editable`。

真实 AI Provider 实现：

- `AIProvider` 定义 `generateText`、`generateJson`、`streamText` 三个能力。
- `OpenAICompatibleProvider` 通过 Chat Completions API 调用 OpenAI-compatible endpoint。
- API Key 只通过 `process.env.AI_API_KEY` 在服务端读取，不进入客户端 bundle。
- `AI_BASE_URL`、`AI_MODEL`、`AI_TIMEOUT_MS` 由环境变量控制。
- 标题和大纲使用 JSON 输出；正文使用流式文本输出。
- 服务端 workflow 记录 `console.info`、`console.warn`、`console.error` 日志，不记录密钥。
- 未配置 provider、provider 超时、JSON 解析失败或请求失败时，服务端 workflow fallback 到 mock workflow。
- 正文 API 使用 NDJSON 流返回 `event`、`markdown_delta`、`article` 或 `error` 消息。

## 关键技术决策

- 使用确定性顺序编排实现 MVP，不在第一版引入复杂 DAG 或自主 Agent 规划。
- AI 输出优先设计为 JSON schema 友好的结构，降低解析失败风险。
- 图片能力先保证可展示和可替换，再逐步接入外部服务。
- 先实现内部订阅和配额模型，再接 Stripe webhook。
- Prisma 当前固定为 `6.19.2`，因为当前 Windows 环境下 Prisma 7 的 `db push` schema engine 无法稳定创建 SQLite 数据库。
- 当前三阶段流程已经迁移到 API 路由；真实 AI Provider 可用时优先调用，失败时回退 mock agent。

## 验证命令

```bash
npm run lint
npm run build
npm run prisma:validate
npm run prisma:push
```
