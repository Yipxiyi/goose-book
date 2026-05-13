# Goose Book — v0.1.0 Spec

**版本：** v0.1.0  
**阶段：** Foundation UX & Quality  
**优先级：** P0  
**状态：** 待实现  
**来源：** TASKS.md + 现有 PRD / Spec + 新增优化点

---
## 1. 阶段目标

先修正现有体验和基础配置问题，避免后续功能叠加后返工。本阶段以“可稳定使用、设置清晰、成本可见”为核心。

## 2. 范围

- 主题切换从设置页提升到 Nav Bar
- 故事语言设置改名为“故事语言偏好”，并扩展主流语种
- 默认阅读深度汉化，并补充层级说明
- 修复 / 重做 Token 用量统计
- 设置页 API 配置上方增加版本信息 Section
- API 配置默认折叠，支持多个 API 配置并手动切换
- IndexedDB 降级处理
- 单元测试、E2E 测试、基础性能优化
- 页面切换过渡动画
- 本地备份 / 恢复 MVP

## 3. 功能规格

### F-0101：Nav Bar 主题切换

**目标：** 将主题切换从设置页提升到全局导航栏，降低操作路径。

**要求：**

- Nav Bar 右侧增加主题切换按钮。
- 支持 Light / Dark / System 三种状态。
- 按钮图标需能表达当前状态：太阳、月亮、系统。
- 设置页可保留显示偏好摘要，但不再作为唯一入口。
- 用户切换后立即生效，并持久化到 preferencesStore。

**验收标准：**

- 任意页面都能通过 Nav Bar 切换主题。
- 刷新页面后主题保持一致。
- System 模式能跟随系统外观变化。

---

### F-0102：故事语言偏好扩展

**目标：** 将设置项从“故事语言”改为“故事语言偏好”，并扩展到更多主流语种。

**建议语种：**

| 语言 | Code |
|---|---|
| 简体中文 | zh-CN |
| 繁体中文 | zh-TW |
| English | en |
| 日本語 | ja |
| 한국어 | ko |
| Español | es |
| Français | fr |
| Deutsch | de |
| Italiano | it |
| Português | pt |
| Bahasa Indonesia | id |
| ภาษาไทย | th |
| Tiếng Việt | vi |
| العربية | ar |
| Русский | ru |

**要求：**

- UI 文案改为“故事语言偏好”。
- 该设置只影响故事生成语言，不强制改变 UI 语言。
- LLM prompt 中明确使用该语言生成故事。
- 支持“跟随界面语言”选项。

**验收标准：**

- 设置页可选择多语种故事语言偏好。
- 生成故事时语言符合所选偏好。
- 切换故事语言不影响已生成历史内容。

---

### F-0103：默认阅读深度汉化与说明

**目标：** 让用户理解 Egg / Gosling / Goose / Gaggle / V-Formation 各层级的含义。

**建议显示：**

| 原层级 | 中文名 | 说明 |
|---|---|---|
| Egg | 蛋壳速览 | 约 1 分钟，快速理解核心概念。 |
| Gosling | 小鹅入门 | 约 5 分钟，用轻量故事讲清基础脉络。 |
| Goose | 成鹅精读 | 约 15 分钟，完整展开背景、机制与例子。 |
| Gaggle | 鹅群深潜 | 约 30 分钟，结构化专题探索。 |
| V-Formation | 雁阵远航 | 约 2 小时，多分支兔子洞探索。 |

**要求：**

- 设置项名称使用中文：“默认阅读深度”。
- 下方展示层级说明，用户选择时能看到每个层级代表什么。
- Reader 页面也应在层级切换处提供轻量 tooltip 或说明。

**验收标准：**

- 设置页不再只显示英文层级名。
- 用户能从说明中判断自己该选哪个层级。
- 中英文 UI 下均有对应本地化文案。

---

### F-0104：Token 用量统计修复

**问题：** 当前 Token 用量统计疑似没有生效。

**目标：** 让 BYOK 用户能看到真实或可解释的 Token 使用情况。

**实现要求：**

