# Goose Book v0.8.0 Spec — Library, Reader & Cloud Sync Upgrade

> Version: `0.8.0`  
> Scope: Story persistence, book-cover style library, reader upgrade, streaming Markdown rendering, hosted Supabase cloud sync, settings re-organization  
> Status: Draft  
> Priority: High  

---

## 1. 背景

当前 Goose Book 已进入 `0.7.0`，项目已具备：

- Next.js 14 + React 18 前端；
- IndexedDB / localStorage / memory fallback 本地存储；
- 多 API Profile；
- Token 使用记录；
- Supabase 云同步雏形；
- 故事生成、阅读器、收藏、历史、导出、Gaggle / V-Formation 深度模式。

但当前版本仍存在几类核心问题：

1. 故事生成后没有稳定持久化，刷新后故事、阅读历史、收藏可能丢失；
2. 阅读器仍是单页文章体验，缺少章节、目录、书签和精细阅读设置；
3. 生成页布局过于单一，不利于多 Section / 多故事结构；
4. Markdown 渲染在流式输出结束后才集中处理，导致结束后卡顿；
5. Supabase 仍偏向用户自行配置，不适合作为正式产品体验；
6. 设置页内容过多，需要 Tab 化；
7. Token 用量统计仍不可靠。

v0.8.0 的目标是把 Goose Book 从“能生成故事”升级为“像一本本小书一样生成、保存、阅读、同步”。

---

## 2. 版本目标

### 2.1 产品目标

- 每个生成故事都以“书”的形式呈现：有封面、有标题、有章节、有阅读进度。
- 生成页支持 Section 切换，左侧管理生成结果，右侧生成或阅读。
- 阅读器升级为章节化阅读体验。
- 所有故事、收藏、历史、阅读进度、书签、设置均可稳定保存。
- 云同步由 Goose Book 官方服务承接，用户不再自行配置 Supabase。
- 设置页通过 Tab 降低信息密度。

### 2.2 技术目标

- 修复当前持久化链路，避免内存态数据与 IndexedDB 数据不一致。
- 流式 Markdown 边输出边渲染，避免生成结束后集中渲染卡顿。
- 引入 story cover 的 deterministic generator，不额外消耗 LLM Token。
- 拆分 Reader / Settings / Explore 中的复杂状态逻辑。
- 建立正式云同步数据模型。

---

## 3. 当前代码观察

### 3.1 项目版本与技术栈

`package.json` 当前版本为 `0.7.0`，使用 Next.js、React、Zustand、idb、marked、DOMPurify、Supabase SDK 等依赖。

### 3.2 故事生成页现状

`src/app/explore/page.tsx` 当前是单栏生成体验：输入 topic、可导入 URL、评估复杂度、选择 Layer、调用 `StoryEngine.generateStory`，并通过 `appendGeneratingContent` 展示纯文本 streaming preview。生成完成后调用 `addStory`、`recordVisit` 并跳转 reader。

### 3.3 阅读器现状

`src/app/reader/page.tsx` 当前已支持：

- Layer 切换；
- 收藏；
- 分享；
- 导出；
- Token 展示；
- 反馈；
- Gaggle / V-Formation 深度模式；
- `marked + DOMPurify` 渲染 Markdown。

但阅读进度目前主要基于滚动比例，尚未具备章节级目录、书签、阅读排版设置等能力。

### 3.4 存储现状

`storyStore.ts` 已通过 `saveStory`、`saveHistory`、`getAllStories`、`getHistory` 等接口读写故事与阅读历史。

`indexeddb.ts` 目前定义了 `stories`、`history`、`tokenUsage`、`journal`、`dailyCuriosities`、`topicSubmissions`、`knowledgeGraphs`、`learningPaths` 等 object store，`DB_VERSION = 4`。

### 3.5 Supabase 同步现状

`supabaseSync.ts` 当前通过 `SyncProviderConfig` 创建 Supabase client，包含 `projectUrl`、`publishableKey`、`tableName`。这说明现阶段仍是“用户配置自己的 Supabase 项目”的模式，需要改为官方托管模式。

### 3.6 设置页现状

`src/app/settings/page.tsx` 已包含 API Profile、版本信息、Token 用量、备份恢复、同步配置、PWA、叙事风格、历史、收藏、导出等大量内容。需要 Tab 化重组。

---

## 4. 功能范围总览

