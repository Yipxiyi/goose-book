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

### 2026-06-08 - v0.24.2 Cloud Sync Auth Recovery

#### Summary

修复生产云同步 Magic Link 失败后显示 `{}` 的错误呈现问题，并完成 Supabase 项目侧恢复：`Goose Book` Supabase 项目从 `INACTIVE` 恢复到 `ACTIVE_HEALTHY`，补上官方同步表迁移，生产 Magic Link 请求恢复为 `HTTP 200`.

#### Changed Files

- `src/app/api/sync/magic-link/route.ts` — 规范化 Supabase Auth 空对象、邮件授权、Magic Link 邮件发送和限流类错误。
- `src/components/sync/CloudSyncPanel.tsx` — 前端同步错误解析支持对象型错误，避免显示 `{}` / `[object Object]`。
- `tests/unit/syncMagicLinkRoute.test.ts` — 增加空对象错误和默认 SMTP 授权失败的回归覆盖。
- `package.json` / `package-lock.json` — 版本升级到 `0.24.2`。

#### Key Decisions

- 代码侧只修错误呈现和失败分类；实际 Magic Link 恢复依赖 Supabase 项目恢复和 Auth 服务可用性。
- 应用仓库已有的 `goose_book_official_sync` 迁移，创建 `public.user_snapshots` 并开启 RLS，避免登录后同步读写缺表。

#### Verification

- Supabase Plugin：项目 `lnsnhrpgtlqjtvqhmhic` 状态为 `ACTIVE_HEALTHY`。
- Supabase Plugin：`public.user_snapshots` 存在，RLS 已开启。
- Production API probe：`POST https://goose-book.pages.dev/api/sync/magic-link` 对 `yipxiyi@outlook.com` 返回 `HTTP 200 {"ok":true}`。
- Supabase Auth logs：`/otp` status `200`，`mail.send` to `yipxiyi@outlook.com`，`mail_type=magic_link`。
- `npm run lint`
- `npm run test`
- `npm run cf:pages:bundle`

#### Remaining Work

- 为正式长期生产使用配置 Supabase Auth custom SMTP，避免默认 Supabase 邮件服务的团队成员限制、低限流和 best-effort 投递风险。

### 2026-06-08 - v0.24.1 Login And Mobile Settings Fix

#### Summary

修复生产环境云同步邮箱登录在浏览器端直接请求 Supabase Auth 时出现 `Failed to fetch` / Safari `Load failed` 的问题，并补回改版后移动端缺失的设置入口。版本升级到 `0.24.1`，作为小版本修复 PR。

#### Changed Files

- `src/app/api/sync/magic-link/route.ts` — 新增同源 Magic Link API，由服务端代理调用官方 Supabase Auth，并限制回跳到同源 Profile。
- `src/components/sync/CloudSyncPanel.tsx` / `src/lib/services/supabaseSync.ts` — 登录邮件发送改为同源 API，网络失败显示明确本地数据不受影响提示，并在浏览器端复用 Supabase client。
- `src/components/layout/Navigation.tsx` — 移动端 Header 增加设置入口，`/settings` 移动标题显示为“设置 / Settings”。
- `package.json` / `package-lock.json` — 版本升级到 `0.24.1`。

#### Key Decisions

- 本次只修 Magic Link 发送链路与移动设置入口，不重写完整云同步读写代理。
- 如果 Cloudflare runtime 也无法访问 Supabase，剩余问题归入 Supabase / Cloudflare 网络或 DNS 配置排查。
- 按 PR release flow 推送 `release/v0.24.1-login-settings-fix`，不直接推 `main`。

#### Verification

- `npm run lint`
- `npm run test`
- `npm run cf:pages:bundle`
- Browser mobile 390px：首页 Header 显示设置齿轮，点击进入 `/settings`，移动标题显示“设置”。
- Local API probe：`POST /api/sync/magic-link` 使用相对 `/profile?sync=callback` 回跳时返回受控 JSON；当前网络下 Supabase 不可达时返回 `502` 与官方云同步暂不可达提示。

#### Remaining Work

- PR 合并、Cloudflare production deploy、`v0.24.1` tag 与 GitHub Release 待执行。

### 2026-05-27 - v0.24.0 Review Comment UX Polish

#### Summary

按浏览器标注反馈收敛 v0.24.0：Explore 快速生成、Library 分页与书架整理、Reader 操作菜单和阅读分页、Workspace 写作助手、GooseHub 搜索/横向预览、公开分享页和发布向导做成一轮可发布的体验修正。

#### Changed Files

- `package.json` / `package-lock.json` / `public/sw.js` — 版本与 PWA cache namespace 升级到 `0.24.0`。
- `src/app/explore/page.tsx` / `src/lib/services/exploreInspiration.ts` — 输入框改为多行，生成支持暂停，灵感卡片复用每日好奇刷新逻辑，提示模板插入完整补充 Prompt，高级设置新增文体选择。
- `src/app/library/page.tsx` — 移除重复入口和预览侧栏，书架与全部故事分页，加入书架弹框提升到页面级，故事卡片增加开始阅读。
- `src/app/reader/page.tsx` / `src/components/reader/ReaderToolbar.tsx` — 目录与分页逻辑修正，低频操作菜单分组，阅读设置改为居中弹框，结尾推荐与好奇链接合并且只在最后一页展示。
- `src/components/workspace/*` / `src/components/publishing/GitHubPublishWizard.tsx` — 写作助手卡片整合，保存逻辑收敛，发布前 GitHub 绑定 gating，补充封面上传和版权说明。
- `src/components/goosehub/GooseHubDashboard.tsx` / `src/components/share/*` / `src/app/profile/page.tsx` / `src/app/settings/page.tsx` — GooseHub 搜索位置与横向遮罩、公开分享页动作菜单、Profile 发布区排序、自定义叙事风格卡片显示条件。

#### Verification

- `npm run test`
- `npm run lint`
- `npm run build`
- `npm run cf:pages:bundle`
- Playwright local smoke at 1440px: `/`, `/explore`, `/library`, `/reader`, `/workspace`, `/goosehub`, `/settings`, `/profile`, `/share/fd721abd-75d8-4a53-a03f-6f707d22a6ab` returned 200, with no horizontal overflow.
- 待执行：PR checks、production deploy、`v0.24.0` GitHub Release。

---

### 2026-05-26 - v0.23.0 Desktop Web UI/UX Optimization

#### Summary

落地 Goose Book 0.23 桌面 Web UI/UX 优化：重构桌面导航信息架构，Home 改为三栏工作台，Explore 聚焦快速生成，Reader 默认阅读优先，Workspace 改为 editor-first，Library 承接图书管理与视图切换。

#### Changed Files

- `docs/specs/goose-book-web-ui-spec-0.23.md` — 归档 v0.23 桌面 Web UI/UX spec。
- `package.json` / `package-lock.json` / `public/sw.js` — 版本与 PWA cache namespace 升级到 `0.23.0`。
- `src/components/layout/Navigation.tsx` / `ClientLayout.tsx` — 桌面导航新增 Explore / Library / Workspace / GooseHub 信息架构，Settings 收进 Profile 菜单，工具型页面隐藏全局 footer。
- `src/app/page.tsx` — 桌面 Home 改为三栏 Dashboard，首屏前置 Continue Reading、主行动、Daily Drift 与 GooseHub 活动。
- `src/app/explore/page.tsx` — Explore 桌面端移除默认书架/图书管理视图，改为提示模板、灵感、最近主题与可展开高级生成设置。
- `src/app/library/page.tsx` — Library 增加桌面视图导航与右侧图书 metadata preview，承接收藏、最近阅读、草稿等管理入口。
- `src/app/reader/page.tsx` — Reader 桌面端改为阅读优先 toolbar，发布、导出、收藏、Workspace 等低频操作进入 More，正文 surface 降低卡片感。
- `src/components/workspace/WorkspaceShell.tsx` / `AgentControlPanel.tsx` — Workspace 顶部操作降噪，保存状态改为状态展示，AI 面板默认收起并保留核心写作动作。

#### Key Decisions

- v0.23 不做全量重写，也不新增依赖；按最短可发布路径落地桌面信息架构和关键页面体验。
- Performance / virtualization 先通过分页、收起面板和 lazy visibility 降低默认渲染压力，暂不引入虚拟列表库。
- Explore 不再承担图书管理；书架、收藏、最近阅读和 metadata preview 统一归到 Library。

#### Verification

- `npm run lint`
- `npm run test`
- `npm run build`
- `npm run cf:pages:bundle`
- Playwright desktop QA at 1440px: Home / Explore / Library / Reader route / Workspace route had no horizontal overflow; Explore advanced panel and Library desktop views rendered correctly.
- 待执行：PR checks / production deploy / `v0.23.0` GitHub Release。

#### Remaining Work

- PR 合并、Cloudflare production deploy、`v0.23.0` tag 与 GitHub Release 待执行。

### 2026-05-26 - v0.22.0 Mobile UI/UX Optimization

#### Summary

开始落地 Goose Book 0.22 移动端 UI/UX 优化：移动端导航、Reader、Explore、Home 与 Workspace 按 mobile-first 方向收敛，减少桌面缩放式布局和低频操作常驻暴露。

#### Changed Files

- `docs/specs/goose-book-mobile-ui-spec-0.22.md` — 归档 v0.22 移动端 UI/UX spec。
- `package.json` / `package-lock.json` / `public/sw.js` — 版本与 PWA cache namespace 升级到 `0.22.0`。
- `src/components/layout/Navigation.tsx` / `ClientLayout.tsx` — 新增移动端简化 Header、Bottom Tab，并在 Reader / Workspace 隐藏全局移动导航。
- `src/components/shared/BottomSheet.tsx` — 新增移动端 bottom sheet 基础组件。
- `src/app/reader/page.tsx` — Reader 移动端改为页面级 Top Bar、底部阅读工具栏与 More / Contents / Settings / Bookmarks sheets。
- `src/components/workspace/WorkspaceShell.tsx` — Workspace 移动端改为 editor-first，章节 / AI / Workflow / More 进入底部 Dock，并支持 Focus Writing。
- `src/app/explore/page.tsx` / `src/app/page.tsx` — Explore 移动端输入和 Generate 前置，Advanced 折叠；Home 移动端首屏收敛并前置 Continue Reading。

#### Key Decisions

- v0.22 只处理移动端体验，不提前吞并 v0.23 的桌面信息架构重构。
- 低频操作采用 bottom sheet / more menu / progressive disclosure，保留现有业务能力但降低默认视觉权重。
- 不新增第三方依赖；移动端长列表先采用分页、折叠与懒加载策略，虚拟化如需引库另行确认。

#### Verification

- `npm run lint`
- `npm run test`
- `npm run build`
- `npm run cf:pages:bundle`
- `git diff --check`
- Playwright mobile QA at 390px: Home / Explore / Workspace / Reader had no horizontal overflow; Explore Advanced, Workspace More Dock, and Reader More Sheet opened correctly.
- 待执行：PR checks / production deploy / `v0.22.0` GitHub Release。

#### Remaining Work

- GitHub CLI 当前 token 失效；PR / tag / GitHub Release 前需要重新认证。

### 2026-05-26 - v0.21.0 Custom Covers, Comments, and Ratings

#### Summary

实现 Goose Book 0.21：GitHub 发布流程支持自定义上传封面、GitHub Discussions 评论与评分配置；公开阅读页和 GooseHub 卡片可读取上传封面、评分摘要与互动配置；Profile 增加 My Publications 管理本地 GitHub 发布记录。

#### Changed Files

- `src/components/publishing/GitHubPublishWizard.tsx` / `GitHubPublishingCard.tsx` — 发布向导新增封面与互动步骤，Profile 增加 My Publications。
- `src/lib/services/publicationPackage.ts` / `publishedCover.ts` / `goosehubRatings.ts` — 新增上传封面打包、封面 metadata、评分 marker 与聚合。
- `src/lib/server/githubDiscussions.ts` / `src/app/api/goosehub/comments/*` / `src/app/api/goosehub/ratings/*` — 新增 GitHub Discussions GraphQL 评论与评分 API。
- `src/components/share/PublicInteractionPanel.tsx` / `PublicReaderShell.tsx` / `RegistryBookCard.tsx` — 公开阅读页和 GooseHub 显示上传封面、评论、评分。
- `src/types/story.ts` / `package.json` / `package-lock.json` / `public/sw.js` — 类型、版本与 PWA cache namespace 升级到 `0.21.0`。
- `docs/specs/goose-book-0.21-custom-cover-comments-ratings-spec.md` — 归档 v0.21 spec。

#### Key Decisions

- 评论和评分只使用作者仓库的 GitHub Discussions，不使用 Issues fallback，也不新增 Supabase 社交数据表。
- 上传封面使用浏览器 Canvas 裁剪和 WebP 输出，不新增图像处理依赖。
- 评分以结构化 marker 写入独立 ratings Discussion；展示层聚合每个 GitHub 用户的最新评分。
- 旧 v0.20 publication/share 数据保持兼容，新增字段全部为 optional。

#### Verification

- 待执行：targeted unit tests / `npm run lint` / `npm run test` / `npm run cf:pages:bundle` / PR checks / production deploy / `v0.21.0` GitHub Release。

#### Remaining Work

- 生产发布后检查 GitHub App OAuth scopes 与目标仓库 Discussions 权限。
- 如需强一致远端开关，后续可增加 My Publications 对 `metadata.json` 的远端更新与 Discussion close/reopen。

### 2026-05-25 - v0.20.0 GitHub Publishing MVP

#### Summary

落地 Goose Book 0.20 用户自有 GitHub 仓库发布 MVP：Profile 可连接 GitHub，Reader / Workspace 可将 Story 或 BookProject 打包为标准公开出版包，自动创建并上传到用户仓库；权限或部署配置不足时提供 ZIP 手动发布 fallback。正文不写入 Supabase，只保存本地 publication metadata。

#### Changed Files

- `src/components/publishing/GitHubPublishWizard.tsx` / `GitHubPublishingCard.tsx` — 新增 GitHub 连接卡片与五步发布向导。
- `src/lib/services/publicationPackage.ts` / `publicationSafety.ts` / `githubPublishing.ts` / `githubConnection.ts` — 新增出版包、安全扫描、GitHub 发布与连接客户端能力。
- `src/lib/server/githubAuth.ts` / `githubPublishing.ts` / `src/app/api/github/*` — 新增 GitHub App OAuth、HttpOnly 加密 session、权限测试与发布 API。
- `src/lib/storage/indexeddb.ts` / `src/types/story.ts` — 新增 GitHub connection 与 publication record 类型和本地存储。
- `src/app/reader/page.tsx` / `src/components/workspace/*` / `src/app/profile/page.tsx` — 接入 GitHub 发布入口。
- `package.json` / `package-lock.json` / `public/sw.js` — 版本与 PWA cache namespace 升级到 `0.20.0`。
- `docs/specs/goose-book-0.20-github-publishing-spec.md` — 归档本轮实现 spec。

#### Key Decisions

- 0.20 使用 GitHub App / OAuth web flow；token 只进入服务端加密 HttpOnly cookie，前端和 LocalStorage 只保存 GitHub 连接元数据。
- 默认一书一仓库；`unlisted` 使用公开 GitHub repo 但不进入 GooseHub 索引，`private` 使用私有 repo。
- 自动发布失败不阻断用户；发布包可下载为 ZIP，用户可以手动上传到 GitHub。
- 不做 GooseHub full indexing / ranking，不新增 Supabase 正文存储。

#### Verification

- `npm run test -- tests/unit/publicationPackage.test.ts tests/unit/githubPublishing.test.ts tests/unit/storage.test.ts`
- `npm run lint`
- `npm run test`
- `npm run cf:pages:bundle`
- `git diff --check`
- 待执行：PR / CI / Cloudflare production deploy / `v0.20.0` GitHub Release。

#### Remaining Work

- 生产环境需要配置 `GITHUB_APP_CLIENT_ID`、`GITHUB_APP_CLIENT_SECRET`、`GITHUB_APP_SLUG`、`GITHUB_SESSION_SECRET` 后才能启用自动 GitHub 发布。
- GitHub PR / CI / Cloudflare preview / production deploy / GitHub Release 待执行。

### 2026-05-20 - Node 22 / Next 16 Cloudflare Runtime Upgrade

#### Summary

升级 Goose Book 的运行与部署链路到 Node 22、Next 16、OpenNext Cloudflare 1.19 和 Wrangler 4.93，并迁移 lint 到 ESLint flat config。同步修复 GooseHub 图书卡片缺少标题的问题，保证公开分享后的图书能在 GooseHub 中以标题被发现。

#### Changed Files

- `package.json` / `package-lock.json` — 版本提升到 `0.19.0`，升级 Next / OpenNext / Wrangler / ESLint 依赖，并将 Node engine 提升到 `>=22.0.0`。
- `.github/workflows/ci.yml` / `.github/workflows/deploy.yml` — CI 与生产部署切到 Node `22.22.3`。
- `eslint.config.mjs` / `.eslintrc.json` — 迁移到 ESLint flat config，兼容 Next 16 lint 栈。
- `tsconfig.json` / `next-env.d.ts` — 接受 Next 16 build 生成的 TypeScript 配置更新。
- `.github/dependabot.yml` — Node 22 迁移后暂停 npm Dependabot version updates，避免继续生成 lockfile 不可安装的依赖 PR；GitHub Actions 更新仍保留。
- `public/sw.js` — 更新 PWA cache namespace 到 `v0.19.0`。
- `src/components/goosehub/RegistryBookCard.tsx` — 恢复公开图书标题展示。
- `src/components/share/AuthorCard.tsx` — 移除迁移后不再需要的 lint disable 注释。

#### Key Decisions

- 使用 ESLint 9 而不是 Dependabot 建议的 ESLint 10；Next 16 的插件链仍明确声明支持 ESLint 9，ESLint 10 会产生 peer dependency 冲突。
- 不在本轮重构历史 React effect 模式；Next 16 新增的 React compiler lint 规则暂时关闭，避免依赖迁移变成大范围行为重写。
- Node 22 是 Wrangler 4.93 的运行前提，CI / deploy / local verification 必须保持一致。
- npm 依赖升级暂时改为维护分支手动执行；Dependabot 自动 npm PR 已连续生成不可通过 `npm ci` 的 lockfile。

#### Verification

- `npm run lint`
- `npm run security:audit`
- `npm run test`
- `npm run build`
- `npm run cf:pages:bundle`
- `npm run e2e`

#### Remaining Work

- GitHub PR / CI / Cloudflare preview / production deploy / GitHub Release 待执行。

### 2026-05-20 - Dependabot Noise Control

#### Summary

收敛 Dependabot npm 更新策略，避免 Next / ESLint / marked / React / Tailwind / TypeScript 等大版本升级反复自动生成失败 PR，并暂时屏蔽需要 Node 22 迁移配套处理的 Wrangler 4.90+ 更新。

#### Changed Files

- `.github/dependabot.yml` — 降低 npm open PR 上限，移除高风险 runtime 混合分组，改为仅合并 patch 更新，并忽略需要专门迁移的大版本更新。

#### Key Decisions

- 当前不把 Next 16、ESLint 10、marked 18 等大版本升级作为 Dependabot 日常 PR 处理；后续需要单独开维护分支做兼容迁移和 Cloudflare 验证。
- GitHub Actions 依赖更新仍保持 weekly；npm patch 更新仍允许自动生成，但数量被限制。

#### Verification

- `gh pr list --state open`
- `npm outdated --json`
- `npm view next@16.2.6 engines peerDependencies version`
- `npm view wrangler@4.93.0 engines peerDependencies version`
- `ruby -e 'require "yaml"; YAML.load_file(".github/dependabot.yml")'`
- `git diff --check`

#### Remaining Work

- 如需升级 Next 16 / Node 22 / Wrangler / OpenNext，单独创建维护分支执行，不走自动 Dependabot 合并。

### 2026-05-19 - Goose Workspace 0.18.1 Workflow Safety Fixes

