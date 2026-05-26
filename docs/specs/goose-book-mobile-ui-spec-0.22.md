# Goose Book Mobile UI/UX Optimization Spec
Version: 0.22  
Status: Draft  
Product: Goose Book  
Focus: Mobile UI / UX Optimization & Navigation Refactor

---

# Vision

Goose Book 当前的移动端已经具备完整功能，但整体仍偏“桌面端缩放式响应式布局”。

本次优化目标：

- 真正以 Mobile-first 重构核心交互
- 降低首次使用学习成本
- 强化沉浸式阅读体验
- 强化 AI 写作流畅度
- 减少按钮密度与视觉负担
- 提升产品高级感与原生感
- 更接近 iOS / Apple Human Interface 风格

---

# Core Problems

当前移动端主要问题：

1. 顶部导航拥挤
2. 入口认知成本高
3. 阅读页操作过重
4. Workspace 不适合手机创作
5. 页面结构偏桌面思维
6. 信息层级不清晰
7. 大量低频操作暴露
8. 长内容滚动压力过高
9. 卡片感过重影响沉浸阅读
10. 缺少移动端原生交互模式

---

# Design Principles

## 1. One Primary Action

每个移动页面只允许存在一个主要操作。

例如：

- Explore → Generate
- Reader → Read
- Workspace → Continue Writing

---

## 2. Progressive Disclosure

低频能力默认隐藏。

例如：

- Export
- Publish
- Layer Settings
- Advanced AI Controls

全部放入：

- Bottom Sheet
- More Menu
- Secondary Settings

---

## 3. Mobile Native Feel

交互风格向：

- Apple Books
- Notion Mobile
- ChatGPT iOS
- Kindle
- Craft Docs

靠拢。

---

## 4. Reading First

Reader 页优先级：

正文 > 目录 > 设置 > 管理功能

而不是：

管理功能 > 阅读

---

# Navigation Refactor

## Current Problems

当前：

- 顶部导航承载全部主入口
- 手机端只显示 icon
- 缺少明确的信息架构
- 新用户无法理解功能结构

---

# New Mobile Navigation Architecture

## Bottom Tab Bar

新增移动端 Bottom Tab。

包含：

| Tab | Description |
|---|---|
| Home | 首页 |
| Explore | AI 探索 |
| Library | 书架 |
| Workspace | 写作 |
| Profile | 个人中心 |

---

## Top Navigation Simplification

移动端顶部导航仅保留：

- Logo / 当前页标题
- Search（可选）
- More Menu（可选）

删除：

- 多个圆形入口按钮
- 重复导航能力

---

## Profile Consolidation

以下内容统一收纳至 Profile：

- Settings
- Theme
- Language
- Auth
- Publish History
- Export History
- GitHub Bindings

---

# Home Page Optimization

## Current Problems

- 标题过大
- 视觉过重
- 模块堆叠太多
- 首屏转化目标不聚焦

---

# New Mobile Home Structure

## Section Order

### 1. Hero

包含：

- 小鹅插画
- Slogan
- 主 CTA

主按钮：

- Generate Story
- Continue Writing

---

### 2. Continue Reading

横向卡片滚动。

仅展示最近 3 本。

---

### 3. Daily Drift

缩小视觉体积。

改为：

单卡片推荐。

---

### 4. Explore Topics

使用：

- Tag Chips
- Horizontal Scroll

而不是长列表。

---

### 5. GooseHub Trending

新增：

移动端横向 Trending Shelf。

---

# Explore Page Refactor

## Current Problems

- 输入框不在最前
- 书架抢占视觉
- Layer 概念太重
- Workspace 与 Story Generation 混杂

---

# New Explore Flow

## Mobile Layout

顺序：

1. Input Box
2. Generate Button
3. Quick Prompt Suggestions
4. Advanced Settings
5. Recent Stories

---

## Advanced Settings Collapse

默认隐藏：

- Layer
- Language
- Generation Style
- Deep Exploration

点击：

“Advanced”

后展开。

---

## Workspace Separation

“Write a Book” 从 Explore 中独立。

新增：

独立入口卡片。

而不是：

Tab 切换。

---

## Generate Interaction

点击 Generate 后：

进入全屏生成状态。

类似：

- ChatGPT Voice UI
- Perplexity Generate Flow

显示：

- Thinking State
- Streaming Tokens
- Dynamic Goose Animation

---

# Reader Refactor

# Goal

打造真正沉浸式移动阅读器。

---

# Current Problems

- 顶部按钮过多
- 正文开始位置太低
- 阅读器像“卡片”
- 设置入口不自然
- 目录过重

---

# Reader Layout Redesign

## Top Bar

仅保留：

- Back
- Chapter Name
- More

---

## More Menu

包含：

- Export
- Publish
- Favorite
- Edit
- Share
- Open in Workspace

---

## Remove Heavy Card UI

移动端正文：

移除：

- 大边框
- 大阴影
- 大圆角卡片

改为：

