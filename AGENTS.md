# Goose Book — Codex 项目规则

## 项目概览

Goose Book 是一款基于 LLM 的知识故事化 Web 应用。用户输入好奇的问题，系统将其转化为引人入胜的故事，支持从 10 秒速览到 2 小时深度探索的五级分层阅读体验。

- **平台**: Web (Mobile-responsive)
- **框架**: Next.js 14 (App Router) + React 18 + TypeScript
- **样式**: Tailwind CSS
- **状态管理**: Zustand
- **本地存储**: IndexedDB (故事/历史/Token) + LocalStorage (偏好/LLM配置)
- **双语**: 中文 / English，UI语言和故事语言独立设置
- **LLM**: BYOK 模式，支持 OpenAI / Codex / 自定义 OpenAI 兼容 API

## Codex 在本项目中的工作方式

### 必读文档

开始任何任务前，先按任务复杂度选择最小安全阅读面：

#### 默认入口

1. `AGENTS.md` — 本文件，项目规则
2. `docs/PROJECT_BRIEF.md` — 项目简报与 OpenArc 入口
3. `docs/CODE_STYLE.md` — 代码风格规范
4. `docs/TASKS.md` — 任务池

#### 按需读取

- `docs/PRD.md` — 产品需求文档
- `docs/SPEC.md` — 技术规格文档
- `docs/ARCHITECTURE.md` — 架构说明
- `docs/CHANGELOG_AI.md` — 最近 AI 协作变更记录
- `docs/MIGRATION_OPENARC.md` — OpenArc 结构迁移映射
- `docs/SUPABASE_SYNC.md` — 官方云同步细节

中长任务、复杂任务、排障任务、跨模块任务、发布任务，仍必须读取
`PRD` / `SPEC` / `ARCHITECTURE` 中与任务相关的部分后再执行。

涉及 UI、品牌、插画、交互或素材生成的任务，还必须始终先阅读：

1. `docs/DESIGN.md` — 视觉设计、界面结构与交互规则
2. `docs/BRAND.md` — 品牌系统、插画方向与资产使用规则

### UI / Design Source of Truth

For any UI-related task, always read `docs/DESIGN.md` first.

The `docs/DESIGN.md` file is the single source of truth for:

- design language
- layout rules
- component rules
- interaction rules
- responsive rules
- UI reuse rules

Before creating new UI patterns or components, always check whether reusable
components already exist.

### 素材系统

- 涉及 UI、品牌、插画、交互或素材生成时，必须使用并遵守 `docs/assets/` 下定义的资产系统。
- 除非用户明确要求，不要在 `docs/assets/` 之外创建随机素材目录或平行资产结构。

### 工作流程

1. **接到任务后**：先阅读 PRD、SPEC、CODE_STYLE、ARCHITECTURE，理解上下文
2. **复杂任务**：必须先制定实现计划，获得确认后再执行
3. **编码时**：严格遵守 CODE_STYLE.md 中的规范
4. **完成后**：更新 `docs/CHANGELOG_AI.md` 记录变更
5. **遇到不确定**：标记为 `TBD`，不要编造

### OpenArc 结构规则

- `AGENTS.md` 是当前 agent 规则源；`CLAUDE.md` 仅作为 Claude 适配入口，避免双源漂移。
- `docs/PROJECT_BRIEF.md` 是短上下文入口；不要把长 PRD/SPEC 内容复制进去。
- `docs/specs/` 是规格文档目录；`docs/plans/` 是计划文档目录；`docs/tasks/` 是任务索引，当前指向 `docs/TASKS.md`。
- `docs/archive/` 不属于默认阅读路径；只在需要历史追溯时读取。
- 不要移动或重命名既有 spec、plan、asset 路径，除非用户明确确认。

### 发布与部署行为

