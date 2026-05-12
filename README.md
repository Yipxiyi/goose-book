<p align="center">
  <img src="public/brand/logo.png" alt="Goose Book logo" width="132" />
</p>

<h1 align="center">Goose Book</h1>

<p align="center">
  Turn curiosity into books.
</p>

<p align="center">
  <a href="#english"><kbd>English</kbd></a>
  <a href="#zh"><kbd>中文</kbd></a>
</p>

<p align="center">
  <img src="public/brand/illustrations/reading-pose.png" alt="Goose Book reading illustration" width="720" />
</p>

<p align="center">
  <img src="public/brand/app-icon.png" alt="Goose Book app icon" width="96" />
  <img src="public/brand/favicon.png" alt="Goose Book favicon" width="96" />
</p>

---

<a id="english"></a>

## English

Goose Book is an open-source, AI-native reading and publishing web app. It turns a question, topic, or half-formed idea into a layered story, then helps the reader keep exploring from a 10-second skim to a 2-hour deep dive.

The product direction is simple: Goose Book should feel like a warm digital bookshelf and writing room, not a chat window. Users bring their own model key, keep their stories locally by default, and can optionally sync or publish when they choose.

> Open-source note: this repository is presented as an open-source project. The final license file is currently TBD and should be added before a formal public release.

### Why It Exists

Most AI tools answer questions. Goose Book tries to make curiosity readable, collectible, and revisitable. It is built around stories, shelves, reader comfort, and long-form creation rather than prompt history.

Core ideas:

- **Curiosity to story**: start with any question and get a narrative instead of a dry answer.
- **Layered depth**: move between Egg, Gosling, Goose, Gaggle, and V-Formation reading layers.
- **Author-first workspace**: use Goose Workspace to plan, draft, rewrite, and shape longer books.
- **Reader-grade output**: keep the reading surface quiet, typographic, and focused.
- **BYOK privacy**: model keys stay in the browser and are encrypted before storage.
- **Local-first storage**: stories, reading progress, token usage, and settings work without a mandatory account.

### Product Surface

| Area | Purpose |
| --- | --- |
| Home | Daily drift, recent reading, shelves, and story entry points |
| Explore | Question or topic input, depth recommendation, and story generation |
| Reader | Layer switching, chapter-style reading, bookmarks, export, sharing |
| Library | Shelves, saved stories, deterministic covers, reading progress |
| Goose Workspace | Long-form writing room with chapters, Story Bible, Writer Memory, and AI controls |
| Journey | Curiosity diary, knowledge graph, and learning path views |
| GooseHub | Public book registry for discoverable published reading bundles |
| Settings | BYOK model configuration, language, display, sync, import/export, and stats |

### Architecture

Goose Book is a browser-first Next.js application with a local-first data model and optional cloud sync.

```mermaid
flowchart TD
  User["Reader / Author"] --> App["Next.js App Router UI"]
  App --> Stores["Zustand Stores"]
  Stores --> IndexedDB["IndexedDB: stories, history, token usage"]
  Stores --> LocalStorage["LocalStorage: preferences, encrypted model config"]
  App --> StoryEngine["Story Engine"]
  StoryEngine --> LLM["LLM Providers: OpenAI / Codex / custom compatible APIs"]
  App --> Workspace["Goose Workspace Pipeline"]
  Workspace --> Publishing["Publishing + Share Bundles"]
  Stores --> Sync["Optional Supabase Sync"]
  Publishing --> GooseHub["GooseHub Registry"]
```

Main stack:

- **Framework**: Next.js 14 App Router, React 18, TypeScript strict mode
- **Styling**: Tailwind CSS with the Goose Book warm visual system
- **State**: Zustand
- **Storage**: IndexedDB through `idb`, LocalStorage, AES-GCM encrypted API config
- **Content**: Markdown rendering with `marked` and `DOMPurify`
- **AI**: BYOK LLM calls with streaming support
- **Sync**: Optional Supabase Auth and database snapshots
- **Deploy**: Cloudflare Pages / OpenNext-compatible build scripts

### Source Layout

```text
src/
  app/                  App Router pages and route handlers
  components/           UI surfaces for reader, workspace, library, sync, GooseHub
  constants/            Layers, narrative styles, runtime metadata, curated topics
  lib/
    i18n/               Chinese and English UI text
    markdown/           Chapter parsing and chunked Markdown rendering
    services/           Story engine, LLM, export, publishing, sync, workspace pipeline
    storage/            IndexedDB and LocalStorage wrappers
    stores/             Zustand stores
  types/                Story, user, publishing, and registry types
docs/
  Assets/               Canonical brand and illustration assets
  PRD.md                Product requirements
  SPEC.md               Technical specification
  DESIGN.md             Visual and interaction system
  BRAND.md              Brand system
```

