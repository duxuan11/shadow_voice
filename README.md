# Shadow Voice — 看视频学英语

> **Shadow Voice**：通过真实英语视频 + 交互式听写，全面提升英语听力与拼写能力。

Shadow Voice 是一个全栈英语学习应用，提供 **214 个真实英语视频**（涵盖 16 个话题、3 个难度级别），配合**双语字幕播放**与**逐句听写训练**两大学习模式，让用户在真实语境中学习英语。

---

## 功能概览

### 🎬 视频库
- **214 个视频**，涵盖日常生活、商业思维、自然风光、职场经验、访谈演讲等 16 个话题
- 按**级别**（初级/中级/高级）和**话题**筛选
- 标题/描述/话题**全文搜索**
- 每页 20 个视频，支持分页浏览
- 缩略图 + 时长 + 话题标签一目了然

### 📺 视频播放 + 双语字幕
- 原生视频播放器（播放/暂停/快进/快退/音量/全屏）
- **双语字幕**（英文 + 中文对照），实时高亮当前字幕
- 字幕显示模式切换：**双语｜仅英文｜仅中文｜隐藏**
- **点击单词查词**（弹出释义卡片）
- **一键收藏生词**到个人词库（关联视频）
- 自动记录观看历史
- 字幕导出功能

### 🧠 智能重点词卡
- 抽屉式词卡：**单词 / 短语 / 核心短语** 三个 tab
- 单词带**中文释义与英文音标（IPA）**、出现次数与首次时间，点击卡片跳转到对应字幕
- 每个词条都有**「加入生词本」按钮**（PC 鼠标 / 手机、平板触屏通用），已加入状态跨设备同步
- 每条视频的数据落盘在 `data/videos/<episode_dir>/wordcard.json`，进视频页时按需加载
- 数据由 AI **一次性生成并落盘**（见下方 `npm run wordcards`）；AI 只选词/写释义，时间戳、频次、例句由本地字幕扫描回填
- 未生成词卡的视频自动回退到运行时推导（字幕 `highlightWords` + 本地语块规则）

### ✍️ 听写模式（核心特色）
- 逐句播放音频 → 用户听写输入 → **即时拼写检查**
- 拼写检查引擎：自动忽略标点/大小写差异，逐词标记 **正确/错误/遗漏/多余**
- 完成所有句子后显示**完整成绩单**和**错误统计**
- 听写进度自动保存到服务器，下次继续
- 支持显示中文提示

### 🎙️ 跟读评测（阿里云口语评测）
- 逐句跟读，真实发音评分（总分/准确度/流利度/完整度/韵律）
- Native 诊断：连读/重音/升降调/意群停顿徽章 + 音素级错误定位
- 录音回放与原声对比

> 💰 **费用说明**：口语评测按调用次数计费（阿里云智能科教内容生成平台），单价 **0.004 元/次**（一句跟读 = 一次调用），失败调用不计费。个人使用每月约几元量级。配置见 `.env` 中 `SSECP_APP_ID` / `SSECP_APP_SECRET`，SDK 文件需从阿里云控制台下载后放入 `public/sdk/engine.js`。

> ⚠️ **部署提醒**：放置/更新 `public/sdk/engine.js` 后**必须重新构建前端**（本地 `npm run build`；Docker 部署 `docker compose up --build`），否则生产环境 `/sdk/engine.js` 会命中 SPA 兜底返回 index.html，前端误报"engine.js 已加载但未找到 window.EngineEvaluat"（手机端先受影响，浏览器缓存了旧页面）。另外手机端评测需使用麦克风，浏览器只允许在**安全上下文**（HTTPS 或 localhost）下调用 getUserMedia —— 明文 HTTP（如 `http://NAS局域网IP:3001`）下点击麦克风会提示"当前浏览器不支持评测 SDK"，这是环境问题不是浏览器问题（Chrome/Edge/Firefox 均可），前端已针对该场景给出 HTTPS 提示。

  **手机端 HTTPS 访问方案（任选其一）**：
  1. **Caddy 反向代理**（推荐，自动管理证书）：宿主机装 Caddy 后 `reverse_proxy localhost:3001`，有域名时自动申请证书；纯局域网 IP 则用自签证书（手机需安装并信任该证书）。
  2. **隧道工具**（如 cloudflared、frp、tailscale serve）：获得一个 HTTPS 域名，无需自签证书。
  3. **电脑/本机调试**：`http://localhost:3001` 本身就是安全上下文，可直接用电脑浏览器测试跟读评测。