| ID | 功能 | 优先级 | 类型 |
|---|---|---:|---|
| F-0801 | 故事封面生成与书籍化展示 | P0 | New |
| F-0802 | 故事持久化与数据一致性修复 | P0 | Fix |
| F-0803 | 流式 Markdown 边输出边渲染 | P0 | Perf |
| F-0804 | 生成故事页双栏改版 | P0 | UX |
| F-0805 | 阅读器章节 / 目录 / 进度 / 书签升级 | P0 | New |
| F-0806 | Token 用量统计修复 | P0 | Fix |
| F-0807 | 官方 Supabase 云同步与 Apple / Google 登录 | P1 | New |
| F-0808 | 设置页 Tab 化 | P1 | UX |
| F-0809 | 阅读字体 / 行距 / 字距设置 | P1 | New |
| F-0810 | 生成按钮旁 Layer 会话切换 | P1 | UX |
| F-0811 | 自定义风格导入与新建 Profile 行为区分 | P2 | Fix |
| F-0812 | 设置弹框 viewport 居中修复 | P2 | Fix |

---

## 5. 详细规格

## F-0801 — 故事封面生成与书籍化展示

### 目标

每个生成故事都拥有一个类似书籍封面的视觉封面，用于首页、历史、收藏、阅读器顶部和导出封面。

### 核心要求

- 每个 Story 新增 `cover` 字段。
- 封面不调用 LLM，不消耗 Token。
- 同一个 storyId 每次生成结果稳定一致。
- 不同故事应具有明显视觉差异。
- 封面下方显示书名。

### 推荐方案：Deterministic Procedural Cover

使用 `story.id + title + tags + narrativeStyle` 作为 seed，生成确定性封面。

封面元素：

- 背景渐变：从预设色板中按 seed 选择；
- 几何图形：圆、波浪、网格、斜线、星点、抽象羽毛；
- 中央图形：鹅、蛋、书脊、月亮、云、轨道等 SVG Symbol；
- 标题排版：封面内部可显示短标题；
- 版本化：`cover.algorithmVersion = 1`。

### 数据结构

```ts
interface StoryCover {
  algorithm: "procedural-v1";
  seed: string;
  palette: string[];
  pattern: "waves" | "grid" | "orb" | "feather" | "stars" | "rings";
  icon: "goose" | "egg" | "book" | "moon" | "cloud" | "compass";
  titleLayout: "center" | "bottom" | "spine";
  createdAt: string;
}
```

`Story` 新增：

```ts
cover?: StoryCover;
```

### 实现建议

新增：

- `src/lib/services/coverGenerator.ts`
- `src/components/story/StoryCover.tsx`
- `src/components/story/StoryBookCard.tsx`

封面可用 CSS + SVG 实现，不需要生成真实图片。导出 EPUB/PDF 时，可将封面转为 SVG / HTML cover。

### Acceptance Criteria

- 新生成故事自动拥有封面。
- 旧故事首次加载时自动补齐封面。
- 刷新页面后封面保持一致。
- 首页最近故事、收藏、历史均使用书籍卡片展示。
- 不产生任何 LLM 请求。

---

## F-0802 — 故事持久化与数据一致性修复

### 目标

修复“生成出来的故事刷新后消失，但设置页总故事数仍显示”的问题。

### 问题判断

当前 storyStore 已调用 `saveStory`，但问题可能来自：

- IndexedDB 写入失败但 UI 状态已更新；
- `saveStory` 成功但 `loadStories` 读取失败；
- 数据 schema 变更后旧对象不兼容；
- `memory` fallback 被误用；
- `switchLayer` 仅更新 Zustand state，没有持久化；
- 收藏、历史、阅读进度局部状态没有完整同步到 story 对象。

### 核心要求

- `addStory` 必须在持久化成功后再更新 UI。
- `switchLayer` 必须持久化 `currentLayer`。
- `toggleFavorite` 后必须同步刷新 favorites。
- 阅读历史、收藏、故事总数必须来自同一数据源。
- Settings 中故事数必须从 `getAllStories()` 结果计算，而不是独立计数缓存。

### 数据修复

新增 `repairStorageIntegrity()`：

- 扫描 `stories`、`history`、`journal`、`favorites`；
- 删除指向不存在 storyId 的 history / journal；
- 从 stories 重建 favorites；
- 给缺失字段补默认值；
- 给旧 story 补 `cover`、`chapters`、`bookmarks`、`readerSettings`。

