# 开发记录

## 2026-04-26

### 里程碑 1：基础工程

完成内容：

- 使用 `create-next-app` 初始化 Next.js App Router + TypeScript 项目。
- 接入 Tailwind CSS 和 ESLint。
- 安装 Prisma 和 Prisma Client。
- 配置 SQLite 本地数据库。
- 添加首页和 Dashboard 占位页。
- 添加 `.env.example`。
- 添加 `scripts/ensure-sqlite-db.mjs`，保证 `npm run prisma:push` 可在没有 SQLite 文件时运行。
- 固定 Next.js `turbopack.root`，避免上层 lockfile 导致 workspace root 推断警告。

验证结果：

- `npm run lint`：通过。
- `npm run prisma:validate`：通过。
- `npm run prisma:push`：通过。
- `npm run build`：通过。
- `npm test`：未通过，当前尚未配置 `test` 脚本。

### 文档沉淀

完成内容：

- 新增需求分析文档。
- 新增方案设计文档。
- 新增阶段 1 收尾文档。
- 更新 README 为项目入口索引。
- 在 `AGENTS.md` 中记录文档同步约定。

### Mock 三阶段创作流程

完成内容：

- 将 `/` 改为直接跳转 `/dashboard`，让首屏进入创作工作台。
- 将 Dashboard 占位页替换为单用户 mock 创作工作台。
- 新增 `CreationProvider` 接口，保留后续替换真实 AI Provider 或流式 API 的边界。
- 新增 mock provider，支持标题候选生成、结构化大纲生成、Markdown 正文生成和 mock SVG 配图资产。
- 工作台支持输入选题和文章风格、选择标题、补充创作方向、编辑大纲、生成最终图文预览。
- 每个阶段展示 `未开始`、`生成中`、`已完成`、`可编辑` 状态。
- 使用 `localStorage` 保存当前单用户工作台状态。

验证结果：

- `npm run lint`：通过。
- `npm run build`：通过。

### 阶段 3 收尾文档

完成内容：

- 新增 `docs/stage-03-closeout.md`，记录智能体模块重构的完成范围、修改文件、验证结果和下一阶段建议。
- 更新 README 文档索引，加入阶段 3 收尾记录。

验证结果：

- `npm run lint`：通过。
- `npm run build`：通过。
- `npm test`：未通过，当前尚未配置 `test` 脚本。

### 真实 AI Provider 接入

完成内容：

- 新增 `AIProvider` 接口，定义 `generateText`、`generateJson`、`streamText`。
- 新增 OpenAI-compatible provider，通过服务端环境变量读取 `AI_API_KEY`、`AI_BASE_URL`、`AI_MODEL`、`AI_TIMEOUT_MS`。
- 新增 LLM-backed agents，复用既有 `TitleAgent`、`OutlineAgent`、`WriterAgent`、`ImagePlannerAgent`、`ImageResolverAgent` 接口。
- 新增服务端 workflow：真实 provider 可用时优先调用，未配置或失败时 fallback 到 mock workflow。
- 新增 API 路由：`/api/workflow/titles`、`/api/workflow/outline`、`/api/workflow/article`。
- 正文生成 API 使用 NDJSON 流返回 Markdown delta、agent event 和最终 article。
- 新增客户端 workflow service，页面只调用 API，不直接执行生成逻辑，也不接触密钥。
- 更新 `.env.example`，补充真实 AI Provider 所需环境变量。

验证结果：

- `npm run lint`：通过。
- `npm run build`：通过。
- `GET http://localhost:3000/dashboard`：返回 200。
- `npm test`：未运行，当前尚未配置 `test` 脚本。

### 阶段 4 收尾文档

完成内容：

- 新增 `docs/stage-04-closeout.md`，记录真实 AI Provider、服务端 API、正文流式输出、mock fallback、修改文件、验证结果和下一阶段建议。
- 更新 README 文档索引，加入阶段 4 收尾记录。

验证结果：

- `npm run lint`：通过。
- `npm run build`：通过。
- `npm test`：未通过，当前尚未配置 `test` 脚本。
- `POST /api/workflow/titles`：通过，未配置 `AI_API_KEY` 时返回 `Source=mock; Count=4`。

### 阶段 2 收尾文档

完成内容：

- 新增 `docs/stage-02-closeout.md`，记录 mock 三阶段创作流程的完成范围、修改文件、验证结果和下一阶段建议。
- 更新 README 文档索引，加入阶段 2 收尾记录。

验证结果：

- `npm run lint`：通过。
- `npm run build`：通过。
- `npm test`：未通过，当前尚未配置 `test` 脚本。

### 智能体模块重构

完成内容：

- 将原先的 mock 创作逻辑拆分为五个 agent：`TitleAgent`、`OutlineAgent`、`WriterAgent`、`ImagePlannerAgent`、`ImageResolverAgent`。
- 为每个 agent 增加明确的 TypeScript 输入输出类型。
- 新增统一 `CreationWorkflow` service，负责按标题、大纲、正文、配图规划、配图解析顺序编排 agent。
- 工作台页面改为只调用 `mockCreationWorkflow`，不直接调用具体生成逻辑。
- 保留 `onEvent` 回调作为后续流式输出和真实 AI provider 的事件边界。
- 用户界面和交互流程保持不变。

验证结果：

- `npm run lint`：通过。
- `npm run build`：通过。
