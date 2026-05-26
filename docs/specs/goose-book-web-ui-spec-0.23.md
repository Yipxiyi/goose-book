# Goose Book Web UI/UX Optimization Spec
Version: 0.23  
Status: Draft  
Focus: Desktop / Web Experience Refactor

---

# Vision

当前 Goose Book 网页端已经具备：

- AI 生成
- 阅读
- Workspace
- GooseHub
- 发布
- 导出
- Story Bible
- 深度探索

等完整能力。

但整体 UI/UX 仍存在明显问题：

“更像功能集合，而不是一个真正成熟的 AI-native Web App。”

本次优化目标：

- 重构桌面端信息架构
- 提升产品专业感
- 强化沉浸式阅读
- 强化 AI 写作工作流
- 降低功能混乱感
- 提升 Workspace 的创作效率
- 统一 Goose Book 的桌面产品语言

---

# Core Problems

当前网页端主要问题：

1. 导航结构不清晰
2. 页面职责重叠
3. Explore 过载
4. Reader 被管理功能干扰
5. Workspace 操作密度过高
6. 首页不像 Dashboard
7. 卡片感过重
8. 视觉重点混乱
9. 低频操作暴露过多
10. 工具型页面仍使用营销式布局

---

# Product Direction

Goose Book 的网页端最终应该是：

“AI-native Writing & Reading Operating System”

而不是：

“AI 故事生成网站”。

---

# Information Architecture Refactor

# Current Problem

当前：

- Explore
- Library
- Workspace
- Reader

边界模糊。

Explore 同时承担：

- 生成
- 管理
- 编辑
- 跳转
- 封面信息
- 删除

等多种角色。

---

# New Information Architecture

## Primary Navigation

| Entry | Purpose |
|---|---|
| Home | Dashboard |
| Explore | 快速生成故事 |
| Library | 图书管理 |
| Workspace | 长书创作 |
| GooseHub | 发布与社区 |
| Profile | 用户与设置 |

---

## Remove Settings From Main Navigation

Settings 不再作为一级入口。

统一收纳至：

Profile Menu。

---

## Navigation Behavior

### Home

用户每日入口。

展示：

- Continue Reading
- Recent Workspace
- Daily Drift
- GooseHub Activity

---

### Explore

仅负责：

“快速探索与生成”。

---

### Library

统一管理：

- Stories
- Shelves
- Favorites
- Reading History

---

### Workspace

专注：

长书写作。

---

### GooseHub

社区与发布。

---

# Global Navigation Refactor

# Current Problems

当前顶部导航：

- 功能弱
- 信息量少
- 结构表达不清晰
- Workspace 缺失

---

# New Desktop Navigation

## Structure

### Left

- Logo
- Product Name

---

### Center

Primary Navigation Tabs

---

### Right

- Search
- Cloud Sync Status
- Profile

---

## Sync Indicator

同步状态独立。

不再绑定 Profile。

状态：

- Local
- Syncing
- Synced
- Error

---

# Home Redesign

# Current Problems

当前首页更像：

内容流。

不是：

工作台。

---

# New Home Structure

## Layout

三栏 Dashboard。

---

## Left Column

### Continue Reading

显示：

- 当前阅读进度
- 最近打开
- Resume CTA

---

## Center Column

### Main Actions

包含：

- Generate Story
- Continue Writing
- Open Workspace
- Start New Book

---

## Right Column

### Daily Drift

### GooseHub Activity

### AI Suggestions

---

# Reduce Vertical Scrolling

当前首页：

过长。

优化后：

首屏即核心能力。

---

# Explore Refactor

# Current Problems

Explore 当前承担：

- Story Generation
- Story Management
- Shelf Management
- Cover Editing
- Delete
- Reader Entry
- Workspace Entry

功能过载。

---

# New Explore Scope

Explore 仅保留：

## 1. Topic Input

## 2. Generate

## 3. Prompt Suggestions

## 4. AI Guidance

## 5. Recent Prompt History

---

# Remove Story Management

以下能力移出 Explore：

- Delete Book
- Cover Details
- Shelf Management
- Token Statistics

统一移动至：

Library。

---

# Explore Layout

## Left Sidebar

用于：

- Prompt Templates
- Inspiration
- Recent Prompts
- AI Suggestions

---

## Main Area

仅保留：

生成主流程。

---

# Generation Flow Simplification

# Current Problems

当前：

- Layer
- Workspace
- Default
- Extra Instructions
- URL Import

全部同时暴露。

---

# New Flow

## Default State

仅显示：

- Topic Input
- Generate Button

---

## Expandable Advanced Panel

展开后显示：

- Layer
- Narrative Style
- URL Import
- Language
- Additional Instructions

---

# Workspace Removal

Workspace 不再作为 Explore 内 Tab。

改为：

独立 CTA：

“Create Long-form Book”

---

# Reader Refactor

# Goal

打造真正专业的 Web 阅读器。

---

# Current Problems

当前 Reader：

更像后台管理页。

---

# Current Issues

- Publish 常驻顶部
- Export 常驻顶部
- Edit Story 常驻顶部
- Favorite 常驻顶部
- Token Usage 常驻
- 两侧工具栏长期存在

严重削弱阅读沉浸。

---

# New Reader Philosophy

Reading First.

---

# Reader Layout

## Default Mode

### Center

正文。

---

### Left

TOC（可折叠）

---

### Right

关闭。

默认隐藏。

---

# Focus Reading Mode

默认进入。

特点：

- 无卡片
- 无多余边框
- 无管理操作
- 无大阴影
- 无视觉干扰

---

# Reader Toolbar

## Left

- Back
- Library

---

## Center

- Title
- Progress

---

## Right

- Reader Settings
- More

---

# More Menu

