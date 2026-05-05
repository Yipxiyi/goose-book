# Goose Book — 把知识变成有趣的故事

**Product Spec v2.0**
**Platform:** Web (Mobile-responsive Web App)
**Core:** LLM-powered Knowledge → Story Transformation
**Languages:** 中文 / English

---

## 1. 产品概述

Goose Book 是一款将好奇心转化为有趣故事的 Web 应用。用户输入任何感兴趣的话题——从「为什么天是蓝的」到「电梯是怎么工作的」——Goose Book 会将其转化为引人入胜的故事，让学习变成一种享受。

### 1.1 核心理念

> 好奇心不应该被维基百科的长篇大论浇灭。

- **故事优先**：知识通过叙事传递，不是通过百科条目
- **生活化**：专注于日常小细节，不是学术大课题
- **深度可控**：10 秒速览 → 2 分钟快读 → 8 分钟完整 → 30 分钟深入 → 2 小时兔子洞
- **发现式学习**：每个故事结尾自然引出下一个好奇点
- **双语支持**：中文与英文无缝切换，内容独立生成以适配语言习惯

### 1.2 目标用户

**核心画像：「生活中的好奇宝宝」**

- 看到微波炉会想「为什么金属不能放进去」
- 路过建筑工地会想「地基是怎么打的」
- 喝咖啡时会想「咖啡因到底是怎么让人清醒的」
- 不一定是学生，但保持终身学习的好奇心
- 年龄：20-45 岁，碎片时间阅读

**用户场景：**
| 场景 | 触发 | 期望 |
|------|------|------|
| 通勤路上（手机浏览器） | 看到地铁隧道 | 了解隧道挖掘技术 |
| 办公桌前（桌面浏览器） | 刷到有趣话题 | 快速读一个 2 分钟故事 |
| 午餐时间 | 吃到好吃的面 | 了解面条的历史 |
| 睡前（平板/手机） | 刷到有趣现象 | 读一个完整的科普故事 |
| 朋友聚会 | 聊到奇怪话题 | 快速搜索并展示 |

### 1.3 语言支持

Goose Book 的界面语言和故事生成语言是两个独立设置：

- **界面语言（UI Language）**：控制菜单、按钮、提示等 UI 文案的语言，支持中文 / English 切换
- **故事语言（Story Language）**：控制 LLM 生成故事内容时使用的语言，在设置中独立配置
- 两个设置互不影响：用户可以使用中文界面但生成英文故事，也可以反过来
- 故事语言默认跟随界面语言，用户可在设置中手动修改

---

## 2. 核心功能

### 2.1 故事生成 (Story Engine)

**输入方式：**
- **文字输入**：直接输入好奇的问题或话题
- **语音输入**：说出好奇的事（Web Speech API / Speech-to-Text）
- **灵感卡片**：每日推荐的好奇话题
- **链接导入**：粘贴 URL，AI 提取内容并生成故事

> 注：已移除拍照识别功能。Web 端拍照体验不佳，且不属于核心使用场景。

**故事生成管线：**
```
用户输入（问题/文字/语音/链接）
  │
  ├── [意图理解] 提取核心话题 + 用户背景推断
  │
  ├── [复杂度评估] 自动判断问题复杂度，推荐生成层级
  │     ├── 简单事实 → 建议 Egg 层级
  │     ├── 基础解释 → 建议 Gosling 层级
  │     ├── 需要背景 → 建议 Goose 层级
  │     ├── 多维分析 → 建议 Gaggle 层级
  │     └── 开放探索 → 建议 V-Formation 层级
  │
  ├── [知识检索] 相关知识点收集 + 可信来源标注
  │
  ├── [故事编排] 选择叙事结构 + 确定深度层级
  │
  ├── [内容生成] LLM 生成故事文本（跟随用户语言偏好）
  │
  └── [质检润色] 事实核查 + 可读性优化
         ↓
    呈现给用户
```

**智能层级推荐：**

系统会根据用户输入的问题自动评估复杂度，并推荐合适的生成层级。用户可以接受推荐，也可以手动选择其他层级。

```
示例：
  输入「为什么天是蓝的？」→ 简单事实 → 推荐 Egg（10 秒答案）
  输入「量子纠缠是什么？」→ 需要背景 → 推荐 Goose（完整故事）
  输入「人类意识的本质是什么？」→ 开放探索 → 推荐 V-Formation（兔子洞）

评估维度：
  - 问题是否有明确答案（事实性 vs 开放性）
  - 涉及知识领域的广度
  - 背景知识的前置需求
  - 用户历史偏好深度
```

**叙事结构模板：**

每种叙事风格由「适用场景」和「行文风格」两部分组成。场景决定什么时候用，风格决定怎么写。默认使用故事式。

```typescript
enum NarrativeStyle {
  story         = "story"          // 故事式（默认）
  detective     = "detective"      // 侦探式
  timeTravel    = "timeTravel"     // 穿越式
  conversation  = "conversation"   // 对话式
  experiment    = "experiment"     // 实验式
  poetic        = "poetic"         // 散文式
  dictionary    = "dictionary"     // 百科式
  casual        = "casual"         // 趣说式
}
```

**各风格详解与示例：**

#### 故事式 (Story) — 默认风格

**适用场景：** 日常好奇心，大多数话题的万能选择。当话题没有明显倾向时，系统默认使用此风格。

**行文风格：** 用一个虚构人物的视角展开叙事。主角有名字、有处境、有情绪，知识作为情节推进的副产品自然浮现。读者先被人物和场景吸引，再不知不觉地吸收知识。语言亲切，节奏舒缓，像朋友在讲一段经历。

