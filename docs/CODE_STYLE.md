# Code Style — Goose Book

## General Rules

- **语言**: TypeScript strict mode，所有文件 `.ts` 或 `.tsx`
- **格式化**: 2 空格缩进，单引号或双引号保持一致 (项目使用双引号)
- **分号**: 使用分号
- **行宽**: 建议 80 字符，Tailwind 类名可超
- **导入顺序**: 第三方库 → `@/` 别名导入 → 相对导入
- **路径别名**: 使用 `@/` 指向 `src/`

## React / Next.js Rules

- 页面组件必须标记 `"use client"`
- 使用函数组件，不使用 class 组件
- Hooks 放在组件顶部，条件逻辑放在 hooks 之后
- 副作用使用 `useEffect`，依赖数组必须完整
- 回调函数使用 `useCallback` 包裹 (传递给子组件时)
- 复杂状态计算使用 `useMemo`
- 事件处理函数命名: `handleXxx` (组件内) 或 `onXxx` (props)

## Tailwind CSS Rules

- 优先使用 Tailwind 工具类，不写自定义 CSS
- 自定义样式仅在 `globals.css` 的 `@layer components` 中
- 响应式使用 `sm:`, `md:`, `lg:` 前缀
- 主题色使用 `goose-*` 和 `warm-*` 自定义色板
- 字体: `font-serif` (正文) 和 `font-sans` (UI 元素)

## Naming Rules

- **文件名**: 组件用 PascalCase (`ClientLayout.tsx`)，其他用 camelCase (`storyEngine.ts`)
- **组件**: PascalCase (`HomePage`, `Navigation`)
- **函数/变量**: camelCase (`generateStory`, `isGenerating`)
- **类型/接口**: PascalCase (`Story`, `LLMConfig`)
- **常量**: UPPER_SNAKE_CASE (`DB_NAME`, `LAYERS`)
- **枚举/联合类型**: PascalCase 或 camelCase (`Language`, `NarrativeStyle`)

## Architecture Rules

- **页面** (`src/app/`): 仅负责布局和数据获取，业务逻辑委托给 stores/services
- **组件** (`src/components/`): 纯 UI 组件，通过 props 接收数据
- **Stores** (`src/lib/stores/`): Zustand store，管理全局状态
- **Services** (`src/lib/services/`): 无状态服务类，封装业务逻辑
- **Storage** (`src/lib/storage/`): 纯函数，封装 IndexedDB 和 LocalStorage 操作
- **Types** (`src/types/`): 纯类型定义，不包含实现
- **Constants** (`src/constants/`): 静态配置数据

## Dependency Rules

- 不引入新的第三方依赖，除非获得确认
- 现有依赖: next, react, react-dom, zustand, idb, marked, dompurify, uuid
- UI 组件不依赖外部组件库 (如 shadcn, MUI)
- 样式不依赖 CSS-in-JS 库

## Forbidden Patterns

- ❌ 不使用 `any` 类型 (除非万不得已并添加注释)
- ❌ 不使用 `@ts-ignore` 或 `@ts-expect-error`
- ❌ 不在组件中直接调用 IndexedDB/LocalStorage (通过 stores)
- ❌ 不在服务中引用 React hooks 或组件
- ❌ 不使用 `dangerouslySetInnerHTML` 除非配合 DOMPurify
- ❌ 不在客户端组件中使用 `async` 组件 (React Server Components 特性)
- ❌ 不硬编码中文/英文文案 (使用 i18n 翻译函数)