### Acceptance Criteria

- 生成故事后刷新页面，故事仍存在。
- 阅读历史刷新后仍存在。
- 收藏刷新后仍存在。
- Settings 总故事数与首页 / 历史列表一致。
- IndexedDB 不可用时，UI 明确提示当前为 fallback storage。

---

## F-0803 — 流式 Markdown 边输出边渲染

### 目标

生成时不要先显示纯文本、结束后再集中渲染 Markdown；应边输出边解析，降低结束卡顿。

### 当前问题

Explore 页面当前 streaming preview 直接展示 `generatingContent` 纯文本。Reader 页面则在 `renderMarkdown()` 中对完整内容进行 `marked + DOMPurify`。

### 核心要求

- 新增 `StreamingMarkdownRenderer`。
- 每 100–200ms 批量刷新一次，而不是每 token 触发完整 Markdown parse。
- 支持不完整 Markdown 的容错渲染。
- 输出结束后只做一次轻量 final sanitize，不得长时间卡顿。

### 推荐实现

新增：

- `src/components/reader/StreamingMarkdownRenderer.tsx`
- `src/lib/markdown/chunkedMarkdown.ts`

策略：

1. streaming text append 到 buffer；
2. 按段落或标题边界切 chunk；
3. 已完成 chunk 渲染后缓存 HTML；
4. 当前未完成 chunk 使用 plain fallback 或 partial markdown；
5. requestAnimationFrame / throttle 控制刷新频率。

### Acceptance Criteria

- 长文本生成结束后无明显卡顿。
- 生成过程中标题、列表、加粗等 Markdown 基本可见。
- 不破坏 DOMPurify 安全策略。
- Reader 中追加生成 Layer / Gaggle chapter 时同样生效。

---

## F-0804 — 生成故事页双栏改版

### 目标

Explore 页面改为左侧 Section 列表 + 右侧内容区。

### 布局

桌面端：

```text
┌──────────────────────────────────────────────┐
│ Header                                       │
├───────────────┬──────────────────────────────┤
│ Section List  │ Selected Story / Generate Box │
│               │                              │
└───────────────┴──────────────────────────────┘
```

移动端：

- Section 列表折叠为顶部横向 Tabs 或 Drawer。

### Section 类型

- New Story：生成框；
- Generating：当前生成中的故事；
- Draft / Preview：导入链接后的预览；
- Recent Stories：最近生成；
- Daily Curiosity：每日好奇；
- Follow-up：从 curiosity link 进入的分支故事。

### 交互规则

- 左侧选中已有故事：右侧展示故事阅读 preview。
- 左侧未选中或选中 New Story：右侧展示生成框。
- 正在生成时，在左侧新增临时 Section。
- 生成完成后临时 Section 转成 Story Section。

### Acceptance Criteria

- 生成页可以同时保留多个生成上下文。
- 用户不必离开 Explore 页也能查看刚生成的故事。
- 原本输入框、URL 导入、复杂度评估能力保留。

---

## F-0805 — 阅读器章节 / 目录 / 进度 / 书签升级

### 目标

把 Reader 从“文章页”升级为“书籍阅读器”。

### 新增数据结构

```ts
interface StoryChapter {
  id: string;
  title: string;
  order: number;
  layerLevel: number;
  anchor: string;
  content?: string;
  summary?: string;
  estimatedReadTime?: number;
}

interface StoryBookmark {
  id: string;
  storyId: string;
  chapterId?: string;
  layerLevel: number;
  anchor?: string;
  note?: string;
  createdAt: string;
}

interface StoryReadingProgress {
  storyId: string;
  layerLevel: number;
  chapterId?: string;
  progress: number;
  scrollTop?: number;
  updatedAt: string;
}
```

`Story` 新增：

```ts
chapters?: StoryChapter[];
bookmarks?: StoryBookmark[];
readingProgressByLayer?: Record<string, StoryReadingProgress>;
```

### 章节生成逻辑

优先从 Markdown 自动解析：

- `#` 标题作为书名；
- `##` 作为章节；
- `###` 作为小节；
- 如果没有明显标题，则按内容长度自动切分章节。

### 阅读器 UI

- 左侧目录 TOC；
- 中间正文；
- 右侧或顶部阅读工具栏：字体、行距、字距、书签；
- 当前章节高亮；
- 章节进度条；
- 继续阅读按钮。

