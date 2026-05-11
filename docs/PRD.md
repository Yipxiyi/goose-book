# PRD — Goose Book

## Background

Goose Book 是一款基于 LLM 的知识故事化 Web 应用。核心理念：把好奇心变成故事，把学习变成享受。

用户输入任何好奇的问题，Goose Book 将其转化为引人入胜的故事，并支持从 10 秒速览到 2 小时深度探索的五级分层阅读体验。

### Product Direction Update (Patch)

Goose Book 的产品定位从“AI 故事生成器 / AI 阅读应用”升级为：

- **AI-native Publishing Platform**
- **Turn Curiosity Into Books**
- **Everyone Can Become a Book Writer**

新的核心不再只是“生成内容”，而是围绕 AI-native 写书体验展开：

- AI-assisted long-form creation
- AI-native publishing workflow
- Personal publishing space
- Curiosity-driven book creation
- AI-assisted authorship

Goose Book 应被理解为“书房 / 出版空间”，而不是聊天窗口。用户不是 `Prompt User`，而是 `Writer / Author`。现有“把好奇心变成故事”的叙事仍然保留，但产品表达需要进一步升级为“把好奇心变成书”。

## Goals

| 目标 | 描述 |
|------|------|
| 故事生成 | 用户输入问题 → LLM 生成分层故事 |
| 分层阅读 | 5 级深度 (Egg → V-Formation)，用户自由切换 |
| 智能推荐 | 系统自动评估问题复杂度，推荐合适层级 |
| 好奇链 | 每个故事末尾生成 2-3 个延伸好奇点 |
| 双语支持 | UI 语言和故事语言独立设置 (中文/English) |
| BYOK | 用户自带 API Key，支持 OpenAI/Claude/自定义 |
| AI-native 写书 | 用户以作者身份创建、规划、编辑、重写和发布长篇内容 |
| 出版空间 | Goose Book 提供个人书房、图书创作空间与轻量发布工作流 |
| 作者声音 | 生成内容追求 Authorial Voice，而不是标准 AI 文案风格 |

## User Stories

1. **碎片时间好奇者**: 通勤时输入「隧道怎么挖的」→ 2 分钟读完一个有趣故事
2. **深度学习探索者**: 周末输入「量子纠缠是什么」→ 30 分钟系统了解
3. **内容分享者**: 读到好故事 → 导出为 EPUB/PDF 收藏
4. **双语用户**: 中文界面但想看英文故事 → 独立设置
5. **个人作者**: 对一个长期主题产生好奇 → 创建一本书 → 在 Goose Workspace 中规划章节、写作、重写和完善
6. **AI-assisted Writer**: 有模糊想法但缺少结构 → 通过 Agent Writing Pipeline 生成 Story Bible、章节大纲和初稿，再由人工继续编辑

## Scope

### In Scope (MVP)

- [x] 文字输入话题 → 生成故事 (Egg + Gosling 层级)
- [x] 故事阅读器：5 级分层展示、流式渲染
- [x] 智能层级推荐
- [x] 好奇链接：每个故事末尾 2-3 个延伸话题
- [x] 收藏功能
- [x] 阅读历史记录
- [x] 基础偏好设置 (字号、语言)
- [x] BYOK API Key 配置
- [x] 中英文双语支持
- [x] Token 用量追踪
- [x] 导出 (EPUB/PDF/Markdown)
- [x] 键盘快捷键 (1-5 切换层级, S 收藏, E 导出)
- [x] 可选官方云同步 (Supabase Auth + Database)
- [ ] Goose Workspace：图书级写作空间与三栏创作界面
- [ ] Agent Writing Pipeline：多阶段 AI 写书工作流
- [ ] Story Bible / Writer Memory：长文本一致性与作者风格记忆
- [ ] Genre-aware Writing：按文体切换写作管线、节奏与语言风格
- [ ] Reader Stability Upgrade：把 Reader 升级为书籍阅读器，而不是 Markdown viewer

### Out of Scope (后续阶段)

