# 阶段 4 收尾记录：真实 AI Provider 与流式正文生成

更新时间：2026-04-26

## 本阶段完成了什么

本阶段把原本只在浏览器端运行的 mock 创作链路迁移到服务端 API，并接入 OpenAI-compatible 真实 AI Provider，同时保留 mock workflow 作为 fallback。

已完成：

- 设计并实现 `AIProvider` 接口，包含 `generateText`、`generateJson`、`streamText` 三类能力。
- 实现 `OpenAICompatibleProvider`，通过 Chat Completions API 调用 OpenAI-compatible endpoint。
- API Key 只在服务端通过环境变量读取，不写入代码，也不进入客户端 bundle。
- 新增服务端 provider 工厂，通过 `AI_PROVIDER`、`AI_API_KEY`、`AI_BASE_URL`、`AI_MODEL`、`AI_TIMEOUT_MS` 创建真实 provider。
- 新增 LLM-backed agents，复用既有五个 agent 接口：
  - `TitleAgent`
  - `OutlineAgent`
  - `WriterAgent`
  - `ImagePlannerAgent`
  - `ImageResolverAgent`
- 新增服务端 workflow：真实 provider 可用时优先调用，未配置、超时、解析失败或请求失败时自动 fallback 到 mock workflow。
- 新增 API 路由：
  - `POST /api/workflow/titles`
  - `POST /api/workflow/outline`
  - `POST /api/workflow/article`
- 正文生成 API 使用 NDJSON 流返回 `event`、`markdown_delta`、`article` 或 `error`。
- 前端工作台改为调用 `clientCreationWorkflow`，页面不再直接执行生成逻辑。
- 正文生成阶段支持逐步累积 Markdown 内容，最终再合并图片资产。
- 保留 mock SVG 图片解析策略，作为当前图片结果 fallback。
- 更新 `.env.example`，补充真实 AI Provider 相关变量。
- 同步更新 README、需求分析、方案设计和开发记录。

未做：

- 未配置真实密钥到本地 `.env`。
- 未实现真实图片搜索或 AI 生图。
- 未实现数据库持久化。
- 未实现用户认证。
- 未配置自动化测试脚本。
- 未实现浏览器端取消生成或重试控制。

## 修改过的文件

- `.env.example`
- `README.md`
- `docs/requirements-analysis.md`
- `docs/technical-design.md`
- `docs/development-log.md`
- `docs/stage-04-closeout.md`
- `src/app/dashboard/creation-workbench.tsx`
- `src/app/api/workflow/titles/route.ts`
- `src/app/api/workflow/outline/route.ts`
- `src/app/api/workflow/article/route.ts`
- `src/lib/ai/provider.ts`
- `src/lib/ai/json.ts`
- `src/lib/ai/openai-provider.ts`
- `src/lib/ai/server-provider.ts`
- `src/lib/agents/types.ts`
- `src/lib/agents/llm-agents.ts`
- `src/lib/creation/client-workflow-service.ts`
- `src/lib/creation/server-workflow-service.ts`

## 验证命令

最新验证结果：

- `npm run lint`：通过。
- `npm run build`：通过。
- `npm test`：未通过，原因是当前 `package.json` 尚未配置 `test` 脚本。

额外检查：

- `POST /api/workflow/titles`：通过。在当前未配置 `AI_API_KEY` 的环境下返回 `Source=mock; Count=4`，确认 mock fallback 生效。

测试缺口：

- 当前真实 provider、fallback、流式 API 尚未有自动化测试。
- 下一阶段应优先补测试脚本，避免后续接入数据库、认证或真实图片策略时破坏生成链路。

## 下一阶段建议

建议进入阶段 5：测试脚本、Provider 稳定性与 API 边界测试。

下一阶段目标：

- 添加可运行的 `npm test` 脚本。
- 为 `AIProvider` JSON 解析、超时和错误路径添加测试。
- 为 mock fallback 行为添加测试，确保未配置密钥或 LLM 失败时仍能完成创作流程。
- 为 `/api/workflow/article` 的 NDJSON 流式协议添加测试。
- 增加前端生成失败提示和重试入口。
- 梳理日志策略，确保记录 provider/source/status，但不记录密钥或敏感请求头。

下一阶段优先验收：

- `npm test` 可以通过。
- fallback 路径有自动化测试保护。
- 正文流式协议有测试保护。
- 未配置 `AI_API_KEY` 时，工作台仍可完整跑通 mock 创作流程。
- 配置真实 provider 时，标题、大纲、正文至少能通过服务端 API 调用。