### 🎙️ 自由表达（看中文说英文）
- **入口**：视频详情页点「💬 AI 对话」→ 选「🗣 自由表达 · 看中文说英文」（登录用户可用，游客引导登录）
- **玩法**：看一句中文 → 麦克风说英文 → 点「解析」看 AI 逐句评分（语法/用词/搭配/地道）+ 更地道的说法 + 参考答案 + 低分提示；允许反复说（重录 / 重说）
- **内容提前落盘**：`npm run speak-prompts` 预生成每条视频的练习句（字幕原句为主 + AI 少量场景扩展句，都带标准答案），运行时零提取 token
- **语音**：阿里云 ASR（若配置）→ 浏览器 Web Speech → 打字输入兜底
- **评分口径**：`en` 只是参考答案之一，凡是意思吻合、自然正确的表达都给高分；解析只在你点「解析」时调一次 AI
- **记录**：已练句跨设备记录（与跟读/挖空/中译英同一套 practice 存储）

### 🔁 中译英口语对话
- **入口**：视频详情页点「💬 AI 对话」→ 选「🔁 中译英对话」（登录用户可用，游客引导登录）
- **玩法**：首次进入时 AI 按该视频的字幕/主题/场景一次性生成一组连贯中文对话（8–15 句，上限 20）并保存 → 每次只显示一句中文 + 上一句作为上下文 → 麦克风说英文 → 点「解析我的回答」看单句评分
- **判分**：`correct`（又对又自然）/ `minor`（意思对但不够地道）/ `wrong`（实质错误，首次只给中文提示并隐藏答案，让你先重试，第 2 次或点「查看参考答案」才揭晓）；参考英文只是其中一种说法
- **难度**：简单 / 日常 / 进阶三档，各自独立脚本；切换时优先加载已存脚本，没有则确认后生成（不是对当前脚本做局部改写）
- **重新生成**：存为同视频同难度的下一个版本，旧脚本与旧答题记录保留但不默认展示
- **成本**：首次生成 1 次调用、再次进入 0 次；每答一句评估 1 次；完成总结用本地答题记录聚合，不调模型
- **续练**：进度与逐句答题记录存服务端，退出再进可继续，也可「重新开始」；练完展示均分 / 一次通过率 / 常见错误 / 需要复习的表达
- **降级**：无字幕时只依据视频标题/简介/难度生成并标注「无字幕」，不编造情节；语音走阿里云 ASR → 浏览器识别 → 手打兜底；AI 未配置或调用失败明确提示，不伪造剧本或分数

### 🎯 每日口语挑战（Daily Speaking Challenge）
- **入口**：视频详情页点「💬 AI 对话」→ 选「🎯 每日口语挑战」（登录用户可用，游客引导登录）
- **玩法**：AI 依据该视频的字幕一次性生成一套五步挑战 —— ① Video Recall（3 个复述题，不看字幕说内容）② Chunk Activation（5 个语块，看中文先说英文再造句）③ Sentence Transformation（5 个中文情境，用英语表达但不许照抄原句）④ Topic Speaking（围绕话题连续说 60–120 秒）⑤ AI Conversation（就话题聊 5–8 轮，AI 动态追问）
- **反馈**：每步提交后给语法修正、更地道的说法、语块使用情况、词汇丰富度、连贯性点评；先自己说，再看优化版，不直接甩标准答案
- **报告**：本次掌握 / 能自主使用 / 需要复习 / 本次新引入四堆语块 + 最长连续表达时长 + 下次训练建议
- **语块掌握**：按「用户 + 视频 + 语块」长期累计（`introduced → activated → mastered`，用错回 `review`），同一视频再练不同的挑战也共享进度
- **重新生成 / 重练 / 历史**：同一视频可生成多套不同挑战（会避开最近用过的语块与情境），历史版本可回看；「再练一次」只清进度、不清掌握状态
- **依据**：每个语块都必须在视频字幕里找到原句（字幕取证），凑不够就降级到字幕衍生的兜底池，绝不凭空编造；无字幕视频直接提示不支持
- **成本**：生成 1–2 次调用、每步反馈 1 次、对话每轮 1 次、收尾报告 1 次；**进入页面 0 次调用**
- **降级**：AI 未配置/调用失败时答案先落库、明确提示可重试；流利度只报可测量的（时长、段数、语速），不伪造发音分