- 优先读取模型 API 返回的 usage 字段。
- 如果流式返回不包含 usage，则在结束时调用统一估算逻辑。
- 区分 input tokens、output tokens、total tokens。
- 按 provider、model、storyId、createdAt 记录。
- 设置页展示：本次、今日、本月、累计用量。
- 深度模式单独统计消耗。

**数据结构建议：**

```ts
interface TokenUsageRecord {
  id: string
  provider: 'openai' | 'anthropic' | 'custom'
  model: string
  storyId?: string
  inputTokens: number
  outputTokens: number
  totalTokens: number
  estimated: boolean
  createdAt: string
}
```

**验收标准：**

- 每次生成故事后 Token 统计增加。
- API 无 usage 字段时仍有估算值，并标记 estimated。
- 设置页数据刷新准确。
- 清空历史时可选择是否同时清空 Token 记录。

---

### F-0105：版本信息 Section

**目标：** 在设置页 API 配置上方增加版本信息，方便用户与开发者排查问题。

**Section 位置：** 设置页顶部或 API 配置 Section 上方。

**展示字段：**

- 当前应用版本号
- 当前环境：development / production
- 当前存储模式：IndexedDB / LocalStorage / Memory
- 当前 API 状态：未配置 / 已配置 / 当前可用 / 最近测试失败
- 当前激活 Provider / Model
- 最近一次 API 连接测试时间

**验收标准：**

- 用户无需展开 API 配置即可看到当前 API 状态。
- 版本号来自统一配置，不允许硬编码散落在多个组件。
- API 测试失败时显示明确状态。

---

### F-0106：多 API 配置与默认折叠

**目标：** 改善 BYOK 配置体验，支持多个 API 方案并手动切换。

**要求：**

- API Section 配置完成后默认折叠。
- 支持保存多个 API Profile。
- 每个 Profile 包含：名称、Provider、Base URL、API Key、默认模型、是否启用。
- 支持手动切换当前激活 Profile。
- 支持测试连接。
- API Key 继续加密保存。
- 删除 Profile 前二次确认。

**数据结构建议：**

```ts
interface ApiProfile {
  id: string
  name: string
  provider: 'openai' | 'anthropic' | 'custom'
  baseUrl?: string
  encryptedApiKey: string
  defaultModel: string
  isActive: boolean
  lastTestedAt?: string
  lastTestStatus?: 'success' | 'failed'
  createdAt: string
  updatedAt: string
}
```

**验收标准：**

- 已配置 API 后，设置页默认只显示摘要状态。
- 用户可添加、编辑、删除、切换 API Profile。
- 生成故事时使用当前激活 Profile。
- 没有激活 Profile 时，生成入口提示用户先配置。

---

### F-0107：IndexedDB 降级处理

**目标：** 当 IndexedDB 不可用时，应用仍可运行基础功能。

**降级顺序：** IndexedDB → LocalStorage → Memory。

**验收标准：**

- IndexedDB 初始化失败不白屏。
- 设置页版本信息中显示当前存储模式。
- 存储容量不足时提示导出 / 清理。

---

### F-0108：测试与性能基础

**要求：**

- 引入 Vitest，覆盖 storyEngine、preferencesStore、storageService、tokenUsageService。
- 引入 Playwright，覆盖设置 API → 生成故事 → 阅读 → 导出主路径。
- 历史 / 收藏列表使用虚拟化或分页。
- 页面切换加入轻量 transition，并遵守 prefers-reduced-motion。

**验收标准：**

- `npm run test` 可运行。
- `npm run e2e` 可运行。
- 1000 条历史记录滚动不卡顿。

---

### F-0109：本地备份 / 恢复 MVP

**目标：** 在云同步前先提供最低成本的数据安全方案。

**要求：**

- 支持导出全部本地数据为 JSON。
- 支持从 JSON 恢复。
- 恢复前展示故事数、收藏数、设置项数。
- 恢复策略支持“合并”和“覆盖”。

**验收标准：**

- 用户可完成一次完整备份与恢复。
- 无效 JSON 不会破坏现有数据。

## 4. 非目标

- 不实现链接导入。
- 不实现分享链接。
- 不实现云同步。
- 不实现 V-Formation 正文生成。

## 5. 待确认

- 当前正式版本号是否由 `package.json` 读取，还是需要单独维护 `appVersion` 配置。