### 书签

- 用户可在当前章节添加书签；
- 可选备注；
- 书签在故事详情和 Reader 中可查看；
- 书签随云同步保存。

### 阅读进度

- 按 storyId + layerLevel + chapterId 记录；
- 切换 Layer 后恢复对应 Layer 的阅读位置；
- 刷新页面后恢复上次阅读章节与滚动位置。

### Acceptance Criteria

- Reader 有目录。
- 支持章节跳转。
- 刷新后恢复阅读位置。
- 支持添加 / 删除书签。
- 章节、书签、阅读进度可持久化。

---

## F-0806 — Token 用量统计修复

### 目标

修复设置页 Token 用量不显示或统计不准确的问题。

### 可能原因

- 部分生成流程没有返回 `story.tokenUsage`；
- 只有 `story.tokenUsage` 有值时才保存 usage；
- `createTokenUsageRecord` 估算逻辑与实际返回不一致；
- Token 统计写入 IndexedDB 成功，但 Settings 没有实时 reload；
- 深度模式、Layer 补充生成、导入评估未统一记录。

### 核心要求

- 所有 LLM 请求统一经过 `LLMUsageTracker`。
- 即使 provider 没返回 usage，也要基于输入 / 输出文本估算。
- 记录 mode：`story`、`layer`、`deep-outline`、`deep-chapter`、`deep-branch`、`complexity-assessment`、`import-summary`。
- Settings 中 Token summary 从 `getAllTokenUsage()` 实时读取。
- Token records 支持按日 / 周 / 月 / 模型 / provider 汇总。

### Acceptance Criteria

- 每次故事生成后 Settings Token 用量立即增加。
- Layer 追加生成后 Token 用量增加。
- Gaggle / V-Formation 生成后 Token 用量增加。
- 没有 usage metadata 时仍有 estimated record。

---

## F-0807 — 官方 Supabase 云同步与 Apple / Google 登录

### 目标

将当前“用户自行配置 Supabase”的模式，改为 Goose Book 官方托管同步服务。

### 核心变化

移除用户侧配置：

- projectUrl；
- publishableKey；
- tableName。

改为环境变量：

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

服务端可选：

```env
SUPABASE_SERVICE_ROLE_KEY=
```

### 登录方式

- Apple 登录；
- Google 登录；
- 保留 Email Magic Link 作为 fallback。

### 同步对象

- stories；
- history；
- favorites；
- readingProgress；
- bookmarks；
- preferences；
- narrativeStylePresets；
- dailyCuriosities；
- journal；
- knowledgeGraphs；
- learningPaths；
- tokenUsage summary metadata。

### 不同步对象

- 用户自定义 API Key 明文；
- 本地 API Profile 的敏感字段。

### Supabase 表建议

```sql
profiles
- id uuid primary key references auth.users(id)
- email text
- display_name text
- avatar_url text
- created_at timestamptz
- updated_at timestamptz

user_snapshots
- user_id uuid primary key references auth.users(id)
- snapshot jsonb not null
- snapshot_version int not null default 1
- updated_at timestamptz not null

sync_events
- id uuid primary key
- user_id uuid references auth.users(id)
- event_type text
- created_at timestamptz
```

### RLS

- 用户只能读写自己的 `profiles` 与 `user_snapshots`。
- `sync_events` 只允许 insert 自己的记录。

### 冲突策略

- Story：以 `updatedAt` / `lastReadAt` 新者优先；
- Bookmark：按 id merge；
- ReadingProgress：新者优先；
- Preferences：新者优先；
- TokenUsage：按 id + createdAt 去重合并。

### Acceptance Criteria

- 用户可用 Google 登录。
- 用户可用 Apple 登录。
- 登录后自动同步本地数据。
- 新设备登录后可拉取故事、历史、收藏、设置。
- Settings 不再要求用户填写 Supabase URL / Key。

---

## F-0808 — 设置页 Tab 化

### 目标

降低 Settings 页面信息密度。

### Tab 结构

1. General
   - UI 语言；
   - 故事语言偏好；
   - 主题；
   - 默认阅读深度；
   - 阅读字体 / 行距 / 字距。

2. API
   - API Profiles；
   - 当前 API 状态；
   - 测试连接；
   - Token 统计。