- 默认开发流程使用 feature branch / PR；不要自动合并 PR，除非用户明确要求“合并”“发布到 main”或等价指令。
- 普通 feature branch push 只用于代码同步或 PR 检查，不代表生产发布。
- 生产部署由 GitHub Actions 负责：代码进入 `main` 后会触发 `.github/workflows/deploy.yml`，执行 lint、test、Cloudflare Pages bundle 与生产部署。
- GitHub Release 由 `v*` tag 触发：只有创建并 push 形如 `v0.16.4` 的 tag，才会触发 `.github/workflows/release.yml` 创建 Release。
- 默认发版必须走 PR release flow：从 `main` 切 `release/vX.Y.Z` 或 `codex/vX.Y.Z-*` 分支，完成实现、验证、提交、push、创建 PR，等待 CI / review，通过后合并到 `main`，再验证生产部署。
- tag 必须打在已经合并到 `main` 的目标发布 commit 上；push `vX.Y.Z` tag 后检查 GitHub Release workflow。
- direct release flow 只在用户明确说“直接上线”“直接推 main”“跳过 PR”“现在发布”等等价指令时使用；执行前必须明确告知这会跳过 PR 审核。
- 发布任务必须明确区分四步：PR 合并或明确授权 push 到 `main`、创建并 push `v*` tag、检查 GitHub Actions / Cloudflare Pages 状态、整理 GitHub Release notes。
- GitHub Release notes 不要保留自动生成的 compare-only body；发布后按 OpenArc 简洁模板整理为 `Added` / `Changed` / `Other` / `Full Changelog`，只写主要变更、关键注意点和必要部署状态。
- 发布失败时，先检查 GitHub Actions 日志、`npm run cf:pages:bundle` 和 Cloudflare Pages 部署状态；不要在没有证据时修改业务代码。
- 如用户只说“推送代码”，默认理解为推送当前分支；如需要上线生产，必须确认是否进入 `main` 并是否需要打 release tag。

### 核心约束

- 不允许擅自更改核心架构、数据结构或引入第三方依赖
- 如遇 PRD 与 SPEC 冲突，以 SPEC 的技术实现细节为准，但必须明确指出冲突点
- 如果信息不足，必须标记为 `TBD` 或提出明确问题，不要编造
- 不要删除已有功能，除非文档明确要求
- 保持代码可维护、可测试、可持续迭代

## 项目结构

```
src/
├── app/                    # Next.js App Router 页面
│   ├── page.tsx            # 首页 (每日好奇 + 最近阅读)
│   ├── explore/page.tsx    # 探索页 (输入话题 → 生成故事)
│   ├── reader/page.tsx     # 阅读器 (5级分层 + 流式渲染)
│   └── settings/page.tsx   # 设置页 (API配置 + 语言 + 统计)
├── components/
│   └── layout/             # 布局组件 (ClientLayout, Navigation)
├── constants/
│   ├── layers.ts           # 5级分层定义 (Egg → V-Formation)
│   └── narrativeStyles.ts  # 8种叙事风格配置
├── lib/
│   ├── i18n/               # 国际化 (翻译 + 语言指令)
│   ├── services/           # 核心服务
│   │   ├── llm.ts          # LLM API 调用 (流式 + 非流式)
│   │   ├── storyEngine.ts  # 故事引擎 (生成 + 复杂度评估)
│   │   ├── prompts.ts      # LLM Prompt 模板
│   │   └── exportService.ts # 导出服务 (EPUB/PDF/Markdown)
│   ├── storage/            # 持久化层
│   │   ├── indexeddb.ts    # IndexedDB (故事/历史/Token)
│   │   └── localstorage.ts # LocalStorage (偏好/LLM配置/加密)
│   └── stores/             # Zustand 状态管理
│       ├── preferencesStore.ts  # 偏好 + LLM配置
│       └── storyStore.ts       # 故事 + 收藏 + 历史
└── types/                  # TypeScript 类型定义
    ├── story.ts            # Story, StoryLayer, CuriosityLink 等
    └── user.ts             # UserPreferences, LLMConfig 等
```

## 关键技术决策

1. **BYOK 架构**: 用户自带 API Key，浏览器直接调用 LLM，无后端
2. **API Key 加密**: 使用 Web Crypto API (AES-GCM) 加密存储
3. **流式生成**: 使用 ReadableStream 实现实时内容展示
4. **分层生成**: 按需生成各层级，不预生成所有层级
5. **叙事风格自动选择**: 基于话题关键词匹配，用户可覆盖