纯净阅读背景。

---

## Reading Toolbar

新增底部浮动 Toolbar：

| Action |
|---|
| Contents |
| Font |
| Bookmark |
| Progress |
| More |

---

## Bottom Sheet Architecture

以下内容统一 Bottom Sheet：

- TOC
- Reader Settings
- Bookmark List
- Reading Theme

---

## Auto Hide UI

开始滚动后：

自动隐藏：

- Top Bar
- Bottom Toolbar

点击屏幕恢复。

类似 Apple Books。

---

## Reader Typography

移动端正文：

| Property | Value |
|---|---|
| Max Width | 100% |
| Side Padding | 20px |
| Line Height | 1.9 |
| Font Size | 18-20px |

---

## Reader Pagination

优化：

Previous / Next

改为：

左右 Swipe Page Navigation。

保留可选分页模式。

---

## Reading Progress

新增：

底部细进度条。

支持：

- 当前章节进度
- 全书进度

---

# Workspace Mobile Refactor

# Current Problems

- 三栏布局强行纵向堆叠
- 写作区域被下推
- Agent 控件太重
- 信息密度过高

---

# New Workspace Architecture

## Mobile-first Workspace

采用：

Editor-first 模式。

---

## Structure

### Top

- Book Title
- Current Chapter
- Save State

---

### Middle

Writing Canvas

作为主区域。

---

### Bottom Floating Actions

新增：

| Action |
|---|
| Chapters |
| AI |
| Workflow |
| More |

---

## Chapters Panel

改为 Bottom Sheet。

支持：

- Reorder
- Add
- Delete
- Duplicate

---

## AI Panel

默认收起。

只保留：

主按钮：

“AI Continue”

展开后才显示：

- Skills
- Story Bible
- Memory
- Workflow

---

## Workflow Simplification

移动端默认：

只显示当前阶段。

完整 Pipeline：

折叠。

---

## Writing Focus Mode

新增：

移动端 Focus Writing。

开启后：

- 隐藏全部侧边能力
- 仅保留 Editor
- 类似 iA Writer

---

# Modal & Sheet System

## Replace Desktop Modal Style

当前：

居中大 Modal。

移动端改为：

- Bottom Sheet
- Fullscreen Sheet

---

## Fullscreen Sheet Scenarios

以下页面使用 fullscreen：

- Publish
- Export
- Book Details
- Story Settings

---

# Gesture System

新增：

## Reader

- Swipe Page
- Tap Center Toggle UI

---

## Workspace

- Swipe Chapter
- Pull Down Collapse Panel

---

## Explore

- Pull Down Refresh
- Swipe Remove History

---

# Performance Optimization

## Current Risks

移动端存在：

- 长页面
- 大量组件同时渲染
- 大型 shadow
- 多层 blur

---

# Optimization

## Reduce Shadow Usage

移动端：

减少：

- heavy shadow
- multiple blur layers

---

## Virtualize Long Lists

以下区域必须虚拟化：

- Library
- GooseHub
- Chapter Lists
- Recommendation Lists

---

## Reduce Initial Content

移动端：

默认只加载：

首屏内容。

---

# Accessibility

## Add

- Dynamic Type
- Better Tap Targets
- Reduced Motion
- VoiceOver Optimization

---

# GooseHub Mobile Optimization

## Mobile Shelf Design

改为：

Apple Books 风格。

---

## Book Cards

移动端：

统一：

- 3:4 ratio
- Larger cover
- Reduced metadata

---

## Detail Page

优先展示：

- Cover
- Read CTA
- Description
- Comments

弱化：

技术信息。

---

# Interaction Consistency

统一：

| Element | Style |
|---|---|
| Primary CTA | Filled |
| Secondary CTA | Outline |
| Low Priority | Text Button |

---

# Animation Language

统一动画：

- soft spring
- subtle fade
- liquid transitions

避免：

- 复杂缩放
- 过强 bounce
- Android 风格 motion

---

# Technical Architecture

## New Shared Components

新增：

- MobileBottomBar
- BottomSheetRouter
- ReaderToolbar
- FloatingActionDock
- MobileNavigationHeader
- MobileWorkspaceDock

---

## Responsive Strategy

当前：

Desktop-first responsive。

调整为：

真正 Mobile-first。

---

# Migration Plan

## Phase 1

Navigation + Reader

---

## Phase 2

Explore + Home

---

## Phase 3

Workspace Mobile Rewrite

---

## Phase 4

Polish + Motion + Accessibility

---

# Success Metrics

## UX Metrics

目标：

| Metric | Goal |
|---|---|
| Reader Session Length | +35% |
| Mobile Bounce Rate | -25% |
| Workspace Retention | +20% |
| Story Generation Completion | +18% |

---

# Final Direction

Goose Book 不应该只是：

“桌面网页在手机上的缩放版”。

而应该成为：

真正 AI-native 的移动阅读与创作产品。

目标体验：

“像 Apple Books + ChatGPT + Craft 的融合体。”