### 📊 学习记录
- **观看历史**：最近看过的 50 个视频（登录用户存服务端，手机/电脑互通；游客仅存本机）
- **生词本**：视频词卡里的单词 / 短语 / 核心短语都能收藏；同一内容跨视频去重为一条并保留多个来源视频，可按类型筛选、点击来源回到对应视频词卡、触屏可移除
- **听写进度**（已关联到每个视频）

### 🎧 生词听练（听练一体）
- **入口**：个人中心 → 生词本 → 听练；学习记录 → 生词本 也有「听练」按钮，单张卡片可快捷听练
- **玩法**：听英文 TTS → 拼写/听写 → 立即逐词比对（正确 / 错误 / 遗漏 / 多余）→ 再听一次 / 显示答案 / 再练一次 / 下一题
- **类型**：单词 / 短语 / 句子（句子即词卡的「核心短语」）/ 全部
- **统计**：单词、短语、句子分别记录练习次数、正确次数与熟练度（首次提交计入），刷新或重新登录后保持；可在听练中直接移除生词
- **快捷键**：`空格`/`→` 下一词、`Enter` 提交/下一题、`Ctrl+Space`/`Alt+R` 再听一次、`Tab` 显示答案、`1/3/4` 再听/再练/下一题、`←` 上一题、`?` 快捷键帮助、`Esc` 返回
- **拼写输入**：答案按词拆成下划线槽位，`空格`/`→` 跳下一词、最后一词 `Enter` 提交；判定直接显示在槽位（正确绿 / 错误红+正确词 / 遗漏黄虚线）
- **中文释义**：听练页常显居中；优先显示词义，缺失时显示该词所在句子的中文（标注「例句」）

### 文本练习与 AI 情景对话

登录后进入 **个人中心 → 文本练习**。可以继续粘贴英文或 Markdown，也可以选择 **AI 生成情景对话**。

1. 选择早晨、厨房、家务、客厅、家庭交流、睡前、外出、自定义或随机场景。默认生成 3 组日常难度的双人对话，每组 10 句。支持简单（A2）、日常（B1）、进阶（B2）以及独白、自言自语。一次可选 1–5 组，每组 1–20 句，双人对话至少 2 句，合计最多 60 句。
2. 预览并修改标题、英文、中文和用法解析。服务器为每个账号保留最近一批生成的草稿，重新生成成功后替换旧稿。编辑内容需点击保存才会写入数据库。生成时会参考日期及本人最近 20 条情景练习标题，并检查英文全文是否完全重复。
3. 点击 **保存全部并练习第一组**。每组单独入库，保存、打开和重新练习均无需重新生成。跟读页可展开双语全文、点击跳句或查看语句解析。双人对话的 A/B 标签不参与朗读或评分。切换到汉译英即可录音或打字作答，AI 评分仍会调用模型。
4. 按场景和本地创建日期筛选，点击 **继续学习** 恢复进度。改标题或解析保留进度。确认修改中英文正文或选择 **重新练习** 会清空该条的跟读和汉译英记录。

**部署**　沿用现有 OpenAI 兼容接口。在根目录 `.env` 中配置 `AI_API_KEY`、`AI_BASE_URL`、`AI_MODEL`，生产环境须设置独立的 `JWT_SECRET`。语音评测、识别与朗读沿用 `.env.example` 中的语音服务参数。没有 AI 密钥时仍可手动导入和打开已保存的文本。

Docker Compose 执行 `docker compose up -d --build`，沿用 `./data:/app/data` 挂载。启动时自动补充场景、练习模式字段和草稿表，历史文本归为「手动导入」。升级前建议备份 `data/shadow_voice.db`。

