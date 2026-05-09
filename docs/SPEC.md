# SPEC — Goose Book

## Technical Overview

| 项目 | 选型 |
|------|------|
| 框架 | Next.js 14 (App Router) |
| 语言 | TypeScript (strict mode) |
| 样式 | Tailwind CSS 3.4 |
| 状态管理 | Zustand 4.5 |
| 本地存储 | IndexedDB (idb) + LocalStorage |
| Markdown | marked + DOMPurify |
| ID 生成 | uuid v4 |
| 加密 | Web Crypto API (AES-GCM) |

## Data Model

### Story

```typescript
interface Story {
  id: string;                    // UUID
  createdAt: string;             // ISO 日期
  topic: string;                 // 用户原始输入
  title: string;                 // 故事标题
  subtitle?: string;
  language: Language;             // "zh" | "en"
  layers: StoryLayer[];          // 分层内容 (按需生成)
  currentLayer: number;          // 当前展示层级 (1-5)
  narrativeStyle: NarrativeStyle;
  estimatedReadTime: number;     // 预估阅读时间(秒)
  tags: string[];
  curiosityLinks: CuriosityLink[];
  isFavorited: boolean;
  readProgress: number;          // 0-1
  lastReadAt?: string;
  sourceReferences: string[];
  suggestedLayer: number;        // 系统推荐层级
  tokenUsage?: TokenUsage;
}
```

### StoryLayer

```typescript
interface StoryLayer {
  id: string;
  level: number;                 // 1-5
  codeName: LayerCode;           // "Egg"|"Gosling"|"Goose"|"Gaggle"|"V-Formation"
  title: string;
  content: string;               // Markdown 格式
  readTime: number;              // 本层阅读时间(秒)
  keyTakeaway?: string;
}
```

### CuriosityLink

```typescript
interface CuriosityLink {
  id: string;
  fromStoryId: string;
  toTopic: string;
  linkText: string;
  relationType: string;
  toStoryId?: string;            // 已生成时指向目标故事
}
```

### UserPreferences (LocalStorage)

```typescript
interface UserPreferences {
  id: string;
  uiLanguage: Language;          // "zh" | "en"
  storyLanguage: Language;       // 独立于 UI 语言
  preferredDepth: number;        // 1-5
  favoriteTopics: string[];
  avoidedTopics: string[];
  narrativeStylePreference?: NarrativeStyle;
  fontSize: number;              // 12-24
  totalStoriesRead: number;
  totalTimeSpent: number;        // 秒
}
```

### LLMConfig (LocalStorage, AES-GCM 加密)

```typescript
interface LLMConfig {
  provider: "openai" | "claude" | "custom";
  apiKey: string;
  endpoint: string;
  model: string;
  maxTokens: number;
}
```

### TokenUsageEntry (IndexedDB)

```typescript
interface TokenUsageEntry {
  id?: number;                   // 自增主键
  storyId: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  model: string;
  estimatedCost: number;
  timestamp: string;
}
```

## View Structure

```
/               → HomePage (每日好奇 + 最近阅读 + 我的故事)
/explore        → ExplorePage (输入框 + 层级推荐 + 灵感卡片 + 流式预览)
/reader?id=xxx  → ReaderPage (层级标签 + 内容渲染 + 好奇链接 + 导出)
/settings       → SettingsPage (API配置 + 语言 + 显示 + Token统计 + 历史)
```

## State Management

### preferencesStore (Zustand)

- `preferences: UserPreferences` — 用户偏好
- `llmConfig: LLMConfig | null` — LLM 配置
- `isLoaded: boolean` — 是否已从 localStorage 加载
- Actions: `setUILanguage`, `setStoryLanguage`, `setFontSize`, `setNarrativeStylePreference`, `saveLLMConfigAction`, `incrementStoriesRead`, `addTimeSpent`

### storyStore (Zustand)

- `currentStory: Story | null` — 当前阅读的故事
- `stories: Story[]` — 所有故事
- `favorites: Story[]` — 收藏的故事
- `history: HistoryEntry[]` — 阅读历史
- `isGenerating: boolean` — 是否正在生成
- `generatingContent: string` — 流式生成的当前内容
- Actions: `addStory`, `updateStory`, `toggleFavorite`, `switchLayer`, `addLayerToStory`, `recordVisit`

## Services / Managers

### LLMService (`src/lib/services/llm.ts`)

- 支持 OpenAI 和 Claude 两种 API 格式
- `generate()`: 非流式调用
- `stream()`: 流式调用，通过 `StreamCallbacks` 返回 token
- `parse<T>()`: 调用 LLM 并解析 JSON 响应

### StoryEngine (`src/lib/services/storyEngine.ts`)

- `assessComplexity()`: LLM 评估问题复杂度，返回推荐层级
- `selectNarrativeStyle()`: 基于关键词自动选择叙事风格
- `generateLayer()`: 生成指定层级的故事内容
- `generateCuriosityLinks()`: 生成好奇链接
- `generateStory()`: 完整故事生成流程
- `generateAdditionalLayer()`: 为已有故事追加层级

### ExportService (`src/lib/services/exportService.ts`)

- `exportToMarkdown()`: 导出 Markdown
- `exportToEpub()`: 导出 XHTML (简化版 EPUB)
- `exportToPdf()`: 导出 HTML (可打印)
- `downloadFile()`: 触发浏览器下载

## Persistence

| 数据 | 存储位置 | 说明 |
|------|----------|------|
| 故事 | IndexedDB `stories` | keyPath: `id` |
| 阅读历史 | IndexedDB `history` | keyPath: `storyId` |
| Token用量 | IndexedDB `tokenUsage` | 自增主键 |
| 好奇路径 | IndexedDB `curiosityPaths` | 预留 |
| 用户偏好 | LocalStorage `goose-book-preferences` | JSON |
| LLM配置 | LocalStorage `goose-book-llm-config` | AES-GCM 加密 |
| 加密密钥 | LocalStorage `goose-book-enc-key` | Base64 |
| 云同步快照 | Supabase `public.user_snapshots` | 可选登录后启用，RLS 限制为用户自己的行 |

## Edge Cases

1. **无 API Key**: 探索页显示黄色警告，禁用生成按钮
2. **LLM 调用失败**: 显示红色错误信息，不崩溃
3. **流式中断**: AbortController 取消，清理状态
4. **层级已存在**: 直接切换，不重新生成
5. **LocalStorage 不可用**: SSR 时返回默认值
6. **IndexedDB 不可用**: TBD — 当前未处理降级
7. **云同步未登录**: 保持本地模式，不阻塞阅读、生成或设置

## Implementation Rules

1. 所有页面组件必须标记 `"use client"`
2. 使用 `@/` 路径别名导入模块
3. 样式使用 Tailwind CSS 工具类，不写自定义 CSS (globals.css 除外)
4. 状态管理使用 Zustand，不使用 React Context
5. 异步操作使用 async/await，不使用 .then() 链式调用
6. 错误处理使用 try/catch，不使用 .catch()
7. ID 生成使用 `uuid` v4
8. Markdown 渲染使用 `marked` + `DOMPurify` 消毒
