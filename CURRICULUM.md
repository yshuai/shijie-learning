# 拾阶课程指南

[按教材选课](https://yshuai.github.io/shijie-learning/#academy/school)　·　[我的路线](https://yshuai.github.io/shijie-learning/#academy/plan)　·　[逐节目录](docs/COURSES.md)　·　[工程实战](ENGINEERING.md)　·　[回到项目](README.md)

## 四道练完了怎么办

从答题结果进入「同类变式加练」，也可到「复习 → 错题变式实验室」。[积木岛](docs/ISLAND.md)独立安排跨日练习。它按错误频次和到期情况在本机出题，区分规则生成、原题重组和旧题轮换。以下课程标准与题量仍只统计固定的正式题。

## 我应该从哪一题开始

选学期时可以先做[全科抽测](https://yshuai.github.io/shijie-learning/#academy/scan/junior.1)，每科只抽一题。想集中补数学，就在[分册列表](https://yshuai.github.io/shijie-learning/#academy/unit/junior.math)中选一本逐章摸底，每章一题。两处共用相同题目的最近一次记录，中途离开可以续答。重新摸底会同时清除共用题目的摸底记录，正式练习不受影响。

全科和分册每次提交或跳过都会更新目标与路线，答完才能看全套解析。另有四个方向各自的[入门摸底](https://yshuai.github.io/shijie-learning/#academy/diagnostic)，每单元一题，整轮完成后参与排课。提交前可以标记「我很有把握」。报告按「有把握却答错、答错、暂时不会、答对但没把握、有把握且答对」排序。摸底不计入正式通过率，也不能据此推算考试分数。

| 方向 | 单元 | 知识点 | 正式练习 | 入门摸底 | 章节摸底 |
| --- | ---: | ---: | ---: | ---: | ---: |
| [逻辑学](https://yshuai.github.io/shijie-learning/#academy/track/logic) | 12 | 36 | 432 | 12 | — |
| [哲学](https://yshuai.github.io/shijie-learning/#academy/track/philosophy) | 12 | 36 | 432 | 12 | — |
| [初中复习](https://yshuai.github.io/shijie-learning/#academy/track/junior) | 10 | 276 | 3,312 | 10 | 201 |
| [高中复习](https://yshuai.github.io/shijie-learning/#academy/track/senior) | 10 | 275 | 3,300 | 10 | 231 |
| 合计 | 44 | 623 | 7,476 | 44 | 432 |

逻辑学从命题、量词、三段论和自然演绎开始，逐步处理归纳与溯因、日常谬误、贝叶斯更新、因果与模态。哲学覆盖先秦诸子、古希腊、近代认识论、伦理、正义、科学与语言。各专题提供一个可质疑的例子。12 组真值表和 12 篇开放短论单独记录。

初高中各含语文、数学、英语、物理、化学、生物学、历史和地理，另有初中道德与法治、信息科技，高中思想政治、信息技术。共 12 个学期，初中 50 个、高中 60 个学科与学期组合。初中物理从八年级、化学从九年级开始，生物学与地理编排到八年级下学期。高中选择性必修和综合复习按建议进度分学期。各地教材、选科和教学安排会有差异，可在[搜索页](https://yshuai.github.io/shijie-learning/#academy/search)组合输入「八下 数学」「高二下 导数」或章节名称。部分内容按单元或专题选练，未覆盖所有版本和考试考点。

## 原题改对后，换一道还会吗

每个知识点有 12 道正式练习。每层 4 道，全库每层共 2,492 道。层级描述出题时预期的任务难度，尚未根据大样本答对率校准。以[数轴、相反数与绝对值](https://yshuai.github.io/shijie-learning/#academy/lesson/junior.math.absolute)为例。

| 难度 | 练什么 | 两道可以互相复测的题 |
| --- | --- | --- |
| 基础 | 辨认规则 | 求 −11 的绝对值，再求数轴上的 −17 到原点的距离 |
| 迁移 | 变换情境，识别不变的关系 | 海拔差换成潜艇与无人机的距离，先找零点，再处理两侧的数值 |
| 挑战 | 组合条件，反推或排除其他可能 | 已知负数与绝对值的等式，改成用正半轴上点的位置和距离列方程 |

<p>
  <img src="docs/images/tiers.png" width="31%" alt="分层选题，未到期的同类题标为留待复测">
  <img src="docs/images/compare.png" width="31%" alt="对照两道题的条件、当时答案和解题步骤">
  <img src="docs/images/transfer-report.png" width="31%" alt="近七天报告将新题、同类复测、其他做法与旧题轮换区分开">
</p>

**一次复测怎么读**　截图为 Android 模拟器中的示例。第一天把绝对值写成 −11，当天改成 11，系统保留两次回答。第二天换成数轴距离题，仍答 11。因为新错答恰好是上一题的正确答案，系统提示可能沿用了旧结果。也可能是看错数字。展开对照后，再判断是概念问题、遗漏条件还是计算失误。

- **今天**　可以订正原题，或选同层加练。点开预留题会先提醒，点「现在做这道」才能提前看题，提交后它就不再是未做题。未提交的提示记录会保留，同层当天也不能通过换题规避提示。
- **复测到期**　从[复习](https://yshuai.github.io/shijie-learning/#academy/review)或[今日任务](https://yshuai.github.io/shijie-learning/#academy/plan)进入。先找同一知识点、同一难度、同一解题步骤、同一答题形式的未做题。选择题打乱选项顺序，反馈按作答文字判断。提交后才会显示两题共用的步骤。
- **两种做法都出错**　例如距离和相反数各错一次，会保留两处待复测。先通过一处，另一处仍保留。换做法的同层新题可以检验应用，不能替另一种做法消除错误。
- **配对题用完**　若还有同层其他新题，可能先换个角度练习，再回到原做法。旧题轮换避开待订正的原题，优先选较久没做的题。旧题答对能恢复复习进度，不能补记新题验证。

**怎样读周报**　[近 7 天学习报告](https://yshuai.github.io/shijie-learning/#academy/week)各项用「独立答对数 / 到期换题数」。例如图中隔日新题 3/4，其中错后同类新题 0/1。另有一题换了做法，答对后计入隔日新题。旧题轮换 1/1 单列。这些分数有包含关系，不能直接相加。报告保留最近 5 组对照可展开，当时提交的答案不会被后来的订正替换。

## 路线怎样随作答变化

<p>
  <img src="docs/images/chapter-check.png" width="31%" alt="高二下数学摸底报告">
  <img src="docs/images/route.png" width="31%" alt="定义域答错后回查的前置路线">
  <img src="docs/images/outlook.png" width="31%" alt="未来七天按日期预排练习和复习">
</p>

以[高二下数学](https://yshuai.github.io/shijie-learning/#academy/term/senior.math.4)为例，下面三步对应模拟器里的演示记录。

1. 导数摸底时很有把握却答错。打开[导数与切线](https://yshuai.github.io/shijie-learning/#academy/route/senior.math.derivative)的路线，先看函数定义域、点斜式与平行、一次函数。缺少证据的前置知识先各用一道基础题确认，不会因为没有记录就判弱。
2. 如果在定义域题把 `x ≥ 3` 写成 `x > 3`，反馈会提醒代入边界值。选择「漏看条件」可以记录自己的判断。路线会沿这个具体缺口继续回查函数的对应关系、分式的取值限制和根式的化简。当天订正后，依赖该题的任务等隔日独立复测再安排。
3. [今日任务](https://yshuai.github.io/shijie-learning/#academy/plan)随每次作答重排。独立答对一题可以继续学后面的内容，完成基础题和迁移题才通过该知识点。若前置已具备，可以直接练目标。在任何知识点查看路线不会改变当前选择，点排课按钮才会切换。

**怎样选择起点**  中学的 551 个知识点标有 808 条有方向的前置关系，其中 200 条从高中回查初中。优先处理有把握却出错、普通错误、使用提示或订正待复测的记录，其次看到期复习、只练了一题的知识点和摸底结果。同一优先级参考到期日、最近证据与教材顺序。全科目标会在未练内容间穿插不同学科。仅在缺少证据时查直接前置，有具体错误证据才继续向前追查。已确认的中间环节可以终止回溯。

**怎样读结论**  一道摸底只代表章内抽中的知识点。更晚的章节摸底答错会触发复查，但不会删除既有通过记录或提前改变复习日期。「建议补练」表示有值得核实的作答记录，不能证明出错的唯一原因。方向、学期、单科、分册、章节和知识点都能设为学习范围，复习页仍列出全局到期题。切换范围不会清除任何正式作答。

**每天做什么**  默认每天 5 题，按本机日历计算。所有方向共用当天额度。任务标明题型、原因和按前题表现调整的步骤。某一章今天已没有可独立检验的题时，系统会提示后续复习和可选的下一章，不会用重复作答凑数。[未来 7 天安排](https://yshuai.github.io/shijie-learning/#academy/outlook)用档案副本从今天起逐日推演，假设完成每日首轮任务且之后没有新增错误或提示，预览从明天开始。真实作答会改变后续安排。已确定的复习日期单独列在任务页。

这些规则在本地运行，无需模型密钥。前置关系来自课程编排，错因由作答线索和本人标注提供。现有测试检验推荐、跨日和存档行为，尚无真实学习者的长期效果数据。

## 四条可立即尝试的学习路线

1. **分清必要和充分。** 在[看清箭头方向](https://yshuai.github.io/shijie-learning/#academy/lesson/logic.condition.arrow)把「只有登记才可领取」翻成符号，再去[雨后的花园](https://yshuai.github.io/shijie-learning/#academy/proof/garden)构造前提全真、结论为假的情况。试着解释为什么一张湿地面的照片无法证明刚下过雨。
2. **从答对走到知道。** 读[什么才算知道](https://yshuai.github.io/shijie-learning/#academy/unit/philosophy.knowledge)，写一段[碰巧答对算知道吗](https://yshuai.github.io/shijie-learning/#academy/essay/knowing)。提出一个面对新题也应成立的检验，再想一个反对自己结论的例子。
3. **从公式走到迁移。** 在[相似图形与面积比](https://yshuai.github.io/shijie-learning/#academy/lesson/junior.math.similar)里，长宽同时变为 3 倍，若答 3，提示会引导检查遗漏的另一个方向。若答 6，会指出相加与相乘的差别。然后试着从面积比反推长度比。
4. **验证 AI 给你的结论。** 从[概率与证据更新](https://yshuai.github.io/shijie-learning/#academy/unit/logic.probability)进入[高中信息技术](https://yshuai.github.io/shijie-learning/#academy/unit/senior.computing)，先解释「准确率高」会掩盖什么错误。再到 [AI 验收台](https://yshuai.github.io/shijie-learning/#bench)，亲自设定误放与误拒的上限，并保留一批没用于调参的新题。

每节的「延伸」连接另一节并给出一道比较问题。495 组双向联系覆盖全部 623 个知识点。可以先写下两节共用的规则，再说明换了什么条件，哪里不能类推。延伸问题供思考，未计入客观分，也不会自动成为前置要求。

## 怎样判定「通过」

| 观察对象 | 记录什么 | 如何使用 |
| --- | --- | --- |
| 一道题 | 答案、设备时间、提示、把握程度、本人选择的错因 | 首次独立答对或按期换题独立答对可以推进复习。原题订正、提前加练及用提示答对单独标明 |
| 一个知识点 | 基础层和迁移层各自的进度 | 两层各独立答对一题且没有未解决的错处才通过。挑战选做，单独计数 |
| 隔日巩固 | 两个必练层各自的复习间隔 | 两层都达到第 2 档或更高。到期旧题轮换也能计入 |
| 双层新题验证 | 两个必练层各自的隔日新题证据 | 两层都在到期后独立做对未提交过的新题。答错或使用提示提交会重置该层证据，另一层保留 |
| 一个单元 | 当前通过的知识点数 | 至少达到总数的 80%，小数向上取整。例如逻辑学一个单元需通过 3/3，初中数学需通过 33/41。可自由浏览其他单元 |
| 一天 | 当天做过的不同题数 | 可设 3、5、10、15、20 题。重做同一题不增加今日题数。达成练习量不代表知识点通过 |
| 最近七天 | 首次提交发生在窗口内的题，以及本周所有提交的分布 | 首答分为无提示答对、无提示答错和有提示三组。柱形图统计所有提交，含重做。优先看未解决的错处，其中基础首答对而迁移首答错的条目优先显示 |
| 哲学短论 | 草稿和四个维度的自评 | 本地模型标出结构线索，写作者按标准复核。开放观点没有预设正确立场 |
| 真值表 | 选定的赋值能否构成反例，或完整枚举是否证明有效 | 每个有限命题问题按 2 或 3 个变项枚举全部情况。只记录已完成的组，不计入客观题通过数 |

**复习安排**　按设备本地日期计。答错或借助提示提交后，这一层重新进入待巩固，下一天可复测。当日改对原题只记订正，在以后日期重做同一道错题也不能代替换题。两处待复测时先各自通过。按期独立答对后，下次间隔依次为 1、3、7、14、30、60 天，后续维持 60 天。提前练习不跳级。

**出错时怎么解释**  4,832 道单选题共 9,664 个干扰项。2,644 道填空另有 3,010 条预设误答。部分误答共用题目解析。未匹配的误答使用该节通用提示。填空按白名单和有限的文本规范化识别，英语短语保留分词。单位可识别「牛顿」与「N」等常见写法，区分比特与字节的 b 和 B。任意代数等价式、同义表达或未收录的单位换算可能被漏判。你可以另选「概念混淆」「漏看条件」「推理断步」「计算或拼写」「拿不准，猜的」。

## 通过规则背后的资料

- [EEF 掌握学习综述](https://educationendowmentfoundation.org.uk/education-evidence/teaching-learning-toolkit/mastery-learning/)讨论了把学习内容划成小单元、达到较高标准后继续学习的做法。这里选用 80% 和基础、迁移两层的独立作答，作为容易解释的初始产品规则。
- [美国教育科学研究院学习与教学指南](https://ies.ed.gov/ncee/wwc/practiceguide/1)讨论间隔练习、测验提取、例题与自主解题。上述具体复习间隔由项目设定，仍需真实学习者的延迟测验验证。
- [卡内基梅隆大学评分量规指南](https://www.cmu.edu/teaching/assessment/assesslearning/rubrics.html)启发短论的逐项标准。立场要回答问题，依据要解释支持关系，异议要提出并回应强反例，边界要写出适用条件或改判所需的证据。
- 交互参考 [LogicPenguin](https://github.com/frabjous/logicpenguin) 和 [Khan Academy Perseus](https://github.com/Khan/perseus)。本项目把课程文本、判定和显示分开，真值表由表达式树枚举生成。

## 教材与延伸阅读

### 初高中

选题参照教育部发布的[义务教育课程方案和课程标准（2022 年版）](https://www.moe.gov.cn/srcsite/A26/s8001/202204/t20220420_619921.html)、[普通高中课程方案和相关学科课程标准（2017 年版 2020 年修订）](https://www.moe.gov.cn/srcsite/A26/s8001/202006/t20200603_462199.html)。可通过[国家中小学智慧教育平台](https://basic.smartedu.cn/)查阅与学校相符的教材。高中历史的制度分工可对照[三省六部的沿革](https://www.ccdi.gov.cn/toutiao/201910/t20191031_203359.html)。

分册与章节另参考[教育部义务教育国家课程教学用书目录](https://www.moe.gov.cn/srcsite/A26/s8001/202408/W020240805496325238752.pdf)、[人教社第十二套教材介绍](https://www.pep.com.cn/xw/zt/hd/12/)及[高中课程标准资料](https://www.pep.com.cn/xw/zt/rjwy/gzkb2020/)。应用中每个学科每学期占一个位置。同一册可以跨学期，一个学期也可以包含多册选练。

| 内容 | 如何对照 |
| --- | --- |
| 语文、英语 | 按阅读、表达、语言现象和单元主题选练。可参考人教社[七下语文介绍](https://www.pep.com.cn/xw/zt/hd/12/zbtjc/202505/t20250507_1999894.html)及[初中英语修订说明](https://www.pep.com.cn/xw/zt/hd/12/xjcjs/cz/202510/t20251024_2004130.html)。新版九年级英语按上下册组织 |
| 数学、物理 | 初中数学以人教版常见章节顺序为主。初中物理参照[人教社物理新教材介绍](https://www.pep.com.cn/xw/zt/hd/12/xjcjs/cz/202409/t20240925_1995627.html)编排 22 章，九年级全一册在应用内拆成两学期 |
| 生物学、地理 | 参照人教社[初中生物学](https://www.pep.com.cn/xw/zt/hd/12/xjcjs/cz/202409/t20240914_1995532.html)和[初中地理](https://www.pep.com.cn/xw/zt/hd/12/xjcjs/cz/202409/t20240918_1995544.html)的单元组织。高中增加数据解释和综合专题 |
| 历史与政治 | 对照[统编历史教材说明](https://www.pep.com.cn/xw/zt/hd/12/zbtjc/202411/t20241118_1996860.html)和[高中思想政治编排](https://www.pep.com.cn/xw/zt/hd/zjywjytbskjc/skgl/201908/t20190828_1944666.html)，加入史料辨析和论证题 |
| 信息科技、信息技术 | 初中按[信息科技课标](https://www.moe.gov.cn/srcsite/A26/s8001/202204/W020220420582361024968.pdf#page=53)的互联网、物联网与人工智能主题组织。高中延伸到 Python、数据判断与 AI 结果验收 |

章节诊断题、前置关系和推荐顺序由本项目编写，具体路线可按课堂进度调整。以本校用书为准。

GitHub 的 [ChinaTextbook](https://github.com/TapXWorld/ChinaTextbook)、[ce_ebook](https://github.com/lihugang/ce_ebook) 和 [OnlineTextbooks](https://github.com/CLCK0622/OnlineTextbooks) 用于比较教材目录和组织方式。本仓库以独立撰写的短课、例题、提示和练习为内容来源。发行文件不打包这些仓库的课本 PDF、扫描页或配套答案。

### 逻辑与哲学

- 形式逻辑可从 [forall x: Calgary](https://forallx.openlogicproject.org/) 的命题逻辑、真值表和自然演绎章节继续。日常推理可读 OpenStax 的[推理类型](https://openstax.org/books/introduction-philosophy/pages/5-4-types-of-inferences)和[认识论研究什么](https://openstax.org/books/introduction-philosophy/pages/7-1-what-epistemology-studies)。
- 先秦思想可在 Stanford Encyclopedia of Philosophy 对照[孔子](https://plato.stanford.edu/entries/confucius/)、[孟子](https://plato.stanford.edu/entries/mencius/)、[荀子](https://plato.stanford.edu/entries/xunzi/)、[墨家](https://plato.stanford.edu/entries/mohism/)、[道家](https://plato.stanford.edu/entries/daoism/)与[法家](https://plato.stanford.edu/entries/chinese-legalism/)。
- 近现代问题可读[休谟](https://plato.stanford.edu/entries/hume/)、[康德](https://plato.stanford.edu/entries/kant/)、[知识的分析](https://plato.stanford.edu/entries/knowledge-analysis/)、[人格同一性](https://plato.stanford.edu/entries/identity-personal/)、[罗尔斯](https://plato.stanford.edu/entries/rawls/)、[波普尔](https://plato.stanford.edu/entries/popper/)、[库恩](https://plato.stanford.edu/entries/thomas-kuhn/)与[维特根斯坦](https://plato.stanford.edu/entries/wittgenstein/)。
- 对照其他学习路径可查阅 GitHub 上的 [Crash Course 哲学笔记](https://github.com/CHENJIAMIAN/crash-course-philosophy-notes)与[西方哲学地图](https://github.com/adonisly/western-philosophy-map)。入门概述会省略学术分歧，写作时应回到原典与研究文献。

## 本地模型和可复核的评估

[训练语料](curriculum/argument.txt)包含独立编写的 200 条短句，分为立场、依据、异议、边界和中性五组，每组 40 条。构建时从长度 2 到 8 的字符片段提取在多个句首出现且只属于一组的线索。运行时在本地查找线索和后续实词，显示匹配到的片段。模型看不到使用者的真实想法，可能漏掉隐含的论证，也可能被空洞的套话触发。无需云端推理费用。

`node tests/rubric.cjs --errors` 在[另写的 80 条回归样例](tests/argument-eval.txt)上打印逐条分歧。两份语料没有完全相同的句子。当前版本有 60 条样例的四维标签集合全部一致。按标签累计命中 73 个，误报 4 个，漏报 17 个，微平均精确率 94.8%，召回率 81.1%。这些是内部教学样例上的结构识别结果，不能当作真实学生的判卷准确率或教学成效。

想检验它是否真的有用，可以请两位评阅者先独立标注一批未用于调整规则的新文本，分歧处讨论后再核对模型。应分别检查没写理由却收到肯定、理由充分却被漏掉、反问和否定结构等情况。评估学习效果则应另用未见过的新题，比较一周后的无提示表现。

## 添加内容与维护

1. 在 [curriculum/school](curriculum/school) 维护分册、章节、前置关系和新增短课，格式见[初中数学](curriculum/school/junior.math.txt)。`!` 行写学期序号与书名，`#` 行写章节、代表知识点、独立摸底题、三个选项和解析。第一个选项是参考答案，呈现时会打乱。
2. `@` 行列出知识点 ID 和最多三个前置 ID。用逗号分隔，`-` 表示没有指定前置。跨科或跨学段使用完整 ID。同一行只有这两个字段时，引用 `junior.txt` 或 `senior.txt` 里的原有课程。新增知识点还要写标题、讲解、例子、提示，后接两道原始题。第一题测基础，第二题改变语境、条件或求解方向。
3. 每个错误选项用 `~` 配解释。填空题用 `=` 引出可接受的答案，半角分号分隔别名。单位同义写法见 [src/units.mjs](src/units.mjs)。逻辑、哲学和旧课程的定向误答在 `missteps.txt`，双向联系在 `connections.txt`。入门摸底与单元同序，见 `diagnostic.txt`。短论见 `debates.txt`，真值表与语料规则见 `src/workshops.mjs`。
4. 在 [curriculum/variants](curriculum/variants) 中为每个知识点补 10 题，示例见[初中数学变式](curriculum/variants/junior.math.txt)。`@` 下依次写 2 道基础、2 道迁移、3 道挑战，再给三层各补 1 道。新增题编号为 `.3` 至 `.12`。层内显示顺序依次为 `1、3、4、10`，`2、5、6、11`，`7、8、9、12`。改题后检查旧档是否还能判读。旧版的 1,246 道题保留编号、题干、选项及判定答案。
5. [methods.txt](curriculum/methods.txt) 中的 `absolute 1 12|步骤甲|步骤乙` 表示基础层第 1、2 格配对，第 3、4 格配对。四格共用一种做法时用 `1234`，省去第二个步骤。每道题都需要同层、同形式的另一题，答案也要改变。编译会检查可接受的答案、别名和部分等价数值。旧库有三对跨层原始题共用结果，安排新题时尽量避开。层内不允许重合。
6. 首次先执行 `npm ci`。执行 `npm run build` 生成网页、共享课程与目录。构建会检查内容、前置 ID、学期先后和循环依赖。手工核对题目和解析后，执行 `npm run test:all` 及[移动端测试](mobile/README.md)。不要直接编辑生成的 `index.html` 或 `miniprogram/catalog.js`。
7. 网页和小程序使用 [planner.js](miniprogram/planner.js)，Flutter 使用 [planner.dart](mobile/lib/planner.dart)。[跨端样例](mobile/test/route_cases.json)覆盖跳过、信心与结果冲突、跨学段前置、迁移失败、订正、跨日和七天推演。修改规则后先核对期望值，再用 `node tests/planner.cjs --fixture` 更新样例，审查差异并重跑两端测试。
8. 换题规则见 [rotation.js](miniprogram/rotation.js) 和 [rotation.dart](mobile/lib/rotation.dart)。`node tests/rotation.cjs` 会检查所有首错起点、同层内连续两次错误的 29,904 种组合、14,000 组长期记录，以及[跨端复测样例](mobile/test/rotation_cases.json)。修改规则时先核对断言与新旧行为，再用 `node tests/rotation.cjs --fixture` 更新复测样例并检查差异。网页交互见 [tests/variants.cjs](tests/variants.cjs)。

档案沿用 `shijie.study.v1`。`focus` 保存目标，`scans` 保存最近的章节答题，旧档缺省为空。`drill` 标记跨日加练或整理历史时须保留为练习的作答。`carry` 在整理旧记录后标明需要一起保留的错题序号，仅引用同层已有的错答。复习状态由本地作答重算，不从档案读取分数。

超过 6,000 条作答后会定期整理历史。优先保留各题首次与最近一次提交、待复测的错处、复习间隔和新题验证所需的作答。然后按空间保留近期和标过错因的记录。统计以保留的记录为准，需要长期保存每次作答时请定期导出。旧版客户端不认识后续新增的题目编号，跨端交换前请更新到同一版本。

## 溪湾镇双人经营

可同机轮流操作，或手动私发接力码在两台手机异步经营。首次由空镇接收。支持引水工程、编程快递、电网和自动化工厂。四年级通过规划练面积、周长与分装，小升初通过调度练分数、比例与反推。两人共享库存，各自安排间隔复习。小镇只保存在本机，课程导出不包含小镇。[家庭玩法](https://github.com/yshuai/shijie-learning/blob/v1.14.0/docs/TOWN.md)

## 工程信箱的学习证据

一个孩子画图，另一个按图搭建。提交的格子高度用于找出坐标偏移、镜像与转向、堆叠层数、投影遮挡和体积分配等线索。交验时的行为不能单独证明孩子是否掌握概念。首次偏差触发新图练习，个人的间隔只在换图后独立通过时增长。小镇记录与系统课程的掌握度独立。[验收与复习规则](docs/TOWN.md)