3. Reading
   - 阅读历史；
   - 收藏；
   - 书签；
   - 阅读进度管理。

4. Narrative Styles
   - 默认叙事风格；
   - 自定义风格；
   - 导入 / 分享。

5. Sync & Backup
   - 登录状态；
   - 云同步；
   - 本地备份 / 恢复。

6. About
   - 当前版本；
   - 环境；
   - Storage Mode；
   - API 配置情况。

### Acceptance Criteria

- Settings 首屏不再出现过长滚动。
- Tab 切换保持 URL hash 或 query。
- 刷新后保留当前 Tab。

---

## F-0809 — 阅读字体 / 行距 / 字距设置

### 目标

允许用户自定义阅读器字体，但系统界面字体保持锁定。

### 设置项

- Reading Font：
  - System Serif；
  - System Sans；
  - Noto Serif SC；
  - LXGW WenKai；
  - Custom CSS Font Family。
- Line Height：1.4 / 1.6 / 1.8 / 2.0。
- Letter Spacing：normal / 0.02em / 0.04em / 0.06em。

### 作用范围

只作用于：

- Reader 正文；
- Explore 中的 Story Preview；
- 导出预览。

不作用于：

- Nav Bar；
- Settings；
- 按钮；
- 表单；
- 系统 UI。

### Acceptance Criteria

- 用户修改字体后 Reader 正文立即生效。
- 刷新后设置保留。
- 系统界面字体不变。

---

## F-0810 — 生成按钮旁 Layer 会话切换

### 目标

在生成按钮旁增加阅读层级切换按钮。

### 行为

- 默认值来自 Settings 的 `preferredDepth`。
- 用户在 Explore 当前会话修改后，仅影响当前生成会话。
- 不自动覆盖 Settings 偏好。
- 提供“一键设为默认”入口。

### UI

```text
[Generate Story] [Layer: Goose ▾]
```

Dropdown 展示：

- Egg；
- Gosling；
- Goose；
- Gaggle；
- V-Formation。

### Acceptance Criteria

- 新建生成页默认读取设置页偏好。
- 当前会话可临时修改。
- 生成参数使用当前会话 Layer。

---

## F-0811 — 自定义风格导入与新建 Profile 行为区分

### 目标

修复“导入自定义 JSON”和“创建新 Profile”看起来功能一样的问题。

### 行为区分

#### 创建新 Profile

- 打开空白表单；
- source = `custom`；
- 用户从零填写。

#### 导入 JSON

- 粘贴 JSON 后先进入 Preview；
- Preview 展示 name、description、promptInstruction 摘要、examples 数量；
- 用户点击“确认导入”后直接保存为 imported style；
- 可选“导入后编辑”。

### Acceptance Criteria

- 两个按钮文案、流程、结果明确不同。
- 导入 JSON 不再强制打开与新建完全相同的空表单。
- 非法 JSON 有明确错误提示。

---

## F-0812 — 设置弹框 viewport 居中修复

### 目标

修复设置页弹框位于整个页面中间，而不是当前视口中间的问题。

### 技术要求

- Modal 使用 `position: fixed`。
- overlay 使用 `inset: 0`。
- content 使用 viewport flex center。
- 禁止依赖页面滚动容器计算居中。
- 打开 Modal 后锁定 body scroll。

### Acceptance Criteria

- 在 Settings 任意滚动位置打开弹框，弹框都出现在当前屏幕中央。
- 移动端可正常滚动弹框内部内容。

---

## 6. 数据迁移

### DB_VERSION

IndexedDB 从 `4` 升级到 `5`。

### 新增 stores

- `bookmarks`
- `readingProgress`

### Story migration

为旧 Story 补齐：

```ts
cover: generateStoryCover(story)
chapters: parseChaptersFromMarkdown(story.layers)
bookmarks: []
readingProgressByLayer: {}
updatedAt: story.lastReadAt ?? story.createdAt
```

### TokenUsage migration

- 给缺失 `mode` 的记录补 `story`。
- 给缺失 `estimated` 的记录补 `true`。
- 去重重复 token records。

---

## 7. 推荐实现顺序

### Phase 1 — P0 数据与性能修复

1. F-0802 故事持久化与一致性修复；
2. F-0806 Token 用量统计修复；
3. F-0803 流式 Markdown 渲染。

### Phase 2 — 书籍化体验