- [ ] 语音输入 (Web Speech API)
- [ ] 链接导入 (URL → 故事)
- [ ] 每日好奇 (基于历史/时事推荐)
- [ ] 好奇日记 + 知识图谱可视化 (D3.js)
- [ ] 分享链接 (带 Open Graph 预览)
- [ ] PWA 支持 (Service Worker 离线缓存)
- [ ] Gaggle / V-Formation 深度层级生成
- [ ] 大型社交媒体式 feed / 关注 / 即时互动系统

## Acceptance Criteria

- 文字输入到开始流式展示 < 3 秒
- 层级切换响应时间 < 500ms
- API Key 不以明文存储 (Web Crypto AES-GCM)
- UI 翻译覆盖 100%
- 界面语言切换即时生效
- 故事语言设置修改后，新生成的故事使用新语言
- Workspace 可以从图书详情页“编辑图书”进入，也可以在创建图书后直接进入
- Workspace 能支持章节列表、写作画布、AI Agent 控制的三栏基础结构
- Reader 可以稳定恢复阅读进度，并以书籍阅读器标准处理章节、段落与移动端排版
- 与生成相关的设置逐步从 Settings 迁移到 Workspace，Settings 保留全局设置职责

## Non-Goals

- 不做内容审核 (内容责任由用户和 LLM 提供商承担)
- 不做自建后端服务 (Web 端仍为静态前端应用)
- 不强制用户账号系统 (本地存储仍为默认模式)
- 不做移动端原生应用 (仅 Web)
- 不把 Goose Book 做成聊天窗口、AI Playground 或 prompt completion 工具
- 不把 Goose Book 做成社交媒体；长期方向是出版平台 / 创作平台 / AI-native 书房
- 不追求标准 AI 文案风格；生成结果应更接近“人写的初稿”，而不是“AI 完整答案”

## v0.10 Product Direction Patch

### Goose Workspace + Reader Stability Upgrade

原 v0.10 内容整体顺延。本轮新的 v0.10 方向调整为：

> Goose Workspace + Reader Stability Upgrade

v0.10 的目标是把 Goose Book 从“生成后阅读”推进到“创作优先”的产品逻辑：用户创建图书后应进入写作空间，而不是先生成完整结果再做弱编辑。Reader 同时需要完成稳定性与书籍阅读体验升级，为长篇写作和出版工作流提供可靠承载。

## Goose Workspace

### Workspace 定位

Goose Workspace 是 Goose Book 的核心创作空间：

- AI-native writing workspace
- Long-form creation environment
- Agent-assisted book creation system
- Writing-first UX

Goose Workspace **不是** Chat UI，也不是 AI Playground。它更接近：

- Scrivener
- Notion
- Obsidian
- Final Draft
- Manuscript editor

Workspace 的核心体验应是“作者正在写一本书”，而不是“用户向模型提问”。AI 是协作者、编辑和结构化写作助手，不是单次回答机器。

### Workspace 入口

入口 1：图书详情页提供“编辑图书”按钮，进入 Workspace。

入口 2：创建图书后直接进入 Workspace。

新的产品逻辑是“创作优先”：创建图书即进入写作环境，用户可以先建立主题、文体、结构、章节和 Story Bible，再逐步生成或编辑正文。不再采用“生成后再编辑”的弱编辑模式作为主路径。

### Workspace UI 结构

Workspace 采用三栏结构。

左侧：

- Chapter List
- Story Structure
- Story Bible
- Character List
- World Notes

中间：

- Writing Canvas
- Reader-style editing
- Markdown + rich reading hybrid

右侧：

- AI Agent Controls
- Generation Settings
- Narrative Style
- Rewrite Tools
- Tone Controls
- Genre Controls

Workspace UI 应继承当前 Settings 页的视觉语言：温暖、圆润、清晰、可扫读，但信息密度更偏创作工具。Settings 页中与生成相关的配置应逐步迁移到 Workspace 内，避免创作参数散落在全局设置里。

