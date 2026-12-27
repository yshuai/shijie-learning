# 拾阶 · 离线学习与复盘

**[下载 Android 安装包](https://github.com/yshuai/shijie-learning/releases/download/v1.0.0/shijie-1.0.0-android.apk)**　·　**[在浏览器里做入门摸底](https://yshuai.github.io/shijie-learning/#academy/diagnostic)**　·　[保存网页离线副本](https://yshuai.github.io/shijie-learning/#academy/install)　·　[全部发行文件与校验值](https://github.com/yshuai/shijie-learning/releases/latest)

拾阶帮你找到下一道值得练的题。每个知识点先学一个例子，再独立做基础题和迁移题。做错时，先看这次答案可能源于哪一步，再换个情境验证。同一天立即改对算订正，隔天再测才有机会通过。

<p align="center">
  <img src="docs/images/home.png" width="31%" alt="今日计划、学习方向和入门摸底">
  <img src="docs/images/feedback.png" width="31%" alt="面积比的针对性错因反馈与订正">
  <img src="docs/images/weekly.png" width="31%" alt="近七天的独立首答与迁移题报告">
</p>

*Android 模拟器截图。示例档案仅用于演示，首次安装从零开始。*

## 从哪里开始

[按目录直达任意知识点](docs/COURSES.md)　·　[搜索课程](https://yshuai.github.io/shijie-learning/#academy/search)

| 我想练什么 | 现在可以做的练习 |
| --- | --- |
| 逻辑学 | [从命题到因果](https://yshuai.github.io/shijie-learning/#academy/track/logic)，再到[真值表实验室](https://yshuai.github.io/shijie-learning/#academy/proofs)为 12 组推理构造反例或检验有效性 |
| 哲学 | [从先秦到当代](https://yshuai.github.io/shijie-learning/#academy/track/philosophy)，用[哲学短论](https://yshuai.github.io/shijie-learning/#academy/essays)比较两种立场，写下自己的理由和适用条件 |
| 学校知识 | [初中十科](https://yshuai.github.io/shijie-learning/#academy/track/junior)与[高中十科](https://yshuai.github.io/shijie-learning/#academy/track/senior)，各有十道摸底题，允许跳过和续答 |
| 工程能力 | [工程实战](https://yshuai.github.io/shijie-learning/#lab)有 32 个案例，覆盖架构、设计、代码审核、AI 验收、Python、前端和微信小程序。另有[本地 TypeScript 编译练习](https://yshuai.github.io/shijie-learning/#compiler)、[故障演练](https://yshuai.github.io/shijie-learning/#sandbox)和 [AI 验收台](https://yshuai.github.io/shijie-learning/#bench) |
| 迁移到别的领域 | [学习首页](https://yshuai.github.io/shijie-learning/)保留了数独、英语、写作和自建问答。另有[数独逐手复盘](https://yshuai.github.io/shijie-learning/review.html) |

四个系统课程方向共有 **44 个单元、272 个知识点、544 道练习**。另有 44 道摸底、12 组真值表、12 个短论题和 154 组延伸问题。中学部分按学段精选，未收录课本全文。详见[课程地图、判定规则与参考资料](CURRICULUM.md)。

第一次建议选一个方向做完摸底。先复习「有把握却答错」的知识点，再做同节的另一道题。比如[相似图形与面积比](https://yshuai.github.io/shijie-learning/#academy/lesson/junior.math.similar)，先判断照片长宽放大对面积的影响，再从面积反推边长。打开[近 7 天学习报告](https://yshuai.github.io/shijie-learning/#academy/week)就能看到基础题会做、换情境却出错的地方。

## 在哪用

| 平台 | 安装和使用 |
| --- | --- |
| Android 7.0 及以上 | [通用签名 APK](https://github.com/yshuai/shijie-learning/releases/download/v1.0.0/shijie-1.0.0-android.apk) 支持 arm64-v8a、armeabi-v7a 和 x86_64。请核对来源与发行校验值。发行包未申请联网权限 |
| 电脑、手机浏览器 | [在线打开](https://yshuai.github.io/shijie-learning/#academy)或下载[离线网页包](https://github.com/yshuai/shijie-learning/releases/download/v1.0.0/shijie-1.0.0-web.zip)，完整解压，打开 `index.html`。请保留 `vendor` 目录，供 TypeScript 练习使用 |
| 微信小程序 | [下载开发者工具项目](https://github.com/yshuai/shijie-learning/releases/download/v1.0.0/shijie-1.0.0-wechat.zip)，解压后导入含 `project.config.json` 的目录。包含系统课程与 32 个工程案例。尚未提交微信审核 |
| iPhone / iPad | 可直接用网页版。仓库提供 [Flutter iOS 工程](mobile/README.md)，尚未验证设备构建，当前无 IPA |

手机的系统课程使用 Flutter。工程实战和原有专项通过随包的本地网页打开。无需注册或配置 API 密钥。中文短论由本地模型提示可能缺少的论证成分，四项标准由学习者自评。不同哲学立场都可以展开论证。

<img src="docs/images/download-qr.png" width="154" alt="扫描二维码，用手机打开 GitHub 下载页">

*手机扫码可打开 GitHub 下载页。安卓用户选择以 .apk 结尾的安装包。*

### 网页离线与主屏幕

1. 在系统浏览器中打开[下载与离线使用](https://yshuai.github.io/shijie-learning/#academy/install)，点击「保存离线课程」。看到「已保存，可以离线学习」后即可断网验证。保存的约 10 MB 文件包含题库、TypeScript 检查器和数独研习室。外部资料仍需联网。
2. 在支持的浏览器菜单选择安装应用，或把网址加入书签。iPhone 可用 Safari 的共享菜单[添加到主屏幕](https://support.apple.com/zh-cn/guide/iphone/iphea86e5236/ios)。首次从图标启动请联网确认副本状态，独立应用可能使用单独的存储。
3. 可在同页检查更新、补齐缺失文件或移除副本。此处移除只清理本项目缓存，保留学习记录。浏览器清理站点数据可能同时删除副本与进度。

在线站点使用[网页应用清单](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable)与 [Service Worker](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers)。仅在主动保存后注册离线服务。缓存限本项目列出的静态资源。双击本地文件可直接使用原有离线包。

## 进度与隐私

- 手机用「我的 → 本机档案」，网页用「系统课程 → 档案与计划」，微信小程序用「学习档案」。可手动迁移同一格式的 JSON，微信端使用复制和粘贴。
- **导入会替换目标端的系统课程档案，没有自动合并或云同步。** 文件包含答案、笔记和短论原文。请妥善保管，清理浏览器、卸载或换设备前先导出。
- 系统课程和工程实战、原有专项分开记录。后两者沿用原工具的导出方式。独立的数独研习室是演示盘。在线网址与本机文件使用各自的浏览器存储。

## 本地开发

已生成的网页版可直接打开。改题后在仓库根目录重新生成三端课程。构建只需要 Node.js 20 或更新版本，浏览器测试另需 Playwright Chromium。

```sh
git clone https://github.com/yshuai/shijie-learning.git
cd shijie-learning
npm ci
npx playwright-core install chromium
npm run test:all
```

`npm run build` 从 `curriculum/` 和 `src/` 生成 `index.html`、`miniprogram/catalog.js` 与 Flutter 资产。`npm test` 验证课程、进度、短论语料和小程序逻辑。`npm run test:web` 测试课程与原有练习在不同屏幕上的使用流程。

网页离线测试会在本机启动一个临时服务，覆盖保存失败、断网刷新、更新失败后保留旧版、修复缺失缓存和移除。默认使用 Chromium。安装其他浏览器后可执行 `SHIJIE_ENGINES=chromium,webkit,firefox npm run test:offline`。修改 `src/offline-worker.js` 后重新构建，资源变更会同步刷新 `study-worker.js` 的缓存版本。

```sh
cd mobile
flutter pub get
flutter analyze
flutter test
flutter run
```

Android 签名和 iOS 配置见[移动端说明](mobile/README.md)。编译发行版后，在根目录执行 `bash scripts/package.sh` 校验并打包。

## 设计文档和材料

- [课程与判定](CURRICULUM.md)　[专项使用指南](DEMO.md)　[工程实战指南](ENGINEERING.md)
- [数独研究与数据出处](SUDOKU.md)　[早期产品规划](learning-plan.md)　[课程工作表](lesson-design.md)
- 内置 TypeScript 5.9.3，附[许可证](vendor/typescript/LICENSE.txt)和[第三方声明](vendor/typescript/ThirdPartyNoticeText.txt)。移动端依赖许可可到「我的 → 第三方许可」查看。
- 仓库中的 [2026 年 9 月数独统计 CSV](sudoku-royale-2026-09.csv) 来自 [Sudoku Royale](https://www.sudoku-royale.com/resources/sudoku-technique-study)，保留[原始数据](https://www.sudoku-royale.com/data/sudoku-technique-study-2026-09.csv)和 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 署名说明。