> 示例段落（话题：为什么日本的自动贩卖机这么多）：
>
> 小林搬到东京的第一个晚上，迷路了。
>
> 手机没电，地图看不懂，巷子里安静得只听见自己的脚步声。然后她看到了它——一台自动贩卖机，在两条小巷的交汇处亮着暖黄色的光。
>
> 她走过去，投了一枚硬币，买了一罐热咖啡。罐身烫手，她捧着它站在原地，突然觉得没那么慌了。
>
> 后来她才知道，日本有超过 500 万台自动贩卖机，平均每 23 个人就有一台。它们卖咖啡、卖便当、卖雨伞，甚至卖鲜花。原因是多方面的：日本的治安好到可以放心在街头放一台没人看管的机器；人工成本高，机器比雇人便宜；而且日本人的生活节奏快，「即买即走」刚好契合。
>
> 小林后来每次加班到深夜，都会在回家路上的那台贩卖机买一罐热咖啡。不是因为渴，而是因为那盏灯让她觉得，这条巷子是有人在意的。

#### 侦探式 (Detective)

**适用场景：** 科学发现、技术原理、「为什么」类问题。当话题涉及一个谜题、一个违反直觉的现象、或一段充满转折的发现过程时，这种风格最能激发读者的好奇心。

**行文风格：** 从一个谜题或矛盾出发，逐步揭示线索，层层推进，最终揭开真相。语气带有悬念感，段落节奏紧凑，常以问句收尾引发读者思考。像在读一篇精彩的科学报道。

> 示例段落（话题：X 射线是怎么被发现的）：
>
> 1912 年的一个下午，德国物理学家马克斯·劳厄做了一件在当时看来荒唐的事——他把 X 射线对准了一块水晶。所有人都知道 X 射线能穿透人体，但水晶？这就像试图用光照射一面镜子，然后期待看到镜子背后的世界。
>
> 但劳厄发现了不可能的事：水晶后面的底片上出现了一组规则排列的斑点。
>
> 等一下。如果 X 射线是直线传播的，这些斑点是怎么来的？
>
> 答案藏在一个被物理学界忽视了几年的假设里——X 射线不是粒子，而是波。而且，水晶内部的原子排列是有规律的。当波遇到规则的结构，就会发生衍射。
>
> 这个「意外发现」不仅证实了 X 射线的波动性，还第一次证明了原子在晶体中是有序排列的。一块水晶，同时回答了两个困扰物理学界的重大问题。

#### 穿越式 (Time Travel)

**适用场景：** 历史事件、发明发现、文化起源。当话题背后有一段精彩的人类故事，或者知识的发现过程本身就很吸引人时，这种风格能让读者仿佛置身现场。

**行文风格：** 将读者带回知识被发现的历史现场，以亲历者视角讲述。注重时代细节和人物刻画——不只是「谁做了什么」，更是「那天的天气如何，他当时在想什么」。语气亲切，像在讲述一段往事。

> 示例段落（话题：电是怎么被发现的）：
>
> 1752 年 6 月的一个傍晚，费城的天空布满了乌云。本杰明·富兰克林站在自家后院，手里攥着一根麻线，线的另一端系在一只丝绸风筝上。他的儿子威廉站在旁边，表情在担忧和兴奋之间摇摆。
>
> 风筝飞起来了。富兰克林把一把铜钥匙绑在线的末端，然后等待。
>
> 第一道闪电划过天际的瞬间，麻线上的纤维突然竖了起来——就像猫受到了惊吓。富兰克林小心翼翼地把指关节凑近铜钥匙，一道细小的电火花跳了出来。
>
> 他在笔记本上写道："因此，电和闪电是一回事。"
>
> 这句话改变了人类对自然的认知。在此之前，闪电是神灵的武器；在此之后，它是一种可以被理解、被利用的自然现象。

#### 对话式 (Conversation)

**适用场景：** 复杂概念入门、容易混淆的知识、对比类话题。当话题涉及两种容易搞混的事物（如「海龟和乌龟的区别」），或一个需要逐步拆解的抽象概念时，对话能自然地暴露困惑、消除误解。

**行文风格：** 以两个角色之间的对话推进叙事。一个角色代表「好奇的普通人」，不断提问和质疑；另一个代表「知识渊博的讲解者」，耐心解答并引导。通过提问—回答—再提问的循环，自然地展开知识。语气轻松、口语化，偶尔穿插幽默。

> 示例段落（话题：鲸鱼为什么不是鱼）：
>
> 「等一下，你说鲸鱼不是鱼？」
>
> 「不是。它是哺乳动物。」
>
> 「但它明明住在水里，长得也像鱼啊。」
>
> 「住在水里不代表是鱼。你也可以说海豚住在水里，但没有人觉得海豚是鱼吧？」
>
> 「好吧，那鲸鱼和鱼到底有什么区别？」
>
> 「最简单的区分方式：鲸鱼用肺呼吸，鱼用鳃。鲸鱼需要浮出水面换气，而鱼可以一直待在水里。另外，鲸鱼是恒温动物，鱼大多是变温动物。鲸鱼的幼崽喝母乳，鱼不喂奶。」
>
> 「原来一个住在水里的动物，可以和陆地上的牛更亲近，反而和鱼没什么血缘关系。」
>
> 「没错。鲸鱼的祖先其实是陆地上的四足动物，大约五千万年前才回到海里生活。」

#### 实验式 (Experiment)

**适用场景：** 物理化学现象、可动手验证的原理、日常生活中能观察到的科学。当话题可以用一个小实验或日常操作来演示时，这种风格让知识从「听说」变成「亲历」。

**行文风格：** 引导读者想象自己正在动手做一个实验，逐步描述操作步骤，同时解释每一步背后的原理。行文节奏像一份有灵魂的实验手册——既有「怎么做」也有「为什么」。语气鼓励式，带着「你也可以试试」的亲切感。

> 示例段落（话题：牛顿第三定律）：
>
> 现在，把一枚硬币放在桌子边缘，用另一枚硬币去弹它。
>
> 被弹出去的那枚硬币会飞多远？取决于你用了多大力气。但有一个现象是固定的：硬币飞出去的方向，和你弹它的方向一致。
>
> 这就是牛顿第三定律的最简单演示——作用力与反作用力大小相等、方向相反。你的手指给了硬币一个力，硬币同时给你的手指一个反方向的力。只是因为硬币轻，它飞走了；你的手指重，所以感觉不到回弹。
>
> 现在试试用同样的力气弹一个乒乓球，再弹一个钢珠。你会发现：乒乓球飞得更远。这是因为相同力作用在更轻的物体上，产生的加速度更大——这正是牛顿第二定律。

