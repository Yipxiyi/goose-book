# Goose Book v0.9.0 Spec — Story Universe & Exploration Upgrade

> Version: `0.9.0`
> Scope: Shelf universe, story graph, rabbit-hole exploration, ambient reading, Goose personality, exploration system polish
> Status: Draft
> Priority: High

---

# 1. 背景

v0.8.0 已经完成 Goose Book 从“AI 生成器”向“书籍化阅读产品”的第一次跃迁：

- Story Cover；
- Reader；
- Chapters；
- Bookmarks；
- Reading Progress；
- Cloud Sync；
- Structured Library；
- Streaming Markdown；
- Reader Settings。

但 Goose Book 仍然更像：

> “生成一本 AI 故事书”。

而不是：

> “进入一个不断扩张的故事宇宙”。

v0.9.0 的核心目标不是继续增加复杂功能页。

而是：

- 增强探索感；
- 增强收藏感；
- 增强世界感；
- 增强长期沉浸；
- 增强用户回访理由。

Goose Book 应开始从：

```text
Tool
↓
Book Experience
↓
Story Universe
```

正式进入第三阶段。

---

# 2. 版本目标

## 2.1 产品目标

- 用户开始拥有自己的 Shelf Universe；
- Curiosity Links 升级为 Story Graph；
- Goose Book 开始具备“无限探索”的 rabbit-hole 能力；
- Reader 开始拥有氛围与沉浸；
- Goose 开始具备弱人格化存在；
- Daily Curiosity 正式产品化；
- 用户在不同设备拥有统一的故事宇宙。

---

## 2.2 技术目标

- 尽量复用 v0.8.0 数据结构；
- 不重复造推荐系统；
- 不增加复杂后端；
- 不引入社交媒体结构；
- 不引入聊天式 AI 交互；
- 不重做 Reader；
- 优先扩展现有 Story / Curiosity / Reader / Library。

---

# 3. 核心设计原则

## 3.1 Universe over Dashboard

Goose Book 应像：

- 数字书柜；
- 探索地图；
- 故事宇宙；
- 漂流中的图书馆。

而不是：

- AI 控制台；
- Dashboard；
- 工作流工具；
- SaaS 平台。

---

## 3.2 Exploration over Productivity

目标不是：

- 提升效率；
- 管理知识；
- 提高 KPI。

而是：

- 探索；
- 漂流；
- 收藏；
- 沉浸；
- 发现。

---

## 3.3 Extend Existing Systems

v0.9.0 不应重造轮子。

优先：

- 扩展 Story；
- 扩展 CuriosityLink；
- 扩展 Reader；
- 扩展 Library；
- 扩展 Daily Curiosity。

避免：

- 新后台；
- 新数据体系；
- 平行系统。

---

# 4. 功能范围总览

| ID | 功能 | 优先级 | 类型 |
|---|---|---:|---|
| F-0901 | Shelf Universe System | P0 | Upgrade |
| F-0902 | Story Universe Graph | P0 | Upgrade |
| F-0903 | Rabbit Hole Exploration Engine | P0 | Upgrade |
| F-0904 | Ambient Reader Mode | P1 | Enhancement |
| F-0905 | Goose Presence System | P1 | New |
| F-0906 | Daily Drift Upgrade | P1 | Upgrade |
| F-0907 | Collector Edition Covers | P1 | Enhancement |
| F-0908 | Cross Device World Sync | P1 | Upgrade |
| F-0909 | Exploration Feed | P2 | Enhancement |
| F-0910 | Reading Session Mode | P2 | Enhancement |

---

# 5. 详细规格

# F-0901 — Shelf Universe System

## 目标

将当前 Library 升级为：

> 用户自己的故事书柜宇宙。

---

## 当前问题

当前：

- favorites；
- history；
- stories；

仍是“数据列表”。

缺少：

- 收藏感；
- 空间感；
- 世界感；
- 长期积累感。

---

## 核心要求

系统应自动生成：

- Shelf；
- Collection；
- Theme Space。