文本练习测试使用临时数据库和模拟 AI，无需真实密钥。

```bash
node --test server/routes/texts.test.cjs server/routes/texts-ai.test.cjs server/services/ai/textPractice.test.cjs src/utils/textPractice.test.js
```

### 🔐 用户系统
- 注册 / 登录 / 登出
- JWT 认证（30 天有效期）
- 每个用户独立的生词本和听写进度

---

## 技术栈

| 层 | 技术 |
|---|---|
| 前端框架 | React 19 + Vite 8 |
| 路由 | react-router-dom 7 |
| 图标 | Lucide React |
| 样式 | 纯 CSS（手写，无框架） |
| 后端 | Express 5 (CommonJS) |
| 数据库 | SQLite (via sql.js) |
| 认证 | bcryptjs + jsonwebtoken |
| 数据格式 | JSON（视频元数据 + 字幕 + 缩略图） |

---

## 快速开始

### 前置条件

- Node.js 18+
- npm

### 安装与启动

```bash
# 1. 进入项目目录
cd shadow_voice

# 2. 安装依赖
npm install

# 3. 启动后端 API 服务器（端口 3001）
npm run server

# 4. 新开一个终端，启动前端开发服务器（端口 5173）
npm run dev
```

然后打开浏览器访问 **http://localhost:5173**。

> 前端开发服务器已配置代理：`/api` 开头的请求自动转发到后端 3001 端口。

### 构建生产版本

```bash
npm run build
```

生成静态文件到 `dist/` 目录，可直接部署到任意静态服务器（需配合后端 API）。

### 页面路由

| 路径 | 页面 |
|---|---|
| `/` | 视频库首页 |
| `/login` | 登录/注册 |
| `/video/:id` | 视频播放 + 字幕学习 |
| `/video/:id/dictation` | 听写模式 |
| `/video/:id/speak` | 自由表达（看中文说英文） |
| `/video/:id/dialogue` | 中译英口语对话（整组对话逐句翻译） |
| `/video/:id/challenge` | 每日口语挑战（五步主动口语训练 + 报告） |
| `/records` | 学习记录 |
| `/vocab/practice` | 生词听练（支持 `?word=&type=` 单条成轮） |

---

## 项目结构

```
shadow_voice/
├── data/                        # 视频数据（非代码）
│   ├── consolidated.json        # 视频 + 字幕汇总（214 条）
│   ├── meta.json                # 元数据（话题列表、级别、统计）
│   ├── videos.json              # 原始视频元数据
│   ├── video_ids.txt            # 视频 ID 列表
│   ├── process_data.py          # 数据处理脚本（生成 consolidated.json）
│   ├── subtitles/               # 字幕 JSON 文件（每个视频一个）
│   ├── thumbnails/              # 缩略图
│   ├── videos/                  # 本地视频文件
│   └── shadow_voice.db           # SQLite 数据库（用户、生词、听写记录）
│
├── server/                      # 后端 API
│   ├── index.cjs                # Express 入口（端口 3001）
│   ├── db.cjs                   # SQLite 数据库层
│   ├── auth.cjs                 # JWT 认证中间件
│   └── routes/
│       ├── auth.cjs             # 注册/登录/获取用户/学习统计
│       ├── dictation.cjs        # 听写进度 CRUD
│       ├── vocab.cjs            # 生词本 CRUD
│       ├── progress.cjs         # 视频观看进度
│       ├── history.cjs          # 观看历史（登录用户跨设备同步）
│       ├── aliyun.cjs           # 阿里云口语评测授权
│       ├── conversation.cjs     # AI 对话会话
│       ├── tts.cjs              # 文本转语音
│       ├── asr.cjs              # 语音转文字
│       └── *.test.cjs           # 路由单元测试
│
├── src/                         # 前端 React 应用
│   ├── main.jsx                 # 入口 + 路由配置
│   ├── App.jsx                  # 布局 + 导航栏
│   ├── index.css                # 全局样式（31K）
│   ├── context/
│   │   └── AuthContext.jsx      # 认证上下文（login/register/logout/authFetch）
│   ├── pages/
│   │   ├── Library.jsx          # 视频库（搜索/筛选/分页）
│   │   ├── VideoDetail.jsx      # 视频播放 + 双语字幕 + 查词 + 智能词卡
│   │   ├── DictationPage.jsx    # 听写模式（核心特色）
│   │   ├── LearningRecords.jsx  # 学习记录（观看历史/生词本）
│   │   ├── Profile.jsx          # 个人资料页（学习统计）
│   │   └── Login.jsx            # 登录/注册页面
│   └── utils/                   # 纯函数工具
│       ├── chunks.js            # 本地语块规则（核心语块）
│       ├── wordcard.js          # 词卡数据构建（AI 结果回填时间/频次）
│       ├── vocabulary.js        # 生词本统一数据模型 / 去重 key
│       └── phonetics.js         # 英文音标（IPA）查找（数据见 src/data/phonetics.js）
│
├── public/                      # 静态资源
├── dist/                        # 构建产物
├── fetch_subtitles.sh           # 批量下载字幕
├── download_videos.sh           # 批量下载视频
├── download_thumbnails.sh       # 批量下载缩略图
├── download_missing.py          # 补下缺失视频
├── scripts/
│   ├── build-wordcards.mjs      # AI 生成每条视频的 wordcard.json（npm run wordcards）
│   ├── build-phonetics.mjs      # 由 ipa-dict 生成 src/data/phonetics.js（npm run phonetics）
│   └── build-speak-prompts.mjs  # 生成每条视频的 speak-prompts.json（npm run speak-prompts）
├── vite.config.js               # Vite 配置（代理 + 数据服务插件）
├── package.json
└── eslint.config.js
```