#### 散文式 (Poetic)

**适用场景：** 自然现象、天文地理、生命科学、宇宙与地球。当话题本身具有视觉上的壮美或哲学上的深意时，散文式的语言能让知识多一层情感的重量。

**行文风格：** 行文自由、富有韵律感，用意象和隐喻来传递知识。不追求结构上的工整，而是追求语言上的美感。短句与长句交替，像诗一样有呼吸感。让读者在感受美的同时，不知不觉地理解了原理。

> 示例段落（话题：人体里的铁从哪来）：
>
> 你知道吗，你身体里的每一个铁原子，都曾在一颗恒星的核心燃烧过。
>
> 那是几十亿年前的事了。一颗比太阳大十倍的恒星，在生命的最后时刻，用尽全力将氢融合成氦，再将氦融合成碳、氧、硅——最后，是铁。铁是恒星核聚变的终点，是恒星穷尽一生也无法超越的天花板。
>
> 然后那颗恒星爆炸了。
>
> 它把自己锻造了一辈子的元素洒向宇宙。那些铁原子在星际间飘荡了几亿年，最终落在了年轻的地球上。它们混入岩浆，沉入地壳，被植物吸收，被动物食用，最后——成为了你血液中血红蛋白的核心。
>
> 你每一次心跳携带的氧气，都靠这些来自星辰的铁来运送。

#### 百科式 (Dictionary)

**适用场景：** 需要快速查阅的事实性知识、术语解释、概念对比。当用户明确想要「查一下某个东西是什么」而不是「听一个故事」时，百科式提供最高效的信息获取。

**行文风格：** 结构清晰、信息密度高，用定义—分类—例证的方式组织内容。段落短小精悍，善用对比和类比来降低理解门槛。不追求叙事性，追求「一眼看懂，三秒记住」。

> 示例段落（话题：什么是光合作用）：
>
> **光合作用**（Photosynthesis）是植物、藻类和某些细菌将光能转化为化学能的过程。
>
> 简单来说：植物用阳光、水和二氧化碳，制造出葡萄糖和氧气。
>
> 这个过程发生在叶绿体中，分为两个阶段：
>
> 1. **光反应**（发生在类囊体薄膜）：叶绿素吸收光能，将水分子分解，释放氧气，同时产生 ATP 和 NADPH。
> 2. **暗反应/卡尔文循环**（发生在基质）：利用 ATP 和 NADPH，将二氧化碳固定为有机物。
>
> 一个有趣的事实：地球大气中约 21% 的氧气，几乎全部来自光合作用。可以说，没有植物的光合作用，就不会有我们呼吸的空气。

#### 趣说式 (Casual)

**适用场景：** 历史事件、人物传记、冷知识、任何适合「讲段子」的话题。当知识本身带有戏剧性、荒诞感或反差感时，这种风格能把严肃内容讲得让人笑出声。

**行文风格：** 用现代口语和网络化表达来讲正经知识，语气像一个特别会聊天的朋友在饭桌上给你讲故事。善用反差——用最轻松的语气讲最严肃的事，用最接地气的比喻解释最抽象的概念。偶尔来一句吐槽，但吐槽本身也在传递知识。节奏明快，金句频出，让人忍不住想转发。

> 示例段落（话题：明朝的锦衣卫到底是什么来头）：
>
> 锦衣卫这个机构，说白了就是皇帝的私人保镖加情报头子。但你要是以为他们只是打架厉害，那就太小看这份工作了。
>
> 锦衣卫的编制大概在几万人左右，听起来不多对吧？但这几万人干的事，放在今天得拆成 FBI、CIA、特勤局、纪检委四个部门才能勉强覆盖。他们负责皇帝的人身安全、情报搜集、监视百官、审讯犯人，偶尔还客串一下外交礼仪执行——毕竟代表皇帝面子的场合，得有人撑场面。
>
> 最离谱的是，锦衣卫有自己的一套司法系统。什么意思呢？就是他们抓人不需要经过正常的司法程序，可以直接绕过刑部和大理寺。用今天的话说，这叫「超越法律框架的特别行动权限」。听起来是不是有点耳熟？没错，历朝历代的皇帝都爱搞这一套。
>
> 而且锦衣卫内部还有鄙视链。最底层的叫校尉，负责跑腿和盯梢；中间的叫百户、千户，管具体行动；最上面的是指挥使，直接对皇帝汇报。能坐到指挥使这个位置的，要么是皇帝的心腹，要么是——很快就会不是皇帝心腹的人。

### 2.2 分层阅读 (Layered Reading)

每个故事都设计为「洋葱结构」——用户可以按自己的兴趣逐层深入：

**层级设计：**
```
Egg ── 一句话答案
  "咖啡因阻断了腺苷受体，让你的大脑以为自己不累。"
  阅读时间：10 秒
  适用场景：快速得到答案，满足即时好奇心

Gosling ── 快速故事
  "想象你的大脑是一座城市，腺苷是下班信号..."
  阅读时间：2 分钟
  适用场景：碎片时间阅读，快速理解核心概念

Goose ── 完整故事
  完整的咖啡因故事：发现历史、生化机制、耐受性、各国咖啡文化...
  阅读时间：8 分钟
  适用场景：午休或通勤时的深度阅读

Gaggle ── 深入探索
  从咖啡因出发 → 神经递质 → 睡眠科学 → 梦的机制 → ...
  阅读时间：30 分钟
  适用场景：周末闲暇，想要系统性了解一个领域

V-Formation ── 兔子洞模式
  完全开放的知识探索，无限分支，形成个人知识图谱
  阅读时间：2 小时+
  适用场景：深度学习，满足极致好奇心
```

**交互设计：**
- 默认展示 Gosling（快速故事）
- 用户可通过侧边栏或顶部标签切换层级
- Egg 层级始终以摘要形式展示在顶部
- V-Formation 通过故事中的「好奇链接」进入
- 层级切换时保留阅读进度

