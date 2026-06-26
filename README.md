# Lumen Learn · 自适应学习 App(原型)

> 根据上传材料自动拆章节、生成学习计划、推送题目,根据答题结果动态调整节奏。游戏化出题,通俗讲解 + 生活类比。

> 🔗 **GitHub**:https://github.com/suying2026/easy-learning
>
> 🌐 **在线 Demo**:本地 `python3 serve.py 8768` 后访问 http://localhost:8768/

## 这是什么

一个**纯前端 + 零后端**的自适应学习应用:

- **上传材料**(PDF / EPUB / Word / Markdown / 纯文本)
- **自动拆章节 + 生成"深入浅出讲解"** — 默认走本地规则引擎(无 key 也能用);配置 LLM API key 后走 AI 真生成
- **5 道题测试**(单选/判断/多选,3 档难度)
- **根据答题结果动态调整 mastery** — 答对升档+5%,答错降档-15% + 同类题加权推送
- **游戏化反馈** — 连击火焰 / 即时反馈气泡 / 8 枚勋章 / 7 日正确率折线
- **数据可导出** — 顶栏一键导出 JSON 到 `data/` 目录

## 怎么跑

**必须用 HTTP server**(用了 ES modules,`file://` 协议不允许):

```bash
cd easy-learning
python3 serve.py 8768
```

然后浏览器打开 http://localhost:8768/

(`serve.py` 自动发 `no-cache` header,避免浏览器缓存旧版 JS)

## 演示路径(5 步走完闭环)

1. **打开 today** → 看到 3 个学习单元卡片
2. **点 "⚡ 直接答题"** → 进入 quiz,选一个选项
3. **看反馈气泡** → "答对了 +% 掌握度" + 通俗讲解 + 生活类比
4. **点下一题** → 直到 5 题答完
5. **查看本章结果** → 通关页(总正确率/掌握度/用时 + 错题回顾)
6. **回 today 或 review** → 看 mastery 变化 + 错题本 + 7 日折线

## 已实现功能

| 模块 | 状态 | 文件 |
|---|---|---|
| 路由(vanilla ES modules) | ✅ | `assets/app.js` |
| 状态机 + localStorage 持久化 | ✅ | `assets/state.js` |
| 每日推荐(按 mastery 升序) | ✅ | `assets/scheduler.js` |
| 选题 + 自适应 mastery 更新 | ✅ | `assets/quiz-engine.js` |
| 6 个页面 + 设置 | ✅ | `pages/*.js` |
| 3 种题型(判断 / 单选 / 多选) | ✅ | `pages/quiz.js` |
| 即时反馈 + 通俗讲解 + 类比 | ✅ | `pages/quiz.js` |
| 错题本(按 tag 聚合) | ✅ | `pages/review.js` |
| 7 日正确率 SVG 折线图 | ✅ | `pages/review.js` |
| 8 枚勋章 + 触发条件 | ✅ | `pages/review.js` + `pages/quiz.js` |
| 签到 + 连续打卡 | ✅ | `pages/today.js` |
| 真 PDF/EPUB/Word 解析 | ✅ | `assets/llm.js` (pdf.js / mammoth / JSZip) |
| LLM 集成(可选) | ✅ | `assets/llm.js` |
| 设置页(LLM API + 数据管理) | ✅ | `pages/settings.js` |
| 导出/导入 JSON | ✅ | `assets/app.js` + `pages/settings.js` |

## 核心算法(Mastery Score)

```js
// 答对加分(难度加权)
delta = 0.05 * difficulty + 0.03
// 答错减分(简单题减更多)
delta = -(0.05 * (4 - difficulty) + 0.03)
// clamp [0, 1]
```

选题时:
- mastery < 0.3 → 优先简单题(低 difficulty)
- 0.3 ≤ mastery < 0.7 → 优先中等题
- mastery ≥ 0.7 → 优先难题
- 错题本中同一 tag 的题目,权重 +3(推送同类强化)

## 启用 LLM(可选)

无 key 也能用(走本地规则引擎)。要深度讲解:

1. 顶栏点 **设置**
2. 选服务商(OpenAI / DeepSeek / Moonshot / MiniMax / OpenRouter / 自定义)
3. 填 API Key
4. 保存

`assets/llm.js` 实现 OpenAI 兼容协议,前端直连。**生产环境请走后端代理**——浏览器拿 key 调 API 不安全。

## TODO(留给真后端)

- [ ] 后端代理 LLM(key 放在服务端)
- [ ] 用户系统 + 云端同步
- [ ] 真实 PDF/EPUB 解析(目前前端版用 pdf.js,大文件性能一般)
- [ ] BKT/DKT 算法升级(目前是简化 Mastery)
- [ ] 题库扩充
- [ ] 移动端 PWA

## 文件结构

```
learning-app/
├── index.html                # 入口
├── serve.py                  # 开发服务器(带 no-cache 头)
├── README.md                 # 本文件
├── .gitignore                # git 忽略
├── assets/
│   ├── theme.css             # 配色变量(浅色:暖白 + 赤陶橙 + 墨绿)
│   ├── style.css             # 全局样式
│   ├── app.js                # 路由 + 导出/导入
│   ├── state.js              # 全局 state + localStorage
│   ├── scheduler.js          # 每日推荐
│   ├── quiz-engine.js        # 选题 + 评分 + mastery
│   ├── llm.js                # LLM 客户端 + 规则引擎 fallback
│   └── mock-content.js       # 1 份示例材料 + 15 道题 + 3 篇手写讲解
├── pages/
│   ├── today.js              # 今日主屏
│   ├── library.js            # 资料库
│   ├── lesson.js             # 章节学习(深入浅出讲解长文 + 锚点导航)
│   ├── quiz.js               # 答题(游戏化)
│   ├── review.js             # 复盘
│   ├── upload.js             # 上传(LLM/规则双模式)
│   └── settings.js           # 设置(LLM + 数据)
└── data/                     # 导出 JSON 目录(手动同步)
    └── README.md
```

## License

MIT