### Visual Assets

Goose Book keeps its canonical visual assets inside `docs/Assets/`, with web-ready copies in `public/brand/`.

| Asset | Preview | Role |
| --- | --- | --- |
| Logo | <img src="public/brand/logo.png" alt="Logo" width="80" /> | Brand mark and README identity |
| App icon | <img src="public/brand/app-icon.png" alt="App icon" width="80" /> | PWA and product icon |
| Reading pose | <img src="public/brand/illustrations/reading-pose.png" alt="Reading pose" width="120" /> | Warm editorial illustration |
| Favicon | <img src="public/brand/favicon.png" alt="Favicon" width="64" /> | Browser icon |

Design language:

- Warm, rounded, soft, and collectible
- Sticker-like cards for browsing and shelves
- Quiet serif-forward reading surfaces
- Playful product shell, restrained reader mode
- Goose Book as a digital bookshelf, not a dashboard

### Advantages

- **Not another chat UI**: Goose Book frames AI as a writing and reading collaborator.
- **Depth without clutter**: five reading layers let users choose the amount of detail.
- **Local-first by default**: users can read, store, and manage stories without forced accounts.
- **Privacy-conscious BYOK**: API keys are encrypted locally and are not included in cloud snapshots.
- **Publishing path included**: public share bundles and GooseHub turn private stories into discoverable books.
- **Bilingual product system**: Chinese and English UI are first-class, while story language can be configured separately.
- **Open architecture**: stores, services, and UI surfaces are separated so the project is easier to extend.

### Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

For production checks:

```bash
npm run lint
npx tsc --noEmit
npm run build
npm run test
npm run cf:pages:bundle
```

### Configuration

Goose Book is BYOK. Add a model provider in Settings after launching the app.

Supported patterns:

- OpenAI-compatible chat completions APIs
- Codex-compatible model endpoints
- Custom compatible endpoints
- Optional Supabase-backed cloud sync

The default product model is local-first. Cloud sync and publishing are user-initiated surfaces, not mandatory infrastructure.

### Contributing

Contributions should follow the project documents before code changes:

- `AGENTS.md`
- `docs/PRD.md`
- `docs/SPEC.md`
- `docs/CODE_STYLE.md`
- `docs/ARCHITECTURE.md`
- `docs/DESIGN.md`
- `docs/BRAND.md`

Keep changes small, readable, and aligned with the existing product direction. Do not introduce new dependencies or parallel asset systems without a clear reason.

---

<a id="zh"></a>

## 中文

Goose Book（故思书）是一个开源的 AI-native 阅读与出版 Web 应用。它把一个问题、话题或还没成形的想法，转化成可阅读、可收藏、可继续探索的分层故事。

它的方向不是“聊天窗口”，而是一个温暖的数字书架和写作房间。用户自带模型 API Key，故事默认保存在本地，也可以在需要时选择同步、分享或发布。

> 开源说明：本仓库按开源项目介绍与组织。正式公开发布前仍需补充明确的 `LICENSE` 文件，目前许可证为 TBD。

### 项目目标

多数 AI 工具在回答问题。Goose Book 更关心一件事：把好奇心变成可以读、可以收藏、可以回来的故事。

核心能力：

- **从好奇到故事**：输入任何问题，得到叙事化内容，而不是干巴巴的答案。
- **五级阅读深度**：在 Egg、Gosling、Goose、Gaggle、V-Formation 之间切换。
- **作者优先的工作区**：在 Goose Workspace 中规划、起草、重写和完善长篇图书。
- **阅读器级体验**：Reader 保持安静、克制、重视排版与沉浸感。
- **BYOK 隐私模式**：模型 Key 留在浏览器，并加密存储。
- **本地优先**：故事、阅读进度、Token 用量和偏好设置默认保存在本地。

### 产品模块

| 模块 | 作用 |
| --- | --- |
| Home | 每日漂流、最近阅读、书架与故事入口 |
| Explore | 输入问题或话题，推荐深度并生成故事 |
| Reader | 层级切换、章节式阅读、书签、导出、分享 |
| Library | 书架、已保存故事、封面、阅读进度 |
| Goose Workspace | 长篇写作空间，包含章节、Story Bible、Writer Memory 和 AI 控制 |
| Journey | 好奇日记、知识图谱、学习路径 |
| GooseHub | 公开图书注册表，用于发现已发布阅读包 |
| Settings | 模型配置、语言、显示、同步、导入导出和统计 |

### 项目架构

Goose Book 是一个浏览器优先的 Next.js 应用，采用本地优先数据模型，并支持可选云同步。