#### Summary

修复 0.18 Workflow Sidebar 代码审查发现的自动化合并风险：AI 运行期间用户继续编辑正文时不再被返回结果覆盖，结构/大纲生成不再截断已有额外章节，资产建议会同步 Story Graph，Workflow Sidebar 的导出动作会正确完成 export 步骤并推进到发布入口。

#### Changed Files

- `src/lib/services/workspaceAutomation.ts` — 新增 automation 结果安全合并，保留并发编辑、保留额外章节，并为 AI 生成角色/设定同步 Story Graph 节点。
- `src/components/workspace/WorkspaceShell.tsx` — 自动化结果合并到最新草稿；Workflow 导出成功后标记 export 步骤完成并推进 GooseHub Publish。
- `tests/unit/workspaceAutomation.test.ts` — 覆盖章节截断保护、并发正文编辑保护和资产图谱同步。
- `package.json` / `package-lock.json` / `public/sw.js` — patch 版本与 PWA cache namespace 更新到 `0.18.1`。

#### Key Decisions

- 本次为 bugfix patch，不改变 0.18 的产品范围和数据结构。
- AI 写作输出在冲突时写入 Writer Memory，不盲目覆盖作者后续手动输入。

#### Verification

- `npm run test`
- `npm run lint`
- `npm run build`
- `npm run cf:pages:bundle`
- `npm run e2e -- tests/e2e/workspace.spec.ts`
- 待执行：production deploy / GitHub Release 检查。

#### Remaining Work

- 待执行：推送 PR / 合并 main / tag `v0.18.1` 后验证生产部署与 GitHub Release workflow。

### 2026-05-19 - Goose Workspace 0.18 Workflow Sidebar

#### Summary

按 0.18 spec 将 Goose Workspace 右侧栏从分散工具面板重组为 `PLAN / WRITE / REVIEW / PUBLISH` Workflow Sidebar，并接入真实 BYOK AI 自动化：项目定位、结构/大纲、资产建议、章节写作、审查报告和出版包都通过统一 workflow action 执行。

#### Changed Files

- `src/types/story.ts` — 新增 Workspace workflow 状态、步骤、动作、建议和 0.18 出版元数据字段。
- `docs/specs/goose-workspace-0.18-workflow-sidebar-spec.md` — 归档本次 0.18 Workflow Sidebar spec。
- `src/lib/services/workspaceWorkflow.ts` / `workspaceAutomation.ts` — 新增 workflow 条件步骤、推荐动作和结构化 AI 自动化合并逻辑。
- `src/lib/services/writingPipeline.ts` / `src/components/workspace/WorkspaceShell.tsx` / `AgentControlPanel.tsx` — 归一化旧项目 workflow 状态，接入自动化执行，并替换为四阶段 Workflow Sidebar。
- `package.json` / `package-lock.json` / `public/sw.js` — 版本与 PWA cache namespace 更新到 `0.18.0`。
- `tests/unit/workspaceWorkflow.test.ts` / `workspaceAutomation.test.ts` / `tests/e2e/workspace.spec.ts` — 覆盖 workflow 归一化、条件步骤、AI 自动化合并和新侧栏主流程。

#### Key Decisions

- 0.18 按完整自动化落地，但仍保持本地优先、BYOK、人工发布确认和并发编辑不盲目覆盖正文的边界。
- 不新增依赖；AI 结构化结果优先 JSON 解析，失败时将原始输出保存为 Writer Memory 或 workflow suggestion，避免丢失结果。
- Export / Publish 继续复用现有导出和公开发布流程，只把入口纳入 Workflow Sidebar。

#### Verification

- `npm run test`
- `npm run lint`
- `npm run build`
- `npm run e2e -- tests/e2e/workspace.spec.ts`

#### Remaining Work

- 无已知遗留项。

### 2026-05-13 - Review Comment UI and Publishing Polish

#### Summary

按 Codex diff comments 收敛 Workspace、GooseHub、公开分享页、Settings 和 Profile 的产品细节：让章节状态驱动写作阶段进度，统一下拉框 padding，重组 Writer Memory，修复发布弹框打开位置，并把公开分享页拆成“落地页 + 阅读页”。

#### Changed Files

- `src/components/workspace/WritingCanvas.tsx` / `AgentControlPanel.tsx` / `WorkspaceShell.tsx` — 章节状态同步 pipeline stage，Writer Memory 专注作者记忆，发布作者默认读取用户昵称。
- `src/components/publishing/PublishDialog.tsx` / `src/app/globals.css` — 发布弹框打开时聚焦容器并统一 `gb-select` 下拉框样式。
- `src/components/goosehub/GooseHubDashboard.tsx` / `RegistryBookCard.tsx` / `RegistrySearch.tsx` / `src/lib/services/goosehubRegistry.ts` — GooseHub hero 插图位置、社区分享话术、精选书架汉化和真实封面展示。
- `src/components/share/PublicReaderShell.tsx` / `PublicReaderActions.tsx` / `AuthorCard.tsx` / `src/app/share/[id]/read/page.tsx` — 公开页移除正文展示，新增阅读入口、保存到我的所有图书弹框、中文标题与真实封面。
- `src/lib/services/publishing.ts` / `tests/unit/publishing.test.ts` — 公开摘要改为元信息摘要，不再直接使用正文内容。
- `src/app/settings/page.tsx` / `src/components/sync/CloudSyncPanel.tsx` / `src/components/reader/ReaderToolbar.tsx` / `src/app/explore/page.tsx` — 合并深度探索说明，云同步详情仅在选择云同步后显示，并补齐下拉框样式一致性。

#### Key Decisions

- `/share/[id]` 作为公开详情页，只展示摘要和目录；正文保留在 `/share/[id]/read`。
- 保存公开图书先进入“我的所有图书”，书架选择作为附加动作，不改变现有书架模型。
- 公开摘要优先使用 subtitle / keyTakeaway / topic fallback，避免把正文或 markdown 原文塞进摘要。

#### Verification

- Browser: GooseHub hero copy / curated shelves, Share landing + read route, save modal, Workspace stage / Writer Memory / publish dialog, Settings deep exploration, Profile cloud-sync toggle.
- `npm run lint`
- `npm run test`
- `npm run build`

#### Remaining Work

- 无已知遗留项。

### 2026-05-13 - v0.17.2 Settings / Journey Visual Convergence

#### Summary

解决 v0.17.1 发布后记录的非阻塞视觉债：Settings 与 Journey 的历史 gray surface、控制台式描边按钮和冷色图谱节点收敛到 Goose Book 的暖纸面、鹅黄主操作与书本化信息层级。

#### Changed Files

- `src/app/settings/page.tsx` — 设置页 tab、区块、表单、弹窗、备份/导出、阅读/叙事配置等面板统一使用 `gb-*` 暖色组件样式。
- `src/components/journey/JourneyDashboard.tsx` — 日记/图谱/路径视图统一卡片、chip、按钮和空状态样式，并移除重复 subtitle。
- `src/components/journey/KnowledgeGraphCanvas.tsx` — 图谱容器、侧栏、移动节点列表和节点/边颜色切换到品牌暖色系。
- `package.json` / `package-lock.json` / `public/sw.js` — 版本与 PWA cache namespace 更新到 `0.17.2`。

#### Key Decisions

- 不改 Settings / Journey 的状态管理、数据结构或路由，只做组件级视觉收敛。
- 知识图谱仍保留 topic/story/tag 的区分，但用鹅黄、深金和 muted ink 替代绿色/靛蓝的控制台配色。

#### Verification

- Browser: Settings desktop, Journey embedded desktop, API modal desktop, Journey mobile, Graph mobile.
- `npm run lint`
- `npm run test`
- `npm run build`
- `git diff --check`

#### Remaining Work

- 无已知 Settings / Journey 视觉收敛遗留项。

### 2026-05-13 - v0.17.1 Design System UI/UX Polish

#### Summary

基于 `docs/DESIGN.md` 和 `docs/BRAND.md` 对全站 UI/UX 做发布前审查与细节修复：统一 “Turn curiosity into books / 把好奇心变成书” 产品口径，收紧移动导航、Public Share 深色与双语显示、Reader icon-only 可访问性、Workspace 中间断点滚动行为和 reduced-motion 支持。

#### Changed Files

- `src/lib/i18n/translations.ts` / `src/app/layout.tsx` / `src/app/manifest.ts` / `src/components/layout/ClientLayout.tsx` — 统一品牌主张与 manifest 描述
- `src/components/layout/Navigation.tsx` — 移动端导航改为稳定图标布局，并为首屏 logo 加 `priority`
- `src/components/share/PublicReaderShell.tsx` — 增加公开阅读页语言标签映射与 dark mode 样式
- `src/app/reader/page.tsx` — 为 Reader icon-only 收藏/导出按钮补充 `aria-label`
- `src/components/library/ShelfCard.tsx` — 使用 Phosphor `CaretDown` 替代文本符号
- `src/components/workspace/WorkspaceShell.tsx` / `src/components/workspace/AgentControlPanel.tsx` — 将 sticky 与内部滚动断点收敛到 `xl`
- `src/app/globals.css` — 增加 `prefers-reduced-motion` 降级规则
- `package.json` / `package-lock.json` / `public/sw.js` — 版本与 PWA cache namespace 更新到 `0.17.1`

#### Key Decisions

- 不在本轮重写 Settings/Journey；先修影响规范合规、移动可用性、可访问性和发布一致性的最小高价值问题。
- “故事”仍保留为内容对象语言；产品级 slogan 与元信息统一为 “books / 书”。

#### Verification

- Browser: desktop + mobile route screenshots for Home, Explore, Library, Reader, Workspace, GooseHub, Journey, Graph, Settings, Profile, legal/offline, share missing, author missing
- Browser: 320px mobile navigation check
- `npm run lint`
- `/opt/homebrew/opt/node@20/bin/npm run test`
- `npm run build`
- `/opt/homebrew/opt/node@20/bin/npm run cf:pages:bundle`
- `git diff --check`

#### Remaining Work

- Settings / Journey 仍有较多历史 gray surface 与控制台气质，建议后续单独做一次组件级视觉收敛，不在本轮发布里大改。

### 2026-05-13 - Release Workflow Governance Patch

#### Summary

将 Goose Book 发版流程固化到项目文档：默认使用 PR-based release flow，只有用户明确要求时才允许 direct release；GitHub Release notes 统一采用 OpenArc 简洁结构，避免只保留自动生成的 compare 链接。

#### Changed Files

- `AGENTS.md` — 补充默认 PR 发版、direct release 授权边界、tag / deploy / release 检查和 release notes 模板要求
- `docs/PROJECT_BRIEF.md` — 在短上下文入口中加入发布流程摘要

#### Key Decisions

- 项目级规则必须写入 repo 文档，不能只依赖本地 Codex memory。
- Release notes 默认使用 `Added` / `Changed` / `Other` / `Full Changelog`，保持短而清晰。

#### Verification

- `git diff --check`

#### Remaining Work

- 下次正式发版时按该流程创建 release branch 和 PR，除非用户明确要求跳过 PR 直接上线。

### 2026-05-13 - v0.17.0 Goose Workspace Publishing Pipeline

#### Summary

按 `docs/specs/goose-workspace-0.17-spec.md` 将 Goose Workspace 从基础写作空间推进到轻量出版管线：补齐项目级写作设定、Style Guide、参考素材、Quality Pass 报告、Publishing Preparation 和 Workspace 导出入口。实现保持本地优先和人工审批原则，检查结果只生成可处理报告，不自动覆盖正文。

#### Changed Files

- `src/types/story.ts` — 扩展 `BookProject`、章节、Style Guide、参考素材、ReviewReport 和 Publishing metadata 类型
- `src/lib/services/writingPipeline.ts` — 补齐 0.17 字段默认值/归一化、快照持久化、质量检查报告生成和 Workspace export source references
- `src/lib/services/workspaceSkills.ts` — 将 Style Guide、参考素材和 previous chapters 纳入 Workspace AI 技能上下文
- `src/components/workspace/AgentControlPanel.tsx` — 新增项目设定、Style Guide、参考素材、Quality Passes、检查报告和 Publishing Preparation 面板
- `src/components/workspace/WorkspaceShell.tsx` — 新增 Workspace 图书导出入口
- `src/lib/stores/storyStore.ts` — 删除 BookProject 时同步清理派生 `workspace-*` Story
- `tests/unit/writingPipeline.test.ts` / `tests/e2e/workspace.spec.ts` — 覆盖 0.17 字段归一化、质量报告和 Workspace UI 新流程
- `docs/plans/2026-05-13-goose-workspace-0.17-delivery.md` — 新增 0.17 OpenArc 实施计划
- `package.json` / `package-lock.json` / `public/sw.js` — 版本与 PWA cache namespace 更新到 `0.17.0`

#### Key Decisions

- 不新增 IndexedDB object store；ReviewReport 内嵌在 `BookProject`，避免扩大迁移面。
- 不引入自治 agent；Quality Passes 是透明、可处理、需要用户批准的检查报告。
- Workspace 导出复用现有 `ExportService`，通过 `createStoryFromBookProject` 转换为 Reader/export 可用结构。
- 私有 Workspace 参考素材、Writer Memory 和 ReviewReport 不进入公开发布版本。

#### Verification

- `npx tsc --noEmit`
- `npm run lint`
- `npm run test`
- `npm run build`
- `npm run e2e`
- `npm run cf:pages:bundle`
- `npm run security:audit` (high-level gate passed; npm still reports moderate PostCSS advisory via Next/OpenNext dependency chain)
- `git diff --check`

#### Remaining Work

- 后续版本可继续补章节 merge/archive、段落选区编辑、更完整的封面模板系统，以及 AI 生成真实章节树的深度大纲能力。

### 2026-05-13 - OpenArc Physical Structure Migration

#### Summary

使用 OpenArc 对项目治理结构进行审查，并完成物理结构迁移：将 versioned specs、plans、assets 和根目录 legacy PRD/SPEC 收敛到 OpenArc 目标目录，同时全仓更新引用路径。按用户要求，不创建 `CHANGELOG.md` / `CONTRIBUTING.md`，沿用现有 README / SECURITY / `docs/CHANGELOG_AI.md` 框架。

#### Changed Files

- `docs/PROJECT_BRIEF.md` — 新增 OpenArc 风格项目简报，作为短上下文入口
- `docs/MIGRATION_OPENARC.md` — 新增结构审查、文件映射、冲突和需确认迁移项
- `docs/specs/` — 承接全部版本规格文档
- `docs/plans/` — 承接全部计划文档
- `docs/tasks/README.md` — 桥接到 `docs/TASKS.md`
- `docs/archive/README.md` / `docs/archive/legacy/` — 归档根目录旧 PRD/SPEC
- `docs/assets/README.md` 与子目录 README — 补齐资产系统索引并承接源资产
- `AGENTS.md` — 补充 OpenArc 阅读入口和结构规则
- `CLAUDE.md` — 标记 `AGENTS.md` 为共享规则源，避免 agent 指南漂移

#### Key Decisions

- `docs/PRD.md` / `docs/SPEC.md` 继续作为 canonical 文档；旧根目录长文档进入 `docs/archive/legacy/`，不删除历史内容。
- 资产目录统一使用 lowercase `docs/assets/`；Logo 进入 `brand/`，App Icon / favicon 进入 `icons/`，插图目录改为 `illustrations/`。
- `docs/archive/` 不纳入默认阅读面，只作为未来历史归档入口。
- 不创建 `CHANGELOG.md` / `CONTRIBUTING.md`，避免引入与当前公开文档框架重复的治理入口。

#### Verification

- `python3 /Users/janzo/.codex/plugins/cache/openarc-local/openarc/0.1.2/scripts/openarc.py scan .`
- `git diff --check`
- `npm run lint`
- `npm run test`

#### Remaining Work

- 可选后续：按需补充 `docs/tasks/` 的拆分任务文件；当前仍以 `docs/TASKS.md` 为唯一任务池。

### 2026-05-13 - v0.16.7 Open Source Security Hardening

#### Summary

发布小版本 `0.16.7`，为转公共仓库前补齐安全基线：升级高风险依赖，收紧公开 API 的请求体大小、速率限制和 URL 导入 SSRF 防护，并新增开源安全响应与依赖更新配置。

#### Changed Files

- `package.json` / `package-lock.json` — 版本升级到 `0.16.7`，升级 Next、OpenNext Cloudflare、Wrangler、Vitest，并新增 `security:audit`
- `.github/workflows/ci.yml` / `.github/workflows/deploy.yml` — 固定 Node `20.19.0`，在 CI / 部署前执行 high 级别安全审计
- `.github/dependabot.yml` — 新增 npm 与 GitHub Actions 依赖更新配置
- `SECURITY.md` — 新增漏洞报告、安全边界和 BYOK / Supabase 说明
- `src/lib/server/requestGuards.ts` — 新增公开接口请求体限制与 KV / 内存速率限制工具
- `src/app/api/shares/route.ts` — 为公开发布接口增加限流与请求体上限
- `src/app/api/import/route.ts` / `src/lib/server/urlSafety.ts` — 增强导入 URL 校验、redirect 校验、私网地址拦截与响应大小上限
- `tests/unit/requestGuards.test.ts` / `tests/unit/urlSafety.test.ts` — 覆盖新增请求体限制和私网 URL 校验
- `public/sw.js` — 更新 PWA cache namespace 到 `0.16.7`，确保已安装用户拿到新版离线缓存
- `cloudflare/pages/_routes.json` — 让 Cloudflare Pages 直接服务 `/sw.js`，避免被 Next server 接管为 404
- `src/lib/services/workspaceSkills.ts` — 合并技能结果时按章节基准时间判断冲突，避免 CI 上毫秒级时间差导致误判
- `.npmrc` — 移除仓库级 npm 镜像锁定，避免公开仓库默认 audit 失效

#### Key Decisions

- 公开发布和导入仍保持无登录使用，但必须有基本滥用成本控制。
- `npm audit` 当前 stable 生态仍剩 Next 内置 PostCSS 相关 moderate advisory；CI 以 `audit-level=high` 作为发布阻断线，继续由 Dependabot 跟进 moderate 修复。
- 依赖升级后 Node 基线提高到 `>=20.19.0`，与 Vite / Wrangler 当前 engine 要求对齐。

#### Verification

- `npm run security:audit`
- `npm run lint`
- `npm run test`
- `npm run build`
- `npm run cf:pages:bundle`
- `git diff --check`

---

### 2026-05-13 - v0.16.6 Illustration Release

#### Summary

发布小版本 `0.16.6`，接入用户提供的 GooseHub Hero 与 404 插图，新增全局 404 页面，并清理 README 顶部的 logo、app icon、favicon 和旧阅读插图，改用 imagegen 生成的同风格 16:9 README Hero。

#### Changed Files

- `package.json` / `package-lock.json` — 版本升级到 `0.16.6`
- `README.md` — 移除 logo、app icon、favicon 与旧阅读插图，改用新 README Hero
- `docs/assets/illustrations/404.png` — 新增 404 插图源资产
- `docs/assets/illustrations/goose hub.png` — 新增 GooseHub Hero 源资产
- `docs/assets/illustrations/readme-hero.png` — 新增 imagegen 生成的 README 16:9 插图
- `public/brand/illustrations/goosehub-hero.png` — 新增运行时 GooseHub Hero 图
- `public/brand/illustrations/not-found.png` — 新增运行时 404 图
- `src/components/goosehub/GooseHubDashboard.tsx` — Hero 右侧接入 GooseHub 插图
- `src/app/not-found.tsx` / `src/components/shared/NotFoundPanel.tsx` — 新增全局 404 视觉页
- `src/app/share/[id]/page.tsx` / `src/app/author/[id]/page.tsx` — 缺失内容统一进入全局 404
- `public/sw.js` — 更新缓存版本并预缓存新增运行时插图

#### Key Decisions