### 2.3 好奇链 (Curiosity Chain)

**核心创新：知识不是孤岛，而是网络。**

每个故事会自然引出 2-3 个相关好奇点：
```
咖啡因的故事
  ├── 为什么喝咖啡会心慌？→ [肾上腺素的故事]
  ├── 茶和咖啡哪个更健康？→ [茶多酚的故事]
  └── 人为什么会困？→ [睡眠机制的故事]
```

**实现：**
- 故事生成时，LLM 自动提取 3-5 个自然延伸方向
- 延伸方向以「好奇卡片」形式出现在故事末尾
- 用户点击即可进入下一个故事，形成「学习路径」
- 记录用户的好奇路径，形成个人知识图谱

### 2.4 每日好奇 (Daily Curiosity)

**功能：**
- 每天展示一个「今日好奇话题」
- 来源：季节时事、历史上的今天、用户兴趣匹配、社区热门
- 内容：一个完整故事 + 3 个延伸好奇

**个性化：**
- 基于用户阅读历史推荐
- 避免重复已读话题
- 难度适配用户偏好
- 双语分别推荐（中文和英文话题独立）

### 2.5 好奇日记 (Curiosity Journal)

**功能：**
- 自动记录用户探索过的所有话题
- 生成个人知识图谱可视化
- 展示好奇路径和学习轨迹
- 回顾功能：「你曾经好奇过...」

**知识图谱：**
```
用户好奇历史
  ├── 科学
  │     ├── 咖啡因 → 腺苷 → 神经递质 → 多巴胺
  │     └── 光合作用 → 叶绿素 → 为什么叶子是绿色的
  ├── 工程
  │     ├── 隧道挖掘 → 盾构机 → 地下水
  │     └── 桥梁设计 → 悬索 → 材料力学
  ├── 美食
  │     ├── 面条历史 → 小麦驯化 → 农业革命
  │     └── 发酵 → 益生菌 → 肠道微生物
  └── 科技
        ├── 屏幕显示 → LCD vs OLED → 像素
        └── 无线充电 → 电磁感应 → 法拉第
```

### 2.6 故事收藏与分享

**收藏：**
- 收藏喜欢的故事
- 按主题/标签分类
- 浏览器本地缓存已读故事

**分享：**
- 生成精美故事卡片（图片格式）
- 分享链接（带 Open Graph 预览）
- 导出为 Markdown / 纯文本

**电子书导出：**
- **EPUB**：标准电子书格式，支持主流阅读器（Apple Books, Kindle, 微信读书等）
- **PDF**：适合打印或存档
- **MOBI**：兼容 Kindle 设备
- 导出内容包含完整故事文本、好奇链接、阅读进度标记
- 支持批量导出（将收藏夹/学习路径导出为合集）

---

## 3. 技术架构

### 3.1 整体架构

```
┌─────────────────────────────────────────────────┐
│                  Web Frontend                    │
│  (React / Next.js / Mobile-responsive)          │
│                                                  │
│  ┌──────────┐ ┌──────────┐ ┌──────────────┐    │
│  │ Story     │ │ Explore  │ │ Journal      │    │
│  │ Reader    │ │ Page     │ │ Page         │    │
│  └────┬─────┘ └────┬─────┘ └──────┬───────┘    │
│       │             │              │             │
│  ┌────┴─────────────┴──────────────┴───────┐    │
│  │        State Management (Zustand)        │    │
│  └──────────────────┬───────────────────────┘    │
│                     │                            │
│  ┌──────────────────┴───────────────────────┐    │
│  │            Service Layer                  │    │
│  │  ┌──────────────┐ ┌───────────────────┐  │    │
│  │  │ StoryEngine  │ │ KnowledgeGraph    │  │    │
│  │  └──────────────┘ └───────────────────┘  │    │
│  │  ┌──────────────┐ ┌───────────────────┐  │    │
│  │  │ LLMService   │ │ CacheManager      │  │    │
│  │  └──────────────┘ └───────────────────┘  │    │
│  │  ┌──────────────┐ ┌───────────────────┐  │    │
│  │  │ ExportService│ │ I18nService       │  │    │
│  │  └──────────────┘ └───────────────────┘  │    │
│  │  ┌──────────────┐ ┌───────────────────┐  │    │
│  │  │ SyncService  │ │ TokenTracker      │  │    │
│  │  │ (预留)       │ │                   │  │    │
│  │  └──────────────┘ └───────────────────┘  │    │
│  └──────────────────┬───────────────────────┘    │
│                     │                            │
│  ┌──────────────────┴───────────────────────┐    │
│  │              Data Layer                   │    │
│  │  ┌────────────┐ ┌─────────────────────┐  │    │
│  │  │ IndexedDB  │ │ LocalStorage        │  │    │
│  │  └────────────┘ └─────────────────────┘  │    │
│  └──────────────────────────────────────────┘    │
└─────────────────────────────────────────────────┘
              │
              ▼
┌─────────────────────────────────────────────────┐
│              Backend (Phase 2+)                  │
│  ┌──────────────┐ ┌─────────────────────┐       │
│  │ LLM API      │ │ Story Cache CDN     │       │
│  │ (OpenAI/     │ │ (热门故事预生成)     │       │
│  │  Claude)     │ │                     │       │
│  └──────────────┘ └─────────────────────┘       │
│  ┌──────────────┐ ┌─────────────────────┐       │
│  │ User Auth    │ │ Subscription Mgmt   │       │
│  │ (Phase 2)    │ │ (Phase 2)           │       │
│  └──────────────┘ └─────────────────────┘       │
│  ┌──────────────────────────────────────┐       │
│  │ Supabase (Phase 2+)                  │       │
│  │ - Auth: 用户注册/登录                 │       │
│  │ - Database: 云端数据同步              │       │
│  │ - Storage: 故事/图谱云端存储          │       │
│  │ - Realtime: 多设备实时同步            │       │
│  └──────────────────────────────────────┘       │
└─────────────────────────────────────────────────┘

iOS 预留接口层：
┌─────────────────────────────────────────────────┐
│  Protocol Layer (Platform-Agnostic Interfaces)  │
│  ┌────────────────┐ ┌──────────────────────┐    │
│  │ IStoryEngine   │ │ ILLMService          │    │
│  │ IKnowledgeGraph│ │ IExportService       │    │
│  │ ICacheManager  │ │ II18nService         │    │
│  └────────────────┘ └──────────────────────┘    │
│  所有 Service 通过接口抽象，                    │
│  iOS 端可复用核心逻辑，仅替换 UI 层             │
└─────────────────────────────────────────────────┘
```