例如：

- Space Shelf；
- Strange Science Shelf；
- Dark History Shelf；
- Philosophy Shelf。

---

## 第一性原理实现

不新增复杂 AI 分类系统。

直接基于：

- Story.tags；
- Story.topic；
- Story.narrativeStyle；
- CuriosityLinks；
- Reading History。

进行 lightweight clustering。

---

## 数据结构

```ts
interface StoryShelf {
  id: string;
  title: string;
  description?: string;
  storyIds: string[];
  generatedBy: "system" | "user";
  visualTheme?: string;
  updatedAt: string;
}
```

---

## UI 方向

Library：

```text
Library
├── Shelves
│   ├── Space
│   ├── Philosophy
│   ├── Dark History
│   └── Strange Science
```

书柜应具有：

- 空间感；
- 漂浮卡片；
- 书架布局；
- 收藏陈列感。

---

## Acceptance Criteria

- 系统可自动生成 Shelf；
- 同一主题故事会自动聚合；
- 用户可手动调整 Shelf；
- Shelf 支持封面与描述；
- Library 不再只是平面列表。

---

# F-0902 — Story Universe Graph

## 目标

将 Curiosity Links 升级为：

> 可视化故事宇宙地图。

---

## 当前问题

Curiosity Links 目前仅用于 Reader 跳转。

无法体现：

- 探索路径；
- 世界关系；
- Rabbit hole。

---

## 核心要求

新增：

```text
/graph?id=storyId
```

或 Reader 内 Drawer。

---

## 技术方案

优先：

- D3.js；
- Cytoscape.js；
- lightweight force graph。

不做复杂 WebGL 宇宙。

---

## 数据来源

直接复用：

```ts
CuriosityLink[]
```

无需重新建模。

---

## 节点类型

- Story；
- Topic；
- Person；
- Concept；
- Event。

---

## UI 风格

方向：

- Civilization 科技树；
- Steam 成就图；
- 漂浮星图；
- Goose 世界地图。

避免：

- 企业知识图谱；
- Neo4j 风格后台。

---

## Acceptance Criteria

- Reader 可查看故事关系图；
- 用户可点击节点继续探索；
- 当前阅读路径高亮；
- 地图可随探索逐渐扩张。

---

# F-0903 — Rabbit Hole Exploration Engine

## 目标

建立 Goose Book 的长期探索引擎。

---

## 当前问题

用户读完故事后：

- 缺少继续探索动力；
- Session 容易结束。

---

## 核心要求

系统自动推荐：

```text
You may also wander into...
```

---

## 推荐来源

基于：

- Curiosity Links；
- tags；
- narrativeStyle；
- reading history；
- shelf similarity。

---

## 不做的东西

不要：

- 无限信息流；
- 社交推荐；
- 热门算法；
- TikTok 化。

---

## 推荐方向

例如：

- 更深层理论；
- 平行历史；
- 相关人物；
- 类似世界；
- 后续事件；
- 更冷门 rabbit hole。

---

## Acceptance Criteria

- Reader 底部自动出现探索建议；
- 推荐结果与当前主题强相关；
- 用户可持续探索多个 Story；
- 形成探索链路。

---

# F-0904 — Ambient Reader Mode

## 目标

增强 Reader 沉浸感。

---

## 新增能力

- 夜间暖光；
- 纸张纹理；
- 自动隐藏 UI；
- 阅读氛围背景；
- 雨声；
- 火炉白噪音；
- 深夜模式。

---

## 注意事项

所有功能：

- 默认关闭；
- 极轻量；
- 不影响性能；
- 不影响正文可读性。

---

## 技术建议

- CSS overlay；
- audio loop；
- prefers-reduced-motion 支持；
- local-only state。

---

## Acceptance Criteria

- Reader 可开启 Ambient Mode；
- UI 自动淡出；
- 不影响 Markdown 渲染性能；
- 移动端正常工作。

---

# F-0905 — Goose Presence System

## 目标