- README 视觉只使用项目插画资产，不再展示 Logo、App Icon 或 favicon。
- GooseHub 和 404 的源图继续保留在 `docs/assets/illustrations/`，运行时副本放入 `public/brand/illustrations/`。
- Release 流程通过 `v0.16.6` tag 触发，不把 Release 与 `main` 部署混为一条流程。

#### Verification

- `npm run lint`
- `npm run test`
- `npm run build`
- `npm run cf:pages:bundle`
- `git diff --check`
- 浏览器烟测：`/goosehub` Hero 图片、全局 404 图片、缺失 author 进入统一 404
- 待执行：push `v0.16.6` tag 后检查 GitHub Release workflow

---

### 2026-05-12 - GitHub Actions And Main Protection Bootstrap

#### Summary

将 GitHub Actions 发布/部署/PR CI 基础设施落到 `main`，并补充 Agent 发布行为规则，为后续 main branch protection 提供稳定检查项和清晰发布边界。

#### Changed Files

- `.github/workflows/ci.yml` — 新增 PR / 手动触发的 lint、test、Cloudflare Pages bundle 检查
- `.github/workflows/deploy.yml` — 新增 `main` push 后的 Cloudflare Pages 生产部署
- `.github/workflows/release.yml` — 新增 `v*` tag 驱动的 GitHub Release
- `AGENTS.md` — 新增发布与部署行为规则
- `docs/CHANGELOG_AI.md` — 记录本次基础设施补丁

#### Key Decisions

- PR CI 只做验证，不部署生产；生产部署仍由 `main` push 后的 `deploy.yml` 负责。
- 分支保护的 required check 使用 `Build and test`，对应 CI workflow 中的 job name。
- 默认不自动合并 PR，除非用户明确要求合并或发布到 `main`。
- 普通推送默认只推当前分支；生产部署必须进入 `main`，Release 必须 push `v*` tag。

#### Verification

- `git diff --check -- .github/workflows/ci.yml .github/workflows/deploy.yml .github/workflows/release.yml AGENTS.md docs/CHANGELOG_AI.md`
- `ruby -e 'require "yaml"; ARGV.each { |path| YAML.load_file(path); puts "ok #{path}" }' .github/workflows/ci.yml .github/workflows/deploy.yml .github/workflows/release.yml`
- 待执行：GitHub branch protection 配置检查

---

### 2026-05-12 - Reader And Workspace Review Cleanup

#### Summary

按浏览器注释收敛 Reader、Workspace、Profile 与 Explore 的可见 UI：精简阅读器冗余卡片与反馈功能，发布入口改为当前版本发布，统一阅读设置下拉框与专注阅读卡片，移动端改为侧拉阅读面板，修正 Workspace 阶段/章节卡片排版与中文标签，并调整 PWA 按钮、图书编辑弹框和首页每日卡片配色。

#### Changed Files

- `src/app/reader/page.tsx` — 移除层级切换条、进度卡、故事路径、反馈卡和底部状态条；发布菜单默认使用当前版本；移动端目录/设置/书签收进侧拉面板
- `src/components/reader/ReaderToolbar.tsx` — 统一 Reader 设置下拉框样式、字体与选项文案
- `src/components/workspace/WorkspaceShell.tsx` — 移除阅读预览入口，统一当前阶段卡片样式
- `src/components/workspace/ChapterListPanel.tsx` — 翻译章节状态/阶段并显示字数与阅读时长
- `src/components/workspace/AgentControlPanel.tsx` — 隐藏不适用的 Story Bible/角色板块，并把语气与写作风格并列说明
- `src/components/sync/CloudSyncPanel.tsx` — 将 PWA 安装与离线按钮移到副标题下方左右排列
- `src/app/explore/page.tsx` — 修正图书编辑弹框的视口居中与最大尺寸
- `src/app/globals.css` — 调整每日卡片为品牌暖色颗粒渐变

#### Key Decisions

- Reader 保留阅读、目录、阅读设置与发布四类核心动作，移除会分散阅读任务的反馈与路径辅助卡片。
- Workspace 不再显示当前文体不适用的 Story Bible/角色连续性模块，避免用解释卡片替代清晰的信息架构。
- 发布层级由当前图书/阅读版本决定，减少发布前的重复选择。

#### Verification

- `npm run lint`
- `npm run test`
- `npm run build`
- `git diff --check`
- 浏览器烟测：Reader 移动端侧拉阅读面板、Reader 冗余卡片移除、Workspace 阶段翻译/统计、Profile PWA 按钮、首页每日卡片加载

---

### 2026-05-12 - Design System Source Of Truth

#### Summary

重组并增强 `docs/DESIGN.md`，把 Goose Book 现有温暖、圆润、书架/收藏、Reader 安静阅读、Workspace 写作空间等设计理念整理为唯一 UI / Design Source of Truth，并加入 UI Architecture、Component System、Component Reuse Rules、Styling Rules、Interaction Rules、Responsive Rules 与组件实现检查清单。

#### Changed Files

- `docs/DESIGN.md` — 重组为长期可扩展的设计系统文档
- `AGENTS.md` — 明确任何 UI 任务必须先读取 `docs/DESIGN.md`
- `src/components/share/PublicReaderActions.tsx` — 复用 `gb-button-*` 基础按钮样式
- `src/app/offline/page.tsx` — 复用 `gb-surface` 与 `gb-button-*` 基础样式

#### Key Decisions

- 参考 ClawHub DESIGN.md 的组织结构与规范表达方式，但不替换 Goose Book 自有设计语言。
- 不新增 `component-library.md`；组件规则统一收敛到 `docs/DESIGN.md`。
- 字体规范明确 `JiangChengYuanTi` 是唯一 UI 主字体，其余字体只是技术 fallback；移除未落地的独立中文品牌字体要求。
- 当前重复组件/样式只在文档中标记热点，并做最小补丁，不进行大规模 UI 重构。

#### Verification

- `npm run lint`
- `git diff --check -- docs/DESIGN.md AGENTS.md src/components/share/PublicReaderActions.tsx src/app/offline/page.tsx docs/CHANGELOG_AI.md`

---

### 2026-05-12 - GitHub Release And Deployment Workflows

#### Summary

新增 GitHub Actions 自动化：`main` 分支推送后执行 lint、test、Cloudflare Pages bundle 与生产部署；`v*` tag 推送后自动创建或更新 GitHub Release。GitHub 仓库现在可以在 Actions、Environments 和 Releases 页面显示发布与部署动态。

#### Changed Files

- `.github/workflows/deploy.yml` — 新增 Cloudflare Pages 生产部署 workflow
- `.github/workflows/release.yml` — 新增 tag 驱动的 GitHub Release workflow

#### Key Decisions

- 部署门禁复用现有 `npm run cf:pages:bundle`，避免只跑 `next build` 后遗漏 OpenNext / Pages 兼容问题。
- Release 使用 GitHub CLI 和内置 `github.token`，不新增 npm 依赖。
- Cloudflare 部署依赖仓库 Secrets：`CLOUDFLARE_ACCOUNT_ID` 与 `CLOUDFLARE_API_TOKEN`。

#### Verification

- `git diff --check -- .github/workflows/deploy.yml .github/workflows/release.yml docs/CHANGELOG_AI.md`
- `ruby -e 'require "yaml"; ARGV.each { |path| YAML.load_file(path); puts "ok #{path}" }' .github/workflows/deploy.yml .github/workflows/release.yml`
- 待执行：推送到 `main` 后检查 GitHub Actions 与 Cloudflare Pages production deployment
- 待执行：推送 `v*` tag 后检查 GitHub Releases

#### Remaining Work

- 在 GitHub 仓库 Settings → Secrets and variables → Actions 配置 Cloudflare 部署凭据。

---

### 2026-05-12 - Review Comments UI And Sync Fixes

#### Summary

按浏览器注释调整 Explore、GooseHub、Workspace、Reader 和 Settings：探索入口改为控制行内 Tab，GooseHub 更新公开书集文案，Workspace 增加独立阅读预览页并整理 AI 协作侧栏，阅读器字体收敛为 Noto Serif / Noto Sans / Custom，同时修复 API Profiles 删除确认层级、云同步删除回弹和显示偏好同步覆盖问题。

#### Changed Files

- `src/app/explore/page.tsx` — 调整层级、入口 Tab、生成按钮顺序
- `src/components/goosehub/GooseHubDashboard.tsx` — 更新 Hero 与公开来源文案
- `src/components/home/DailyDrift.tsx` / `src/app/globals.css` — 优化首页每日好奇卡片 mesh 颗粒渐变
- `src/components/workspace/*` / `src/app/workspace/preview/page.tsx` — 移动 Pipeline 卡片，新增阅读预览页，整理右侧 Inspector
- `src/app/settings/page.tsx` / `src/components/reader/ReaderToolbar.tsx` / `src/app/reader/page.tsx` — 收敛阅读字体与设置文案
- `src/lib/storage/localstorage.ts` / `src/lib/services/supabaseSync.ts` — 修复云同步偏好合并与 API Profile 删除标记

#### Key Decisions

- API Profile 删除增加本地/云端删除标记，避免远端只含 metadata 的旧 profile 在 merge 后重新出现。
- 云同步合并设置时让远端用户偏好覆盖本地显示偏好，但保留本机 `syncMode`，避免登录态被远端快照误改。
- Character Studio 和 Lore 只在需要连续性 Story Bible 的文体中显示，非通用文体不再占据侧栏空间。

#### Verification

- `npm run lint`
- `npm run test`
- `npm run build`
- Browser smoke: `/explore`, `/goosehub`, `/workspace`, `/workspace/preview`, `/settings`

---

### 2026-05-12 - Apache 2.0 License

#### Summary

新增 Apache License 2.0 标准许可证文件，并将 README 中英文开源说明从 TBD 更新为 Apache-2.0。

#### Changed Files

- `LICENSE` — 新增 Apache License 2.0 全文
- `README.md` — 更新开源说明并补充 License / 许可证章节

#### Verification

- `git diff --check -- LICENSE README.md docs/CHANGELOG_AI.md`
- Manual license-source check against Apache Software Foundation canonical license text

---

### 2026-05-12 - README Visual Assets Section Removal

#### Summary

按要求移除 README 中英文两版的 `Visual Assets / 视觉资产` 独立板块，保留顶部品牌图片和项目介绍主体内容。

#### Changed Files

- `README.md` — 移除 Visual Assets / 视觉资产章节

#### Verification

- `git diff --check -- README.md docs/CHANGELOG_AI.md`

---

### 2026-05-12 - Project README Introduction

#### Summary

新增根目录 README，用中英文双版本介绍 Goose Book 的开源定位、产品目标、核心模块、项目架构、技术栈、视觉资产和项目优势。README 默认展示英文，并通过顶部锚点按钮切换到中文章节；图片全部复用项目现有 `public/brand/` / `docs/assets/` 资产，没有生成或引入新的随机素材。

#### Changed Files

- `README.md` — 新增项目介绍、架构说明、视觉资产展示、快速开始和贡献说明

#### Key Decisions

- GitHub README 不支持可执行 JavaScript，因此语言切换使用顶部 `<kbd>` 锚点按钮实现，英文章节放在前面作为默认阅读版本。
- 未新增 imagegen 生成图片；现有 logo、app icon、favicon 和 reading pose 已覆盖 README 视觉需求，继续遵守 `docs/assets/` 资产系统。
- 许可证选择属于项目治理决策，README 先标记 `LICENSE` 为 TBD，避免替项目擅自选择开源协议。

#### Verification

- `git diff --check -- README.md docs/CHANGELOG_AI.md`
- Node README image-path check: all referenced `public/brand/` assets exist
- Manual Markdown review for language anchors, architecture section, and asset references

#### Remaining Work

- 补充正式 `LICENSE` 文件后，README 的开源说明可从 TBD 调整为明确协议。

---

### 2026-05-12 - v0.16.4 GooseHub Localization And Navigation Performance

#### Summary

修复书集页仍显示英文的问题：GooseHub 页面改为服务端读取公开书集数据、客户端按用户 UI 语言渲染文案，搜索框、空状态、统计标签、阅读按钮和页面主文案都支持中文/英文切换。同时优化导航切换的性能路径：布局层、导航和页脚改为 Zustand 精准字段订阅，避免故事、同步或偏好大对象变化导致顶层布局不必要重渲染；导航链接在 hover/focus 时主动预取目标页面，降低点击后的等待感。

#### Changed Files

- `src/app/goosehub/page.tsx` — 保留服务端数据读取，只负责组装数据
- `src/components/goosehub/GooseHubDashboard.tsx` — 新增客户端书集页面渲染，按 UI 语言切换文案
- `src/components/goosehub/RegistryBookCard.tsx` / `RegistrySearch.tsx` — 补齐中英文标签
- `src/components/layout/ClientLayout.tsx` — 改为按字段订阅 store，减少顶层重渲染
- `src/components/layout/Navigation.tsx` — 改为按字段订阅并为导航链接显式 prefetch
- `tests/e2e/main-flow.spec.ts` — 增加书集页中文标题回归断言
- `package.json` / `package-lock.json` — 版本升级到 `0.16.4`

#### Key Decisions

- 不把 GooseHub 的服务端数据读取搬到客户端，避免泄露或重复实现 server store；只把展示层拆成客户端组件来读取用户语言。
- GooseHub 展示层同时订阅偏好加载状态，避免默认中文用户因 RSC 初始 payload 未触发 `uiLanguage` 变更而停留在英文内容。
- 性能优化优先处理确定的重渲染源，不引入新依赖或复杂路由动画系统。

#### Verification

- `npm run lint`
- `npx tsc --noEmit`
- `npm run build`
- `npm run test`
- `npm run e2e`
- `npm run cf:pages:bundle`
- `git diff --check`

#### Remaining Work

- 完成 Code Review 后提交、推送并确认 Cloudflare Pages 生产部署。

### 2026-05-12 - v0.16.3 Design Taste Polish

#### Summary

按 Design Taste Frontend 审查落地 0.16 设计语言统一：探索页 Goose Workspace 入口从横向 tab 容器移出，改为独立入口块，避免手机端横向滚动项过高过宽；Reader 分享菜单降低视觉厚度，并增加移动端宽度约束，防止小屏裁切。

#### Changed Files

- `src/app/explore/page.tsx` — 重排 Goose Workspace 入口位置，保持探索页移动端触控稳定
- `src/app/reader/page.tsx` — 优化分享菜单移动端约束与 Reader 内视觉厚度
- `package.json` / `package-lock.json` — 版本升级到 `0.16.3`

#### Key Decisions

- 不引入新的视觉系统或动效依赖，严格沿用 Goose Book 的暖色、圆润、贴纸感卡片语言；Reader 内保持更克制的阅读器语气。

#### Verification

- `npm run lint`
- `npx tsc --noEmit`
- `npm run build`
- `npm run test`
- `npm run e2e`
- `npm run cf:pages:bundle`
- `git diff --check`
- Playwright visual overflow probe: `mobile-explore overflow=0`, `mobile-profile overflow=0`, `desktop-explore overflow=0`

#### Remaining Work

- Code Review 后提交、推送并确认 Cloudflare Pages 生产部署。

### 2026-05-12 - v0.16.2 Navigation And Reader UI Cleanup

#### Summary

落地 0.16 第三批门禁：移除顶栏“写作”入口，将 Goose Workspace 入口放到探索页创建故事区域并补充功能说明；书架页返回按钮改为左侧“返回”，故事卡片移除底部写作按钮并重做加入书架操作；阅读器右上角工具栏统一按钮样式，分享发布入口整合进分享菜单，移除宇宙图入口，并将写作入口命名为“编辑故事”。同时压缩探索页图书详情和编辑弹框在手机端的封面占位，优化个人中心 PWA/离线板块排版，并补齐离线页中英文适配。

#### Changed Files

- `src/components/layout/Navigation.tsx` — 顶栏移除 Workspace 入口
- `src/app/explore/page.tsx` — 新增 Goose Workspace 入口，优化图书详情移动端布局与编辑入口命名
- `src/app/library/page.tsx` — 返回按钮左置并重命名，故事卡片移除写作按钮，重做加入书架操作
- `src/app/reader/page.tsx` — 统一工具栏按钮，分享发布移入菜单，移除宇宙图入口，写作入口更名为编辑故事
- `src/components/sync/CloudSyncPanel.tsx` — 优化 PWA 安装与离线板块排版
- `src/app/offline/page.tsx` — 根据系统语言显示中英文，并指向 Settings Journey tab
- `src/lib/i18n/translations.ts` — 书市更名为书集，Workspace 标签统一
- `package.json` / `package-lock.json` — 版本升级到 `0.16.2`

#### Key Decisions

- 保留 `/workspace` 和 `/graph` 路由兼容性，但从主导航与 Reader 工具栏移除低频入口，避免新用户路径过载。
- Goose Workspace 作为长篇编辑工作台从探索页进入，和“从问题生成故事”的轻量生成路径明确区分。

#### Verification

- `npm run lint`
- `npx tsc --noEmit`
- `npm run build`
- `npm run test`
- `npm run e2e`
- `npm run cf:pages:bundle`
- `git diff --check`

#### Remaining Work

- Code Review 后提交、推送并确认 Cloudflare Pages 生产部署。

### 2026-05-12 - v0.16.1 Journey Settings Integration

#### Summary

落地 0.16 第二批门禁：将 Journey 主体验整合进 Settings 的独立 tab，保留 `/journey` 旧路由作为兼容入口；移除顶栏独立 Journey 入口，页脚 Journey 指向 Settings tab；Journey 标题与副标题跟随日记、图谱、路径三个 tab 动态变化；图谱节点悬浮或点击只展示节点详情，不再直接跳转阅读器。日记列表继续使用分页，避免内容过多时无限堆叠。

#### Changed Files

- `src/components/journey/JourneyDashboard.tsx` — 从页面抽出可复用 Journey 主体，支持嵌入 Settings
- `src/app/journey/page.tsx` — 保留旧路由，渲染 JourneyDashboard
- `src/app/settings/page.tsx` — 新增 Journey tab
- `src/components/journey/KnowledgeGraphCanvas.tsx` — 节点 hover/click 更新详情，不触发跳转
- `src/components/layout/Navigation.tsx` / `ClientLayout.tsx` — 顶栏移除 Journey，页脚指向 Settings Journey tab
- `src/lib/i18n/translations.ts` — 补齐 Journey 动态标题、副标题与中英文文案
- `package.json` / `package-lock.json` — 版本升级到 `0.16.1`

#### Key Decisions

- 不删除 `/journey`，避免旧链接、Reader 的关联图谱入口和离线页入口失效；产品主入口移动到 Settings tab。
- 图谱节点详情优先于跳转，符合“先理解关系，再决定下一步”的浏览心智。

#### Verification

- `npm run lint`
- `npx tsc --noEmit`
- `npm run build`
- `npm run test`
- `npm run e2e`
- `npm run cf:pages:bundle`
- `git diff --check`

#### Remaining Work

- Code Review 后推送并确认 Cloudflare Pages 生产部署。

### 2026-05-12 - v0.16.0 Sync And Workspace Writing UX

#### Summary

落地 0.16 第一批门禁：修复右上角云同步长期显示同步/待同步的状态收敛问题，降低云端上传触发频率；修正云端 merge 可能用旧偏好覆盖本地显示设置的问题；Workspace 增加清晰的 AI 生成本章入口、Pipeline 全局位置、图书信息/封面编辑、五档写作控制、Story Bible 适配显示和 Writer Memory 使用说明。Workspace 草稿现在同步保存为用户故事库里的可读草稿。

#### Changed Files