---

## 数据来源与处理

视频数据通过以下管道准备：

1. **视频元数据** → `data/videos.json`
2. **下载字幕** → `./fetch_subtitles.sh`（从 API 批量拉取）
3. **下载缩略图** → `./download_thumbnails.sh`
4. **下载视频** → `./download_videos.sh`（可选，用于本地播放）
5. **数据汇总** → `python3 data/process_data.py`（合并为 `consolidated.json` + `meta.json`）
6. **生成智能词卡** → `npm run wordcards`（读取每条视频的 `subtitles.json`，由 AI 选词/写释义，落盘 `data/videos/<episode_dir>/wordcard.json`）
7. **生成口语练习句** → `npm run speak-prompts -- --force`（读取每条视频的 `subtitles.json`，由 AI 精选并合并成完整句、改写成地道英文、按视频难度标注，另加 5 条场景扩展句，落盘 `data/videos/<episode_dir>/speak-prompts.json`；**产物不入库**，需对目标 `DATA_DIR` 执行；不加 `--force` 时已存在的文件会被跳过）

前端直接读取 `data/` 目录下的 JSON 文件（开发时通过 Vite 自定义插件 `/data/` 路由提供静态文件服务）。

---

## API 接口

| 方法 | 路径 | 说明 | 认证 |
|---|---|---|---|
| POST | `/api/auth/register` | 注册（限流 5 次/5分钟/IP） | ❌ |
| POST | `/api/auth/login` | 登录（用户名或邮箱，限流 10 次/5分钟/IP） | ❌ |
| GET | `/api/auth/me` | 获取当前用户 | ✅ |
| GET | `/api/auth/stats` | 学习统计（听写次数/生词数/平均分） | ✅ |
| GET | `/api/dictation/:videoId` | 获取听写进度 | ✅ |
| PUT | `/api/dictation/:videoId` | 保存听写进度 | ✅ |
| GET | `/api/vocab` | 获取生词列表（统一模型：content/translation/type/phonetic/sources） | ✅ |
| POST | `/api/vocab` | 添加单词/短语（按规范化内容去重、合并来源视频） | ✅ |
| DELETE | `/api/vocab/:word` | 按规范化内容删除生词 | ✅ |
| POST | `/api/vocab/practice` | 记录一次听练（`{word, correct}`，累计练习/正确次数） | ✅ |
| GET | `/api/progress/:videoId` | 获取视频观看进度 | ✅ |
| PUT | `/api/progress/:videoId` | 保存视频观看进度 | ✅ |
| GET | `/api/history` | 获取观看历史（最近 50 条） | ✅ |
| POST | `/api/history/:videoId` | 记录一次观看 | ✅ |
| POST | `/api/history/merge` | 合并本机旧观看历史到账号 | ✅ |
| DELETE | `/api/history` | 清空观看历史 | ✅ |
| POST | `/api/aliyun/authorize` | 阿里云口语评测授权 | ✅ |
| GET | `/api/tts/status` | TTS 服务状态 | ✅ |
| POST | `/api/tts/synthesize` | 文本转语音 | ✅ |
| GET | `/api/asr/status` | 语音识别服务状态 | ✅ |
| POST | `/api/asr/recognize` | 语音转文字（PCM） | ✅ |
| POST | `/api/speak/review` | 自由表达单句 AI 评分 | ✅ |
| GET | `/api/dialogue/:videoId` | 中译英对话：取当前剧本 + 进度 | ✅ |
| POST | `/api/dialogue/:videoId/generate` | 中译英对话：生成整组剧本 | ✅ |
| POST | `/api/dialogue/:scriptId/evaluate` | 中译英对话：单句评估 | ✅ |
| PUT | `/api/dialogue/:scriptId/progress` | 中译英对话：推进进度 | ✅ |
| POST | `/api/dialogue/:scriptId/restart` | 中译英对话：重新开始 | ✅ |
| GET | `/api/challenge/:videoId` | 口语挑战：挑战 + 进度 + 历史 + 语块掌握（`?variant=` 取历史版本） | ✅ |
| POST | `/api/challenge/:videoId/generate` | 口语挑战：生成新一套（variant+1） | ✅ |
| POST | `/api/challenge/:challengeId/step/:step` | 口语挑战：提交第 1–4 步作答并拿反馈 | ✅ |
| POST | `/api/challenge/:challengeId/chat` | 口语挑战：第 5 步 AI 对话一轮（空 body 取开场白） | ✅ |
| POST | `/api/challenge/:challengeId/finish` | 口语挑战：收尾 + 最终报告 | ✅ |
| PUT | `/api/challenge/:challengeId/progress` | 口语挑战：推进进度 | ✅ |
| POST | `/api/challenge/:challengeId/restart` | 口语挑战：重练同一套 | ✅ |
| GET | `/api/health` | 健康检查（校验数据库连通性） | ❌ |