让 Goose 开始具备轻度人格化存在。

---

## 原则

Goose 不是：

- Chatbot；
- Copilot；
- AI Assistant。

Goose 更像：

> 一个漂流中的图书管理员。

---

## Goose 可出现的位置

- Daily Drift；
- Reader Footer；
- Empty State；
- Shelf 推荐；
- 探索建议。

---

## 示例

```text
Goose found something strange for you today.
```

```text
This story may lead somewhere deeper.
```

---

## 注意事项

- 不频繁出现；
- 不打断阅读；
- 不拟人过度；
- 不进行聊天。

---

## Acceptance Criteria

- Goose 可在多个场景弱存在；
- 不影响 Reader 沉浸；
- Goose 文案保持品牌气质。

---

# F-0906 — Daily Drift Upgrade

## 目标

把 Daily Curiosity 升级为：

> Goose 每天带回来的故事。

---

## 当前问题

Daily Curiosity 更像普通推荐。

---

## v0.9 方向

Daily Drift：

- 一个奇怪问题；
- 一个历史事件；
- 一个冷知识；
- 一个宇宙现象；
- 一个被遗忘的人。

---

## UI

首页：

```text
Today's Drift
```

类似：

- 漂流瓶；
- Goose postcard；
- 编辑部推荐。

---

## 数据来源

优先：

- 系统 curated；
- AI generated；
- 节日 / 季节；
- 用户历史兴趣。

---

## Acceptance Criteria

- 每日存在新的 Drift；
- 用户可直接开始探索；
- Drift 风格符合 Goose 品牌。

---

# F-0907 — Collector Edition Covers

## 目标

增强封面的收藏感。

---

## 当前问题

v0.8 procedural cover 已具备基础封面能力。

但：

- 风格仍较单一；
- 收藏感不足。

---

## v0.9 升级

新增：

- Vintage Edition；
- Penguin Style；
- Sci-Fi Edition；
- Eastern Book Style；
- Nintendo-like Collection。

---

## 数据结构扩展

```ts
interface StoryCover {
  edition?: string;
  collection?: string;
  visualTheme?: string;
}
```

---

## 注意事项

仍然：

- 不使用 AI 图像生成；
- 不调用额外 Token；
- 保持 deterministic。

---

## Acceptance Criteria

- 不同故事拥有不同书籍气质；
- 同一 Shelf 可形成统一视觉系列；
- 用户产生收藏欲。

---

# F-0908 — Cross Device World Sync

## 目标

用户在任何设备拥有统一世界。

---

## 同步内容

- stories；
- shelves；
- bookmarks；
- reading progress；
- curiosity graph；
- preferences；
- Daily Drift state。

---

## 核心原则

不是：

> 同步文件。

而是：

> 同步整个故事宇宙。

---

## 技术要求

继续基于：

- Supabase snapshot sync；
- local-first；
- optimistic update。

避免：

- 重型实时协作；
- CRDT；
- 复杂多人系统。

---

## Acceptance Criteria

- 新设备登录后恢复 Shelf Universe；
- 阅读进度同步；
- Story Graph 同步；
- Shelf 排列同步。

---

# F-0909 — Exploration Feed

## 目标

增强探索入口。

---

## 注意

不是社交 Feed。

而是：

> 安静的编辑部书架。

---

## 内容

- Goose Picks；
- Community Curiosity；
- Deep Rabbit Hole；
- Seasonal Stories；
- Forgotten Stories。

---

## Acceptance Criteria

- 首页存在 Exploration Feed；
- 风格保持 editorial；
- 不出现点赞评论结构。

---

# F-0910 — Reading Session Mode

## 目标

让 Goose Book 更适合长时间沉浸阅读。

---

## 新增能力

- Session Timer；
- Focus Mode；
- Session Statistics；
- Continue Reading Reminder。

---

## 注意事项

不要 gamification。

不要：

- streak KPI；
- 成就系统；
- 焦虑驱动。

---

## Acceptance Criteria