**iOS 端预留设计：**
- 核心 Service 层（StoryEngine, LLMService, KnowledgeGraph 等）定义为接口/协议
- 业务逻辑与平台实现解耦，iOS 端可通过 Swift 重写 UI 层，复用相同的 API 调用模式
- 数据模型保持一致性，确保跨平台数据可迁移
- LLM API 调用层封装为独立模块，Web 和 iOS 共用相同的请求协议

### 3.2 数据模型

```typescript
// 故事
interface Story {
  id: string;
  createdAt: Date;
  topic: string;               // 用户原始输入
  title: string;               // 故事标题
  subtitle?: string;           // 副标题
  language: "zh" | "en";       // 语言
  layers: StoryLayer[];        // 分层内容
  currentLayer: number;        // 当前展示层级
  narrativeStyle: NarrativeStyle;
  estimatedReadTime: number;   // 预估阅读时间（秒）
  tags: string[];              // 知识领域标签
  curiosityLinks: CuriosityLink[];
  isFavorited: boolean;
  readProgress: number;        // 阅读进度 0-1
  lastReadAt?: Date;
  sourceReferences: string[];  // 参考来源
  suggestedLayer: number;      // 系统推荐的层级
}

// 故事分层
interface StoryLayer {
  id: string;
  level: number;               // 1-5
  codeName: string;            // Egg / Gosling / Goose / Gaggle / V-Formation
  title: string;
  content: string;             // 富文本内容（Markdown）
  readTime: number;            // 本层阅读时间（秒）
  keyTakeaway?: string;        // 本层核心要点
}

// 好奇链接
interface CuriosityLink {
  id: string;
  fromStoryId: string;
  toTopic: string;             // 目标话题
  linkText: string;            // 链接文字（自然语言）
  relationType: string;        // 关系类型
  toStoryId?: string;          // 如果已生成，指向目标故事
}

// 好奇路径
interface CuriosityPath {
  id: string;
  startedAt: Date;
  nodes: PathNode[];
  totalStories: number;
  totalTimeSpent: number;      // 总阅读时间（秒）
}

interface PathNode {
  storyId: string;
  topic: string;
  visitedAt: Date;
  depth: number;               // 在路径中的深度
}

// 每日好奇
interface DailyCuriosity {
  id: string;
  date: Date;
  topic: string;
  storyId?: string;
  isRead: boolean;
  language: "zh" | "en";
}

// 用户偏好
interface UserPreferences {
  id: string;
  uiLanguage: "zh" | "en";         // 界面语言
  storyLanguage: "zh" | "en";      // 故事生成语言（独立设置）
  preferredDepth: number;          // 偏好深度 1-5
  favoriteTopics: string[];
  avoidedTopics: string[];
  narrativeStylePreference?: NarrativeStyle;
  fontSize: number;
  totalStoriesRead: number;
  totalTimeSpent: number;
}

// LLM 配置
interface LLMConfig {
  provider: "openai" | "claude" | "custom";
  apiKey: string;              // 存储在浏览器加密存储中
  endpoint: string;            // API 地址
  model: string;               // 模型名称
  maxTokens: number;
}

// 导出配置
interface ExportConfig {
  format: "epub" | "pdf" | "mobi" | "markdown" | "text";
  includeCuriosityLinks: boolean;
  includeMetadata: boolean;
  collectionIds?: string[];    // 批量导出时的收藏夹 ID
}
```

### 3.3 故事引擎

```typescript
class StoryEngine {
  private llmService: LLMService;
  private knowledgeGraph: KnowledgeGraphService;
  private i18nService: I18nService;

  async generateStory(input: StoryInput): Promise<Story> {
    // 1. 理解意图
    const intent = await this.understandIntent(input);

    // 2. 评估复杂度，推荐层级
    const suggestedLayer = await this.assessComplexity(intent);

    // 3. 检索相关知识
    const knowledge = await this.retrieveKnowledge(intent.topic);

    // 4. 选择叙事风格
    const style = this.selectNarrativeStyle(intent.topic, undefined);

    // 5. 生成分层内容
    const layers = await this.generateLayers(
      intent.topic,
      knowledge,
      style,
      suggestedLayer
    );

    // 6. 提取好奇链接
    const links = await this.extractCuriosityLinks(intent.topic, layers);

    // 7. 组装故事
    return {
      id: generateId(),
      createdAt: new Date(),
      topic: intent.topic,
      title: layers[0]?.title ?? intent.topic,
      language: this.i18nService.currentLanguage,
      layers,
      currentLayer: suggestedLayer,
      narrativeStyle: style,
      estimatedReadTime: layers.reduce((sum, l) => sum + l.readTime, 0),
      tags: knowledge.tags,
      curiosityLinks: links,
      isFavorited: false,
      readProgress: 0,
      sourceReferences: knowledge.sources,
      suggestedLayer,
    };
  }

  private async assessComplexity(intent: StoryIntent): Promise<number> {
    // 根据问题特征自动评估复杂度，返回推荐层级 1-5
    const prompt = `
      分析以下问题的复杂度，返回推荐的阅读层级（1-5）：
      问题：${intent.topic}
      领域：${intent.domain}

      评估维度：
      - 问题是否有明确答案（事实性 vs 开放性）
      - 涉及知识领域的广度
      - 背景知识的前置需求

      返回 JSON: { "suggestedLayer": 1-5, "reason": "简短理由" }
    `;
    const result = await this.llmService.parse(prompt);
    return result.suggestedLayer;
  }

  private selectNarrativeStyle(
    topic: string,
    userPrefs?: UserPreferences
  ): NarrativeStyle {
    // 用户手动设置优先
    if (userPrefs?.narrativeStylePreference) {
      return userPrefs.narrativeStylePreference;
    }
    // 根据话题场景自动匹配，无法匹配时默认故事式
    const category = categorizeTopic(topic);
    switch (category) {
      case "science": return "experiment";    // 可验证的原理 → 实验式
      case "history": return "timeTravel";    // 历史事件 → 穿越式
      case "technology": return "detective";  // 技术原理 → 侦探式
      case "nature":
      case "astronomy": return "poetic";      // 自然/天文 → 散文式
      case "philosophy":
      case "comparison": return "conversation"; // 抽象概念/对比 → 对话式
      case "reference": return "dictionary";  // 事实查询 → 百科式
      case "biography":
      case "trivia": return "casual";         // 人物/冷知识 → 趣说式
      default: return "story";                // 默认 → 故事式
    }
  }
}
```