```mermaid
flowchart TD
  User["读者 / 作者"] --> App["Next.js App Router UI"]
  App --> Stores["Zustand Stores"]
  Stores --> IndexedDB["IndexedDB：故事、历史、Token 用量"]
  Stores --> LocalStorage["LocalStorage：偏好、加密模型配置"]
  App --> StoryEngine["Story Engine"]
  StoryEngine --> LLM["LLM Providers：OpenAI / Codex / 自定义兼容 API"]
  App --> Workspace["Goose Workspace Pipeline"]
  Workspace --> Publishing["发布与分享包"]
  Stores --> Sync["可选 Supabase 同步"]
  Publishing --> GooseHub["GooseHub 公开书集"]
```

主要技术栈：

- **框架**：Next.js 14 App Router、React 18、TypeScript strict mode
- **样式**：Tailwind CSS 与 Goose Book 暖色视觉系统
- **状态管理**：Zustand
- **存储**：IndexedDB、LocalStorage、AES-GCM 加密 API 配置
- **内容渲染**：`marked` + `DOMPurify`
- **AI 调用**：BYOK LLM，支持流式生成
- **同步**：可选 Supabase Auth + Database 快照
- **部署**：Cloudflare Pages / OpenNext 兼容构建脚本

### 目录结构

```text
src/
  app/                  App Router 页面与接口
  components/           Reader、Workspace、Library、Sync、GooseHub 等 UI
  constants/            阅读层级、叙事风格、运行时信息、精选话题
  lib/
    i18n/               中英文 UI 文案
    markdown/           章节解析与分块 Markdown 渲染
    services/           故事引擎、LLM、导出、发布、同步、写作 Pipeline
    storage/            IndexedDB 与 LocalStorage 封装
    stores/             Zustand stores
  types/                Story、User、Publishing、Registry 类型
docs/
  Assets/               品牌与插画资产的规范目录
  PRD.md                产品需求
  SPEC.md               技术规格
  DESIGN.md             视觉与交互系统
  BRAND.md              品牌系统
```

### 视觉资产

Goose Book 的规范资产位于 `docs/Assets/`，Web 可直接引用版本位于 `public/brand/`。

| 资产 | 预览 | 用途 |
| --- | --- | --- |
| Logo | <img src="public/brand/logo.png" alt="Logo" width="80" /> | 品牌识别与 README 入口 |
| App icon | <img src="public/brand/app-icon.png" alt="App icon" width="80" /> | PWA 与产品图标 |
| Reading pose | <img src="public/brand/illustrations/reading-pose.png" alt="Reading pose" width="120" /> | 温暖的阅读插画 |
| Favicon | <img src="public/brand/favicon.png" alt="Favicon" width="64" /> | 浏览器图标 |

视觉方向：

- 温暖、圆润、柔软、有收藏感
- 浏览和书架区域使用贴纸感卡片
- Reader 使用更安静的 serif 阅读体验
- 产品外壳可以轻松有趣，阅读区必须克制
- Goose Book 是数字书架，不是后台仪表盘

### 项目优势

- **不是又一个 Chat UI**：AI 被放在阅读和写作流程里，而不是聊天框里。
- **深度可控**：五级阅读层让用户自己决定要读多深。
- **本地优先**：不强制账号，也能保存和管理故事。
- **隐私友好的 BYOK**：API Key 本地加密，云同步快照不包含 Key。
- **带发布路径**：分享包和 GooseHub 让私人故事可以变成可发现的图书。
- **双语系统完整**：UI 支持中英文，故事语言也可以独立设置。
- **架构清晰**：store、service、UI 分层明确，后续扩展成本低。

### 快速开始

```bash
npm install
npm run dev
```

打开 `http://localhost:3000`。

生产前检查：

```bash
npm run lint
npx tsc --noEmit
npm run build
npm run test
npm run cf:pages:bundle
```

### 配置方式

Goose Book 使用 BYOK 模式。启动应用后，在 Settings 中添加模型服务配置。

支持方向：

- OpenAI 兼容 Chat Completions API
- Codex 兼容模型端点
- 自定义兼容端点
- 可选 Supabase 云同步

默认产品模型是本地优先。云同步和发布都是用户主动选择的功能，不是强制基础设施。

### 参与贡献

修改代码前请先阅读项目文档：

- `AGENTS.md`
- `docs/PRD.md`
- `docs/SPEC.md`
- `docs/CODE_STYLE.md`
- `docs/ARCHITECTURE.md`
- `docs/DESIGN.md`
- `docs/BRAND.md`

贡献应保持小而清晰，遵守现有产品方向。不要无理由引入新依赖，也不要在 `docs/Assets/` 之外创建平行资产系统。
