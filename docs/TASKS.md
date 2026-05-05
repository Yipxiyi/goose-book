# Tasks — Goose Book

## Current Tasks

无当前任务。

## Backlog

### 功能增强

- [ ] 语音输入 (Web Speech API)
- [ ] 链接导入 (粘贴 URL → 提取内容 → 生成故事)
- [ ] 每日好奇 (基于历史/时事/季节推荐)
- [ ] 好奇日记 + 知识图谱可视化 (D3.js / Cytoscape.js)
- [ ] 分享链接 (带 Open Graph 预览)
- [ ] PWA 支持 (Service Worker 离线缓存)
- [ ] 云端数据同步 (Supabase Auth + Database + Realtime)

### 深度层级

- [ ] Gaggle 层级优化 (30 分钟深入探索)
- [ ] V-Formation 层级实现 (2 小时兔子洞模式)

### 导出增强

- [ ] 标准 EPUB 格式 (使用 epub-gen 库)
- [ ] PDF 导出 (使用 jsPDF 或 html2pdf)
- [ ] MOBI 导出 (Kindle 兼容)
- [ ] 批量导出 (收藏夹/学习路径导出为合集)

### UI/UX

- [x] 响应式布局优化 (平板端适配)
- [x] 暗色模式支持
- [x] 段落渐入动画
- [ ] 页面切换过渡动画
- [x] 叙事风格选择器 UI

### 质量

- [ ] 单元测试 (Vitest)
- [ ] E2E 测试 (Playwright)
- [x] 错误边界 (Error Boundary)
- [ ] IndexedDB 降级处理
- [ ] 性能优化 (虚拟化列表、代码分割)

## Completed

- [x] 项目初始化 (Next.js + TypeScript + Tailwind)
- [x] 数据模型定义 (Story, StoryLayer, CuriosityLink, etc.)
- [x] I18n 服务 (中英文翻译 + 语言指令)
- [x] 存储层 (IndexedDB + LocalStorage + AES-GCM 加密)
- [x] LLM 服务 (OpenAI + Claude + 流式支持)
- [x] 故事引擎 (生成 + 复杂度评估 + 叙事风格)
- [x] 导出服务 (EPUB/PDF/Markdown)
- [x] Zustand 状态管理 (preferencesStore + storyStore)
- [x] 首页 (每日好奇 + 最近阅读)
- [x] 探索页 (输入 + 层级推荐 + 灵感卡片 + 流式预览)
- [x] 阅读器 (5级分层 + 流式渲染 + 好奇链接 + 导出 + 键盘快捷键)
- [x] 设置页 (API配置 + 语言 + 显示 + Token统计 + 历史)
- [x] Claude Code 项目管理体系建立