### 3.4 LLM 服务

**BYOK 架构：** 用户在设置页配置自己的 API Key，应用通过浏览器直接调用 LLM 提供商。

```typescript
interface LLMService {
  generate(prompt: string, maxTokens: number): Promise<string>;
  parse<T>(prompt: string): Promise<T>;
  stream(prompt: string): ReadableStream<string>;
  testConnection(): Promise<boolean>;
}

class BYOKLLMService implements LLMService {
  private apiKey: string;
  private baseURL: string;
  private model: string;

  constructor(config: LLMConfig) {
    this.apiKey = config.apiKey;
    this.baseURL = config.endpoint;
    this.model = config.model;
  }

  // 从浏览器加密存储读取配置
  static fromUserSettings(): BYOKLLMService | null {
    const config = loadEncryptedConfig();
    if (!config) return null;
    return new BYOKLLMService(config);
  }

  async generate(prompt: string, maxTokens: number = 2000): Promise<string> {
    const response = await fetch(`${this.baseURL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages: [{ role: "user", content: prompt }],
        max_tokens: maxTokens,
      }),
    });
    const data = await response.json();
    return data.choices[0]?.message?.content ?? "";
  }

  stream(prompt: string): ReadableStream<string> {
    // 流式输出，用于故事实时展示
    // 使用 Server-Sent Events 或 ReadableStream
    // ...
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.generate("Hello", 5);
      return true;
    } catch {
      return false;
    }
  }
}

enum LLMProvider {
  OpenAI = "openai",
  Claude = "claude",
  Custom = "custom",
}

const LLM_PROVIDER_DEFAULTS = {
  [LLMProvider.OpenAI]: {
    endpoint: "https://api.openai.com/v1",
    model: "gpt-4o",
  },
  [LLMProvider.Claude]: {
    endpoint: "https://api.anthropic.com/v1",
    model: "claude-sonnet-4-20250514",
  },
  [LLMProvider.Custom]: {
    endpoint: "",
    model: "",
  },
};
```

### 3.5 导出服务

```typescript
class ExportService {
  // 导出为 EPUB
  async exportToEpub(stories: Story[], config: ExportConfig): Promise<Blob> {
    // 使用 epub-gen 或类似库
    // 将故事内容转换为 EPUB 格式
    // 包含目录、章节、元数据
  }

  // 导出为 PDF
  async exportToPdf(stories: Story[], config: ExportConfig): Promise<Blob> {
    // 使用 jsPDF 或 html2pdf
    // 优化排版适配打印
  }

  // 导出为 Markdown
  async exportToMarkdown(stories: Story[], config: ExportConfig): Promise<string> {
    // 纯 Markdown 格式
    // 保留好奇链接
  }

  // 导出为 MOBI (需要服务端转换)
  async exportToMobi(stories: Story[], config: ExportConfig): Promise<Blob> {
    // Phase 2: 通过服务端转换
    // 或使用 WebAssembly 版本的 Calibre
  }
}
```

### 3.6 国际化服务

```typescript
class I18nService {
  uiLanguage: "zh" | "en";        // 界面语言
  storyLanguage: "zh" | "en";     // 故事生成语言（独立设置）

  constructor(uiLanguage: "zh" | "en", storyLanguage: "zh" | "en") {
    this.uiLanguage = uiLanguage;
    this.storyLanguage = storyLanguage;
  }

  // UI 文案翻译
  t(key: string): string {
    return translations[this.uiLanguage][key] ?? key;
  }

  // 获取 LLM 生成语言指令
  getLanguageInstruction(): string {
    if (this.storyLanguage === "zh") {
      return "请用中文回答，行文要自然流畅，符合中文阅读习惯。";
    }
    return "Please respond in natural, fluent English.";
  }

  // 切换界面语言
  setUILanguage(language: "zh" | "en"): void {
    this.uiLanguage = language;
    // 触发 UI 更新
  }

  // 切换故事生成语言
  setStoryLanguage(language: "zh" | "en"): void {
    this.storyLanguage = language;
    // 后续生成的故事将使用新语言
  }
}
```

### 3.7 知识图谱

```typescript
class KnowledgeGraphService {
  private graph: Map<string, CuriosityLink[]> = new Map();

  // 记录用户探索路径
  recordVisit(storyId: string, topic: string): void {
    // 更新图谱
  }

  // 获取相关话题
  getRelatedTopics(topic: string, limit: number = 5): string[] {
    // 基于图谱和用户历史推荐
    return [];
  }

  // 生成知识图谱可视化数据
  generateGraphData(): GraphVisualization {
    // 返回节点和边的数据，供前端渲染（D3.js / Cytoscape.js）
    return { nodes: [], edges: [] };
  }
}
```

### 3.8 云同步服务（预留 — Supabase）

首阶段所有数据存储在浏览器本地。后续通过 Supabase 实现云端同步，接口已预留：

```typescript
// 同步接口定义 — 首阶段为 no-op 实现，后续切换为 Supabase
interface ISyncService {
  // 认证
  signUp(email: string, password: string): Promise<User>;
  signIn(email: string, password: string): Promise<User>;
  signOut(): Promise<void>;
  getCurrentUser(): User | null;

