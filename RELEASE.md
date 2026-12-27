## 拾阶 1.0.0

**[下载 Android 通用安装包](https://github.com/yshuai/shijie-learning/releases/download/v1.0.0/shijie-1.0.0-android.apk)**　·　[在线学习](https://yshuai.github.io/shijie-learning/#academy)　·　[入门摸底](https://yshuai.github.io/shijie-learning/#academy/diagnostic)

首次安装可以先摸底，再从报告中选一道很有把握却答错的题，查看讲解后换一道题独立验证。

- 四个方向包含 272 个知识点、544 道练习和单独的 44 道摸底题。每节都能找到相关知识点。
- 12 组真值表可自行构造反例。12 个哲学短论题配有两种立场、本地结构提示和四项自评。
- 七天报告分开统计首答与重做，标记高把握错误及基础题到迁移题的差距。
- 安卓与网页还可离线使用 TypeScript 编译练习、32 个工程案例、AI 验收台、数独、英语与写作。

## 选择文件

| 文件 | 使用方法 |
| --- | --- |
| `shijie-1.0.0-android.apk` | Android 7.0 及以上。支持 arm64-v8a、armeabi-v7a、x86_64。发行包无联网权限 |
| [离线网页 ZIP](https://github.com/yshuai/shijie-learning/releases/download/v1.0.0/shijie-1.0.0-web.zip) | 完整解压后打开 index.html，保留 vendor 文件夹 |
| [微信开发者工具项目 ZIP](https://github.com/yshuai/shijie-learning/releases/download/v1.0.0/shijie-1.0.0-wechat.zip) | 导入含 project.config.json 的目录，未提交微信审核 |
| [SHA256SUMS.txt](https://github.com/yshuai/shijie-learning/releases/download/v1.0.0/SHA256SUMS.txt) | 上述三个文件的 SHA-256 校验值 |

Android 包名为 `app.shijie.study`，签名证书 SHA-256 为 `01cc0335b835afab7e4b4718b7dda694672134e40ad23b493717f1e06e3f8997`。可在 Android SDK 中用 `apksigner verify --print-certs` 核对。

## 注意事项

进度保存在本机，无自动云同步。系统课程可手动迁移 JSON，导入前建议先备份，操作会替换目标端档案。原有专项与工程实战单独存储。中学内容为精选复习，哲学观点由本人复核。

已在 Android 16 模拟器上检查签名包安装、覆盖更新、离线使用和档案往返，网页经过 Chromium 桌面与窄屏测试。微信端通过模板和样式编译检查及模拟逻辑测试。尚无实体设备验证或 iOS 安装包。

[课程说明与参考资料](https://github.com/yshuai/shijie-learning/blob/v1.0.0/CURRICULUM.md)　·　[学习项目源码](https://github.com/yshuai/shijie-learning/tree/v1.0.0)