## Agent Writing Pipeline

### Multi-step AI Writing Workflow

Goose Book 不应把 AI 生成功能描述为“单次 Prompt Completion”。新的写书能力应被设计为 Multi-step AI Writing Workflow。

Pipeline Stages：

1. Theme Understanding
2. Narrative Planning
3. Story Structure
4. Character Building
5. Chapter Outline
6. Draft Writing
7. Rewrite Pass
8. Humanization Pass
9. Continuity Pass

每个阶段都应有明确输入、输出和可编辑中间结果。用户可以让 AI 继续推进，也可以在任意阶段接管、修改或重写。

### Story Bible

Story Bible 用于保存长篇创作中的核心约束：

- 世界观
- 角色关系
- 叙事规则
- 时间线
- 文风约束

Story Bible 的目标是避免 AI 长文本失忆。它应成为章节生成、重写、续写和一致性检查的上游上下文来源。

### Writer Memory

Writer Memory 是长期写作上下文记忆，用于：

- 保持人物一致性
- 保持语言风格一致
- 保持章节连续性

Writer Memory 应服务于作者，而不是替代作者。它记录的是创作上下文、偏好、风格和连续性约束，不应把用户锁进不可解释的黑箱自动生成。

## Genre-aware Writing

用户创建图书时应支持选择文体，例如：

- Novel
- Memoir
- Essay
- Biography
- Travel Journal
- Philosophy Notebook
- Children’s Story
- Literary Fiction

不同文体必须使用不同写作策略，而不是统一 Prompt 模板。每种文体需要差异化定义：

- Prompt Pipeline
- Narrative Rhythm
- Paragraph Density
- Dialogue Ratio
- Language Style

Genre-aware Writing 的目标是让 Goose Book 的生成结果具备文体意识：儿童故事、哲学札记、旅行日记和文学小说不应共享同一种段落节奏、解释密度或句式结构。

## Anti-AI-Flavor Generation Strategy

Goose Book 不追求“标准 AI 文案风格”，而追求 **Authorial Voice**。

生成策略需要遵守以下约束：

- Avoid robotic transitions
- Avoid repetitive sentence patterns
- Avoid generic motivational tone
- Avoid “In conclusion”
- Avoid list-like prose
- Avoid over-explaining
- Preserve ambiguity when appropriate
- Maintain literary pacing
- Maintain emotional rhythm
- Preserve stylistic imperfections

生成结果应更接近“人写的初稿”，而不是“AI 完整答案”。允许保留适度的不完美、暧昧、停顿和风格化偏差；不要把所有文本都打磨成标准、平滑、过度解释的 AI 答案。

## Reader Stability Upgrade

Reader 应被视为“书籍阅读器”，而不是 Markdown viewer。

v0.10 Reader 升级包括：

- Better Markdown parsing
- Stable chapter parsing
- Faster rendering
- Reading progress recovery
- Better typography
- Better paragraph rhythm
- Better mobile reading spacing
- Improved dark mode readability
- Reader immersion improvements

Reader 的体验目标是沉浸阅读。它应该更接近 Kindle / Apple Books / Readwise Reader，而不是开发者工具式 Markdown 预览。

## Settings Migration Strategy

Settings 页不删除，但职责需要重新划分。

Settings 保留全局设置：

- Account
- Sync
- Language
- Appearance

逐步迁移到 Workspace：

- Narrative controls
- AI generation controls
- Story style controls
- Writing preferences

迁移原则：凡是影响“当前书籍创作”的控制项，应优先放入 Workspace；凡是影响“整个应用环境”的控制项，保留在 Settings。

## AI-native Publishing Platform

Goose Book 的长期方向不是“AI story generator”，而是 **AI-native publishing ecosystem**。

未来能力包括：

- Publishing
- Remix
- Forking
- Public Libraries
- Curated Discovery
- Author Pages
- Shared Universes
- Open Book Registry

