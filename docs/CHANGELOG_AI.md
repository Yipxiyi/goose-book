# AI Change Log

## Format

```
### YYYY-MM-DD - Task Title

#### Summary
简要描述本次变更。

#### Changed Files
- file1
- file2

#### Key Decisions
- 决策1
- 决策2

#### Verification
- 验证方式

#### Remaining Work
- 待完成项
```

---

### 2026-05-05 - 建立 Claude Code 项目管理体系

#### Summary

为 Goose Book 项目创建完整的 Claude Code 项目管理体系文档，包括项目规则、PRD、技术规格、代码风格、架构说明、任务池和变更记录。

#### Changed Files

- `CLAUDE.md` — 项目规则文件，定义 Claude 工作方式和约束
- `docs/PRD.md` — 产品需求文档，定义目标、范围和验收标准
- `docs/SPEC.md` — 技术规格文档，定义数据模型、服务、持久化策略
- `docs/CODE_STYLE.md` — 代码风格规范，定义命名、架构、禁止模式
- `docs/ARCHITECTURE.md` — 架构说明，定义模块、数据流、导航流
- `docs/TASKS.md` — 任务池，记录待办和已完成任务
- `docs/CHANGELOG_AI.md` — 本文件，AI 变更记录

#### Key Decisions

- 基于现有代码库实际结构生成文档，不编造不存在的功能
- 无法确认的信息标记为 `TBD`
- 文档结构遵循指令模板，内容来自代码分析

#### Verification

- 所有文档基于实际代码文件内容生成
- 数据模型与 `src/types/` 中的定义一致
- 服务描述与 `src/lib/services/` 中的实现一致
- 页面结构与 `src/app/` 中的路由一致

#### Remaining Work

- 无。本次为文档建立任务，不涉及业务代码修改。

---

### 2026-05-05 - 代码审查修复 + 功能增强

#### Summary

完成代码审查中发现的 bug 修复，实现暗色模式、叙事风格选择器 UI、段落渐入动画和响应式布局优化。

#### Changed Files

- `tailwind.config.ts` — 添加 `darkMode: "class"` 支持
- `src/types/user.ts` — 新增 `Theme` 类型和 `theme` 字段
- `src/lib/storage/localstorage.ts` — 添加 `theme` 默认值
- `src/lib/stores/preferencesStore.ts` — 新增 `setTheme` action 和 `applyTheme` 辅助函数，支持系统主题监听
- `src/lib/i18n/translations.ts` — 添加主题相关翻译
- `src/app/globals.css` — 暗色模式基础样式 + `paragraphFadeIn` 动画
- `src/components/layout/Navigation.tsx` — 暗色模式适配
- `src/components/layout/ClientLayout.tsx` — 暗色模式加载状态
- `src/components/shared/ErrorBoundary.tsx` — 暗色模式适配
- `src/components/shared/NarrativeStyleSelector.tsx` — 新建卡片式叙事风格选择器组件
- `src/app/page.tsx` — 暗色模式 + 响应式布局
- `src/app/explore/page.tsx` — 暗色模式 + 响应式布局
- `src/app/reader/page.tsx` — 暗色模式 + 响应式布局
- `src/app/settings/page.tsx` — 暗色模式 + 主题选择器 + 卡片式风格选择器 + 响应式布局
- `src/lib/storage/indexeddb.ts` — HistoryEntry 类型修正
- `docs/TASKS.md` — 更新任务状态

#### Key Decisions

- 暗色模式使用 Tailwind `class` 策略，通过 JS 在 `<html>` 上切换 `dark` class
- 主题支持三种模式：浅色、深色、跟随系统
- 系统主题通过 `matchMedia` 监听变化实时切换
- 段落动画使用 staggered delay，前 5 段依次延迟 50ms
- 叙事风格选择器替换原有 `<select>` 为卡片网格，显示图标和描述

#### Verification

- `next build` 编译通过，无类型错误
- 所有页面均添加 dark: 变体
- 主题设置持久化到 localStorage

#### Remaining Work

- 页面切换过渡动画
- IndexedDB 降级处理
- 性能优化（虚拟化列表、代码分割）

---

### 2026-05-05 - Cloudflare Pages 部署配置

#### Summary

将 Goose Book 调整为显式静态导出，并完成首次 Cloudflare Pages 生产部署。Pages 项目 `goose-book` 已创建，生产部署已成功发布到 Cloudflare。自定义域名 `goosebook.dev` 已在 Pages 项目中添加，但当前仍处于待验证状态。

#### Changed Files

- `next.config.js` — 启用 `output: "export"`，明确静态导出构建模式
- `package.json` — 添加 `pages:build` 和 `pages:deploy` 脚本
- `docs/CHANGELOG_AI.md` — 记录本次部署与域名状态

#### Key Decisions

- 保持 Goose Book 纯前端架构不变，采用 Next.js 静态导出产物部署到 Cloudflare Pages
- 不引入新的第三方依赖，使用兼容当前环境的 `wrangler@4.0.0` 完成直接上传
- 项目名采用 `goose-book`，与生成的 `goose-book.pages.dev` 子域保持一致

#### Verification

- `npm run pages:build` 构建通过，并生成 `out/` 静态产物
- Cloudflare Pages 生产部署成功，部署地址为 `https://4dd5d4d4.goose-book.pages.dev`
- Pages 项目 `goose-book` 当前最新生产部署状态为 `success`

#### Remaining Work

- `goosebook.dev` 当前在 Pages 中状态为 `pending`
- Cloudflare 返回的域名验证信息为 `CNAME record not set`
- 如需激活 apex 域名，需要继续完成 DNS / Cloudflare Zone 侧配置