统一收纳：

- Publish
- Export
- Edit Story
- Share
- Favorite
- Open in Workspace

---

# Remove Heavy Card UI

当前 Reader：

使用大圆角卡片。

优化：

正文改为：

Book Surface。

---

# Reader Surface

## Book Mode

轻微纸张感。

---

## Focus Mode

纯背景。

类似：

- Kindle Web
- Apple Books
- Medium

---

# Reader Progress

新增：

- Top Progress Bar
- Chapter Position
- Estimated Remaining Time

---

# Reader Pagination

优化：

Previous / Next Page。

改为：

- keyboard navigation
- scroll reading
- optional paged mode

---

# Reader Side Panels

## TOC

默认折叠。

hover 或 click 展开。

---

## Bookmark Panel

默认关闭。

不常驻。

---

# Workspace Refactor

# Current Problems

Workspace 方向正确。

但：

信息密度过高。

---

# Current Issues

- Header 操作太多
- WritingCanvas 不够突出
- Agent 面板压迫感强
- Export / Publish 权重过高
- Autosaved 看起来像按钮

---

# New Workspace Philosophy

Editor-first.

---

# Workspace Layout

## Left Sidebar

### Chapters

### Story Bible

### Workflow

可折叠。

---

## Center

Writing Canvas。

唯一视觉核心。

---

## Right Panel

AI Assistant。

默认半收起。

---

# Workspace Header Refactor

## Left

- Back
- Project Title

---

## Center

- Current Chapter
- Writing Stage

---

## Right

- Save Status
- Preview
- Publish

---

# Remove Header Noise

以下内容进入 More：

- Export
- Book Details
- Open Reader

---

# AI Assistant Refactor

# Current Problems

Agent 面板功能太多：

- Memory
- Bible
- Workflow
- Skills
- Snapshots
- Publish

全部同时展开。

---

# New AI Panel Structure

## Section Groups

### Writing Actions

- Continue Writing
- Rewrite
- Expand
- Summarize

---

### Structure

- Outline
- Story Bible
- Character Cards

---

### Memory

- Writer Voice
- World Rules

---

### Publishing

- Export
- Publish
- Preview

---

# Default State

仅展开：

Writing Actions。

---

# Focus Writing Mode

新增：

全屏专注模式。

类似：

- iA Writer
- Ulysses
- Notion Focus

---

# Focus Mode Features

- 隐藏 Sidebar
- 隐藏 AI Panel
- 隐藏 Header
- 专注正文编辑

---

# Library Refactor

# Goal

让 Library 成为真正的“图书馆”。

---

# Current Problems

Library 目前被 Explore 分流。

---

# New Library Features

## Views

- Shelves
- Favorites
- Recently Read
- Drafts
- Published

---

## Layout

### Left

Shelf Navigation

---

### Center

Book Grid

---

### Right

Book Metadata Preview

---

# Book Detail Drawer

hover / click 后：

右侧显示：

- Progress
- Metadata
- Notes
- Tags
- Publish State

---

# GooseHub Refactor

# Current Problems

GooseHub 目前更像：

书籍列表。

---

# New Direction

AI-native publishing platform.

---

# GooseHub Home

新增：

- Trending
- Recently Published
- Staff Picks
- Following
- Genres

---

# Reading Experience

GooseHub Reader：

与本地 Reader 共用系统。

---

# Author Pages

强化：

- Author identity
- Published works
- Followers
- Activity

---

# Visual System Refactor

# Current Problems

当前：

所有页面都使用：

- 大圆角
- 卡片
- 阴影
- 边框

导致：

页面缺少层级。

---

# New Visual Hierarchy

## Marketing Surface

用于：

- Home
- GooseHub

允许：

更强视觉。

---

## Tool Surface

用于：

- Workspace
- Explore
- Library

更克制。

---

## Reading Surface

用于：

- Reader

极简。

---

# Shadow Reduction

减少：

- 大阴影
- 多层阴影
- hover 浮起

---

# Radius Reduction

减少：

过大的圆角。

---

# Typography Refactor

# Current Problems

标题层级过重。

---

# Adjustments

## Reader

减少：

超粗黑体。

增强：

长文阅读舒适性。

---

## Workspace

提高：

信息密度。

减少：

营销感。

---

# Motion System

# Current Problems

当前：

大量 hover translate。

---

# New Motion Language

采用：

- subtle fade
- soft spring
- opacity transitions

避免：

- 大位移 hover
- 夸张弹跳

---

# Footer Refactor

# Current Problems

所有页面共享 Footer。

---

# New Rule

## Keep Footer

- Home
- GooseHub

---

## Remove Footer

- Reader
- Workspace
- Explore

---

# Web App Shell

工具型页面：

使用 App Shell。

而不是：

Marketing Layout。

---

# Performance Improvements

## Reduce Re-renders

Workspace 与 Reader：

减少大组件重渲染。

---

## Virtualization

用于：

- Story Lists
- Shelf Lists
- Chapter Lists

---

## Lazy Panels

AI Panel：

按需加载。

---

# Accessibility

新增：

- Keyboard-first Navigation
- Better Focus Ring
- Reduced Motion
- Reader Accessibility
- Screen Reader Optimization

---

# Responsive Strategy

桌面端：

不再只是“放大版移动端”。

而是真正：

Desktop-native Product Experience。

---

# Success Metrics

| Metric | Goal |
|---|---|
| Reader Session Time | +40% |
| Workspace Writing Time | +35% |
| Explore Completion Rate | +20% |
| Publish Conversion | +18% |
| Daily Active Usage | +25% |

---

# Final Direction

Goose Book 的网页端最终目标：

不是一个 AI 工具网站。

而是：

一个真正 AI-native 的阅读、创作、出版操作系统。