4. F-0801 故事封面；
5. F-0804 生成页双栏；
6. F-0805 Reader 章节 / 目录 / 书签。

### Phase 3 — 设置与同步

7. F-0808 设置页 Tab 化；
8. F-0809 阅读字体 / 行距 / 字距；
9. F-0810 Layer 会话切换；
10. F-0811 自定义风格导入区分；
11. F-0812 Modal 居中修复；
12. F-0807 官方 Supabase 云同步。

---

## 8. 非目标

v0.8.0 不包含：

- AI 图像生成封面；
- 付费订阅；
- 多人协作阅读；
- 公开故事市场；
- 原生移动 App。

---

## 9. 风险与注意事项

### 9.1 云同步风险

官方 Supabase 服务涉及账号体系、RLS、安全策略和数据迁移，建议在 v0.8.0 中先实现基础登录与 snapshot 同步，不做复杂增量同步。

### 9.2 Markdown streaming 风险

不完整 Markdown 可能导致渲染异常，应保留纯文本 fallback。

### 9.3 封面生成风险

Procedural cover 不应过度复杂，优先保证稳定、轻量、好看。

### 9.4 数据迁移风险

Story schema 扩展后必须确保旧数据可读，不得因字段缺失导致 Reader 崩溃。

---

## 10. 验收清单

- [ ] 新生成故事有稳定封面。
- [ ] 刷新后故事不会丢失。
- [ ] 刷新后历史不会丢失。
- [ ] 刷新后收藏不会丢失。
- [ ] Token 用量在 Settings 正确显示。
- [ ] Markdown 生成中可边输出边渲染。
- [ ] 生成结束后无明显长时间卡顿。
- [ ] Explore 页面完成双栏改版。
- [ ] Reader 有目录和章节跳转。
- [ ] Reader 可保存阅读进度。
- [ ] Reader 可添加 / 删除书签。
- [ ] Reader 支持自定义字体、行距、字距。
- [ ] Settings 使用 Tabs。
- [ ] 设置弹框始终 viewport 居中。
- [ ] 自定义风格导入与新建流程明确区分。
- [ ] Supabase 不再要求用户填写 URL / Key。
- [ ] 支持 Google 登录。
- [ ] 支持 Apple 登录。
- [ ] 登录后可同步故事、历史、收藏、设置。

---

## 11. 建议新增文件

```text
src/components/story/StoryBookCard.tsx
src/components/story/StoryCover.tsx
src/components/reader/ReaderLayout.tsx
src/components/reader/ReaderToc.tsx
src/components/reader/ReaderToolbar.tsx
src/components/reader/BookmarkPanel.tsx
src/components/reader/StreamingMarkdownRenderer.tsx
src/components/settings/SettingsTabs.tsx
src/lib/services/coverGenerator.ts
src/lib/services/storageRepair.ts
src/lib/services/usageTracker.ts
src/lib/markdown/chapterParser.ts
src/lib/markdown/chunkedMarkdown.ts
src/lib/supabase/client.ts
src/lib/supabase/sync.ts
```

---

## 12. 建议修改文件

```text
src/types/story.ts
src/types/user.ts
src/lib/storage/indexeddb.ts
src/lib/stores/storyStore.ts
src/lib/stores/preferencesStore.ts
src/app/explore/page.tsx
src/app/reader/page.tsx
src/app/settings/page.tsx
src/lib/services/supabaseSync.ts
```

---

## 13. Open Questions

1. 官方 Supabase 是否已经有确定项目？如果没有，v0.8.0 可先保留环境变量占位。
2. Apple 登录是否优先于 Google 登录？建议两者同时放入 Auth UI。
3. 封面是否需要导出为真实图片？建议 v0.8.0 先使用 SVG / CSS 封面。
4. Reader 章节是否由 AI 生成，还是 Markdown 自动解析？建议 v0.8.0 先自动解析，避免额外 Token。
5. 自定义字体是否允许用户输入任意 CSS font-family？建议允许，但只作用于阅读正文。

---

## 14. 总结

v0.8.0 应优先解决“数据不能丢”和“阅读体验不够像书”两个核心问题。封面、章节、目录、书签、阅读进度和云同步共同构成 Goose Book 的下一阶段产品质感。

建议实现顺序是：

1. 先修持久化和 Token；
2. 再做流式 Markdown 性能；
3. 然后做封面和 Reader；
4. 最后做官方云同步和设置页重组。
