# Goose Book — v0.7.0 Spec

**版本：** v0.7.0  
**阶段：** Cloud & PWA  
**优先级：** P2  
**状态：** 待实现  
**来源：** TASKS.md + 现有 PRD / Spec + 新增优化点

---
## 1. 阶段目标

提升跨设备连续性和离线可用性。

## 2. 范围

- PWA 支持
- Service Worker 离线缓存
- Supabase Auth + Database + Realtime
- 数据同步冲突处理

## 3. 功能规格

### F-0701：PWA 支持

**要求：**

- Web App Manifest。
- 安装到桌面 / 手机主屏幕。
- App Icon。
- 基础离线页面。
- 缓存静态资源。

**验收标准：**

- Chrome / Edge 可安装。
- iOS Safari 可添加到主屏幕。
- 离线打开时展示可用历史或离线提示。

---

### F-0702：Service Worker 离线缓存

**缓存策略：**

| 资源 | 策略 |
|---|---|
| 静态资源 | Cache First |
| API 请求 | Network First |
| 已读故事 | IndexedDB 本地持久化 |
| 分享页 | Network First + fallback |

**验收标准：**

- 离线时能阅读已缓存故事。
- 离线时不能生成新故事，但提示清晰。
- 恢复网络后可继续同步。

---

### F-0703：Supabase 云端同步

**同步对象：**

- 用户设置
- API Profile metadata，不同步明文 API Key
- 故事历史
- 收藏
- 好奇日记
- 知识图谱
- 分享链接状态
- 自定义叙事风格

**认证：** Supabase Auth，优先 Email Magic Link 或 OAuth。

**同步策略：**

- 默认本地优先。
- 登录后询问是否上传本地数据。
- 云端拉取后与本地合并。
- 使用 updatedAt 和实体版本号处理冲突。
- 冲突时保留两份或提示用户选择。

**验收标准：**

- 登录后多设备可同步故事历史。
- 本地数据不会在登录后被误删。
- API Key 不以明文上传。

## 4. 非目标

- 不做团队空间。
- 不做公开社区。
- 不做付费订阅系统。
