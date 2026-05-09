# Architecture — Goose Book

## Project Structure

```
goose-book/
├── .claude/                    # Claude Code 配置
│   └── launch.json             # Dev server 配置
├── docs/                       # 项目文档
├── public/                     # 静态资源
├── src/
│   ├── app/                    # Next.js App Router 页面
│   ├── components/             # React 组件
│   ├── constants/              # 静态配置
│   ├── lib/                    # 核心逻辑
│   └── types/                  # TypeScript 类型
├── CLAUDE.md                   # Claude Code 项目规则
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── next.config.js
```

## Main Modules

### 1. Story Engine (`src/lib/services/storyEngine.ts`)

核心业务模块，负责故事的完整生成流程：

```
用户输入话题
  → assessComplexity()     // LLM 评估复杂度，推荐层级
  → selectNarrativeStyle() // 关键词匹配选择叙事风格
  → generateLayer()        // LLM 生成指定层级内容
  → generateCuriosityLinks() // LLM 生成好奇链接
  → 组装 Story 对象
```

### 2. LLM Service (`src/lib/services/llm.ts`)

封装 LLM API 调用，支持两种提供商：

- **OpenAI**: `/chat/completions` 端点，Bearer token 认证
- **Claude**: `/messages` 端点，`x-api-key` 认证
- 支持流式 (SSE) 和非流式调用
- 统一的 `LLMResponse` 接口

### 3. Storage Layer (`src/lib/storage/`)

两层存储：

- **IndexedDB** (通过 `idb` 库): 故事、历史、Token用量 — 大容量结构化数据
- **LocalStorage**: 用户偏好、LLM配置 — 小量键值数据
- **Supabase**: 可选官方云同步快照 — 登录用户的数据云端同步权威，本地仍保留缓存

### 4. State Management (`src/lib/stores/`)

两个 Zustand store：

- **preferencesStore**: 用户偏好 + LLM配置 + i18n 翻译函数
- **storyStore**: 故事列表 + 收藏 + 历史 + 生成状态

### 5. I18n (`src/lib/i18n/`)

- 翻译字典: `zh` 和 `en` 两套 UI 文案
- `t(key, lang)` 函数: 根据 key 和语言返回翻译
- `getLanguageInstruction(lang)`: 返回 LLM 生成故事时的语言指令

### 6. Export Service (`src/lib/services/exportService.ts`)

故事导出功能：

- Markdown: 纯文本格式
- EPUB: 简化版 XHTML (非标准 EPUB)
- PDF: HTML 格式 (可打印)

## Data Flow

### 故事生成流程

```
ExplorePage
  → 用户输入话题
  → StoryEngine.generateStory()
    → LLMService.parse() // 复杂度评估
    → LLMService.stream() // 流式生成内容
    → LLMService.parse() // 生成好奇链接
  → storyStore.addStory()
  → router.push(/reader?id=xxx)
```

### 故事阅读流程

```
ReaderPage
  → storyStore.loadStories()
  → storyStore.setCurrentStory()
  → 渲染当前层级内容 (Markdown → HTML)
  → 用户切换层级
    → 若层级已存在: storyStore.switchLayer()
    → 若层级不存在: StoryEngine.generateAdditionalLayer()
      → LLMService.stream()
      → storyStore.addLayerToStory()
```

### 偏好设置流程

```
SettingsPage
  → 用户修改设置
  → preferencesStore.setUILanguage() / setStoryLanguage() / ...
    → localStorage.savePreferences()
    → Zustand state 更新
    → UI 即时响应
```

## Navigation Flow

```
/ (首页)
  ├── 点击「每日好奇」→ /explore?topic=xxx
  ├── 点击「开始探索」→ /explore
  ├── 点击「最近阅读」→ /reader?id=xxx
  └── 点击「我的故事」→ /reader?id=xxx

/explore (探索页)
  ├── 输入话题 → 评估复杂度 → 选择层级 → 生成故事 → /reader?id=xxx
  └── 点击灵感卡片 → 填充输入框

/reader (阅读器)
  ├── 切换层级 → 生成新层级 / 显示已有层级
  ├── 点击好奇链接 → /explore?topic=xxx
  ├── 点击收藏 → storyStore.toggleFavorite()
  ├── 点击导出 → ExportService.downloadFile()
  └── 点击返回 → router.back()

/settings (设置页)
  ├── 修改 API 配置 → testLLMConnection() → saveLLMConfigAction()
  ├── 修改语言 → preferencesStore.setUILanguage() / setStoryLanguage()
  ├── 修改显示 → preferencesStore.setFontSize() / setNarrativeStylePreference()
  └── 查看统计 → TokenUsage / History / Favorites
```

## Persistence Flow

```
应用启动
  → ClientLayout.useEffect()
    → preferencesStore.loadPreferences()  // 从 localStorage 读取
    → preferencesStore.loadLLMConfig()    // 从 localStorage 解密读取

故事生成完成
  → storyStore.addStory()     // 写入 IndexedDB
  → storyStore.recordVisit()  // 写入 IndexedDB history
  → saveTokenUsage()          // 写入 IndexedDB tokenUsage

用户修改偏好
  → preferencesStore.setXXX()
    → localStorage.savePreferences()  // 立即写入 localStorage
```

## External Dependencies

| 依赖 | 用途 | 是否必需 |
|------|------|----------|
| next | 框架 | 是 |
| react / react-dom | UI 库 | 是 |
| zustand | 状态管理 | 是 |
| idb | IndexedDB 封装 | 是 |
| marked | Markdown 解析 | 是 |
| dompurify | HTML 消毒 | 是 |
| uuid | ID 生成 | 是 |
| tailwindcss | 样式 | 是 (devDep) |
| typescript | 类型检查 | 是 (devDep) |

## Known Constraints

1. **静态前端**: 应用部署为静态前端；官方云同步通过 Supabase Auth + Database 提供
2. **BYOK 模式**: 用户必须自带 API Key 才能生成故事
3. **浏览器限制**: IndexedDB 有存储上限 (通常 50MB+)，LocalStorage 约 5MB
4. **CORS**: 直接从浏览器调用 LLM API，需要 LLM 提供商支持 CORS
5. **Claude 浏览器访问**: 需要 `anthropic-dangerous-direct-browser-access` header
6. **EPUB 导出**: 当前为简化版 XHTML，非标准 EPUB 格式
7. **PDF 导出**: 当前为 HTML 格式，需要浏览器打印功能转 PDF
8. **云同步可选**: Supabase 仅在用户主动登录后启用；API Key 不进入云端快照
