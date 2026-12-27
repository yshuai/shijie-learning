# 拾阶 · 工程实战使用指南

安卓用户可在「今日」页面下方进入工程实战。微信端请从系统课程首页向下找到「工程实战」。工程案例与系统课程独立保存，详见[项目说明](README.md)。

打开 [工程实战](index.html#lab)。如果浏览器还停在上一版，刷新后选顶部的「工程实战」。完整解压后使用，无须账户、服务端或云端模型。TypeScript 检查器按需加载本地 vendor 目录，不能只复制 index.html。

## 第一次验收建议这样练

1. 先做「AI 交付验收」第一题。写一条审查意见。建议用“在什么输入或时序下，会造成什么后果，用哪个测试能证明”这三个问题组织意见。两组选择分别判定，文字只留给自己复盘。
2. 进入 [故障演练](index.html#sandbox)，不改设置，先试 AI 暂停服务。再逐个开启先保存、按作答号去重、事务内登记待办。每开一个，预测另外三个场景的结果，再比较实际模拟轨迹。导出实验记录。
3. 打开 [AI 验收台](index.html#bench)。先约定失误上限，再加入自己写的一对正反例。运行的是项目中的写作分类器。观察为何一句话里有正确的关键词，结论仍然可能是错的。
4. 在 [项目验收单](index.html#checklist) 填一份真实改动，写明复现步骤、预期、实际、验证版本、谁负责回退。先导出再新建下一份。工具只检查是否填写，不会替你读仓库、执行测试或批准上线。
5. 在 [TypeScript 练习台](index.html#compiler) 先运行错误初稿，再独立修改。每关先预测编译器会接受或拒绝什么，再对照中文诊断；学习提示里有参考写法。

## 按卡点选路线

| 目前的困难 | 推荐顺序 | 完成时交付什么 |
|---|---|---|
| 能写代码，说不清类型如何保护边界 | TypeScript 六关 → 接口数据案例 → 前端框架 | 一个能区分成功、失败和加载的联合类型，以及一条运行时反例 |
| 不知道哪个地方会让项目整体停摆 | 项目架构 → 交卷故障演练 → Python 与 API | 标明哪一步完成持久化、何时能回复客户端、失败如何补偿 |
| 每次加功能都要改很多地方 | 软件设计与抽象 → Web 和小程序判定差异 | 写出哪些是稳定流程、哪些是领域判断，再加一个需要人工确认的反例 |
| 不知道 AI 写完后能不能合并 | AI 交付验收 → 代码审核 → 项目验收单 | 一条能先失败后通过的回归测试和有事实依据的审核意见 |
| 不知道如何验收模型 | AI 验收台 → 准确率案例 → 试用与停用案例 | 记录误放、误拒、不可接受的错误和人工接管条件 |
| 想兼顾移动端 | 前端框架 → 微信小程序 → 真机体验版走查 | 隐藏、恢复、弱网和版本升级四条验收记录 |

## 评价与边界

- 八个专题各四道情境题，共 32 道。选项顺序会变化，答题时选择最符合题设的方案和证据。两个维度都正确才算通过。学习复盘保留原选择、审查意见、参考证据和上次回答。能力档案分开统计两个维度的无提示新题首答。基础三科的每日计划保持原口径，工程案例单独统计。
- 题目为教学情境，工程方案在不同约束下有替代选择。可在审查意见中记录不同解法。系统不会把未评分的自由文本当作已经验证的能力。
- 六关 TypeScript 练习使用本地 TypeScript 5.9.3 严格模式，对类型别名做双向可赋值检查，泛型采用若干具体类型实例。示例中使用 ES5 核心类型库。检查器只读类型，不执行填写的代码，不替代完整项目构建或运行时测试。
- AI 验收台测的是「是否正确区分喜好和成绩」这一项。模拟自动判卷时，把分类器未确认的样本视作未通过；真正写作练习仍然由学员复核。内置样本属于开发样例，不代表真实学员群体。每轮修改阈值后应另留没有参与选择版本的新题。
- 故障演练是本地离散事件模拟。没有真正运行 Python、数据库或消息队列。它不涵盖所有并发与一致性问题。四个场景通过不能代替生产环境验收。
- 工程案例、TypeScript 当前草稿、验收单和追加样本使用原有浏览器本地存储。导出 JSON 也包含这些原文。更换浏览器、项目路径或清除数据可能导致记录丢失。

## 微信小程序

微信开发者工具选择「导入项目」，目录指向 [miniprogram](miniprogram)，也就是有 project.config.json 的那层。使用游客或测试模式，本地配置用 touristappid 占位。若当前工具要求应用标识，请选用自己的测试号或 AppID。仓库未配置发布身份，未上传或发布。

微信端首页包括逻辑、哲学、初中和高中复习四个方向，支持入门摸底、真值表、哲学短论、周报和课程档案。工程实战包含 8 个专题、32 个案例、分级提示、审查意见、判定、重试与最近 10 次记录。工程实战的记录保存在微信端，未与网页同步。未提交草稿不保证保留。完整 TypeScript 编译器、验收台、验收单、故障演练和原有专项可在网页版或安卓客户端使用。微信端的 WXML、WXSS 已用开发者工具编译器检查，逻辑通过模拟 Page 和 wx 对象测试，尚未在真实微信客户端验证。

建议在真机上补做以下验收。

- 选择一个专题，改变选项，输入中文多行意见，提交后核对内容与判定。
- 完成错误、重试、正确三个步骤后退出，再打开验证最近记录和通过数。
- 断开网络后继续新题，验证页面、提示与提交不依赖网络。
- 切换系统字体和小屏幕检查代码换行、键盘遮挡和选项触达。

## 源码与检查

- miniprogram/domain.js 维护两端共享的题目、阅读卡和判定。改完后运行 `node src/build.mjs` 重建网页。
- src/lab.js 负责工程课程、反馈和复盘；src/workbench.js 负责类型检查和验收工具；src/simulation.js 负责故障演练。
- `node tests/mini.cjs` 运行小程序逻辑验证。安装 playwright-core 和配套 Chromium 后可运行 `node tests/lab.cjs`、`node tests/demo.cjs`，分别覆盖工程实战和原有学习流程。
- vendor/typescript 来自 [TypeScript 5.9.3](https://www.npmjs.com/package/typescript/v/5.9.3)。保留 LICENSE.txt 与 ThirdPartyNoticeText.txt。stdlib.js 由 ES5 和装饰器声明库合并并包装，zh.js 包装了简体中文诊断消息。

## 延伸阅读

- [TypeScript 类型收窄](https://www.typescriptlang.org/docs/handbook/2/narrowing) 与 [泛型](https://www.typescriptlang.org/docs/handbook/2/generics.html)
- [Python 默认参数](https://docs.python.org/3/tutorial/controlflow.html#default-argument-values) 与 [FastAPI 异步执行](https://fastapi.tiangolo.com/async/)
- [React useEffect](https://react.dev/reference/react/useEffect)、[Vue 3 响应式基础](https://vuejs.org/guide/essentials/reactivity-fundamentals.html)、[Next.js 服务端与客户端组件](https://nextjs.org/docs/app/getting-started/server-and-client-components)
- [微信小程序 Page 参考](https://developers.weixin.qq.com/miniprogram/dev/reference/api/Page.html)