  // 数据同步
  syncStories(stories: Story[]): Promise<void>;
  syncPreferences(prefs: UserPreferences): Promise<void>;
  syncKnowledgeGraph(graph: KnowledgeGraphData): Promise<void>;
  pullFromCloud(): Promise<{ stories: Story[]; prefs: UserPreferences; graph: KnowledgeGraphData }>;

  // 冲突处理
  getSyncStatus(): "idle" | "syncing" | "error";
  onSyncConflict(handler: (local: any, remote: any) => void): void;
}

// 首阶段：空实现，所有操作为 no-op
class LocalOnlySyncService implements ISyncService {
  // 所有方法返回空或抛出 "未启用" 提示
  // 用户数据完全存储在浏览器 IndexedDB
}

// Phase 2：Supabase 实现
// class SupabaseSyncService implements ISyncService {
//   private supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
//   // 实现认证 + Realtime 同步 + 冲突解决
// }
```

### 3.9 Token 用量追踪

每次故事生成后记录 token 消耗，展示在设置页帮助用户控制 API 成本：

```typescript
class TokenTracker {
  // 记录单次生成的 token 用量
  recordUsage(storyId: string, usage: TokenUsage): void {
    // 存储到 IndexedDB
  }

  // 获取单次故事的 token 用量
  getStoryUsage(storyId: string): TokenUsage | null {
    return null;
  }

  // 获取总用量统计
  getTotalUsage(period: "day" | "week" | "month"): TokenUsageSummary {
    return { inputTokens: 0, outputTokens: 0, totalTokens: 0, estimatedCost: 0 };
  }
}

interface TokenUsage {
  inputTokens: number;       // 输入 token 数
  outputTokens: number;      // 输出 token 数
  totalTokens: number;       // 总 token 数
  model: string;             // 使用的模型
  estimatedCost: number;     // 预估费用（基于模型定价）
  timestamp: Date;
}