---

## 开发说明

- 前端开发：`npm run dev`（Vite 热更新）
- 后端开发：`npm run server`（nodemon 未配置，需要手动重启）
- 代码检查：`npm run lint`
- 口语挑战端到端校验：`SV_TOKEN=<jwt> node scripts/verify-speaking-challenge.mjs`（自带假 AI，需后端以 `AI_API_KEY=test AI_BASE_URL=http://127.0.0.1:3999/v1 npm run server` 启动；配 `APP_URL` + `CDP_URL` 时额外校验页面）
- 生成/刷新智能词卡：`npm run wordcards`（需 `.env` 配好 `AI_API_KEY`）
- 生成/刷新英文音标表：`npm run phonetics`（读取 DATA_DIR 下的词卡/字幕词表，用 `ipa-dict` 生成 `src/data/phonetics.js`；结果已提交仓库，前端无运行时依赖）
  - `npm run wordcards -- --force` 全量重新生成（默认跳过已有的）
  - `npm run wordcards -- --video <id|目录名>` 只处理某条视频
  - `npm run wordcards -- --dry` 只调 AI 预览条数，不写文件
- 生成/刷新自由表达练习句：`npm run speak-prompts -- --force`（**需 AI_API_KEY**；由 AI 精选并合并成完整句、改写成地道英文、按视频难度标注，另加 5 条场景扩展句；无 key 时直接报错退出并保留旧文件）
  - `npm run speak-prompts -- --force` 全量重新生成（默认跳过已有的）
  - `npm run speak-prompts -- --video <id|目录名>` 只处理某条视频
  - `npm run speak-prompts -- --dry` 只打印整组题目、不写文件（`--dry` 不受"已存在则跳过"限制，会真的调 AI）
- 热更新期间 `/data/` 下的 JSON 文件变更会立即反映到页面

---

## 许可

本项目仅供个人学习使用。视频内容版权归各自创作者所有。
