# 企业级 AI 内容创作平台

这是一个从零开始构建的企业级 AI 图文内容创作平台。当前仓库处于 MVP 里程碑 1：基础工程已经完成，业务功能将在后续里程碑逐步接入。

## 当前状态

- Next.js App Router + TypeScript
- Tailwind CSS
- Prisma + SQLite 本地开发配置
- ESLint
- 单用户 mock 创作工作台
- 三阶段创作流程：标题候选、大纲编辑、Markdown 正文与 mock 配图预览
- 五个 mock agent：Title、Outline、Writer、ImagePlanner、ImageResolver
- OpenAI-compatible AIProvider，密钥仅从服务端环境变量读取
- 标题、大纲和正文生成已迁移到 API 路由，正文阶段支持流式返回 Markdown

## 本地开发

```bash
npm install
npm run prisma:push
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000) 查看页面。

如需启用真实 AI Provider，在 `.env` 中配置：

```bash
AI_PROVIDER="openai-compatible"
AI_API_KEY="..."
AI_BASE_URL="https://api.openai.com/v1"
AI_MODEL="gpt-4o-mini"
AI_TIMEOUT_MS="30000"
```

未配置 `AI_API_KEY` 或真实调用失败时，系统会自动回退到 mock workflow。

## 常用命令

```bash
npm run lint
npm run build
npm run prisma:validate
npm run prisma:push
```

## 项目文档

- [需求分析](docs/requirements-analysis.md)
- [方案设计](docs/technical-design.md)
- [阶段 1 收尾记录](docs/stage-01-closeout.md)
- [阶段 2 收尾记录](docs/stage-02-closeout.md)
- [阶段 3 收尾记录](docs/stage-03-closeout.md)
- [阶段 4 收尾记录](docs/stage-04-closeout.md)
- [开发记录](docs/development-log.md)

后续每次修改代码，都需要同步更新相关 Markdown 文档，确保文档和代码保持一致。
