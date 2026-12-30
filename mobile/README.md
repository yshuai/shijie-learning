# 拾阶移动端

Android 与 iOS 共用 Flutter 学习页、课程目录、离线存档、真值表和论证自评。原有工程实战、TypeScript、数独等练习通过本地 WebView 打开。两套记录分开保存。手机和电脑间用系统课程的 JSON 手动迁移进度。

首页「按教材选课」可以选学期抽测或打开一个学科的分册。提交或跳过会保存摸底并设置目标。在「我的路线与今日任务」查看先修关系和排课依据，打开「未来 7 天安排」可以逐日预览。默认每天 5 题，任务页末尾或「我的」里可调整。答案、错因和日期都保存在本机。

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

可同机轮流操作，或手动私发接力码在两台手机异步经营。首次由空镇接收。支持引水工程、编程快递、电网和自动化工厂。四年级通过规划练面积、周长与分装，小升初通过调度练分数、比例与反推。两人共享库存，各自安排间隔复习。小镇只保存在本机，课程导出不包含小镇。[家庭玩法](https://github.com/yshuai/shijie-learning/blob/v1.8.0/docs/TOWN.md)

安卓 1.8.0 增加 INTERNET 权限和[家庭主机](../family/README.md)自动同步。普通单机学习仍可离线。

自由建造 → 立体工地支持多层触控。电视双手柄从家庭主机的私人快捷方式进入。见[双人操作与休息规则](../docs/TOWN.md)。