- `src/lib/services/cloudSyncScheduler.ts` — 同步完成/失败统一清理 scheduled 状态，上传最小间隔调整为 30 秒
- `src/lib/storage/localstorage.ts` — 设置 merge 时保留非默认本地偏好，避免刷新后显示设置被远端旧快照覆盖
- `src/lib/stores/storyStore.ts` — Workspace 自动保存同时写入派生 story 与好奇日记
- `src/lib/services/writingPipeline.ts` / `src/lib/services/workspaceSkills.ts` — 新增 `draft-chapter` 技能、Story Bible 适配文体、混合语言阅读时长估算
- `src/components/workspace/WorkspaceShell.tsx` / `WritingCanvas.tsx` / `AgentControlPanel.tsx` — AI 生成按钮、Pipeline 总览、图书信息弹框、五档控制和说明文案
- `src/app/settings/page.tsx` — 移除创作参数迁移 banner
- `src/app/explore/page.tsx` — 图书详情按钮顺序调整为阅读器优先
- `package.json` / `package-lock.json` — 版本升级到 `0.16.0`

#### Key Decisions

- 这次判断云同步不是单纯动画问题：调度状态没有在所有路径收敛，且频繁设置/草稿更新会造成视觉上持续同步。修复方向是状态机收敛 + 上传节流，而不是只关动画。
- Workspace 自动保存仍先保证本地不丢稿；云同步以更长 debounce/间隔合并上传，避免每次输入都触发远端写入。
- Story Bible 只在需要连续性设定的文体中显示；随笔/哲学札记等文体保留更轻的写作控制。

#### Verification

- `npm run lint`
- `npx tsc --noEmit`
- `npm run build`
- `npm run test`
- `npm run e2e`
- `npm run cf:pages:bundle`
- `git diff --check`

#### Remaining Work

- 推送并确认 Cloudflare Pages 生产部署后，进入 0.16.1 Journey / Settings 整合门禁。

### 2026-05-11 - v0.15.4 Final Review Hardening

#### Summary

最终全局 Code Review 后补齐四处硬化：云同步 story 新旧判断改用 `updatedAt` 优先；AI skill 返回时不再覆盖用户运行期间继续编辑的同章节正文；版本对比识别章节重排；Workspace inspector tabs 增加基础 ARIA tab 语义。同时清理 Workspace autosave 中已失效的 pending-save 死路径，保留即时本地保存策略以避免离开页面丢稿。

#### Changed Files

- `src/lib/services/supabaseSync.ts` — story merge freshness 纳入 `updatedAt`
- `src/lib/services/workspaceSkills.ts` — 同章节并发编辑时保留用户正文，把 AI 结果写入 Writer Memory 备查
- `src/components/workspace/WorkspaceShell.tsx` — 清理 dead pending-save / blur flush 逻辑，保留串行本地保存
- `src/components/workspace/AgentControlPanel.tsx` — 版本对比识别重排；Inspector 增加 tablist/tab/tabpanel 语义
- `tests/unit/supabaseSync.test.ts` — 覆盖 `updatedAt` 新于 `lastReadAt` 的远端 story merge
- `tests/unit/workspaceSkills.test.ts` — 覆盖同章节 AI 返回与用户编辑冲突保护
- `package.json` / `package-lock.json` — 版本升级到 `0.15.4`

#### Key Decisions

- Workspace 自动保存继续走即时本地串行写入，因为它不触发云同步；比重新引入 debounce 更能避免页面跳转时丢稿。
- 同章节冲突时不自动合并 AI 文本到正文，避免破坏作者正在输入的版本；AI 输出保留在 continuity notes。

#### Verification

- `npx tsc --noEmit`
- `npm run lint`
- `npm run test`
- `npm run e2e`
- `npm run cf:pages:bundle`
- `git diff --check`

#### Remaining Work

- 推送并确认 Cloudflare Pages 生产部署。

---

### 2026-05-11 - v0.15.3 Workspace Design And UX Pass

#### Summary

调用 `design-taste-frontend` 后做一次 Workspace 设计语言与 UX 统一审查。重点不是重做视觉，而是消除右侧控制栏的后台式长滚动，把写作控制分成世界、技能、规划、版本四个可切换分区，让用户按写作心智进入功能。

#### Changed Files

- `src/components/workspace/AgentControlPanel.tsx` — 增加分区切换，将世界构建、AI 技能、规划设置、版本历史拆成独立工作面；补充更明确的按钮 active feedback
- `tests/e2e/workspace.spec.ts` — 更新 Workspace E2E，覆盖分区切换后的技能和版本入口
- `package.json` / `package-lock.json` — 版本升级到 `0.15.3`

#### Key Decisions

- 遵守 `docs/DESIGN.md` / `docs/BRAND.md` 的温暖、圆润、阅读品牌方向，同时保留 Workspace 的安静长文写作属性。
- 不引入新动效库，不增加视觉噪声；用轻量 segmented control 解决信息架构问题。
- 默认落在「世界」分区，因为 v0.15 的核心是结构、角色、设定和图谱，而不是把 AI 技能放成第一屏。

#### Verification

- `npx tsc --noEmit`
- `npm run lint`
- `npm run test`
- `npm run e2e`
- `npm run cf:pages:bundle`
- `git diff --check`

#### Remaining Work

- 推送并确认 Cloudflare Pages 生产部署。

---

### 2026-05-11 - v0.15.2 Promptless Workspace Skills

#### Summary

继续 v0.15 的第三道版本门禁，落地 Goose Skills 的最小可用闭环：Skill Dock 从静态卡片变为真实可点击动作，支持基于当前章节、Story Bible、Character、Lore 和结构信号生成 AI 编辑结果；同时加入本地结构分析，先在无 AI 调用前提示空章节、缺失冲突、章节长度异常、角色记忆和世界设定薄弱等问题。

#### Changed Files

- `src/lib/services/workspaceSkills.ts` — 新增 promptless skill 执行、AI prompt 组装、结果应用和本地结构分析
- `src/lib/services/index.ts` — 导出 Workspace skill 服务
- `src/components/workspace/WorkspaceShell.tsx` — 接入 LLMService，处理未配置 API、运行中状态、结果保存和 token 摘要
- `src/components/workspace/AgentControlPanel.tsx` — Skill Dock 变为按钮，并新增 Structure Signals 面板
- `tests/unit/workspaceSkills.test.ts` — 覆盖章节改写、结构类 skill 记忆写入和结构分析
- `tests/e2e/workspace.spec.ts` — 覆盖结构分析面板和未配置 API 的 skill 状态
- `package.json` / `package-lock.json` — 版本升级到 `0.15.2`

#### Key Decisions

- 0.15.2 只做 promptless skill 的最短闭环，不做插件市场、技能编排器或复杂 diff 编辑器。
- 改写类技能会更新当前章节；结构类技能写入 Writer Memory / Story Bible，避免直接覆盖正文。
- 本地结构分析先提供低成本信号，AI 的深度结构诊断通过 `Fix Pacing` 等 skill 进入 continuity memory。
- Code Review 后修正异步 LLM 返回覆盖用户期间编辑的问题：skill 结果以局部 patch 合并到最新草稿。

#### Verification

- `npx tsc --noEmit`
- `npm run lint`
- `npm run test`
- `npm run e2e`
- `npm run cf:pages:bundle`
- `git diff --check`
- Code Review follow-up covered stale async skill overwrite, heuristic structure wording / negated conflict detection, and incomplete API profile guard.

#### Remaining Work

- 推送并确认 Cloudflare Pages 生产部署。

---

### 2026-05-11 - v0.15.1 Workspace Preview And Version Compare

#### Summary

继续拆分 v0.15 spec 的第二道版本门禁，补齐 Workspace 的 Live Reader Preview、Reader 排版预览、移动预览和版本对比摘要。AI skill 真实执行与结构分析继续留到后续 `0.15.x`，避免把 LLM 调用面和 UI 工作台改动混在同一批发布里。

#### Changed Files

- `src/components/workspace/WorkspaceReaderPreview.tsx` — 新增沉浸阅读预览，复用 Reader 字体栈与阅读偏好，支持桌面/手机框架切换
- `src/components/workspace/WorkspaceShell.tsx` — 在 Workspace 下方接入 Reader Preview
- `src/components/workspace/AgentControlPanel.tsx` — 版本历史增加当前稿与快照的字数、章节数和变化章节对比
- `src/components/reader/StreamingMarkdownRenderer.tsx` — 支持传入 style，让 Workspace Preview 能直接同步真实 Reader 排版
- `src/lib/services/writingPipeline.ts` — 新增混合语言 readable-unit 计数，避免中文版本对比字数差失真
- `tests/e2e/workspace.spec.ts` — 覆盖预览、移动预览按钮和版本对比
- `tests/unit/writingPipeline.test.ts` — 覆盖英文、中文、混合语言计数
- `package.json` / `package-lock.json` — 版本升级到 `0.15.1`

#### Key Decisions

- Reader Preview 保持安静阅读系统，不把 Workspace 的玩具感卡片样式带入正文区域。
- Reader Preview 必须复用真实 Reader 字体分支、自定义字体和字号，不能只做视觉近似。
- 版本对比先做轻量摘要，满足 rollback / compare 的安全感；复杂 diff 视图留给后续 UX 增强。
- 本门禁不引入新依赖，不触碰 LLM 执行链路。

#### Verification

- `npx tsc --noEmit`
- `npm run lint`
- `npm run test`
- `npm run e2e`
- `npm run cf:pages:bundle`
- `git diff --check`
- Code Review follow-up covered full Reader typography sync and CJK-readable version compare counts.

#### Remaining Work

- 推送并确认 Cloudflare Pages 生产部署。

---

### 2026-05-11 - v0.15.0 Goose Workspace Foundation

#### Summary

按 v0.15 spec 拆分后的第一道版本门禁，先落地 Goose Workspace 的结构化基础层：章节结构操作、动态大纲、Character Studio、Lore、Story Graph、技能 Dock 与版本快照。AI 技能真实执行、复杂结构分析和移动预览留到后续 `0.15.x`，避免单次变更过大。

#### Changed Files

- `docs/specs/goose-book-v0.15-goose-workspace-spec.md` — 纳入 v0.15 规格文档
- `src/types/story.ts` — 扩展 Workspace outline / character / lore / graph / skill / version snapshot 类型
- `src/lib/services/writingPipeline.ts` — 新增 Workspace 归一化、章节复制/删除/移动、快照创建/恢复与默认技能 Dock
- `src/lib/stores/storyStore.ts` — 读取和保存 BookProject 时补齐新 Workspace 字段，兼容旧草稿
- `src/components/workspace/*` — Workspace UI 增加章节操作、状态编辑、Character Studio、Lore、Story Graph、技能 Dock、版本历史
- `package.json` / `package-lock.json` — 版本升级到 `0.15.0`

#### Key Decisions

- 0.15 spec 过大，拆成多个可部署版本；`0.15.0` 只做本地结构化工作台基础，不引入新依赖，不接入新的 AI 调用面。
- 章节重排先用明确的上下移动按钮实现，满足结构编辑门禁；拖拽排序留给后续 UX 增强。
- Workspace 仍保持本地私有，不进入现有 Supabase 云同步快照。

#### Verification

- `npx tsc --noEmit`
- `npm run lint`
- `npm run test`
- `npm run build`
- `npm run cf:pages:bundle`
- `npm run e2e`
- Workspace E2E covers chapter add/duplicate/move/delete, Character Studio, Lore, Story Graph, and version snapshot creation.
- Code Review follow-up covered autosave loss on navigation, full snapshot restore, outline synchronization, character field integrity, and duplicate chapter ordering.

#### Remaining Work

- commit/push 与线上部署确认。

---

### 2026-05-11 - v0.14.1 Cloud Sync Activity Hotfix

#### Summary

修复线上右上角云同步长期显示“同步中”的问题。根因是 Workspace `bookProjects` 属于本地私有写作上下文，云同步快照已经明确排除它，但 Workspace 自动保存仍会触发云同步；同时导航把 scheduled 状态也展示为 spinning 的同步中，导致排队状态看起来像持续上传。

#### Changed Files

- `src/lib/stores/storyStore.ts` — Workspace book project 保存/删除不再触发云同步；阅读进度同步改为低频 debounce，避免翻页/阅读时持续触发上传
- `src/components/layout/Navigation.tsx` — scheduled 状态改为“待同步/Queued”，只有真实 `isSyncing` 时才显示旋转图标
- `package.json` / `package-lock.json` — 版本升级到 `0.14.1`

#### Key Decisions

- `bookProjects` 仍保持本地私有，不进入 Supabase 云同步快照；因此它的自动保存不应触发云端上传。
- 阅读进度属于可同步数据，但频次应低于正文/书架/设置变更，避免阅读过程中右上角状态频繁闪动。
- 这不是单纯动画问题；UI 展示错误放大了底层无效同步触发。

#### Verification

- `npx tsc --noEmit`
- `npm run lint`
- `npm run test`
- `npm run build`
- `npm run cf:pages:bundle`
- `npm run e2e`
- `git diff --check`

#### Remaining Work

- 推送并确认 Cloudflare Pages 生产部署。

---

### 2026-05-11 - v0.14.0 Remix And Open Publishing

#### Summary

按 v0.14 spec 增加 Remix 与开放发布基础层：公开作品可声明 remix 权限、共享宇宙信息与治理占位；公开阅读页在权限允许时可 Fork 到本地 Workspace，并在新图书项目中保留 attribution、source book、remix lineage 与 fork chain。实现保持 attribution-first，不复制私有 Writer Memory，不引入重社交/协作系统。

#### Changed Files

- `src/types/story.ts` — 新增 remix permission、remix type、lineage、shared universe、open publishing governance 类型，并接入 `Story` / `BookProject` / `PublicShareRecord` / `GooseHubRegistryEntry`
- `src/lib/services/publishing.ts` — 发布记录新增 remix 权限规范化、shared universe 规范化和治理 metadata hooks
- `src/lib/services/remix.ts` — 新增权限判断、lineage 构建和 public share → Workspace fork 项目创建逻辑
- `src/components/publishing/PublishDialog.tsx` — 发布时可选择 remix 权限并填写共享宇宙说明
- `src/components/remix/RemixDialog.tsx` / `src/components/remix/LineagePanel.tsx` — 新增公开页 Fork 入口与 lineage 展示
- `src/components/share/PublicReaderShell.tsx` / `src/app/share/[id]/page.tsx` — 展示开放血缘并确保公开页下发给 Client Component 的 record 不包含 revoke token hash
- `src/components/workspace/WorkspaceShell.tsx` / `src/lib/services/writingPipeline.ts` — Workspace remix 项目可发布为带 lineage 的公开版本
- `src/lib/services/goosehubRegistry.ts` — Registry metadata 携带 remix 权限、lineage 与 shared universe metadata
- `tests/unit/remix.test.ts` / `tests/unit/publishing.test.ts` / `tests/unit/goosehubRegistry.test.ts` / `tests/unit/goosehubCuration.test.ts` — 覆盖 remix 权限、血缘保留、fork 创建与 registry metadata
- `package.json` / `package-lock.json` — 版本升级到 `0.14.0`

#### Key Decisions

- v0.14 只落地开放创作的最短可行闭环：permission、attribution、fork-to-workspace、lineage、shared universe hooks；不做协同编辑、评论、书友会或重审核后台。
- Fork 只允许 `public` 且未撤销、权限开放的 share；unlisted/revoked/no-remix 不能导入 Workspace。
- Fork 会复制公开章节正文与封面引用，但不会复制源作者私有 Writer Memory、Workspace 草稿或 API 配置。
- 即使权限是 `remix-allowed`，本地 fork 仍强制保留 attribution；这是 v0.14 的产品底线。
- Shared Universe 元数据与 `no-remix` 语义冲突时，以共享宇宙开放为准并归一到 `shared-universe-allowed`。
- Governance 先保存 report/review/copyright hooks，避免现在构建沉重 moderation 系统。
- Code Review 后修复三处问题：公开页不再把 `revokeTokenHash` 序列化到客户端；Workspace fork 产物新增发布路径；Shared Universe 与 no-remix 不再产生冲突状态。

#### Verification

- `npx tsc --noEmit` — passed
- `npm run lint` — passed
- targeted unit tests — passed, 6 files / 16 tests
- `npm run test` — passed, 22 files / 53 tests
- `npm run build` — passed
- `npm run cf:pages:bundle` — passed
- `npm run e2e` — passed, 1 test
- `git diff --check` — passed

#### Remaining Work

- v0.14 commit/push 已完成；Cloudflare Pages production deployment `621d28a5` 已 Active，canonical production smoke passed.

---

### 2026-05-11 - v0.13.0 Trending And Curation Preview

#### Summary

按 v0.13 spec 为 GooseHub 增加安静的发现层：新增轻量 analytics、趋势预览、策展书架预览、最新公开书籍、主题/类型入口和公开阅读页匿名事件上报。实现保持 metadata-first，不做无限流、不做社交 feed、不把 unlisted/revoked 内容计入 GooseHub 发现。

#### Changed Files

- `src/lib/services/goosehubCuration.ts` — 新增 completion/saves/shares 优先于 raw reads 的排序与发现分组逻辑
- `src/lib/server/goosehubAnalyticsStore.ts` — 新增 KV-backed analytics stats 与短期事件 session token
- `src/app/api/goosehub/route.ts` / `src/app/api/goosehub/events/route.ts` — 扩展发现 API，新增受 session token 保护的事件 API
- `src/app/goosehub/page.tsx` — 新增 Trending Preview、Curated Shelves Preview、New、主题入口
- `src/app/share/[id]/page.tsx` / `src/components/share/*` — 公开阅读页生成短期 event token，并记录 read/complete/save/share
- `src/components/goosehub/RegistryBookCard.tsx` — 展示轻量完成率信号并 clamp 到 100%
- `src/types/story.ts` — 新增 GooseHub analytics、ranked entry、discovery section 类型
- `tests/unit/goosehubCuration.test.ts` / `tests/unit/goosehubAnalyticsStore.test.ts` / `tests/unit/shareStore.test.ts` — 覆盖排序权重、事件 token 一次性使用、撤销下架边界
- `package.json` / `package-lock.json` — 版本升级到 `0.13.0`

#### Key Decisions

- v0.13 不做 feed，不做 addictive engagement loop；页面仍是书店/书架式发现。
- 事件 API 不接受裸 POST 刷量：公开页服务端生成短期 event token，同一 token 的同一事件只能使用一次。
- analytics 只接受当前 `public` 且未撤销的 share；unlisted/revoked 不写入 GooseHub stats。
- 当前“策展”明确标为 Preview，使用算法分组，不冒充人工编辑精选；未来人工 review/delisting 可在 v0.14+ 接入。
- KV stats 仍是轻量 aggregate，适合早期低成本发现；不作为强一致计数系统。

#### Verification

- `npx tsc --noEmit` — passed
- `npm run lint` — passed
- `npm run test` — passed, 21 files / 48 tests
- `npm run build` — passed
- `npm run cf:pages:bundle` — passed
- `npm run e2e` — passed, 1 test
- `git diff --check` — passed

#### Remaining Work

- v0.13 commit/push 已完成；Cloudflare Pages production deployment `73224a78` 已 Active，production smoke passed.

---

### 2026-05-11 - v0.12.0 GooseHub Registry

#### Summary

按 v0.12 spec 新增 GooseHub metadata-first 公共注册表：公开发布为 `public` 的 Goose Book 会进入可搜索索引，GooseHub 只保存标题、简介、作者、标签、语言、版本、阅读时长和阅读/API bundle 链接，不保存 Workspace 草稿、Writer Memory、API Key 或公开正文副本。新增 GooseHub 发现页、作者页、registry API，并让 v0.11 已存在的 public shares 可从 share KV 反推 metadata，避免发布后索引缺口。

#### Changed Files