interface TokenUsageSummary {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedCost: number;
}
```

---

## 4. UI/UX 设计

### 4.1 页面结构

```
导航栏
├── 首页 (Home)             — 每日好奇 + 最近阅读
├── 探索 (Explore)          — 输入好奇话题
├── 阅读器 (Reader)          — 故事阅读界面
├── 旅程 (Journey)          — 好奇路径 + 知识图谱
└── 设置 (Settings)         — 偏好设置 + API 配置 + 语言切换
```

### 4.2 故事阅读器设计

```
┌───────────────────────────────────────────────────────┐
│ ← 返回          为什么天是蓝的？          ♡ 收藏  📤  │
│───────────────────────────────────────────────────────│
│                                                       │
│  ┌─────────────────────────────────────────────────┐  │
│  │ 层级选择器                                       │  │
│  │ [Egg] [Gosling] [Goose ●] [Gaggle] [V-Form.]   │  │
│  │  10s    2min     8min      30min     2h+        │  │
│  └─────────────────────────────────────────────────┘  │
│                                                       │
│  ┌─────────────────────────────────────────────────┐  │
│  │ 💡 推荐层级：Gosling（2 分钟快速了解）            │  │
│  │    基于问题复杂度自动评估                         │  │
│  └─────────────────────────────────────────────────┘  │
│                                                       │
│  瑞利散射                                             │
│  ─────────                                            │
│                                                       │
│  想象一下，阳光是一群五颜六色的小球，它们穿过大气      │
│  层时...                                               │
│                                                       │
│  [故事内容，流式展示]                                  │
│  [每个段落渐入动画]                                    │
│                                                       │
│  ...故事继续...                                        │
│                                                       │
│───────────────────────────────────────────────────────│
│                                                       │
│  好奇链接                                              │
│  ┌─────────────────────┐ ┌─────────────────────┐     │
│  │ 为什么日落是红色的？  │ │ 紫外线是怎么伤害     │     │
│  │                      │ │ 皮肤的？             │     │
│  └─────────────────────┘ └─────────────────────┘     │
│                                                       │
│───────────────────────────────────────────────────────│
│  底部工具栏                                            │
│  [字号] [叙事风格] [导出 EPUB] [分享链接]  [Token: 1.2k]│
└───────────────────────────────────────────────────────┘
```

**阅读器交互：**
- **层级切换**：点击顶部层级标签切换
- **好奇链接**：点击卡片进入新故事
- **右键/长按文字**：复制/搜索/解释
- **底部进度条**：显示当前层级阅读进度
- **键盘快捷键**：`1-5` 切换层级，`←/→` 上下一层，`S` 收藏，`E` 导出

### 4.3 探索页设计

```
┌───────────────────────────────────────────────────────┐
│                                                       │
│  你好奇什么？                                         │
│  ┌─────────────────────────────────────────────────┐  │
│  │ 输入问题、话题或粘贴链接...           [语音 🎤]  │  │
│  └─────────────────────────────────────────────────┘  │
│                                                       │
│  今日好奇                                              │
│  ┌────────────┐ ┌────────────┐ ┌────────────┐        │
│  │ 为什么企鹅  │ │ 玻璃是怎么 │ │ WiFi 信号  │        │
│  │ 不会飞？    │ │ 做出来的？ │ │ 怎么穿墙？ │        │
│  └────────────┘ └────────────┘ └────────────┘        │
│                                                       │
│  热门好奇                                              │
│  为什么我们会打哈欠？                                  │
│  冰淇淋为什么会冒烟？                                  │
│  为什么有些人方向感特别好？                             │
│                                                       │
│  最近探索                                              │
│  ┌─────────────────────────────────────────────────┐  │
│  │ 咖啡因的故事              Goose · 8 分钟 · 2h前  │  │
│  │ 隧道挖掘                  Gosling · 2 分钟 · 昨天│  │
│  └─────────────────────────────────────────────────┘  │
└───────────────────────────────────────────────────────┘
```

### 4.4 设计语言

- **风格**：温暖、有趣、手绘感
- **配色**：暖白底 + 橙色强调 + 柔和渐变
- **字体**：Georgia（正文，阅读感好）+ Inter（UI 元素）
- **插画风格**：手绘线条 + 水彩质感，AI 生成
- **动效**：段落渐入、页面切换过渡、好奇心「弹出」动画
- **响应式**：桌面端（1200px+）、平板端（768-1199px）、手机端（<768px）

---

## 5. MVP 范围 (Phase 1)

**目标：8-10 周完成核心功能可用版本**

### 必须有 (Must Have)
- [ ] 文字输入话题 → 生成故事（Egg + Gosling 层级）
- [ ] 故事阅读器：5 级分层展示、流式渲染
- [ ] 智能层级推荐
- [ ] 好奇链接：每个故事末尾 2-3 个延伸话题
- [ ] 收藏功能
- [ ] 阅读历史记录
- [ ] 基础偏好设置（字号、语言）
- [ ] BYOK API Key 配置
- [ ] 中英文双语支持

### 应该有 (Should Have)
- [ ] Goose（完整故事）层级生成
- [ ] 每日好奇展示
- [ ] 分享链接（带 Open Graph 预览）
- [ ] 导出为 EPUB 格式
- [ ] 语音输入（Web Speech API）
- [ ] 多种叙事风格选择（含趣说式）
- [ ] 响应式布局（手机端适配）
- [ ] Token 用量追踪与设置页展示

### 可以有 (Nice to Have)
- [ ] Gaggle 深入探索层级
- [ ] V-Formation 兔子洞模式
- [ ] 好奇日记 + 知识图谱可视化（D3.js）
- [ ] 导出为 PDF / MOBI
- [ ] 键盘快捷键
- [ ] 离线故事缓存（Service Worker）
- [ ] 链接导入（URL → 故事）
- [ ] PWA 支持
- [ ] 云端数据同步（Supabase）

---

## 6. 变现策略

### 首阶段：完全免费

所有功能完全免费开放，无任何付费限制：
- 无限故事生成
- 所有层级（Egg ~ V-Formation）
- 所有叙事风格
- 导出所有格式
- 好奇日记与知识图谱

### 后续阶段：官方订阅额度（暂不实施）

当用户规模达到一定量级后，引入基于额度的订阅模式：

- **免费额度**：每月基础免费额度，满足日常使用
- **Goose Pass**（月度订阅）：更高月度额度 + 优先生成速度 + 额外导出格式
- **Goose Pass Pro**（年度订阅）：最高额度 + API 优先级 + 批量导出 + 数据分析

> 注：此阶段在首阶段产品稳定、用户规模达标后再行设计和实施。具体定价、额度、功能划分另行制定。

---

## 7. 竞品对比

| 特性 | Goose Book | Wikipedia | 科普博主 | ChatGPT |
|------|-----------|-----------|---------|---------|
| 故事化呈现 | 核心功能 | 百科式 | 但非定制 | 需要 prompt |
| 分层阅读 | 5 级分层 | 无 | 无 | 无 |
| 智能层级推荐 | 自动评估 | 无 | 无 | 无 |
| 好奇链 | 自动延伸 | 内链 | 无 | 无 |
| 个性化 | 学习路径 | 无 | 无 | 会话级 |
| 电子书导出 | EPUB/PDF/MOBI | 无 | 无 | 无 |
| 知识图谱 | 可视化 | 无 | 无 | 无 |
| 双语支持 | 中英独立生成 | 多语言翻译 | 通常单语 | 多语言 |
| 价格 | 完全免费 | 免费 | 免费 | 付费 |

---

## 8. 技术风险与缓解

| 风险 | 影响 | 缓解方案 |
|------|------|----------|
| LLM 幻觉（生成错误知识） | 高 | 事实核查层 + 可信来源标注 + 用户反馈机制 |

**内容策略：** 面向全球用户，原则上不做内容审核。Goose Book 是知识工具，生成内容基于用户 BYOK API Key，内容责任由用户和 LLM 提供商承担。平台不存储、不审查用户生成的故事内容。
| LLM API 成本（BYOK 模式下由用户承担） | 低 | 热门故事预生成缓存 + 本地模型处理 Egg 层级 |
| 故事质量不稳定 | 中 | Prompt 模板库 + A/B 测试 + 用户评分反馈 |
| 流式渲染性能 | 低 | 增量 DOM 更新 + 虚拟化列表 |
| API 限流 | 中 | 请求队列 + 退避策略 + 本地缓存 |
| EPUB 导出兼容性 | 中 | 使用成熟库（epub-gen）+ 多设备测试 |
| 浏览器存储限制 | 中 | IndexedDB 大容量存储 + 导出备份功能 |
| 双语内容质量差异 | 低 | 独立生成而非翻译 + 用户反馈 |

---

## 9. 里程碑

| 阶段 | 时间 | 目标 |
|------|------|------|
| M1: Core | 第 1-3 周 | 数据模型 + LLM 集成 + 基础故事生成 + 智能层级推荐 |
| M2: Reader | 第 4-5 周 | 阅读器 UI + 5 级分层切换 + 流式渲染 + 响应式 |
| M3: Explore | 第 6-7 周 | 探索页 + 好奇链接 + 好奇路径 |
| M4: i18n & Export | 第 8-9 周 | 中英文双语 + EPUB 导出 + 分享链接 |
| M5: Polish | 第 10 周 | 每日好奇 + 收藏 + 偏好设置 + 测试 + 部署 |

---

## 10. 开放问题

1. **默认模型推荐**：BYOK 模式下推荐哪个模型性价比最高？（建议：GPT-4o-mini 作为默认推荐，成本低质量够）
2. **社区功能**：是否允许用户提交故事/修改建议？（建议：Phase 2 评估）
3. **Key 安全**：API Key 存储在浏览器加密存储中（Web Crypto API），提示用户注意安全
4. **EPUB 字体**：不同阅读器对自定义字体支持不一，需要做降级处理
5. **iOS 端优先级**：Web 版上线后，iOS 端的开发优先级和时间线？（建议：Web 版稳定后，基于用户反馈决定）
6. **Supabase 同步时机**：云端同步功能在用户量达到多少时启动？（建议：DAU > 1000 时评估）