注意：Goose Book 不应被描述成社交媒体。它是出版平台 / 创作平台 / AI-native 书房。公开发现、Remix、Forking 和 Registry 都应服务于书籍与作者，而不是服务于 feed 消费和即时互动。

## Lightweight Publishing Architecture

技术与架构方向应保持轻量：

- 免费优先
- 低运营成本
- Self-host-friendly
- BYOK-first
- Registry architecture
- Static-first distribution

未来 GooseHub 采用：

- Metadata registry
- Public bundle architecture
- GitHub/Gist publishing support
- Self-hosted publishing support

GooseHub 不应走重社区数据库架构。平台层更像公开书籍索引和发布注册表，而不是中心化社交网络后端。

## Roadmap Patch

原先路线整体顺延：

- 原 v0.10 → v0.11
- 原 v0.11 → v0.12
- 原 v0.12 → v0.13
- 原 v0.13 → v0.14

更新后的 Roadmap：

### v0.10 — Goose Workspace + Reader Stability Upgrade

- Goose Workspace
- Agent Writing Pipeline
- Story Bible
- Writer Memory
- Genre-aware Writing
- Anti-AI-Flavor Generation Strategy
- Reader Stability Upgrade
- Settings Migration Strategy

### v0.11 — Public Share Pages

- 面向公开阅读的图书分享页面
- 更好的 Open Graph / SEO / 静态分发
- 保持轻量发布，不引入重社交关系

### v0.12 — GooseHub Registry

- 公共元数据注册表
- 图书公开索引
- 作者页基础能力
- Self-host / GitHub / Gist 发布路径探索

### v0.13 — Trending & Editorial Curation

- 编辑精选
- 趋势图书
- Curated Discovery
- 以出版与书籍发现为核心，不做社交媒体 feed

### v0.14 — Remix & Open Publishing

- Remix / Forking
- Shared Universes
- Open Book Registry
- 开放出版与二次创作工作流

## PRD Patch Summary

本次 PRD 更新采用增量补丁方式：保留原有知识故事化、分层阅读、BYOK、本地优先和云同步上下文，在其上追加 AI-native Publishing Platform、Goose Workspace、Agent Writing Pipeline、Genre-aware Writing、Anti-AI-Flavor、Reader Stability 和轻量发布架构方向。

## Changed Sections

- `Background`：追加产品定位升级，明确 Goose Book 从 AI 阅读应用升级为 AI-native Publishing Platform。
- `Goals`：追加 AI-native 写书、出版空间、作者声音相关目标。
- `User Stories`：追加个人作者与 AI-assisted Writer 场景。
- `Scope`：追加 Workspace、Agent Pipeline、Story Bible、Writer Memory、Genre-aware Writing、Reader Stability。
- `Acceptance Criteria`：追加 Workspace 入口、三栏结构、Reader 稳定性和 Settings 迁移验收标准。
- `Non-Goals`：明确不做聊天窗口、AI Playground、社交媒体和标准 AI 文案工具。

## New Sections

- `Product Direction Update (Patch)`
- `v0.10 Product Direction Patch`
- `Goose Workspace`
- `Agent Writing Pipeline`
- `Genre-aware Writing`
- `Anti-AI-Flavor Generation Strategy`
- `Reader Stability Upgrade`
- `Settings Migration Strategy`
- `AI-native Publishing Platform`
- `Lightweight Publishing Architecture`
- `Roadmap Patch`
- `PRD Patch Summary`
- `Changed Sections`
- `New Sections`
- `Deprecated Directions`

## Deprecated Directions

- 将 Goose Book 主要描述为“AI 故事生成器 / AI 阅读应用”
- 将用户视为 Prompt User
- 将核心体验设计成 Chat UI 或 AI Playground
- 将生成能力设计成单次 Prompt Completion
- 将 Settings 作为生成参数和写作控制的主要承载页
- 将 Reader 视为 Markdown viewer
- 追求标准 AI 文案风格、过度平滑和过度解释的完整答案
- 将 GooseHub 设计成重社区数据库架构或社交媒体 feed
