# Goose Book Design System

## Design Direction

整体设计语言是：

一个带有 IP 气质、游戏化视觉语言、贴纸感卡片系统的阅读品牌。

它不是传统 SaaS 产品，也不是企业后台。

整体视觉方向更接近：

- Steam Indie
- Party Animals
- 任天堂系 UI
- 游戏化阅读社区
- 独立书籍品牌
- IP 化内容平台

核心关键词：

- Playful
- Rounded
- Editorial
- Sticker-like
- Soft
- Warm
- Friendly
- Collectible
- Toy-like
- Game-inspired

---

## Brand Personality

品牌气质应该像：

一个温暖、有收藏欲、轻松、有一点游戏感的数字书柜世界。

它不是严肃的工具产品。

而更像：

- 一个会“呼吸”的阅读空间
- 一个可以收集故事的地方
- 一个有角色感与世界观的内容宇宙

气质规则：

- 温暖，但不过度可爱
- 轻松，但不廉价
- 有玩具感，但保持高级
- 有 IP 感，但不儿童化
- 保持独立游戏式的审美气质

---

## Color System

### Core Colors

| Token | Value |
|---|---|
| color-background | #F6F1EE |
| color-surface | #FFFFFF |
| color-primary | #FBB929 |
| color-primary-dark | #E89B00 |
| color-text-primary | #2F2B28 |
| color-text-secondary | #7D746D |
| color-border-soft | #E8DED8 |

---

## Typography

### Site Typography

江城圆体

作为全站默认字体，用于：

- Navigation
- Buttons
- Card Title
- Menu
- UI Labels
- Section Heading

---

### Chinese Brand Font

阿里妈妈东方大楷

仅用于：

- Logo
- 品牌视觉
- 主 KV
- Banner 标题

禁止用于：

- 长正文
- UI
- 阅读器

---

### Reader Typography

默认字体：

多语言 Serif 字体栈

备用字体：

- Noto Serif / Noto Serif CJK
- Songti SC / STSong / SimSun / PMingLiU
- Hiragino Mincho / Yu Mincho / Batang
- Georgia / Times New Roman / system serif

阅读器原则：

- 沉浸
- 极简
- 高可读性
- Kindle-like

---

## Icon System

系统图标：

- Phosphor Icons

首页与内容区域：

- 自定义 SVG Sticker Icons

特点：

- 圆润
- 轻微 3D
- 玩具感
- 塑料感
- 可收藏感

---

## Card System

卡片是视觉核心。

视觉规则：

- Large Radius
- Soft Shadow
- Slight Floating
- Sticker-like Composition

示例：

```css
.book-card {
  background: #fff;
  border-radius: 24px;
  box-shadow: 0 12px 28px rgba(0,0,0,0.12);
  overflow: hidden;
  transition: all 180ms ease;
}

.book-card:hover {
  transform: translateY(-4px);
}
```

---

## Reader Design Language

Reader 是独立视觉系统。

进入 Reader 后：

- 去除玩具感
- 去除高饱和色
- 去除厚重阴影
- 提高留白
- 提高文字可读性

Reader 更接近：

- Kindle
- Apple Books
- Readwise Reader

核心目标：

沉浸阅读。

---

## Content Tone

文案风格：

- 简短
- 温暖
- 轻松
- 有一点游戏感
- 不使用企业术语

推荐：

- Discover Stories
- Continue Reading
- Your Library
- Explore Worlds
- New Collection

避免：

- Dashboard
- Ticket
- Workflow
- Submit
- Enterprise

---

## Core Philosophy

这个设计系统的核心是：

把“阅读”变成一种轻松、温暖、具有收藏感与探索感的体验。

它应该像：

- 一个数字书柜
- 一个故事宇宙
- 一个游戏化阅读空间

而不是：

- 工具后台
- 内容管理系统
- 企业平台