- Reader 可进入沉浸 Session；
- UI 更安静；
- Session 结束后可继续探索。

---

# 6. 数据迁移

## DB_VERSION

IndexedDB：

```text
5 → 6
```

---

## 新增 Stores

```text
shelves
storyGraphCache
dailyDriftState
```

---

## Story Migration

旧 Story 自动补：

```ts
shelfIds: []
graphNodeId: uuid()
```

---

# 7. 推荐实现顺序

## Phase 1 — Universe Foundation

1. F-0901 Shelf Universe；
2. F-0902 Story Graph；
3. F-0903 Rabbit Hole Engine。

---

## Phase 2 — Reading Atmosphere

4. F-0904 Ambient Reader；
5. F-0905 Goose Presence；
6. F-0906 Daily Drift。

---

## Phase 3 — Collection & Sync

7. F-0907 Collector Covers；
8. F-0908 Cross Device World Sync；
9. F-0909 Exploration Feed；
10. F-0910 Reading Session。

---

# 8. 非目标

v0.9.0 不包含：

- 社交媒体系统；
- 评论；
- 点赞；
- ChatGPT 式聊天框；
- AI 助手；
- 多人协作；
- 原生 App；
- 复杂推荐算法；
- Web3 / NFT；
- 重型游戏化。

---

# 9. 风险与注意事项

## 9.1 Universe Complexity Risk

Story Graph 不应变成复杂知识图谱产品。

必须保持：

- 温暖；
- 轻盈；
- 探索感。

---

## 9.2 Ambient Risk

Ambient Reader 不应：

- 干扰阅读；
- 影响性能；
- 造成信息噪音。

---

## 9.3 Feed Risk

Exploration Feed 不应：

- 演化成社交平台；
- 演化成无限信息流。

---

# 10. 验收清单

- [ ] Library 已升级为 Shelf Universe。
- [ ] Story Graph 可视化可正常工作。
- [ ] Reader 底部存在 Rabbit Hole 推荐。
- [ ] 用户可持续探索多个 Story。
- [ ] Ambient Reader 正常工作。
- [ ] Goose 可弱存在于多个页面。
- [ ] Daily Drift 每日更新。
- [ ] Collector Covers 生效。
- [ ] 多设备可同步 Shelf Universe。
- [ ] Exploration Feed 已上线。
- [ ] Reader Session Mode 正常工作。

---

# 11. 建议新增文件

```text
src/components/library/ShelfView.tsx
src/components/library/ShelfCard.tsx
src/components/graph/StoryGraph.tsx
src/components/graph/GraphNode.tsx
src/components/reader/AmbientControls.tsx
src/components/goose/GooseMessage.tsx
src/components/home/DailyDrift.tsx
src/lib/services/shelfGenerator.ts
src/lib/services/rabbitHoleEngine.ts
src/lib/services/storyGraph.ts
src/lib/services/dailyDrift.ts
```

---

# 12. 建议修改文件

```text
src/types/story.ts
src/lib/stores/storyStore.ts
src/app/page.tsx
src/app/reader/page.tsx
src/app/library/page.tsx
src/app/settings/page.tsx
```

---

# 13. Open Questions

1. Shelf 是否允许用户完全自定义？
2. Story Graph 是否支持分享？
3. Daily Drift 是否完全 AI 生成？
4. Ambient Reader 是否需要音频预加载？
5. 是否允许用户隐藏 Goose Presence？

---

# 14. 总结

v0.9.0 的目标不是：

> “再增加几个功能”。

而是：

> 让 Goose Book 开始真正拥有世界感。

在 v0.9.0 完成后：

- Goose Book 会拥有 Shelf Universe；
- 会拥有 Story Graph；
- 会拥有 Rabbit Hole；
- 会拥有 Goose Personality；
- 会拥有探索沉浸感。

然后：

v1.0.0 将主要聚焦：

- 稳定性；
- 性能；
- 动效；
- 细节 polish；
- onboarding；
- PWA；
- SEO；
- 分享体验；
- 正式发布准备。
