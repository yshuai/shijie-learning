## 拾阶 1.1.0 · 按教材学习，每天知道先做哪道题

**[下载 Android 通用安装包](https://github.com/yshuai/shijie-learning/releases/download/v1.1.0/shijie-1.1.0-android.apk)**　·　[按教材选课](https://yshuai.github.io/shijie-learning/#academy/school)　·　[我的路线与今日任务](https://yshuai.github.io/shijie-learning/#academy/plan)　·　[未来七天](https://yshuai.github.io/shijie-learning/#academy/outlook)

### 从哪里开始

1. 选择年级和学期。可以做[七上全科抽测](https://yshuai.github.io/shijie-learning/#academy/scan/junior.1)，也可以直接选一门课，试试[高二下数学的四道章节摸底](https://yshuai.github.io/shijie-learning/#academy/scan/senior.math.4)。提交或跳过会保存并设置目标。全科与分册共用相同题目的答案。
2. 在任务页看推荐依据。比如复习[导数与切线](https://yshuai.github.io/shijie-learning/#academy/route/senior.math.derivative)时，如果函数定义域出错，会进一步回看初中的函数、分式和根式。没有练过的前置知识先用一道题确认。
3. 按任务顺序练习。默认每天 5 道不同题，可调整为 3、5、10、15 或 20 道。当天出错或看过提示，立即改对算订正，次日再独立作答。七天预览按每天顺利完成估算，实际任务会随答题结果重排。

### 这次增加了什么

- 初中、高中各十科，按 12 个学期、110 个学科与学期组合和 432 个章节或专题编排。中学部分新增 351 个知识点、702 道正式题和 432 道独立摸底，现有 551 个知识点、1,102 道正式题和 808 条前置关系。高中选修和复习顺序供参考，内容为精选练习。
- 加上逻辑与哲学，四个方向共 623 个知识点、1,246 道正式题，另有 44 道入门摸底。保留短论、真值表和近七天报告。安卓和网页仍可离线练习 TypeScript、AI 验收、工程案例和数独。
- 补充常见单位的等价写法，区分 Mb 与 MB。三端按本机日历排课，无需注册、联网或模型密钥。建议补练的内容取决于已有记录，不能用一次抽测断定掌握程度。

### 升级与下载

**1.0.0 安卓发行版可直接覆盖安装，无需卸载。** 原有答题、摸底、笔记和收藏保留。题库增大后，进度百分比和单元达标状态会按新的总数重算。已保存离线网页副本时，请在[下载与离线使用](https://yshuai.github.io/shijie-learning/#academy/install)检查更新。使用本地 ZIP 时，移动文件前先导出档案。

| 文件 | 使用方法 |
| --- | --- |
| [Android APK](https://github.com/yshuai/shijie-learning/releases/download/v1.1.0/shijie-1.1.0-android.apk) | Android 7.0 及以上，支持 arm64-v8a、armeabi-v7a、x86_64。发行包无联网权限 |
| [离线网页 ZIP](https://github.com/yshuai/shijie-learning/releases/download/v1.1.0/shijie-1.1.0-web.zip) | 完整解压后打开 index.html，保留 vendor 文件夹 |
| [微信开发者工具项目 ZIP](https://github.com/yshuai/shijie-learning/releases/download/v1.1.0/shijie-1.1.0-wechat.zip) | 导入含 project.config.json 的目录。尚未提交微信审核 |
| [SHA256SUMS.txt](https://github.com/yshuai/shijie-learning/releases/download/v1.1.0/SHA256SUMS.txt) | 上述三个文件的 SHA-256 校验值 |

Android 包名 `app.shijie.study`，签名证书 SHA-256 为 `01cc0335b835afab7e4b4718b7dda694672134e40ad23b493717f1e06e3f8997`。可用 Android SDK 的 `apksigner verify --print-certs` 核对。

记录保存在本机。跨设备可手动导出、导入 JSON，导入会替换目标端的课程档案。原有专项和工程实战单独存储。请在卸载、清理数据或换设备前备份。

已验证 Android 16 模拟器签名包覆盖安装与断网练习、三种浏览器的教材流程与换日、微信模板与样式编译及小程序模拟测试。18 组共用学习记录对照了三端的推荐与七天预览。本次没有安卓实体设备或微信真机验证，也未分发 iOS 安装包。

[逐章目录](https://github.com/yshuai/shijie-learning/blob/v1.1.0/docs/COURSES.md)　·　[课程说明与参考资料](https://github.com/yshuai/shijie-learning/blob/v1.1.0/CURRICULUM.md)　·　[学习项目源码](https://github.com/yshuai/shijie-learning/tree/v1.1.0)
