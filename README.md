# 拾阶 · 离线学习与复盘

**[下载 Android 安装包](https://github.com/yshuai/shijie-learning/releases/download/v1.15.0/shijie-1.15.0-android.apk)**　·　**[在线按教材选课](https://yshuai.github.io/shijie-learning/#academy/school)**　·　[保存网页离线副本](https://yshuai.github.io/shijie-learning/#academy/install)　·　[全部发行文件与校验值](https://github.com/yshuai/shijie-learning/releases/latest)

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

## 1.13.0 · 高峰改造实验

安卓或网页进入「溪湾镇 → 管网台」。新镇建议选示范小镇。两部手机和家庭主机请一起升级，微信开发包暂不提供管网编辑器。

1. 选「高峰 ×2」，每户的车数、用电和用水需求从 1 变成 2。首次切换记录原图，也可以点「记录改造前」。两人共享需求和基准，切换需求时两张图都按相同条件重新计算。「更新基准」会替换原图。
2. 一人选「测量」点线路，预测扩建能帮到哪些住户，再展开单格试算。另一人选择「扩建」点线路，或铺一条分流支线。每层有六个扩建名额，重复点可回收。扩建管容量，加固防灾。
3. 观察每户的改造前后读数。道路每步 1 分钟，每段超过 4 辆后每超一辆多等 2 分钟。普通电线上限 4 kW，水泵优先取 1 kW，再按 G1、G4、G7 分配。每段普通水管损失 2 加该段流量的千帕数，经过住户节点损失 1 kPa。出塔 100 kPa，入户至少 40 kPa。扩建使道路、电线容量翻倍，水管压降减半向上取整。
4. 每户按当时负担选路，随后按总负担结算。道路准时、水压达标的户数决定设施可用比例，足额供电每户得 1 镇币。高峰每项达标再加 1 镇币。模型用于学习，简化了实际交通、电路和水力计算。

家庭实验建议：沿电网第二行铺 B2 到 F2，比较 G7 的供电量。再试试只扩一格电线，为什么两种方法的效果不同？

## 1.12.0 · 小镇管网台

安卓或网页打开「溪湾镇 → 打开管网台」。首次选择空地自建或示范小镇，之后可以逐格拆改。旧镇在开启前沿用原有结算。家庭镇请先备份，更新 Mac 主机和两台安卓手机。微信开发包没有管网编辑器。

1. 一号修路，从 A4 工厂经 D4 货桥前往 G1、G4、G7。二号从 A1 给住户和 A7 水塔接电，再铺水管。三层线路独立，点格子施工，只认上下左右。两台手机可在不同格同时施工，同格冲突保留先到的操作。
2. 试着拆掉示范电网的 A2。为什么水管没破，三家却都停水？先从 A1 绕到 B1、B2、B3 再回到 A3，观察水泵和水流。修回 A2 后再拆 B2，看结果有何不同。
3. 模拟洪水、雷击或冻裂。点故障标签切换图层，选抢修再点红标。每层可加固三格。管网台会逐格模拟断线，计算损失的到户服务数。每第三单结算后，有可受损的在用线路时触发一次灾害。
4. 每通电一户增加 1 镇币。道路和供水分别按通达户数占三户的比例计算可用容量，向上取整，再以实际订单货量和场地面积为限。没有自建货桥或水塔时使用容量 1 的临时设施。

动画沿当前最短通路演示，发货时结算。模型简化了水压、交通拥堵和电力负载，线路铺设与抢修免费。

## 1.11.0 · 小镇公共工程

在「溪湾镇 → 工程信箱 → 画图出任务」选货桥或水塔例图，自由修改后交给搭档。通过后打开验收单，选择用途和材料，再点一次确认。正在跑订单时，先结单回地图。地图会显示作品和累计服务量。

- 货桥取连续等高矩形，长边至少 3 格。车道数 ×（长边格数 − 1）是基础运量。水塔取至少 2 格、至少 2 层的等高矩形，平台面积 × 高度是基础供水量。两者都自动选容量最大的矩形。
- 免费回收木按基础值运行。木料、石材分别乘 1.5、2，向上取整，耗材为整座建筑积木数除以 4 向上取整。替换不退料，每个固定地块只保留一座在役建筑。
- 发货时分别按实际装车份数、场地面积和设施容量取较小值，每 3 份或格增加 1 镇币或鲜果，不足 3 向上取整。试试同样 6 块木头，比较单排 6 格和双排 3 格的运量，再看订单是否用得完。
- 安卓和网页可投用，微信开发包只共享结算规则。采用简化经营模型，不模拟真实承重、水压或逐车寻路。家庭同步请先备份并一起升级两部手机和主机。

## 1.10.0 · 工程信箱

[在线开镇](https://yshuai.github.io/shijie-learning/#academy/town) · [第一轮怎么搭](docs/TOWN.md) · [打印风车塔委托单](docs/windmill.pdf)

一人设计，一人按图还原。打开「工程信箱 → 画图出任务」，先用例图试一次。支持标高、转向、分层、三视图和算料五种读图方式。搭对自动通过，主动交验后可逐格定位差异，转动两座模型核对。两人有各自的换图练习和复习日期。

![工程验收单和差异格](docs/images/office-report.png)

安卓和网页还能保存 A4 工单，离开屏幕搭积木或填图，拍下作品核对后再交验。家庭同步请同时更新两部安卓手机和 Mac 主机。微信开发包支持二维工程与手动接力。

## 把纸上设计和积木变成双人任务

[打印 A4 图纸](docs/blueprint.pdf) · [保存城堡示例](docs/images/photo-castle.png) · [拍摄和分工指南](docs/TOWN.md)

在安卓或网页打开「溪湾镇 → 自由建造 → 立体工地 → 照片变图纸」。选照片，核对高度和分工，再选空地开工。照片留在本机，家庭镇同步格子高度和分工。两部安卓手机和 Mac 主机请一起升级。

![照片导入和成品预览](docs/images/photo-import.png)

## 电视双人、立体积木与休息保护

[进入小镇](https://yshuai.github.io/shijie-learning/#academy/town) · [手柄、图纸和几何玩法](docs/TOWN.md) · [家庭同步设置](family/README.md)

四个 9×9 街区，每格可叠六层。两人用手柄、键盘或安卓触控协作，能改图纸、分工、旋转观察和核对体积。小镇每轮 15 分钟休息 5 分钟，每日 40 分钟。

![电视双人建造](docs/images/town-duo.png)

## 建造与家庭自动同步

[安卓与家庭主机配对说明](family/README.md) · [Mac 主机包](https://github.com/yshuai/shijie-learning/releases/download/v1.15.0/shijie-1.15.0-family-mac.zip)

两个孩子在 9×9 地图上修路、造屋、种树。安卓连同一家庭局域网，每人首次配对一次。Mac 登录并唤醒时自动同步，双方不必同时在线。家庭镇单独保存，不会覆盖原本机镇。网页提供单机建造，微信开发者项目保留手动接力。

![自由建造示例](docs/images/town-yard.png)

## 本机镇与接力玩法

[一起开镇](https://yshuai.github.io/shijie-learning/#academy/town) · [家庭玩法、学习设计与验收](docs/TOWN.md)

规划师按三班用电安排发电，调度员用剩余电量编排回收工序。满电可生产两批，补充木料或石材。两个新项目独立安排回访。请两台设备都升级到 1.13.0 再传码。

两人先定共同目标，可用接力码在两台手机上轮流经营。首次用空镇接收，发出后等搭档回传。接力码含小镇进度，只私发给搭档。四年级规划师摆出果园，小升初调度员接手这一批鲜果，选合同，分配库存和收入。引水工程练科学读图，编程快递练英语和方向指令，两项与六项数学能力分别安排间隔回访。小镇独立保存在本机，系统课程备份不包含小镇。

![溪湾镇选址与议事厅](docs/images/town.png)

## 1.3.0 · 积木岛和本地变式

[按错题换题](https://yshuai.github.io/shijie-learning/#academy/island)　·　[四年级林间工坊](https://yshuai.github.io/shijie-learning/#academy/island/four)　·　[小升初山谷驿站](https://yshuai.github.io/shijie-learning/#academy/island/bridge)　·　[玩法与验收规则](docs/ISLAND.md)

<p align="center">
  <img src="docs/images/forge.png" width="31%" alt="重新填入上次的答案后，查看新条件和解法">
  <img src="docs/images/island.png" width="31%" alt="四年级的积木小岛和自己的俯视图">
  <img src="docs/images/rotate.png" width="31%" alt="把图纸顺时针转九十度，点格子搭出对应层数">
</p>

*网页版示例档案。首次使用每座岛有 6 块积木，答错不扣。*

- **做完四道还想练**，在答题页点「同类变式加练」。工坊按最近 200 次课程作答匹配反复出错的步骤。提前加练不增加跨日验证次数。
- **本地出题**，124 组规则包括儿童专属练习，能匹配系统课程 73 个知识点的 368 个题目入口。其余 7,108 个入口按相同知识点、难度和解题方法重组原题，标为「原题重组」。组合用尽后轮换有标记。
- **自动验收**，生成题先复算，英语题另核词表。点「运行本机出题自检」可测试故意改错的题干、答案与解析。模板措辞和教学难度仍需人工复核。
- **一起搭建**，四年级试镜像，小升初试旋转，家人可以互画图纸。三个工坊档案各自保存在本机，不包含在系统课程导出中。

## 系统课程

**这次改对了，换一道还会吗？** 在[数轴、相反数与绝对值](https://yshuai.github.io/shijie-learning/#academy/lesson/junior.math.absolute)里，每层有 4 道变式。今天做错并订正，明天从[复习](https://yshuai.github.io/shijie-learning/#academy/review)进入，优先拿到同一种做法、答案不同的新题。提交前不展示原解法。

<p align="center">
  <img src="docs/images/tiers.png" width="31%" alt="基础、迁移、挑战各有四题。第二道基础题留待复测">
  <img src="docs/images/retake.png" width="31%" alt="隔日新题误填上次的结果，反馈建议按改变后的条件再做">
  <img src="docs/images/compare.png" width="31%" alt="学习报告中依次回看原题、复测题及当时的答案和解法">
</p>

- **1.2.0 新增 6,230 道练习。** 系统课程的 623 个知识点各有 12 道题。基础练规则，迁移换情境，挑战练综合推理，可选做。
- **保留复测机会。** 订正原题、提前加练和用提示答对都不会增加复习间隔。同一层的两种做法都出错，会分别安排复测。同类新题已用完时，换做法的练习和旧题轮换单独标明。
- **看证据。** [近 7 天学习报告](https://yshuai.github.io/shijie-learning/#academy/week)能展开最近 5 组错题对照。如果换了条件仍填上次的正确答案，会提醒你核对变化处。系统无法仅凭一次作答确定你是否记住了答案。

## 从摸底到今日任务

拾阶把摸底结果和做题记录排成每天的学习任务。比如你想复习导数，可以先看[导数与切线的前置路线](https://yshuai.github.io/shijie-learning/#academy/route/senior.math.derivative)。没有练过一次函数时，先用一道题确认。已经有独立答对的记录，就能直接往后学。所有排课和判题都在本机运行。

<p align="center">
  <img src="docs/images/school.png" width="31%" alt="初一至高三的十二个学期">
  <img src="docs/images/route.png" width="31%" alt="从导数和定义域回查八年级函数、分式和根式">
  <img src="docs/images/plan.png" width="31%" alt="高二数学的今日任务和推荐理由">
</p>

*Android 模拟器截图。示例档案仅用于演示，首次安装从零开始。*

## 第一次使用

1. 进入[按教材选课](https://yshuai.github.io/shijie-learning/#academy/school)，选择学期。不确定从哪一科开始，可以做[七上全科抽测](https://yshuai.github.io/shijie-learning/#academy/scan/junior.1)。已经知道要补什么，可以直接打开[八下数学](https://yshuai.github.io/shijie-learning/#academy/term/junior.math.4)或[高二下数学](https://yshuai.github.io/shijie-learning/#academy/term/senior.math.4)，逐章摸底或按章排课。
2. 提交或跳过会保存进度并设置本轮目标。进入[我的路线与今日任务](https://yshuai.github.io/shijie-learning/#academy/plan)，看第一道题的推荐理由。没做过的前置知识先确认，有错答或用提示的记录才优先补练。基础和迁移两层各独立答对一题，知识点就能通过。
3. 默认每天 5 道不同题。可在[档案与计划](https://yshuai.github.io/shijie-learning/#academy/settings)设置 3、5、10、15 或 20 题。[未来 7 天安排](https://yshuai.github.io/shijie-learning/#academy/outlook)按顺利完成来预排，真实任务会随每次作答和本地日期更新。

**从旧版升级**　先导出档案。Android 1.0.0 至 1.9.0 发行版可直接覆盖安装。旧题编号、答题记录、收藏、笔记和摸底结果保留。新版按作答重算进度，以前靠重复原题取得的巩固次数可能下降。[离线网页](https://yshuai.github.io/shijie-learning/#academy/install)请检查更新并按提示刷新。所有设备都升级后再交换含新题的档案。

## 课程与练习

[按目录直达任意知识点](docs/COURSES.md)　·　[搜索课程](https://yshuai.github.io/shijie-learning/#academy/search)

| 我想练什么 | 现在可以做的练习 |
| --- | --- |
| 逻辑学 | [从命题到因果](https://yshuai.github.io/shijie-learning/#academy/track/logic)，再到[真值表实验室](https://yshuai.github.io/shijie-learning/#academy/proofs)为 12 组推理构造反例或检验有效性 |
| 哲学 | [从先秦到当代](https://yshuai.github.io/shijie-learning/#academy/track/philosophy)，用[哲学短论](https://yshuai.github.io/shijie-learning/#academy/essays)比较两种立场，写下自己的理由和适用条件 |
| 学校知识 | [初中十科](https://yshuai.github.io/shijie-learning/#academy/track/junior)与[高中十科](https://yshuai.github.io/shijie-learning/#academy/track/senior)共 12 个学期、110 个学科与学期组合、432 个章节或专题。支持搜「七上 数学」「高二下 导数」 |
| 工程能力 | [工程实战](https://yshuai.github.io/shijie-learning/#lab)有 32 个案例，覆盖架构、设计、代码审核、AI 验收、Python、前端和微信小程序。另有[本地 TypeScript 编译练习](https://yshuai.github.io/shijie-learning/#compiler)、[故障演练](https://yshuai.github.io/shijie-learning/#sandbox)和 [AI 验收台](https://yshuai.github.io/shijie-learning/#bench) |
| 迁移到别的领域 | [学习首页](https://yshuai.github.io/shijie-learning/)保留了数独、英语、写作和自建问答。另有[数独逐手复盘](https://yshuai.github.io/shijie-learning/review.html) |

四个方向共有 **44 个单元、623 个知识点、7,476 道正式练习**，另有 44 道入门摸底和 432 道独立章节摸底。全科抽测复用各科的章节题。中学部分占 551 个知识点和 6,612 道正式题，标注了 808 条前置关系。另有 12 组真值表、12 个短论题和 495 组延伸问题。

课程按常用教材与课标选编，部分学科按单元、专题组织，高中选修与总复习学期为建议进度。题目为独立编写，未收录课本全文。详见[课程地图、排课依据和参考资料](CURRICULUM.md)。

想检查基础题会做、换情境却出错的地方，可以打开[近 7 天学习报告](https://yshuai.github.io/shijie-learning/#academy/week)。例如[相似图形与面积比](https://yshuai.github.io/shijie-learning/#academy/lesson/junior.math.similar)先判断照片长宽放大对面积的影响，再从面积反推边长。

## 在哪用

| 平台 | 安装和使用 |
| --- | --- |
| Android 7.0 及以上 | [通用签名 APK](https://github.com/yshuai/shijie-learning/releases/download/v1.15.0/shijie-1.15.0-android.apk) 支持 arm64-v8a、armeabi-v7a 和 x86_64。请核对来源与发行校验值。家庭同步使用网络权限，单机学习可离线使用 |
| 电脑、手机浏览器 | [在线打开](https://yshuai.github.io/shijie-learning/#academy)或下载[离线网页包](https://github.com/yshuai/shijie-learning/releases/download/v1.15.0/shijie-1.15.0-web.zip)，完整解压，打开 `index.html`。请保留 `vendor` 目录，供 TypeScript 练习使用 |
| 微信小程序 | [下载开发者工具项目](https://github.com/yshuai/shijie-learning/releases/download/v1.15.0/shijie-1.15.0-wechat.zip)，解压后导入含 `project.config.json` 的目录。包含系统课程与 32 个工程案例。尚未提交微信审核 |
| iPhone / iPad | 可直接用网页版。仓库提供 [Flutter iOS 工程](mobile/README.md)，尚未验证设备构建，当前无 IPA |

手机的系统课程使用 Flutter。工程实战和原有专项通过随包的本地网页打开。无需注册或配置 API 密钥。中文短论由本地模型提示可能缺少的论证成分，四项标准由学习者自评。不同哲学立场都可以展开论证。

<img src="docs/images/download-qr.png" width="154" alt="扫描二维码，用手机打开 GitHub 下载页">

*手机扫码可打开 GitHub 下载页。安卓用户选择以 .apk 结尾的安装包。*

### 网页离线与主屏幕

1. 在系统浏览器中打开[下载与离线使用](https://yshuai.github.io/shijie-learning/#academy/install)，点击「保存离线课程」。看到「已保存，可以离线学习」后即可断网验证。保存的约 15 MB 文件包含题库、TypeScript 检查器和数独研习室。外部资料仍需联网。
2. 在支持的浏览器菜单选择安装应用，或把网址加入书签。iPhone 可用 Safari 的共享菜单[添加到主屏幕](https://support.apple.com/zh-cn/guide/iphone/iphea86e5236/ios)。首次从图标启动请联网确认副本状态，独立应用可能使用单独的存储。
3. 可在同页检查更新、补齐缺失文件或移除副本。此处移除只清理本项目缓存，保留学习记录。浏览器清理站点数据可能同时删除副本与进度。

在线站点使用[网页应用清单](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable)与 [Service Worker](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers)。仅在主动保存后注册离线服务。缓存限本项目列出的静态资源。双击本地文件可直接使用原有离线包。

## 进度与隐私

- 手机用「我的 → 本机档案」，网页用「系统课程 → 档案与计划」，微信小程序用「学习档案」。可手动迁移同一格式的 JSON，微信端使用复制和粘贴。
- **导入会替换目标端的系统课程档案，没有自动合并或云同步。** 文件包含答案、笔记和短论原文。请妥善保管，清理浏览器、卸载或换设备前先导出。
- 系统课程和工程实战、原有专项分开记录。后两者沿用原工具的导出方式。独立的数独研习室是演示盘。在线网址与本机文件使用各自的浏览器存储。

## 本地开发

已生成的网页版可直接打开。改题后在仓库根目录重新生成三端课程。构建需要 Node.js 20 或更新版本和 `npm ci` 安装的依赖，浏览器测试另需 Playwright Chromium。

```sh
git clone https://github.com/yshuai/shijie-learning.git
cd shijie-learning
npm ci
npx playwright-core install chromium
npm run test:all
```

`npm run build` 从 `curriculum/` 和 `src/` 生成 `index.html`、`miniprogram/catalog.js` 与 Flutter 资产。`npm test` 验证课程、进度、短论语料和小程序逻辑。`npm run test:web` 测试课程与原有练习在不同屏幕上的使用流程。

网页离线测试会在本机启动一个临时服务，覆盖保存失败、断网刷新、更新失败后保留旧版、修复缺失缓存和移除。默认使用 Chromium。安装其他浏览器后可执行 `SHIJIE_ENGINES=chromium,webkit,firefox npm run test:all`，使教材流程、错题复测、跨年与夏令时换日、离线测试分别跑过三个浏览器。修改 `src/offline-worker.js` 后重新构建，资源变更会同步刷新 `study-worker.js` 的缓存版本。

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
- 微信小程序使用 [tiny-inflate](https://github.com/devongovett/tiny-inflate) 在本机解压题库，保留 MIT 许可。课程跟随安装包，不需要运行时联网。
- 内置 TypeScript 5.9.3，附[许可证](vendor/typescript/LICENSE.txt)和[第三方声明](vendor/typescript/ThirdPartyNoticeText.txt)。移动端依赖许可可到「我的 → 第三方许可」查看。
- 仓库中的 [2026 年 9 月数独统计 CSV](sudoku-royale-2026-09.csv) 来自 [Sudoku Royale](https://www.sudoku-royale.com/resources/sudoku-technique-study)，保留[原始数据](https://www.sudoku-royale.com/data/sudoku-technique-study-2026-09.csv)和 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 署名说明。