- `src/types/story.ts` — 新增 `GooseHubRegistryEntry`，并为 public share record 补充语言字段
- `src/lib/services/goosehubRegistry.ts` — 新增 public share 到 registry metadata 的构建、校验与搜索逻辑
- `src/lib/server/registryStore.ts` — 新增 KV-backed registry store，本地 fs fallback，并兼容从既有 public shares 反推索引
- `src/app/goosehub/page.tsx` / `src/app/api/goosehub/route.ts` — 新增 GooseHub 发现页与 JSON API
- `src/app/author/[id]/page.tsx` / `src/components/goosehub/*` — 新增作者页、搜索框和 registry book card
- `src/lib/server/shareStore.ts` / `src/lib/services/publishing.ts` — 发布与撤销时同步 registry metadata
- `src/components/publishing/PublishDialog.tsx` / `src/components/share/PublicReaderShell.tsx` / `src/components/layout/Navigation.tsx` — 增加 GooseHub 可见性说明、公共入口和阅读页跳转
- `tests/unit/goosehubRegistry.test.ts` / `tests/unit/publishing.test.ts` / `tests/e2e/main-flow.spec.ts` — 覆盖 metadata-only、public/unlisted 边界、搜索和 public 发布后出现在 GooseHub 的主流程
- `package.json` / `package-lock.json` — 版本升级到 `0.12.0`

#### Key Decisions

- v0.12 不做社交 feed、不做重内容平台；GooseHub 是低成本 registry，不是中心化全文数据库。
- `public` 才进入 GooseHub；`unlisted` 仍只是链接可见，不参与发现。
- Registry entry 会剥离作者头像 data URL，只保留作者公开文本 metadata，避免大块资产或潜在私密资料进入索引。
- 为兼容 v0.11 线上已有 public share，registry list 会合并 `registry:` key 与 `share:` key 反推 metadata；新发布仍优先写入 `registry:` metadata key。
- Code Review 后为撤销分享增加发布时能力 token，公开 API 不返回 token hash；registry 合并以当前 share 状态为准，撤销/降级可见性不会被旧 metadata 覆盖。
- Public 发布默认不再把全局 favoriteTopics 带入作者主题，避免用户兴趣偏好意外进入 GooseHub tags。

#### Verification

- `npx tsc --noEmit` — passed
- `npm run lint` — passed
- `npm run test` — passed, 19 files / 44 tests
- `npm run build` — passed
- `npm run cf:pages:bundle` — passed
- `npm run e2e` — passed, 1 test covering public publish → `/share/*` → `/goosehub`
- `git diff --check` — passed

#### Remaining Work

- v0.12 commit/push 已完成；Cloudflare Pages production deployment `3be4438f` 已 Active，production smoke passed.

---

### 2026-05-11 - v0.11.0 Public Share Pages

#### Summary

按 v0.11 spec 将分享能力从本地文件原型推进为 Cloudflare 可部署的公开发布层：新增 KV-backed share storage、Publish Dialog、公开作者资料、Public Reader 页面、章节导航、分享动作、举报入口和品牌化 OG SVG。公开分享记录只保存发布快照与作者公开信息，不包含 Workspace Writer Memory、私密草稿或 API Key。

#### Changed Files

- `src/lib/server/shareStore.ts` — 线上使用 Cloudflare KV `GOOSE_BOOK_SHARES`，本地保留 fs fallback
- `src/lib/services/publishing.ts` — 新增发布记录构建、visibility 与作者资料规范化
- `src/components/publishing/PublishDialog.tsx` — 新增 Reader 发布对话框
- `src/components/share/PublicReaderShell.tsx` / `src/components/share/AuthorCard.tsx` — 新增安静文学风公开阅读页
- `src/app/share/[id]/page.tsx` / `src/app/api/shares/*` — 升级公开页面、API 与 OG 输出
- `wrangler.jsonc` / `wrangler.worker.jsonc` / `scripts/prepare-pages-deploy.mjs` — 添加 KV binding
- `tests/unit/publishing.test.ts` / `tests/e2e/main-flow.spec.ts` — 覆盖发布元数据和公开分享主流程
- `package.json` / `package-lock.json` — 版本升级到 `0.11.0`

#### Key Decisions

- v0.11 不引入重社交系统；`public` visibility 先作为 GooseHub v0.12 registry 的输入元数据。
- 公开记录是 snapshot，不回连 Workspace draft，因此不会泄露 Writer Memory 或私密创作控制。
- Cloudflare Pages Git 部署和直接部署都通过 `GOOSE_BOOK_SHARES` KV binding 读取分享记录。
- Code Review 后明确 v0.11 Publish API 不接受 `private` visibility；可撤销 OG 图只使用短缓存，revoked/not found 响应 `no-store`。

#### Verification

- `npm run lint` — passed
- `npx tsc --noEmit` — passed
- `npm run test` — passed, 17 files / 40 tests
- `npm run build` — passed
- `npm run cf:pages:bundle` — passed
- `npm run e2e` — passed, 1 test
- `git diff --check` — passed

#### Remaining Work

- v0.11 commit/push 已完成；Cloudflare Pages production deployment `1d319aaf` 已 Active，production smoke passed.

---

### 2026-05-11 - v0.10.0 Goose Workspace And Reader Stability

#### Summary

按 v0.10 spec 开始把 Goose Book 从“生成后阅读”推进到“创作优先”：新增 Goose Workspace 三栏写作空间、图书级 BookProject 数据模型、Story Bible / Writer Memory / 文体写作 pipeline，并把现有故事从 Reader/Explore/Library 入口接入写作空间。同时修复 Reader 章节解析与阅读进度稳定性问题，为长篇章节写作和后续公开出版链路打基础。

#### Changed Files

- `src/types/story.ts` — 新增 Workspace、BookProject、Story Bible、Writer Memory、文体与 pipeline 类型
- `src/lib/services/writingPipeline.ts` — 新增文体策略、去 AI 味约束、BookProject 创建与 prompt planning
- `src/lib/storage/indexeddb.ts` / `src/lib/stores/storyStore.ts` — 新增 `bookProjects` 持久化与 Zustand action
- `src/app/workspace/page.tsx` / `src/components/workspace/*` — 新增三栏 Goose Workspace
- `src/app/reader/page.tsx` / `src/lib/markdown/chapterParser.ts` / `src/lib/services/storageRepair.ts` — 稳定章节 ID、补齐新增 layer 章节、保护阅读进度恢复
- `src/app/explore/page.tsx` / `src/app/library/page.tsx` / `src/components/layout/Navigation.tsx` — 增加 Workspace 入口
- `src/app/settings/page.tsx` — 明确 Settings 仅保留全局默认，当前图书创作参数进入 Workspace
- `tests/unit/writingPipeline.test.ts` / `tests/unit/chapterParser.test.ts` — 覆盖文体 pipeline 与稳定章节解析
- `package.json` / `package-lock.json` — 版本升级到 `0.10.0`

#### Key Decisions

- v0.10 不重写现有 story/read flow；以 `BookProject` 作为 Workspace 源数据，现有 story 可一键转换进入 Workspace。
- Settings 中的叙事风格、阅读深度等保留为快速探索/新书默认值，单本书的文体、语气、节奏、创造性、对白密度和角色密度由 Workspace 管理。
- Reader 修复优先保持现有结构：稳定 chapter id、补齐新 layer chapter、避免恢复进度前被 page 0 覆盖，不引入新渲染依赖。
- Code Review 后将 Workspace 自动保存改为本地 draft + debounce 持久化，避免旧 render 快照覆盖新输入；同时移除面向用户暴露的内部 Prompt Preview。

#### Verification

- `npm run lint` — passed
- `npx tsc --noEmit` — passed
- `npm run test` — passed, 16 files / 37 tests
- `npm run build` — passed
- `npm run cf:pages:bundle` — passed
- `npm run e2e` — passed, 1 test
- `git diff --check` — passed
- Browser check — `/workspace?new=1` renders Workspace panels; `/settings#narrative` renders Workspace migration notice

#### Remaining Work

- v0.10 commit/push 已完成；Cloudflare Pages production deployment 已 Active，production smoke passed.

---

### 2026-05-11 - PRD Publishing Platform Patch

#### Summary

按产品方向要求对 PRD 进行增量补丁式更新：保留原有知识故事化、分层阅读、BYOK 与云同步上下文，在 PRD 中追加 AI-native Publishing Platform、Goose Workspace、Agent Writing Pipeline、Genre-aware Writing、Anti-AI-Flavor、Reader Stability、Settings 迁移和轻量发布架构方向。新的 v0.10 调整为 Goose Workspace + Reader Stability Upgrade，原 v0.10-v0.13 路线整体顺延到 v0.11-v0.14。

#### Changed Files

- `docs/PRD.md` — 追加产品定位、v0.10 Workspace/Reader 升级、写书 Agent 管线、文体系统、去 AI 味策略、发布平台与 Roadmap Patch
- `docs/CHANGELOG_AI.md` — 记录本次 PRD 补丁更新

#### Key Decisions

- 保留原 PRD 的章节顺序与历史描述，仅通过补丁段落追加新方向
- 将 Goose Book 的核心用户身份从 Prompt User 调整为 Writer / Author
- 明确 Goose Workspace 是创作空间，不是 Chat UI 或 AI Playground
- 将 GooseHub 长期架构约束为轻量注册表与静态优先发布，而不是重社区数据库

#### Verification

- `sed -n '1,260p' docs/PRD.md`
- `git diff -- docs/PRD.md docs/CHANGELOG_AI.md`

#### Remaining Work

- 后续实现前仍需把 PRD 新方向同步拆分到 `docs/SPEC.md`、`docs/ARCHITECTURE.md` 和具体 v0.10 任务计划。

---

### 2026-05-10 - v0.9.6 Home, Shelves, And Sync UI Polish

#### Summary

按产品反馈继续打磨首页、导航同步入口与书架页：统一“书架”命名，重排首页 Hero / Daily Drift / 编辑部书架 / 最近阅读的标题体系，移除首页“我的故事”，最近阅读限制为 3 条并提供全部故事入口；书架页全部故事里的加入书架改为图标按钮 + 弹框，选中书架页不再展示加入按钮；个人中心手动同步也会驱动右上角同步动画。

#### Changed Files

- `src/components/layout/Navigation.tsx` — 调整头像与云同步胶囊 padding，并保留同步中动画
- `src/components/sync/CloudSyncPanel.tsx` — 手动立即同步 / 覆盖云端时同步更新全局 nav 动画状态
- `src/app/page.tsx` / `src/components/home/DailyDrift.tsx` / `src/lib/services/dailyDrift.ts` — 首页 Hero、Daily Drift 文案语言、section 标题风格与切换动效统一
- `src/app/library/page.tsx` — 全部故事加入书架改为图标入口和选择弹框，故事卡展示所属书架，选中书架页只保留移出动作
- `src/components/story/StoryBookCard.tsx` / `src/components/story/StoryCover.tsx` — 对齐探索页最近生成卡片与封面圆角
- `src/components/layout/ClientLayout.tsx` / `src/app/explore/page.tsx` / `src/app/graph/page.tsx` / `src/app/reader/page.tsx` / `src/lib/i18n/translations.ts` — 统一可见“书柜/Library”命名为“书架/Shelves”
- `package.json` / `package-lock.json` — 版本升级到 `0.9.6`

#### Verification

- `npm run lint` — passed
- `npm run test` — passed, 14 files / 31 tests
- `npm run build` — passed
- `npm run cf:pages:bundle` — passed
- `git diff --check` — passed
- Browser local verification on `http://localhost:3001/?verify=096` — confirmed Chinese Hero title/slogan/CTA, Daily Drift Chinese eyebrow, unified homepage section copy, removed “我的故事”, and footer “书架” label
- Headless browser English preference check — confirmed Home Hero and Daily Drift switch to English copy
- Browser local verification on `/library?verify=096` and `/explore?verify=096` — confirmed visible “书架” naming and empty-state routes render without stale “书柜” wording
- Headless mobile footer check at 390px width — confirmed footer brand block text renders in the mobile layout with favicon/name/slogan/copyright content

---

### 2026-05-10 - v0.9.5 Automatic Cloud Sync Queue

#### Summary

按云同步产品方向新增全局自动同步队列：登录云同步后，设置项、故事、书架、阅读进度、收藏、日记、图谱、路径等本地持久化变更会自动排队上传；同步队列带 debounce、离线 pending、串行执行与登录后合并同步。导航栏个人中心入口会订阅同步状态，排队/同步中显示“同步中”与旋转提示。

#### Changed Files

- `src/lib/services/cloudSyncScheduler.ts` — 新增全局云同步 scheduler，统一处理 auth session、debounce、离线恢复、上传与合并
- `src/lib/stores/cloudSyncStore.ts` — 新增轻量 UI 状态 store，供导航栏展示同步状态
- `src/components/layout/ClientLayout.tsx` — 应用启动后挂载云同步 scheduler，并在同步完成后刷新本地 stores
- `src/components/layout/Navigation.tsx` — 云同步入口增加同步中动效和状态文案
- `src/lib/stores/preferencesStore.ts` / `src/lib/stores/storyStore.ts` — 设置、故事、书架与阅读数据变更后统一触发 `queueCloudSync`
- `src/components/sync/CloudSyncPanel.tsx` — 个人资料保存改为复用全局同步队列，避免重复上传路径
- `package.json` / `package-lock.json` — 版本升级到 `0.9.5`

#### Key Decisions

- 自动同步只在 `syncMode === "cloud"` 且存在 Supabase session 时运行；本地模式完全不上传。
- 高频变更不直接打 Supabase，而是走 debounce 队列，避免设置滑动、阅读进度等操作造成频繁写入。
- API Key 仍不进入默认云同步 snapshot；安全同步 API Key 需要单独的零知识加密入口和用户设置的同步密码，不能静默加入普通同步。

#### Verification

- `npm run lint` — passed
- `npm run test` — passed, 14 files / 31 tests
- `npm run build` — passed
- `npm run cf:pages:bundle` — passed
- `git diff --check` — passed
- Browser local verification on `http://localhost:3001/profile?verify=095` — confirmed profile page loads without stale Supabase warning; switching to cloud mode and saving nickname shows the nav sync entry as “同步中”, then returns to the normal cloud state after the debounce run

---

### 2026-05-10 - v0.9.4 Profile Cloud Sync

#### Summary

修复个人中心资料与登录同步链路：昵称和头像保存后，如果当前用户已经登录云同步，会立即上传本机 snapshot；Supabase Auth 建立 session 后也会通过 auth state listener 自动触发一次合并同步，不再要求用户手动点击“立即同步”。

#### Changed Files

- `src/components/sync/CloudSyncPanel.tsx` — 新增登录/session 事件自动同步，昵称、头像、移除头像保存后立即同步云端
- `tests/unit/supabaseSync.test.ts` — 覆盖云同步 snapshot 包含昵称与头像字段
- `package.json` / `package-lock.json` — 版本升级到 `0.9.4`

#### Key Decisions

- 个人资料保存后的同步使用 `uploadLocalSnapshot`，避免刚保存的本地昵称/头像在 `mergeAndUploadSnapshot` 先拉远端时被旧云端 preferences 覆盖。
- Auth listener 不在 Supabase callback 内直接执行异步 Supabase 操作，而是排到下一轮任务执行，避免 auth-js 文档提到的锁等待风险。

#### Verification

- `npm run test -- tests/unit/supabaseSync.test.ts`
- `npm run lint`
- `npm run test`
- `npm run build`
- `npm run cf:pages:bundle`
- `git diff --check`
- Browser 本地验证：`/profile` 显示官方云同步已配置，不出现旧警告；切换“登录云同步”后邮箱输入和发送按钮可用

---

### 2026-05-10 - v0.9.3 Official Sync Production Fix

#### Summary

定位并修复生产环境 `/profile` 仍提示“本地预览未连接官方云同步”的问题：根因是 Cloudflare Pages production/preview 构建环境没有配置 `NEXT_PUBLIC_SUPABASE_URL` 与 `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`，客户端构建时将官方同步配置编译为空。已在 Cloudflare Pages 项目中补齐环境变量，并在代码内增加官方 Supabase publishable 配置兜底，避免直接本地打包部署时再次生成不可登录的生产包。

#### Changed Files

- `src/lib/config/hostedSync.ts` — 新增官方云同步配置入口，支持部署环境变量覆盖和官方 publishable fallback
- `src/components/sync/CloudSyncPanel.tsx` — 改为复用集中配置，并将未配置提示改为通用可用性提示
- `tests/unit/hostedSyncConfig.test.ts` — 覆盖无环境变量时使用官方服务、环境变量存在时优先使用部署配置
- `.gitignore` — 忽略 TypeScript incremental build artifact
- `package.json` / `package-lock.json` — 版本升级到 `0.9.3`

#### Key Decisions

- Supabase publishable key 是浏览器公开配置，不是 service role secret；数据安全边界继续依赖 Supabase Auth 与 RLS。
- Cloudflare Pages 环境变量仍保留为主路径，代码内官方配置作为部署兜底，避免静态客户端构建期空值导致线上登录入口不可用。

#### Verification

