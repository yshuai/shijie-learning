# 拾阶移动端

Android 与 iOS 共用 Flutter 学习页、课程目录、离线存档、真值表和论证自评。原有工程实战、TypeScript、数独等练习通过本地 WebView 打开。两套记录分开保存。手机和电脑间用系统课程的 JSON 手动迁移进度。

首页「按教材选课」可以选学期抽测或打开一个学科的分册。提交或跳过会保存摸底并设置目标。在「我的路线与今日任务」查看先修关系和排课依据，打开「未来 7 天安排」可以逐日预览。默认每天 5 题，任务页末尾或「我的」里可调整。答案、错因和日期都保存在本机。

## 1.15.0 · Anki 双向复习与每日路线

[打开配对页](https://yshuai.github.io/shijie-learning/#academy/anki) · [拾阶 Anki 插件](https://github.com/yshuai/shijie-learning/releases/download/v1.15.0/shijie.ankiaddon) · [安卓安装包](https://github.com/yshuai/shijie-learning/releases/download/v1.15.0/shijie-1.15.0-android.apk) · [Mac 家庭主机](https://github.com/yshuai/shijie-learning/releases/download/v1.15.0/shijie-1.15.0-family-mac.zip)

1. 在桌面 Anki 从文件安装插件并重启。在「工具」菜单复制私人配对码。电脑浏览器用网页码，安卓拾阶用安卓码，位置在「我的路线与今日任务 → Anki」。安卓连接还需要本版 Mac 家庭主机，电脑与手机需同网。每位学习者单独配对。
2. 课程反馈里点「5 道变式 · Anki」。AI 新题逐张检查，全部确认后自动排队。规则题、题库卡和数独可以点发送。支持离线待发和重复发送去重。未配对仍可导出 .apkg。
3. 在桌面 Anki 练习后，拾阶自动读取该用户的拾阶卡片复习摘要，展示到期量，按近期回想和实际作答调整每日安排。若用 AnkiDroid，先将手机记录同步至桌面 Anki。
4. 反复回想失败先查前置。跨日记得多张卡后，仍由拾阶独立新题验证。Anki 自评不直接计入成绩。数独回想困难时优先换同技巧盘面。

详见[学习理论、判定规则、使用示例与数据边界](https://github.com/yshuai/shijie-learning/blob/v1.15.0/docs/LEARNING-LOOP.md)。同步本身无需云端或付费 AI。微信开发包暂不含同步。已用临时 Anki 集合验证读写，桌面插件菜单和手机实机仍需实际设备验证。

## 1.14.0 · 数独与 Anki 变式复习

[练数独](https://yshuai.github.io/shijie-learning/#sudoku) · [打开系统课程](https://yshuai.github.io/shijie-learning/#academy) · [安卓安装包](https://github.com/yshuai/shijie-learning/releases/download/v1.15.0/shijie-1.15.0-android.apk)

- 数独回到首页。练习有计时，网页首页显示最近最多五次无提示答对的平均用时。整盘研习室、溪湾镇和原有存档保留。
- 在数独反馈、系统课程答题结果或作答历史中点「5 道变式 · Anki」。可以先回想、再展开核对，也能换一组。数独按行列宫重排并重新检查唯一落点。支持规则生成的课程会复算，其他知识点从同一小节选题并优先避开上一组。
- 课程卡可以展开「用 AI 新编 5 题」。如浏览器已有可用的本地模型，可以直接调用。也可以复制出题要求给常用 AI，把返回的 JSON 粘回来。系统检查数量、字段和重复，逐张确认内容后才能保存 AI 草稿。模型可能出错，请特别检查计算、条件和事实。
- 保存 .apkg 后用 Anki 或 AnkiDroid 打开并确认导入，进入「拾阶 · 变式回忆」。之后由 Anki 排程。无需账户或插件即可打包。导出不包含个人答案、成绩或笔记。单独导出不会同步复习记录，双向同步请按上面的说明配对。微信开发包暂不支持导出。

试用卡包：[数独 5 张](https://github.com/yshuai/shijie-learning/releases/download/v1.14.0/sudoku.apkg) · [AI 编写的逻辑题 5 张](https://github.com/yshuai/shijie-learning/releases/download/v1.14.0/logic-ai.apkg)

## 积木岛

首页和复习页打开「积木岛」，或从作答反馈页点「同类变式加练」。离线 WebView 使用构建时生成的 island.html。只接收最近 200 条匿名判定和相关题组，工坊与 Flutter 主课程分开计分和存储。工坊三份本机档案、作品不随课程导出。见[积木岛玩法与校验](../docs/ISLAND.md)。

## 分层练习与换题复测

点开知识点即可从 12 道题中选择。基础、迁移和挑战各 4 道，挑战选做。答错后可立即订正，点「同层加练」会尽量留下最匹配的新题。到期后进「复习」，优先换同一做法和题型的另一道题。不同做法分别复测，同类旧题轮换只能恢复复习进度。

在「复习 → 近 7 天学习报告 → 错题对照」展开两次作答。两题的条件、当时提交的答案和解法都能回看。详见[通过、巩固与新题验证](../CURRICULUM.md)。

Android 发行版 1.0.0 至 1.2.0 可直接覆盖安装 1.3.0。旧题和记录保留，新版会按历史作答重算。以前只重做原题的巩固进度可能下降。请先导出档案，交换新题记录前将其他设备也更新到同一版本。

## 调试

在仓库根目录运行。需要 Node.js 20 或更新版本、Flutter 3.50.x、JDK 17 或 21 和 Android SDK。测试环境使用 Flutter 3.50.3、JDK 21、Android SDK 36。

```sh
npm ci
npm run build
cd mobile
flutter pub get
flutter analyze
flutter test
flutter run
```

课程源文件位于 `curriculum/`。每次修改后先运行构建脚本生成 `assets/course.json` 和 `assets/legacy/`。常规构建不必重新绘制插画。需要调整图标时，在仓库根目录运行 `node src/render-art.cjs`，这一步需要已安装的 Playwright Chromium。

`lib/planner.dart` 根据本地记录重建学习路线。`test/planner_test.dart` 逐项比较网页、小程序与 Dart 的路线、排课原因、题号、等待状态和七天安排。`test/route_ui_test.dart` 覆盖摸底续答、跨日复测、切换目标、窄屏与大字号。更新规则和共用样例的步骤见[课程指南](../CURRICULUM.md)。

## Android 发行

包名为 `app.shijie.study`，版本与构建号见 pubspec.yaml。开发者自行分发应使用自己的包名和签名。将环境变量 `SJ_SIGN_DIR` 设为本机私密目录的绝对路径，内含 `store.p12` 和 `password` 两个文件。前者是 PKCS12 密钥库，别名为 shijie，后者是密码文本。文件应置于 Git 工作树外，保管好备份。密钥一致且版本号递增才能正常覆盖安装原应用。

```sh
flutter build apk --release
```

输出位于 `build/app/outputs/flutter-apk/app-release.apk`。若需分架构包可加 `--split-per-abi`。调试版与发行版的签名不同。自己装过调试版时先备份档案，避免覆盖安装失败或卸载丢数据。

## iOS

工程位于 `ios/Runner.xcworkspace`。实际编译需在有完整 Xcode 的 macOS 上运行，真机分发还要配置自己的开发者团队、签名和应用标识。当前发行不提供签名 IPA。

## 溪湾镇双人经营

可同机轮流操作，或手动私发接力码在两台手机异步经营。首次由空镇接收。支持引水工程、编程快递、电网和自动化工厂。四年级通过规划练面积、周长与分装，小升初通过调度练分数、比例与反推。两人共享库存，各自安排间隔复习。小镇只保存在本机，课程导出不包含小镇。[家庭玩法](https://github.com/yshuai/shijie-learning/blob/v1.14.0/docs/TOWN.md)

安卓 1.13.0 使用 INTERNET 权限和[家庭主机](../family/README.md)自动同步。普通单机学习仍可离线。

自由建造 → 立体工地支持多层触控。电视双手柄从家庭主机的私人快捷方式进入。见[双人操作与休息规则](../docs/TOWN.md)。

## 工程信箱

在「溪湾镇 → 工程信箱」互发设计图。搭建者接单后逐格搭建，吻合时自动通过，主动交验后可看修正图和针对性练习。家庭主机和两部安卓手机都要升级。个人信箱的草稿留在设备，主机保存已发出的图纸、任务进度、交验结果和复习记录。电视同屏从开始菜单进入。主机和离线网页包的 windmill.pdf 对应「试试例图 → 三视图」。[完整操作指南](https://github.com/yshuai/shijie-learning/blob/v1.14.0/docs/TOWN.md)

## 照片变图纸

进入「溪湾镇 → 自由建造 → 立体工地」，可用纸上设计或积木照片生成任务。照片只在设备上分析。家庭镇请将两部安卓手机和主机一起升级至 1.13.0。主机和网页压缩包附带可打印的 blueprint.pdf。
