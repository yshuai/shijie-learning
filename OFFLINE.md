# 拾阶离线版

完整解压，双击同目录的 `index.html`。保留 `review.html` 与 `vendor` 文件夹。无需安装 Node.js、配置账号或下载模型。

- 「系统课程 → 积木岛」可离线使用本地变式、双题判断、镜像和旋转图纸。工坊三份档案保存在当前浏览器，独立于主课程的导出与清空。若浏览器阻止本地文件存储，请用在线版保存离线副本。
- 在「系统课程 → 按教材选课」选择学期。可以做每科一题的全科抽测，也可以选一科逐章摸底。提交或跳过会自动更新目标，进度保存在当前浏览器。
- 「我的路线与今日任务」列出先确认什么、哪里需要补练和今天做哪道题。「未来 7 天安排」按顺利完成来估算，预览不会更改作答记录。
- 逻辑学、哲学及初高中整学段的快速诊断仍在「系统课程 → 入门摸底」。
- 每个知识点有 12 道题，基础、迁移、挑战各 4 道。基础和迁移各独立答对一题即可通过，挑战选做。
- 答错时先订正。标为「留待复测」的题建议等到期再打开。次日到「系统课程 → 复习」独立试试。优先换一道解题步骤和题型相同、答案不同的新题。
- 「近 7 天学习报告」可以展开原题和新题对照。只改对原题、换做法的同层练习和旧题轮换都不会记成错后同类新题通过。
- 想写 TypeScript 或练项目验收，打开「工程实战」。数独、英语、写作和自建练习保留在「练习库」。
- 更换浏览器、移动本文件或清除存储之前，请在「系统课程 → 档案与计划」导出你的备份。导入会整体替换本机课程记录。工程实战与原有专项单独保存在浏览器，使用顶部设置导出。

[完整说明](https://github.com/yshuai/shijie-learning)　·　[参考资料与评估规则](https://github.com/yshuai/shijie-learning/blob/main/CURRICULUM.md)　·　[安卓应用](https://github.com/yshuai/shijie-learning/releases/latest)

内含 TypeScript 5.9.3，详见 [LICENSE](vendor/typescript/LICENSE.txt) 与[第三方声明](vendor/typescript/ThirdPartyNoticeText.txt)。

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

## 溪湾镇双人经营

可同机轮流操作，或手动私发接力码在两台手机异步经营。首次由空镇接收。支持引水工程、编程快递、电网和自动化工厂。四年级通过规划练面积、周长与分装，小升初通过调度练分数、比例与反推。两人共享库存，各自安排间隔复习。小镇只保存在本机，课程导出不包含小镇。[家庭玩法](https://github.com/yshuai/shijie-learning/blob/v1.14.0/docs/TOWN.md)

网页可离线自由建造。家庭自动同步请使用安卓端与 Mac 主机。

双人同屏支持标准手柄或键盘，使用本机存档。每轮 15 分钟休息 5 分钟，小镇每日限 40 分钟。家庭镇请使用 Mac 主机的私人电视入口。

## 工程信箱

在「溪湾镇 → 工程信箱」互发设计图。搭建者接单后逐格搭建，吻合时自动通过，主动交验后可看修正图和针对性练习。家庭主机和两部安卓手机都要升级。个人信箱的草稿留在设备，主机保存已发出的图纸、任务进度、交验结果和复习记录。电视同屏从开始菜单进入。主机和离线网页包的 windmill.pdf 对应「试试例图 → 三视图」。[完整操作指南](https://github.com/yshuai/shijie-learning/blob/v1.14.0/docs/TOWN.md)

## 照片变图纸

进入「溪湾镇 → 自由建造 → 立体工地」，可用纸上设计或积木照片生成任务。照片只在设备上分析。家庭镇请将两部安卓手机和主机一起升级至 1.13.0。主机和网页压缩包附带可打印的 blueprint.pdf。