- Cloudflare API 检查：`goose-book` Pages production/preview 环境均已配置 `NEXT_PUBLIC_SUPABASE_URL` 与 `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `npm run test -- tests/unit/hostedSyncConfig.test.ts`
- `npm run lint`
- `npm run test`
- `npm run build`
- `npm run cf:pages:bundle`
- `git diff --check`
- Browser 本地验证：`/profile` 不再出现“当前本地预览未连接官方云同步”，显示“已配置”与邮箱登录云同步入口；切换到云同步后邮箱输入框和发送按钮可用

---

### 2026-05-09 - Typography Spec Alignment Follow-up

#### Summary

按最新产品字体规范收敛字体分工：全站默认字体统一为江城圆体，Reader 正文默认使用多语言 serif 字体栈，并移除 Nunito 标题 token 与字体依赖，避免继续出现并行字体入口。

#### Changed Files

- `docs/DESIGN.md` — 更新字体规范：全站默认江城圆体，Reader 默认多语言 serif
- `src/app/globals.css` / `tailwind.config.ts` — 保持全站默认与 Tailwind `font-sans` 为江城圆体，并移除 `font-heading`
- `src/app/layout.tsx` — 移除 Nunito 字体资源导入
- `src/app/reader/page.tsx` — Reader 默认 `system-serif` 改为兼容中英日韩与系统 serif 的阅读字体栈
- `src/app/settings/page.tsx` — 将 Reader 默认字体选项标注为多语言 Serif
- `package.json` / `package-lock.json` — 移除 Nunito 字体包

#### Verification

- 本地 dev server 热更新通过
- Browser 插件打开 `/explore` 验证页面可访问；控制台无字体相关错误

---

### 2026-05-09 - v0.9.2 Global Style And Numeric Motion

#### Summary

推进 v0.9.2 质量版本：补齐 Goose Book 共享视觉基元，新增数值变化动效组件，将 Settings、Reader、Library、Explore、Home、Profile 等高频数值区域接入类似 SwiftUI `.contentTransition(.numericText())` 的字符级动效，并修复 URL 导入生成重复拉取和删除确认体验不一致的问题。

#### Changed Files

- `src/app/globals.css` — 新增 Goose Book surface/button/input/chip/metric/focus 基元与数值字符动效
- `src/components/shared/AnimatedValue.tsx` — 新增 `AnimatedValue` / `AnimatedNumber`
- `src/components/shared/ConfirmDialog.tsx` — 新增项目内确认弹层
- `src/app/explore/page.tsx` / `src/app/settings/page.tsx` — 复用确认弹层，并修复 URL 导入生成重复请求
- `src/app/reader/page.tsx` / `src/app/library/page.tsx` / `src/app/page.tsx` / `src/components/story/StoryBookCard.tsx` / `src/components/sync/CloudSyncPanel.tsx` — 接入数值变化动效
- `package.json` / `package-lock.json` — 版本升级到 `0.9.2`

#### Key Decisions

- 数值动效不引入新运行时依赖，通过 React 组件和全局 CSS 完成，并遵守 `prefers-reduced-motion`。
- 字体严格按 `docs/DESIGN.md` 分层：全站默认使用江城圆体，Reader 正文默认使用多语言 serif 阅读字体栈。
- Reader 保持低装饰、低饱和的独立阅读语言；全局 playful/sticker 风格只沉淀为可复用基元。
- 删除 Story 和 API Profile 不再使用浏览器原生 `window.confirm`，改为同一套 Goose Book 弹层。

#### Verification

- `npm run lint`
- `npm run test`
- `npm run build`
- `npm run cf:pages:bundle`
- Playwright 桌面与移动视口 smoke 验证：`/`、`/explore`、`/library`、`/reader`、`/settings`、`/profile`

---

### 2026-05-09 - Narrative Settings Alignment

#### Summary

按批注整理设置页叙事风格区：自动叙事风格卡片补充说明文案，移除下方重复说明，并让自定义叙事风格卡片标题与操作按钮居中对齐。

#### Changed Files

- `src/components/shared/NarrativeStyleSelector.tsx` — 自动卡片补充“由AI自动判断哪一种叙事风格更适配当前的话题。”说明
- `src/app/settings/page.tsx` — 移除自动风格的重复下方说明，并优化自定义叙事风格卡片对齐

#### Key Decisions

- 将自动风格说明放回卡片内部，和其他叙事风格卡片保持同一信息层级。
- 自定义风格操作区保持现有创建 / 导入入口，只调整对齐方式。

#### Verification

- `npm run lint`
- `npm run build`
- Codex 内置浏览器桌面视口验证：`/settings` 叙事风格区自动卡片内显示说明、下方重复说明已移除、自定义叙事风格卡片标题与按钮居中对齐

---

### 2026-05-09 - Profile And Settings Flow Fixes

#### Summary

按批注修正个人中心与设置页体验：云同步未配置时不再展示不可发送的邮箱登录表单，PWA 安装与离线说明合并为单个提示组件，设置页在没有 API Profile 时不再自动弹出配置表单。

#### Changed Files

- `src/components/sync/CloudSyncPanel.tsx` — 改善云同步未配置说明，隐藏不可用的邮箱登录表单，合并 PWA 安装与离线提示
- `src/app/settings/page.tsx` — 取消无 API Profile 时自动打开 API Profiles 弹窗，保留用户主动添加入口

#### Key Decisions

- 本地开发环境没有 Supabase URL 与 publishable key 时无法发送登录邮件，因此 UI 应明确说明不可用原因，而不是展示一个永远 disabled 的发送按钮。
- API Profile 是生成故事前的必要配置，但不应阻止用户先浏览设置页内容。

#### Verification

- `npm run lint`
- `npm run build`
- Codex 内置浏览器移动端验证：`/profile` 未配置云同步时隐藏邮箱登录表单，PWA 说明合并为一个提示块
- Codex 内置浏览器移动端验证：`/settings` 默认可浏览通用设置，API Profile 弹窗仅在点击“新增 Profile”后出现

---

### 2026-05-09 - Mobile Home Layout Polish

#### Summary

按移动端批注优化首页和全局页脚的响应式排版：收紧顶部品牌名换行、调整 Hero slogan 位置、修复编辑部书架按钮与空状态对齐，并改善手机端页脚品牌与链接布局。

#### Changed Files

- `src/app/page.tsx` — 将 Hero 胶囊文案改为 slogan、移除重复副标题，并优化编辑部书架卡片的移动端按钮布局
- `src/components/goose/GooseMessage.tsx` — 为提示条增加可选居中对齐模式
- `src/components/layout/Navigation.tsx` — 避免窄屏顶部品牌名换行，并将移动端个人中心入口收敛为单个头像描边
- `src/components/layout/ClientLayout.tsx` — 页脚加入 favicon 品牌图标，并将移动端链接改为两列网格

#### Key Decisions

- 复用现有品牌图标与组件结构，不引入新依赖或平行素材目录。
- 只给 `GooseMessage` 增加显式 `align` 参数，避免影响阅读页和图谱页既有默认提示样式。

#### Verification

- `npm run lint`
- `npm run build`
- Codex 内置浏览器移动端验证：`367x936`、`564x936` 与 `567x936` 视口下检查首页 Hero、编辑部书架卡片、空状态提示、顶部导航、个人中心头像入口和页脚布局

---

### 2026-05-09 - Language-Aware Browser Tab Title

#### Summary

让网页 Tab 标题跟随界面语言偏好变化：中文显示 `故思书 — 把好奇心变成故事`，英文显示 `Goose Book — Turn curiosity into stories`。

#### Changed Files

- `src/lib/i18n/translations.ts` — 新增双语 App 标题文案
- `src/components/layout/ClientLayout.tsx` — 在偏好加载后同步 `document.title`
- `src/app/layout.tsx` — 将默认中文静态标题同步为 `故思书`

#### Key Decisions

- 复用现有 `preferences.uiLanguage` 与 i18n 字典，不新增页面级标题状态或额外依赖。
- 保留静态 metadata 作为首屏默认标题，客户端加载偏好后再同步真实语言标题。

#### Verification

- `npm run lint`
- `npm run build`
- 本地浏览器验证：`/settings` 切换界面语言时，Tab 标题在中文与英文之间即时更新

---

### 2026-05-09 - Favicon Compatibility Icons

#### Summary

补齐网页端传统 favicon 小尺寸静态资源，提升浏览器标签页、旧式 favicon 探测和第三方服务抓取的兼容性。

#### Changed Files

- `public/favicon-16.png` — 新增 16x16 PNG favicon
- `public/favicon-32.png` — 新增 32x32 PNG favicon
- `public/favicon.ico` — 新增包含 16x16 与 32x32 的 ICO favicon
- `src/app/layout.tsx` — 在 Next metadata 中声明 ICO、16x16 与 32x32 图标
- `public/sw.js` — 将新 favicon 加入 PWA 预缓存并更新图标缓存版本

#### Key Decisions

- 沿用现有 `public/favicon.png` 作为唯一源图，避免引入平行品牌资产。
- 保留 1024x1024、192x192、512x512 和 Apple icon 的既有地址，新增小尺寸地址只做兼容补强。

#### Verification

- `file public/favicon-16.png public/favicon-32.png public/favicon.ico`
- `npm run lint`
- `npm run build`
- `npm run cf:pages:bundle`

---

### 2026-05-09 - Journey, Settings, Footer, And Sync Polish

#### Summary

修复旅程页、设置页、图谱节点、首页今日好奇、阅读器和个人中心云同步的一组产品细节：好奇日记改为分页展示，图谱节点详情收敛为短文本，设置页优化 API 连通性、字号卡片、叙事风格示例和弹窗尺寸，Footer 改为全局展示，首页“换一组”支持连续刷新并显示生成中状态，首页主动推荐改为独立设置卡片并在开启后通过 API 生成 3 条新推荐，阅读器正文移除持续重触发的段落动画并稳定 Markdown 渲染，并在个人中心已登录时自动拉起一次同步，同时支持用户昵称与头像的本地保存和云同步。

#### Changed Files

- `src/app/journey/page.tsx` — 好奇日记列表新增分页，日记/图谱/路径说明移动到 Tab 下方
- `src/components/journey/KnowledgeGraphCanvas.tsx` — 节点点击改为稳定选中，详情面板不再渲染长段落内容
- `src/app/settings/page.tsx` — 移除深度探索多余阈值说明，新增 API 连通性自动检测、字号卡片、叙事风格示例与自适应弹窗
- `src/components/layout/ClientLayout.tsx` / `src/app/page.tsx` — Footer 改为全局布局，更新 slogan 与 Copyright
- `src/app/page.tsx` / `src/components/home/DailyDrift.tsx` / `src/lib/services/dailyCuriosity.ts` — 修复今日好奇 salt 排序根因，有 API 时支持轻量 AI 生成 3 条推荐并显示生成中动画；关闭主动推荐时保持固定推荐，开启后首页进入时使用 API 生成并记录 Token
- `src/app/settings/page.tsx` — 首页主动推荐从语言设置拆成独立卡片，文案明确开启后会额外消耗 Token；自定义风格弹窗拆简为创建/编辑与导入两种轻量模式，并用 portal 修复遮罩覆盖不完整
- `src/app/globals.css` / `src/components/reader/StreamingMarkdownRenderer.tsx` — 移除阅读正文段落自动入场动画并 memo 化 Markdown 渲染，避免阅读计时等状态刷新导致正文持续闪烁
- `src/app/profile/page.tsx` / `src/components/sync/CloudSyncPanel.tsx` — 个人中心改为 Goose Book 数据管理，整合云同步、昵称、头像、最近同步时间与登录状态；已登录用户进入时自动同步一次，登录状态下隐藏邮箱登录面板
- `src/components/layout/Navigation.tsx` — 个人中心入口显示用户头像或昵称首字母
- `src/types/user.ts` / `src/lib/stores/preferencesStore.ts` / `src/lib/storage/localstorage.ts` — 将用户昵称与头像纳入偏好数据模型，使其进入现有云同步快照
- `src/types/story.ts` / `tests/unit/dailyCuriosity.test.ts` — 新增今日好奇 Token 记录模式和 salt 刷新回归测试
- `src/lib/i18n/translations.ts` — 将“当前 API 有效”改为“API 连通性”

#### Verification

- `npm run test`
- `npm run lint`
- `npm run build`
- 待执行：本地浏览器逐项验收、Cloudflare Pages 部署验收

---

### 2026-05-09 - UI Font Correction

#### Summary

修正 UI 字体没有按 `docs/DESIGN.md` 使用江城圆体的问题：移除 Nunito 运行时加载与依赖，把全局 UI 字体和 Tailwind `font-sans` 统一切换到 `JiangChengYuanTi`，阅读器正文仍保留 PingFang SC / 宋体 / 楷体优先的阅读字体栈。

#### Changed Files

- `src/app/globals.css` — 引入江城圆体 WebFont，并将全局 UI 字体栈切到 `JiangChengYuanTi`
- `tailwind.config.ts` — 将 `font-sans` 映射到江城圆体
- `src/app/layout.tsx` — 移除 Nunito fontsource 加载
- `src/app/reader/page.tsx` — 阅读器无衬线正文回退移除 Nunito，保持阅读字体与 UI 字体分离
- `package.json` / `package-lock.json` — 移除未使用的 `@fontsource/nunito`

#### Key Decisions

- UI 字体遵循设计规范使用江城圆体；阅读正文继续遵循 Reader Typography 规范，不把江城圆体用于长正文。
- 使用 ZeoSeven Fonts 提供的江城圆体 WebFont CSS，避免把大体积中文字体文件直接塞进仓库。

#### Verification

- `npm run lint`
- `npm run build`
- 待执行：本地浏览器验证、Cloudflare Pages 部署验收

#### Remaining Work

- 若未来要完全离线自托管字体，需要把江城圆体授权文件与字体子集化流程正式纳入资产管线。

---

### 2026-05-09 - v0.9.1 Product Corrections

#### Summary

落地 v0.9.1 级别产品修正：合并探索/书柜导航，重整首页 Landing 信息层级与 Footer，改进今日好奇刷新逻辑，重做自定义书柜布局，优化书封、阅读器分页与设置入口，并清理设置页中容易造成困惑的历史、收藏、Export Pro 与 Token 费用展示。

#### Changed Files

- `src/app/page.tsx` / `src/components/home/DailyDrift.tsx` / `src/lib/services/dailyCuriosity.ts` — 首页移除输入入口，新增 Footer，今日好奇支持重新抽取 3 条本地推荐
- `src/components/layout/Navigation.tsx` / `src/lib/i18n/translations.ts` — 合并探索与书柜导航，品牌名随中英文切换
- `src/app/explore/page.tsx` / `src/app/library/page.tsx` / `src/components/story/StoryCover.tsx` — 最近生成详情态隐藏输入区，书柜改为左侧自定义书架 + 右侧书籍 Grid，封面改为更接近书籍的渐变版式
- `src/app/reader/page.tsx` / `src/components/reader/ReaderToolbar.tsx` / `src/components/reader/StreamingMarkdownRenderer.tsx` — 移除推荐层级提示与阅读氛围，增加响应式分页容量、文本对齐、书签侧栏入口，并降低非流式正文闪烁
- `src/app/settings/page.tsx` / `src/types/user.ts` / `src/lib/storage/localstorage.ts` / `src/lib/stores/preferencesStore.ts` — 设置页通用项新增今日好奇刷新开关，阅读排版改为小白友好选项，Token 改为 tokens，不再显示美元估算
- `src/components/journey/KnowledgeGraphCanvas.tsx` / `src/components/graph/StoryGraph.tsx` / `src/app/journey/page.tsx` — 裁切图谱长节点详情，并为旅程页三个维度补充说明
- `src/app/privacy/page.tsx` / `src/app/terms/page.tsx` — 新增隐私政策与用户协议入口
- `package.json` / `package-lock.json` — 版本升级到 `0.9.1`

#### Key Decisions

- 书柜只保留用户自定义书架作为主要组织模型，自动分类后续应写入已存在的用户书架，而不是生成一堆用户无法理解的系统书架。
- 今日好奇当前使用本地策展池刷新，不消耗 Token；未来如接 LLM 热点生成，应继续挂在同一个“主动推荐”开关后。
- 设置页只保留偏好和维护型功能，阅读历史/收藏回到书柜与阅读路径中承载。

#### Verification

- `npm run lint`
- `npm run test`
- `npm run build`
- 待执行：本地浏览器验收、Cloudflare Pages 部署验收

#### Remaining Work

- LLM 驱动的节日 / 季节 / 热点今日好奇生成仍可作为后续增强接入。

---

### 2026-05-09 - Email Magic Link Cloud Sync

#### Summary

将官方云同步登录从 Google / Apple OAuth 收敛为 Email Magic Link：用户只需输入邮箱即可注册或登录云同步，本地运行仍是默认模式；同时移除首页 Daily Drift 中解释成本高的“故事明信片”文案，并为“安静的编辑部书架”补充用途与数据来源说明。

#### Changed Files

- `.env.example` / `docs/SUPABASE_SYNC.md` — 移除 OAuth provider allowlist，改为 Email provider 与 Magic Link redirect 配置说明
- `src/components/sync/CloudSyncPanel.tsx` / `src/lib/services/supabaseSync.ts` — 云同步入口改为邮箱登录邮件，移除未使用的 OAuth helper
- `src/app/profile/page.tsx` — 个人中心标题回归“个人中心”
- `src/components/home/DailyDrift.tsx` / `src/lib/services/dailyDrift.ts` / `src/app/page.tsx` — 移除故事明信片注释，补充编辑部书架说明

#### Key Decisions

- Email Magic Link 是当前最简洁的官方云同步登录方案，不需要用户理解或配置第三方 OAuth。
- 首页避免使用需要额外解释的内部概念，保留能直接帮助用户理解数据来源的说明。

#### Verification

- `npm run lint`
- `npm run test`
- `npm run build`
- `npm run cf:pages:bundle`
- 本地浏览器验证：个人中心只显示邮箱登录云同步，不再显示 Google / Apple；切换到云同步后邮箱输入与发送按钮启用；空邮箱显示校验提示；首页编辑部书架说明显示，故事明信片文案不存在

#### Remaining Work

- 无。

---

### 2026-05-09 - Brand Icon Asset Wiring

#### Summary

修正 Web App icon / favicon 仍使用动态生成旧图标的问题，统一切换为 `docs/assets` 对应素材派生出的静态运行时资产。

#### Changed Files

- `public/favicon.png` / `public/apple-icon.png` / `public/icons/*` / `public/brand/app-icon.png` — 从 `docs/assets/icons/favicon.png` 与 `docs/assets/icons/App Icon.png` 接入运行时图标资产
- `src/app/layout.tsx` — 显式声明 favicon、PWA icon 与 Apple touch icon metadata
- `src/app/manifest.ts` — PWA manifest 改为引用静态资产路径
- `src/app/icon.tsx` / `src/app/apple-icon.tsx` / `src/app/icon-192/route.tsx` / `src/app/icon-512/route.tsx` / `src/lib/pwa/icon.tsx` — 移除旧动态图标生成入口
- `public/sw.js` — 更新缓存名并预缓存新的 icon 文件，避免旧缓存继续服务旧图标
- `cloudflare/pages/_routes.json` — 排除 icon 静态资产路径，让 Pages 直接返回 PNG 文件而不是交给 Worker

#### Key Decisions

- `docs/assets` 继续作为品牌资产源，Web 运行时通过 `public/` 暴露尺寸化副本。
- 不再保留动态 `ImageResponse` 图标，避免浏览器、manifest 和 Apple icon 入口出现多套视觉。

#### Verification

- 待执行：`npm run lint`
- 待执行：`npm run build`
- 待执行：浏览器检查 `/manifest.webmanifest`、`/favicon.png`、`/icons/icon-192.png`、`/icons/icon-512.png`

#### Remaining Work

- 无。

---

### 2026-05-09 - v0.9.0 Story Universe Upgrade

#### Summary

按 `goose-book-spec-v0.9.0.md` 落地 Story Universe：新增书柜宇宙、故事关系图、兔子洞推荐、Reader 氛围与阅读 Session、Goose 弱人格提示、Daily Drift 状态、Collector Edition 封面，并把 shelves / graph cache / Daily Drift 状态纳入本地存储与 Supabase snapshot 同步。

#### Changed Files

- `src/types/story.ts` — 扩展 Shelf、Story Graph、Daily Drift、Collector Cover 与 Story universe 字段
- `src/lib/storage/indexeddb.ts` / `src/lib/services/supabaseSync.ts` — IndexedDB 升级到 v7，新增 universe stores，并纳入云同步合并
- `src/lib/services/shelfGenerator.ts` / `storyGraph.ts` / `rabbitHoleEngine.ts` / `dailyDrift.ts` — 新增轻量书架聚类、故事图谱、推荐与 Daily Drift 文案服务
- `src/components/library/*` / `src/components/graph/StoryGraph.tsx` / `src/components/goose/GooseMessage.tsx` / `src/components/home/DailyDrift.tsx` / `src/components/reader/AmbientControls.tsx` — 新增 v0.9 UI 组件
- `src/app/library/page.tsx` / `src/app/graph/page.tsx` / `src/app/page.tsx` / `src/app/reader/page.tsx` — 接入书柜宇宙、故事图谱、探索 Feed、Rabbit Hole、Reader Ambient 与 Session Mode
- `src/lib/stores/storyStore.ts` / `src/lib/services/storageRepair.ts` / `src/lib/services/storyEngine.ts` — 新增书架与 Daily Drift store actions，旧故事自动补 universe 字段
- `package.json` / `package-lock.json` — 版本升级到 `0.9.0`

#### Key Decisions

- 继续复用 Story、CuriosityLink、history、tags 和 Supabase snapshot，不引入 D3 / Cytoscape 或新后端。
- Shelf 采用系统自动聚类 + 用户手动书架 pin 的轻量模型，避免复杂推荐系统。
- Ambient Reader 保持本地状态与 CSS 级效果，不默认加载音频，保证阅读性能和可读性。

#### Verification

- `npm run lint`
- `npm run test`
- 待执行：`npm run build`、`git diff --check`、本地浏览器验收、Cloudflare Pages 部署验收

#### Remaining Work

- Story Graph 目前为轻量静态星图，未来若数据规模变大再评估按需引入 force graph。
- Daily Drift 仍使用现有 curated / history 生成源，未引入额外 LLM 生成以避免新增 Token 成本。

---

### 2026-05-08 - v0.8.0 Library Reader Sync Upgrade

#### Summary

落地 Goose Book `v0.8.0`：新增书籍封面、章节、书签、分层阅读进度、阅读排版设置、Explore 双栏书架预览、Reader 目录化阅读、Settings Tab 化，以及官方 Supabase 环境变量驱动的登录同步入口。

#### Changed Files

- `src/types/story.ts` / `src/types/user.ts` — 扩展 Story cover、chapter、bookmark、progress、reader settings 与 token mode
- `src/lib/storage/indexeddb.ts` — IndexedDB 升级到 v5，新增 bookmarks / readingProgress store 与 fallback snapshot 字段
- `src/lib/services/coverGenerator.ts` / `src/lib/markdown/*` / `src/lib/services/storageRepair.ts` / `src/lib/services/usageTracker.ts` — 新增封面生成、章节解析、流式 Markdown、存储修复与 usage tracker
- `src/components/story/*` / `src/components/reader/*` — 新增书封卡片、目录、书签面板、阅读工具栏与流式 Markdown 组件
- `src/app/explore/page.tsx` — 改为左侧 Section / 最近故事 + 右侧生成与预览布局，支持会话 Layer 切换
- `src/app/reader/page.tsx` — 增加封面、目录、章节跳转、书签、分层阅读进度恢复和阅读排版控制
- `src/app/settings/page.tsx` — 增加 Tab 分组、阅读设置、自定义风格导入 preview、官方同步登录入口与 viewport 居中 modal
- `src/lib/services/supabaseSync.ts` — 增加 Google / Apple OAuth 登录 helper
- `package.json` / `package-lock.json` — 版本升级到 `0.8.0`

#### Key Decisions

- 封面使用 deterministic procedural CSS/SVG，不调用 LLM，也不引入新依赖。
- 旧故事通过 `normalizeStoryForStorage` / `repairStorageIntegrity` 统一补齐新增字段，避免页面级补丁。
- 官方 Supabase 项目未在 spec 中给定，先按 `NEXT_PUBLIC_SUPABASE_URL` 与 `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` 接入托管同步入口。

#### Verification

- `npm run lint`
- `npm run test`
- `npm run build`
- `npm run e2e`
- `git diff --check`

#### Remaining Work

- 官方 Supabase 生产项目、Apple / Google provider 配置与 RLS 执行需在部署环境完成。

---

### 2026-05-08 - v0.7.0 Cloud & PWA

#### Summary

完成 Goose Book `v0.7.0` 的 Cloud & PWA 交付：新增 Web App Manifest、可安装图标、基础离线页、Service Worker 静态缓存与离线阅读提示；同时接入 Supabase Email Magic Link、快照同步、自动合并回写、实时订阅更新，以及设置页中的云同步与安装入口。

#### Changed Files

- `package.json` / `package-lock.json` — 版本升级到 `0.7.0`
- `src/app/layout.tsx` — 注册 PWA manifest 元数据
- `src/components/layout/ClientLayout.tsx` — 注册 Service Worker
- `src/app/explore/page.tsx` — 新增离线提示并在离线时禁用新故事生成
- `src/app/settings/page.tsx` — 新增 Cloud Sync & Offline 设置面板、安装入口、Supabase 配置与同步操作
- `src/app/manifest.ts` — 生成 Web App Manifest
- `src/app/offline/page.tsx` — 提供基础离线页
- `src/app/icon.tsx` / `src/app/apple-icon.tsx` / `src/app/icon-192/route.tsx` / `src/app/icon-512/route.tsx` / `src/lib/pwa/icon.tsx` — 生成应用图标
- `public/sw.js` — 实现 Service Worker 缓存与离线 fallback
- `src/types/user.ts` — 新增同步状态、同步配置与运行态模型
- `src/lib/storage/localstorage.ts` — 新增 Supabase 同步配置 / runtime 持久化，并把叙事风格快照纳入设置导入导出
- `src/lib/services/supabaseSync.ts` — 新增 Supabase Auth、快照构建、上传、合并、实时订阅能力
- `src/lib/services/index.ts` — 导出同步服务
- `supabase/goose_book_sync.sql` — 提供同步表、RLS 与 Realtime publication 初始化脚本
- `tests/unit/supabaseSync.test.ts` — 覆盖 API Key 脱敏与合并策略
- `docs/CHANGELOG_AI.md` — 记录本次版本交付

#### Key Decisions

- 保持“本地优先”作为同步原则，登录后由用户显式选择“先上传本地快照”或“先合并云端快照”
- API Profile 只同步 metadata，继续把明文 API Key 留在本机加密存储
- PWA 不引入额外插件，直接用 App Router metadata + 原生 Service Worker 实现最小可靠离线能力
- 用 Realtime 订阅当前用户快照表，在远端更新时自动合并回本地状态

#### Verification

- `npm run lint`
- `npm run test`
- `npm run build`
- `npm run e2e`
- `git diff --check`

#### Remaining Work

- 若后续需要“分享链接状态”跨设备严格一致，需要把当前本地 / 运行时分享记录进一步抽象成可同步实体，而不是只依赖现有 share route 的服务端记录

---

### 2026-05-08 - v0.6.0 Export Pro

#### Summary

完成 Goose Book `v0.6.0` 的 Export Pro 交付：导出从“单文件下载”升级为“可长期阅读和收藏”的集合能力，支持标准 EPUB、Kindle 友好 EPUB、增强 PDF 和 Markdown 合集，并在设置页加入收藏夹 / 标签 / 学习路径 / 最近日记的批量导出入口、故事数量与文件大小预估。

#### Changed Files

- `src/lib/services/exportService.ts` — 重写导出服务，接入 `epub-gen-memory`、`html2pdf.js`、合集导出、文件体积预估与 Kindle 友好 EPUB
- `src/app/reader/page.tsx` — 单故事导出支持 Kindle 友好 EPUB，并加入导出中状态
- `src/app/settings/page.tsx` — 新增 Export Pro 批量导出面板
- `src/types/story.ts` — 扩展导出配置格式与打印 / 当前层级选项
- `src/lib/i18n/translations.ts` — 补充 Kindle EPUB 文案
- `src/lib/services/index.ts` — 导出 `ExportService` 辅助类型与文件大小格式化函数
- `tests/unit/exportService.test.ts` — 覆盖 Markdown 导出与合集体积预估
- `package.json` / `package-lock.json` — 新增 `epub-gen-memory`、`html2pdf.js`
- `docs/CHANGELOG_AI.md` — 记录本次版本交付

#### Key Decisions

- EPUB 优先选用浏览器可用的成熟库，避免自己拼压缩包与 OPF/TOC 结构
- 原生 MOBI 仍不在浏览器端实现，当前明确用 Kindle 友好 EPUB 作为 MVP 路径
- PDF 导出改为 HTML 渲染后分页，统一处理中文、页眉页脚与打印友好样式
- 批量导出先落在设置页，避免 Reader 页面承担过多集合管理职责

#### Verification

- `npm run lint`
- `npm run test`
- `npm run build`
- `npm run e2e`
- `git diff --check`

#### Remaining Work

- 如果未来要支持真正的 MOBI，需要新增服务端转换能力而不是继续在浏览器端硬做

---

### 2026-05-08 - Cloudflare Pages GitHub Deploy Fix

#### Summary

修复 Goose Book `v0.5.0` 在 Cloudflare Pages 的 GitHub 自动部署失败问题。根因是仓库根目录的 Wrangler 配置仍是 Workers 形态，Pages 构建器无法将其识别为 Pages source-of-truth，导致自动部署没有正确应用 `pages_build_output_dir` 与 Node 兼容配置。

#### Changed Files

- `wrangler.jsonc` — 改为 Pages 项目根配置，显式声明 `.cloudflare-pages` 为构建产物目录
- `wrangler.worker.jsonc` — 新增 OpenNext Worker 专用 Wrangler 配置，保留本地预览与 Worker 部署入口
- `package.json` — `preview` / `deploy` / `cf:typegen` 脚本改为显式使用 `wrangler.worker.jsonc`
- `docs/CHANGELOG_AI.md` — 记录本次部署修复

#### Key Decisions

- 将 Pages 配置与 Worker 配置拆分，避免单个 Wrangler 文件同时承担两套语义而被 Cloudflare Pages 误判
- 保持现有 `cf:pages:bundle -> .cloudflare-pages` 发布路径不变，只修正配置识别链路
- 不改动业务代码与应用版本号，本次仅修复部署基础设施

#### Verification

- 通过 Cloudflare Pages API 确认项目 `build_command` 已切换为 `npm run cf:pages:bundle`
- 通过 Cloudflare Pages API 重试 `1fba4c5` 对应的生产部署，确认失败点已从输出目录超限推进到 Wrangler / Node 兼容配置校验
- 本地后续需重新触发 GitHub 部署以验证新的仓库根配置被 Cloudflare 正确采纳

#### Remaining Work

- 推送本次配置修复 commit，触发新的 GitHub 生产部署
- 部署成功后，`goosebook.dev` 仍需单独完成 DNS `CNAME record not set` 修复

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

---

### 2026-05-06 - v0.1.0 Foundation UX & Quality

#### Summary

完成 Goose Book `v0.1.0` 的基础能力重构与交付：将故事语言升级为多语种“故事语言偏好”，引入可降级的存储抽象与多 API Profile 配置，修复 Token 用量统计链路，新增设置页运行状态面板、本地备份恢复、阅读深度说明、导航栏主题切换、分页化历史/收藏展示，以及基础单元测试与端到端测试命令。

#### Changed Files

- `src/types/story.ts` — 扩展故事语言、TokenUsage 记录结构、StoryInput 复杂度语言配置
- `src/types/user.ts` — 新增 `ApiProfile`、`StorageMode`、运行状态快照模型
- `src/constants/storyLanguages.ts` — 多语种故事语言选项、偏好解析与显示文案
- `src/constants/appRuntime.ts` — 统一应用版本与环境来源
- `src/constants/layers.ts` — 补充层级中文名与说明
- `src/constants/index.ts` — 导出新常量模块
- `src/lib/i18n/index.ts` — 按故事语言生成 LLM 语言指令
- `src/lib/i18n/translations.ts` — 增补设置页运行状态、Profile、备份恢复等文案
- `src/lib/services/llm.ts` — 新增 `parseWithMetadata` 以保留 JSON 解析时的 Token 元数据
- `src/lib/services/prompts.ts` — 区分 UI 语言与故事语言
- `src/lib/services/storyEngine.ts` — 聚合复杂度评估、正文生成、好奇链接生成的 Token 用量
- `src/lib/services/tokenUsage.ts` — 统一 TokenUsage 记录生成与汇总逻辑
- `src/lib/services/index.ts` — 导出 TokenUsage 服务
- `src/lib/storage/localstorage.ts` — 偏好迁移、多 API Profile 加密存储、配置备份恢复
- `src/lib/storage/indexeddb.ts` — 新增 `IndexedDB -> LocalStorage -> Memory` 降级式存储抽象
- `src/lib/stores/preferencesStore.ts` — 统一偏好、Profile、运行态装载与操作
- `src/lib/stores/storyStore.ts` — 接入新的存储抽象并修复历史去重
- `src/components/layout/Navigation.tsx` — 导航栏主题切换
- `src/components/layout/ClientLayout.tsx` — 异步运行态装载、页面切换过渡、系统主题监听
- `src/app/globals.css` — 页面切换动画与 `prefers-reduced-motion` 适配
- `src/app/explore/page.tsx` — 故事语言偏好接入与初始 Token 记录落库
- `src/app/reader/page.tsx` — 新层级生成 Token 记录与层级说明展示
- `src/app/settings/page.tsx` — 全面重写为运行状态面板 + API Profiles + 备份恢复 + Token 汇总 + 分页历史/收藏
- `scripts/serve-static.mjs` — 为静态导出产物提供 clean URL 本地服务能力
- `package.json` — 新增 `test`、`test:watch`、`serve:static`、`e2e` 脚本
- `playwright.config.ts` — 端到端测试配置，支持外部 server 模式
- `vitest.config.ts` — 单元测试配置
- `tests/setup.ts` — Vitest 运行时 polyfill
- `tests/unit/storyEngine.test.ts` — StoryEngine 纯逻辑测试
- `tests/unit/tokenUsage.test.ts` — TokenUsage 汇总逻辑测试
- `tests/unit/storage.test.ts` — 存储降级与数据落盘测试
- `tests/unit/preferencesStore.test.ts` — 偏好状态持久化测试
- `tests/e2e/main-flow.spec.ts` — 设置 API -> 生成故事 -> 阅读 -> Markdown 导出的主路径测试
- `tsconfig.json` — 排除测试目录，避免 Next 构建阶段误编译测试文件
- `docs/plans/2026-05-05-goose-book-versioned-delivery.md` — 版本化交付计划

#### Key Decisions

- 保持 Goose Book 纯前端 / 静态导出架构不变，同时为后续版本预留架构检查点
- 用 `storyLanguagePreference` 区分“故事输出语言偏好”和“界面语言”，并通过 `follow-ui` 选项保持低心智负担
- 存储层采用显式降级顺序 `IndexedDB -> LocalStorage -> Memory`，并将当前模式暴露给设置页
- 多 API 配置采用加密的 Profile 数组模型，兼容旧的单配置存储格式并自动迁移
- Token 统计统一为结构化记录，正文生成、复杂度评估、好奇链接和追加层级都纳入统计
- 为静态导出补一个本地 clean URL 服务脚本，避免 `/settings`、`/reader` 这类路径在本地端到端测试时 404

#### Verification

- `npm run lint`
- `npm run test`
- `npm run e2e`
- `git diff --check`

#### Remaining Work

- 进入 `v0.2.0`：链接导入、分享链接、动态 OG、自定义叙事风格与风格导入导出

---

### 2026-05-07 - v0.2.0 Import, Share & Narrative Styles

#### Summary

完成 Goose Book `v0.2.0` 的链接导入、公开分享与叙事风格增强交付：探索页支持 URL 导入与失败兜底正文，阅读器支持按层级创建/撤销分享链接，新增公开分享页与动态 OG 卡片，同时补齐自定义叙事风格的创建、默认使用、JSON 导入导出与示例语气注入。

#### Changed Files

- `.gitignore` — 忽略本地分享数据、Playwright 产物与临时工作树噪音
- `package.json` / `package-lock.json` — 版本升级到 `0.2.0`，新增 `linkedom` 依赖
- `next.config.js` — 从静态导出切回可承载 Route Handler 的 Next.js 运行模式
- `playwright.config.ts` — 改为本地 Next server 驱动的 E2E 配置
- `src/constants/appRuntime.ts` — 统一应用版本与站点 URL 来源
- `src/app/layout.tsx` — 设置全局 `metadataBase`
- `src/types/story.ts` — 扩展来源字段、自定义风格示例与分享相关故事元数据
- `src/lib/services/prompts.ts` — 支持来源上下文、自定义风格指令与示例语气注入
- `src/lib/services/storyEngine.ts` — 将导入内容、自定义风格与来源元数据贯穿到故事生成与追加层级生成
- `src/lib/storage/localstorage.ts` — 新增自定义叙事风格 presets 的本地存储、导入导出与校验
- `src/lib/stores/preferencesStore.ts` — 承载自定义风格 presets 状态与操作
- `src/constants/narrativeStyles.ts` — 支持系统风格与自定义风格统一展示名称
- `src/components/shared/NarrativeStyleSelector.tsx` — 支持展示可选自定义风格
- `src/app/settings/page.tsx` — 新增自定义叙事风格管理器、示例语气编辑、JSON 导入导出
- `src/app/explore/page.tsx` — 新增 URL 识别、服务端导入、来源预览、附加生成要求
- `src/app/reader/page.tsx` — 新增分享创建/撤销、来源与说明区块、来源可信度提示
- `src/app/page.tsx` — 首页故事卡片支持自定义风格名称显示
- `src/app/api/import/route.ts` — 服务端链接抓取、超时控制、正文提取与失败兜底
- `src/lib/server/urlSafety.ts` — URL 协议与私网地址校验
- `src/lib/server/contentExtraction.ts` — HTML 正文、标题与站点信息提取
- `src/lib/server/shareStore.ts` — 分享记录抽象与本地文件存储实现
- `src/app/api/shares/route.ts` — 创建分享链接
- `src/app/api/shares/[id]/route.ts` — 查询/撤销分享链接
- `src/app/api/shares/[id]/og/route.ts` — 动态 SVG Open Graph 图片
- `src/app/share/[id]/page.tsx` — 公共分享页与分享 metadata
- `tests/unit/urlSafety.test.ts` — URL 校验测试
- `tests/unit/narrativeStyle.test.ts` — 自定义风格名称解析测试
- `tests/e2e/main-flow.spec.ts` — 设置 Profile -> 生成故事 -> 创建分享 -> 打开公开页 -> 导出 Markdown 的主链路测试

#### Key Decisions

- `v0.2.0` 允许 Goose Book 从纯静态导出切换为带 Route Handler 的 Next.js 运行模式，以满足服务端抓取、公开分享和动态 OG 的产品要求
- 分享存储先封装在独立 `shareStore` 模块中，当前使用本地文件实现，为后续接 Supabase 保留替换边界
- 链接导入保留“抓取失败时手动粘贴正文”的兜底路径，避免把可用性绑死在抓取成功率上
- 自定义叙事风格不仅保存 Prompt 指令，也保存示例语气，并在生成时一并注入
- 公开分享页只暴露分享层内容、Egg 摘要、来源与生成时间，不暴露本地配置、API Key 或历史记录

#### Verification

- `git diff --check`
- `npm run lint`
- `npm run test`
- `npm run e2e`
- 自审 `v0.2.0` 改动范围与 spec 对齐，无未解决审查问题

#### Remaining Work

- 进入 `v0.3.0`：每日好奇推荐、好奇日记、兴趣画像与反馈信号复用

---

### 2026-05-07 - Cloudflare Next.js Workers Deployment Fix

#### Summary

修复 Goose Book 在 Cloudflare 上的自动构建路径：由于 `v0.2.0` 引入了 Route Handlers、分享页和动态 OG，项目已经不再适合原来的静态 Pages 导出链路，因此改为使用 Cloudflare 官方推荐的 OpenNext + Workers 部署方案。

#### Changed Files

- `.gitignore` — 忽略 `.open-next/` Worker 构建产物
- `package.json` — 新增 `preview`、`deploy`、`cf:build`、`cf:typegen` 脚本；移除过时的静态 `pages:deploy`
- `package-lock.json` — 锁定 Cloudflare OpenNext 适配依赖
- `open-next.config.ts` — 新增 OpenNext Cloudflare 配置
- `wrangler.jsonc` — 新增 Workers 部署配置，指向 `.open-next/worker.js`

#### Key Decisions

- 不再沿用原来的静态 `out/` 上传模型，因为它无法承载 `/api/*` Route Handlers 与动态分享页
- 使用 `@opennextjs/cloudflare@1.3.0` 与 `wrangler@4.19.1`，这是当前仓库 `Next 14.2.x` 下可本地通过的官方适配组合
- 保持 Next.js 应用代码不动，只修复部署模型与构建入口

#### Verification

- `npm run cf:build`
- OpenNext 本地构建成功，生成 `.open-next/worker.js` 与 `assets`

#### Remaining Work

- 将新的 Workers 构建配置推送到 GitHub / Cloudflare
- 在 `v0.3.0` 收口后继续做完整浏览器级验证与后续版本发布

---

### 2026-05-07 - v0.3.0 Daily Curiosity & Journal

#### Summary

完成 Goose Book `v0.3.0` 的主动探索闭环：首页每日好奇升级为本地精选池 + 个性化权重推荐，新增好奇日记页面与自动沉淀机制，加入故事反馈信号、基础兴趣画像，以及本地“提交一个好奇问题”候选池。

#### Changed Files

- `package.json` / `package-lock.json` — 版本升级到 `0.3.0`
- `src/types/story.ts` — 扩展故事来源类型、反馈记录、好奇日记、每日好奇、兴趣画像与候选问题数据模型
- `src/lib/storage/indexeddb.ts` — 为 journal、daily curiosities、topic submissions 增加持久化与导入导出支持
- `src/lib/stores/storyStore.ts` — 新增日记、每日推荐、候选问题、反馈写入与自动沉淀逻辑
- `src/constants/curatedTopics.ts` — 新增本地官方精选话题池
- `src/constants/index.ts` — 导出新的 curated topic 常量
- `src/lib/services/dailyCuriosity.ts` — 新增每日推荐生成、兴趣画像汇总、话题标签推断服务
- `src/lib/services/index.ts` — 导出 Daily Curiosity 相关服务
- `src/lib/services/storyEngine.ts` — 让故事来源、父故事、反馈上下文与 seed tags 贯穿生成流程
- `src/app/page.tsx` — 首页改为主推荐 + 备用推荐 + 本地提交候选 + 兴趣领域提示
- `src/app/journey/page.tsx` — 新增好奇日记时间线、标签筛选与搜索
- `src/app/explore/page.tsx` — 接入来源类型、父故事、反馈上下文与自动标签推断
- `src/app/reader/page.tsx` — 新增故事反馈区
- `src/app/settings/page.tsx` — 新增兴趣画像与反馈统计面板
- `src/components/layout/Navigation.tsx` — 导航加入 Journey 入口
- `src/lib/i18n/translations.ts` — 增补 Daily Curiosity / Journey / Feedback / Interest Profile 文案
- `tests/unit/dailyCuriosity.test.ts` — 每日推荐与兴趣画像逻辑测试

#### Key Decisions

- 每日好奇保持纯本地推荐，不依赖网络，确保离线和新用户都有稳定 fallback
- 推荐权重同时考虑精选池、最近 30 天去重、收藏偏好、历史标签和负反馈降权
- 好奇日记以故事为唯一主键自动沉淀，避免同一故事重复写入
- 用户反馈不做复杂评分系统，先用轻量离散信号驱动后续推荐和 prompt 调整
- 话题标签采用“入口 seed tags + 本地关键词推断”的组合策略，避免手动输入场景完全没有画像数据

#### Verification

- `git diff --check`
- `npm run lint`
- `npm run test`
- `npm run build`
- `npm run e2e`
- 自审 `v0.3.0` 改动范围与 spec 对齐，无未解决审查问题

#### Remaining Work

- 进入 `v0.4.0`：知识图谱与学习路径

---

### 2026-05-07 - v0.4.0 Knowledge Graph & Learning Paths

#### Summary

完成 Goose Book `v0.4.0` 的知识网络与学习路径 MVP：新增本地图谱节点/边模型、图谱重建与持久化、`/journey` 图谱视图与移动端 fallback、最长探索链与当前故事路径回顾、学习路径生成器与 Markdown 导出；同时把 Cloudflare Pages 的 `_routes.json` 静态资源绕过规则正式收进仓库部署流程，并按你的反馈收紧设置页表单占用，把 API Profiles 与自定义风格编辑改成弹框。

#### Changed Files

- `.gitignore` — 忽略 `.cloudflare-pages/` Pages 部署打包目录
- `package.json` / `package-lock.json` — 版本升级到 `0.4.0`，新增 `cf:pages:bundle` 与 `cf:pages:deploy`
- `cloudflare/pages/_routes.json` — 固化 Pages Worker 静态资源绕过规则
- `scripts/prepare-pages-deploy.mjs` — 将 OpenNext 产物打包成可直接部署到 Pages 的目录
- `src/types/story.ts` — 新增知识图谱、学习路径模型
- `src/lib/storage/indexeddb.ts` — 为 knowledge graphs 与 learning paths 增加持久化与导入导出支持
- `src/lib/stores/storyStore.ts` — 新增图谱快照、学习路径状态与读写 action
- `src/lib/services/knowledgeGraph.ts` — 图谱重建、最长路径、当前故事路径、学习路径生成与 Markdown 导出
- `src/lib/services/index.ts` — 导出 knowledge graph 服务
- `src/components/journey/KnowledgeGraphCanvas.tsx` — 轻量 SVG 图谱视图，支持缩放、拖拽与移动端列表 fallback
- `src/app/journey/page.tsx` — 日记、图谱、学习路径三合一入口
- `src/app/reader/page.tsx` — 新增当前故事路径回顾与关联图谱入口
- `src/app/settings/page.tsx` — API Profiles 与自定义风格编辑改为 modal，压缩设置页常驻体积
- `src/constants/layers.ts` — 修正默认阅读深度时间文案与简介不一致的问题
- `src/lib/i18n/translations.ts` — 增补图谱、路径与 Journey 文案
- `tests/unit/knowledgeGraph.test.ts` — 图谱重建与学习路径逻辑测试

#### Key Decisions

- 不引入 D3 / Cytoscape，先用可维护的轻量 SVG 图谱完成可视化与交互
- 图谱快照可本地持久化，但始终可以从故事、标签、好奇链接和日记数据重建
- 超过可视节点阈值时，图谱画布只展示高权重节点，并在侧栏提示已聚合，避免移动端和低性能设备卡顿
- 学习路径只生成大纲与节点，不预生成所有正文，确保不会提前消耗大量 token
- Pages 部署流程统一走 `.cloudflare-pages/` 打包目录，并固定携带 `_routes.json`，避免 Worker 抢走 `/_next/static/*` 资源
- 设置页编辑器改成 modal，让“查看设置”和“编辑对象”两种任务分离，降低页面噪音

#### Verification

- `npm run lint`
- `npm run test`
- `npm run build`

#### Remaining Work

- 暂停在 `v0.4.0`，不继续推进 `v0.5.0`

---

### 2026-05-08 - v0.5.0 Deep Exploration

#### Summary

完成 Goose Book `v0.5.0` 的深度探索重构：将 `Gaggle` 从单篇长文升级为“先大纲、再逐章展开”的结构化深潜，将 `V-Formation` 从一次性超长生成改为“先探索地图、再按分支深入”的兔子洞模式；同时补齐深度模式的 token 成本提示、暂停/继续控制、Reader 交互面板、设置页偏好项，以及把已访问的 `V-Formation` 分支接入知识图谱。

#### Changed Files

- `package.json` / `package-lock.json` — 版本升级到 `0.5.0`
- `src/types/story.ts` — 新增深度探索数据结构、章节/分支模型与深度生成 mode
- `src/types/user.ts` — 新增深度探索偏好配置
- `src/lib/storage/localstorage.ts` — 为深度探索偏好增加默认值与旧设置迁移
- `src/lib/stores/preferencesStore.ts` — 新增深度探索偏好状态与更新 action
- `src/lib/services/prompts.ts` — 新增 Gaggle 大纲、章节、V-Formation 地图、分支、子分支 Prompt
- `src/lib/services/deepExploration.ts` — 新增深度探索纯逻辑服务，负责结构创建、章节/分支推进、路径切换与图谱提取
- `src/lib/services/storyEngine.ts` — 新增深度模式生成流程，支持 outline-first / branch-map-first
- `src/lib/services/tokenUsage.ts` — 新增 deep-mode Token 汇总视图
- `src/lib/services/knowledgeGraph.ts` — 将已访问的 V-Formation 分支写入知识图谱节点/边
- `src/lib/services/index.ts` — 导出深度探索服务
- `src/app/reader/page.tsx` — 新增深度模式面板、章节继续/重生成、分支进入/返回、预算提醒与暂停控制
- `src/app/settings/page.tsx` — 新增深度探索偏好设置与深度模式 Token 汇总卡片
- `tests/unit/deepExploration.test.ts` — 新增深度探索纯逻辑测试

#### Key Decisions

- 不把 `Gaggle` / `V-Formation` 继续做成“更长的正文”，而是统一改为结构优先、按需展开的深度阅读模型
- 深度模式状态直接附着在 `StoryLayer` 上，而不是另起平行存储体系，保证 Reader、导出、Journey 和图谱读的是同一份源数据
- `Gaggle` 采用固定 8 章框架 + LLM 自定义章标题/目标的混合方案，既符合 spec，也避免 outline 漂散
- `V-Formation` 先生成一级地图，再由单支正文反推 2-3 个子分支，避免初次进入时一次性消耗大量 token
- 深度模式 token 控制以“Reader 前置提醒 + Settings 全局偏好 + 记录级统计”三层收口，而不是把成本感知藏进实现细节
- 已访问的 `V-Formation` 分支会回流进知识图谱，保持 0.4.0 Journey 与 0.5.0 Deep Exploration 的状态连续性

#### Verification

- `npm run test`
- `npm run lint`
- `npm run build`

#### Remaining Work

- 进入 `v0.6.0` 前，先完成计划中的导出能力架构检查点，确认标准 EPUB / 增强 PDF 的实现路径与依赖边界

---

### 2026-05-09 - v0.8.0 Bugfix Redesign

#### Summary

修复 v0.8.0 反馈中的核心交互问题：将 Supabase 收敛为 Goose Book 官方云同步服务，重做探索页生成入口与最近生成列表，阅读页改为分页阅读并修复收藏、目录跳转、阅读设置与反馈卡片位置，同时按 `DESIGN.md` / `BRAND.md` / `docs/assets` 建立更统一的温暖书柜视觉系统。

#### Changed Files

- `package.json` / `package-lock.json` — 新增 Phosphor 图标与 Nunito 字体依赖
- `public/brand/` — 从 `docs/assets` 接入运行时品牌 Logo、favicon 与阅读插画
- `src/app/explore/page.tsx` — 拆分生成按钮与层级选择，新增 `Auto` 流程，重做最近生成详情与紧凑列表
- `src/app/reader/page.tsx` — 移除顶部封面卡片，新增阅读设置弹层、分页阅读、目录页跳转、底部反馈卡片与可靠收藏按钮
- `src/app/settings/page.tsx` — 云同步 UI 改为“本地 / 云同步”模式选择，不再暴露 Supabase 后端配置
- `src/components/story/StoryCover.tsx` / `StoryBookCard.tsx` — 封面改为纯渐变设计，故事卡支持横向紧凑列表
- `src/lib/services/usageTracker.ts` — Token 写入后广播刷新事件，避免设置页统计 stale
- `src/lib/stores/storyStore.ts` — 收藏切换支持从当前故事兜底更新，避免列表未加载时点击无效
- `src/types/user.ts` / `src/types/story.ts` — 新增同步模式与阅读分页进度字段

#### Verification

- `npm run lint`
- `npm run build`
- 本地浏览器逐项验收（待完成）

---

### 2026-05-09 - Official Supabase Sync Follow-up

#### Summary

继续完善 Goose Book 官方可选云同步：补齐 Supabase RLS 迁移与环境说明，新增右上角个人中心入口，修复设置页默认 Tab、Token 统计读取、主题设置位置和故事语言选择控件一致性，并进一步优化书封面渐变风格。

#### Changed Files

- `.env.example` / `docs/SUPABASE_SYNC.md` — 记录官方 Supabase URL / publishable key、Auth redirect、RLS 与隐私边界
- `supabase/goose_book_sync.sql` / `supabase/migrations/202605090001_goose_book_official_sync.sql` — 创建 `public.user_snapshots`，启用 RLS，授权 authenticated 用户读写自己的快照
- `src/lib/storage/indexeddb.ts` — 升级 IndexedDB migration，补建旧库缺失索引，修复设置页 Token 聚合长期显示 0 的根因
- `src/components/layout/Navigation.tsx` — 移除主题切换按钮，加入个人中心入口并显示本地 / 云同步状态
- `src/app/settings/page.tsx` — 默认打开通用 Tab，将主题设置放入通用页，统一故事语言下拉样式，支持通过个人中心入口直达同步区，部署环境存在官方云同步配置时自动进入 ready 状态，修正 Magic Link 回调参数
- `src/components/layout/ClientLayout.tsx` / `public/sw.js` — 开发环境注销旧 service worker，线上缓存升级到 v0.8.0，并让 Next 静态资源优先走网络，避免旧前端 chunk 覆盖新版本
- `src/components/story/StoryCover.tsx` — 使用更柔和的多层渐变封面，不再依赖图案或标题背景框
- `docs/PRD.md` / `docs/SPEC.md` / `docs/ARCHITECTURE.md` — 同步可选官方云同步的产品与架构约束

#### Verification

- `npm run test`
- `npm run lint`
- `npm run build`
- 本地浏览器逐项验收：桌面与移动宽度下确认右上角个人中心入口、设置页默认通用 Tab、通用页主题入口、故事语言下拉样式、同步区官方云同步文案与无自填 Supabase 配置项

---

### 2026-05-09 - Profile Cloud Sync & OAuth Only

#### Summary

按新的产品方向收敛官方云同步入口：移除 Email Magic Link，登录方式只保留 Google / Apple；将原设置页的 `Cloud Sync & Offline` 模块移动到独立个人中心，右上角个人中心入口直达 `/profile`。Supabase Dashboard 仍需启用对应 Google / Apple Provider，否则 OAuth 会被 Supabase 拒绝。

#### Changed Files

- `.env.example` / `docs/SUPABASE_SYNC.md` — 默认声明 `NEXT_PUBLIC_SUPABASE_AUTH_PROVIDERS=google,apple`，记录 `/profile` OAuth callback 与 Provider 启用边界
- `src/app/profile/page.tsx` / `src/components/sync/CloudSyncPanel.tsx` — 新增个人中心与云同步/PWA 面板，承载本地模式、Google / Apple 登录、同步、退出与离线状态
- `src/app/settings/page.tsx` — 移除 `Cloud Sync & Offline` 面板，设置页同步 Tab 收敛为导出与备份
- `src/components/layout/Navigation.tsx` — 个人中心入口改为 `/profile`
- `src/lib/services/supabaseSync.ts` — OAuth 登录 helper 返回登录 URL，便于页面内先处理错误再跳转

#### Verification

- `npm run test`
- `npm run lint`
- `npm run build`
- 本地浏览器逐项验收：桌面与移动宽度下确认设置页不再显示 Cloud Sync & Offline，个人中心显示本地/云同步选择与 Google / Apple 登录，Email 入口不存在
- Cloudflare Pages 生产部署 `72061c2f` 成功，线上 `https://goose-book.pages.dev/profile?verify=72061c2f` 验证个人中心、Google / Apple 登录入口与 Email 入口移除均正确

---

### 2026-05-09 - Explore Navigation And List Pagination

#### Summary

按产品反馈收敛顶部导航命名：合并后的入口仍指向探索页，但文案从“探索书柜”改为“探索”。探索页侧栏保留书柜功能入口，并将书柜列表放在最近生成上方；书柜列表、最近生成列表以及书柜页故事 Grid 都改为分页展示，避免本地故事变多后无限拉长页面。同时将故事封面改为随机双色渐变 + 主题 Icon，不再在封面内重复显示标题，并在探索页故事详情卡中补充生成时间、Token、阅读时长、所属书架与封面编辑入口。

#### Changed Files

- `src/lib/i18n/translations.ts` — 将中英文导航合并入口文案分别改为“探索”与 `Explore`
- `src/components/story/StoryCover.tsx` / `src/lib/services/coverGenerator.ts` / `src/types/story.ts` — 封面改为双色渐变与 Phosphor 主题 Icon，扩展可选封面 Icon 类型
- `src/app/explore/page.tsx` — 加载自定义书架，在最近生成上方展示分页书柜列表，为最近生成增加分页，并支持查看/编辑故事详情、书名、封面颜色与封面 Icon
- `src/app/library/page.tsx` — 支持从探索页带 `shelf` 参数进入指定书架，并为书柜内故事 Grid 增加分页

#### Verification

- `npm run lint`
- `npm run build`
- 本地浏览器验收：确认顶部导航旧文案消失，探索页显示书柜入口；当前本地浏览器数据为空，详情卡编辑流需在有故事数据时继续手动点验

---

### 2026-05-12 - GooseHub Review UI Fixes

#### Summary

按浏览器注释调整探索页与 GooseHub：探索页左栏将“问题探索”和 Goose Workspace 合并为统一入口卡片；GooseHub 顶部改为首页式 Hero，移除规则卡；搜索区增加可展开自定义筛选；趋势预览改为限量横向滚动，新书区增加分页。

#### Follow-up

继续按注释优化探索页入口卡片：两个入口改为主题色 Tab 样式，说明文案跟随当前 Tab 动态切换；Workspace 入口保留为选中 Tab 后的明确进入按钮。

#### Changed Files

- `src/app/explore/page.tsx` — 合并左侧入口卡片并补充“问题探索”说明
- `src/app/goosehub/page.tsx` — 接入 GooseHub 筛选与分页查询参数
- `src/components/goosehub/GooseHubDashboard.tsx` — 重做 Hero、横向趋势预览和新书分页
- `src/components/goosehub/RegistrySearch.tsx` — 增加可展开筛选器

#### Verification

- `npm run lint`
- `npm run test`
- `npm run build`
- Browser local smoke: `/explore` 左侧入口卡片、`/goosehub` Hero/筛选器/横向趋势/分页

---

### 2026-05-09 - Cover Icon Picker Polish

#### Summary

按反馈继续优化图书封面编辑体验：封面上的主题 Icon 去掉圆形边框和底座，直接融合在双色渐变封面中；编辑弹框中的封面 Icon 从文字下拉改为专门的图标网格 Picker，只显示图标本体，并扩展为更丰富的主题图标集合。

#### Changed Files

- `src/components/story/StoryCover.tsx` — 去掉封面 Icon 圆形边框，扩展封面 Icon 映射
- `src/components/story/StoryCoverIconPicker.tsx` — 新增只展示图标的封面 Icon Picker
- `src/app/explore/page.tsx` — 图书编辑弹框改用 Icon Picker
- `src/lib/services/coverGenerator.ts` / `src/types/story.ts` — 扩展封面 Icon 类型与主题关键词匹配

#### Verification

- `npm run test`
- `npm run lint`
- `npm run build`

---

### 2026-05-09 - Reader Flicker And Recommendation Dedupe

#### Summary

继续修复阅读器持续闪烁：将“本次阅读”计时从 `ReaderPage` 主组件状态中拆出，避免秒表每秒触发整页阅读器重渲染。同步梳理“兔子洞推荐”和“好奇链接”的定位：兔子洞推荐只展示书柜中已经存在、与当前故事相邻的故事；好奇链接保留为 AI 生成的新问题入口，避免两个区块重复显示同一批延伸话题。

#### Changed Files

- `src/app/reader/page.tsx` — 拆分阅读计时组件，补充兔子洞推荐/好奇链接的功能说明
- `src/lib/services/rabbitHoleEngine.ts` — 移除基于 `curiosityLinks` 生成兔子洞推荐的重复来源
- `tests/unit/storyUniverse.test.ts` — 更新兔子洞推荐测试，确认只推荐已存在的相邻故事

#### Verification

- `npm run test`
- `npm run lint`
- `npm run build`

---

### 2026-05-09 - Reader Timer Removal

#### Summary

按产品反馈移除阅读器中的“本次阅读”计时器。阅读进度条和专注/普通阅读状态保留，页面不再展示无实际价值的会话秒表，也不再为它创建任何定时刷新逻辑。

#### Changed Files

- `src/app/reader/page.tsx` — 移除阅读会话计时展示、计时组件和格式化函数

#### Verification

- `rg -n "ReaderSessionLabel|formatSessionDuration|本次阅读|Session" src/app/reader/page.tsx`
- `npm run lint`
- `npm run build`

---

### 2026-05-09 - Library Assignment And Daily Refresh

#### Summary

继续优化探索页和书柜页：故事详情页增加删除图书按钮，并在“所属书架”区域提供选择书架弹框；书柜页增加返回探索入口，故事卡片下方的加入书架控件从原生下拉改为统一圆角弹层样式。首页今日好奇的主动推荐改为每天第一次进入首页时异步刷新一次；当天已刷新后再次进入复用首次刷新结果，只有用户点击“换一组”才会再次生成。

#### Changed Files

- `src/app/explore/page.tsx` — 增加故事删除、详情页加入书架弹框，并同步 story / shelf 归属
- `src/app/library/page.tsx` — 增加返回探索按钮，重做故事卡片加入书架控件，并同步归属字段
- `src/components/library/ShelfCard.tsx` — 将旧式原生书架下拉替换为品牌化弹层按钮
- `src/app/page.tsx` — 今日好奇主动推荐按日期去重，优先复用当天已刷新推荐
- `src/app/settings/page.tsx` — 同步首页主动推荐设置说明为“每天首次进入异步刷新”
- `src/lib/stores/storyStore.ts` / `src/lib/storage/indexeddb.ts` — 增加删除故事 action，并清理历史、日记、书签、阅读进度和书架引用

#### Verification

- `npm run test`
- `npm run lint`
- `npm run build`
- Playwright local smoke: settings copy, explore shelf dialog, delete-book button, library back-to-explore button
