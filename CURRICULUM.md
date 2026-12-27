# 拾阶课程指南

[开始摸底](https://yshuai.github.io/shijie-learning/#academy/diagnostic)　·　[逐节目录](docs/COURSES.md)　·　[工程实战](ENGINEERING.md)　·　[回到项目](README.md)

## 我应该从哪一题开始

每个方向有一份独立的入门摸底，每单元抽查一个问题。提交前可标记「我很有把握」，也可跳过。中途离开能接着做。完成后，报告按「有把握却答错、答错、暂时不会、答对但没把握、有把握且答对」排序，各题可直接进入相应课程。摸底旨在找到一个可验证的起点，每单元仅观察一道题，不计入通过率，也不能据此推算考试分数。

<img src="docs/images/placement.png" width="285" alt="Android 模拟器中的初中复习摸底报告，使用演示档案">

| 方向 | 单元 | 知识点 | 基础题和迁移题 | 另外的摸底题 |
| --- | ---: | ---: | ---: | ---: |
| [逻辑学](https://yshuai.github.io/shijie-learning/#academy/track/logic) | 12 | 36 | 72 | 12 |
| [哲学](https://yshuai.github.io/shijie-learning/#academy/track/philosophy) | 12 | 36 | 72 | 12 |
| [初中复习](https://yshuai.github.io/shijie-learning/#academy/track/junior) | 10 | 100 | 200 | 10 |
| [高中复习](https://yshuai.github.io/shijie-learning/#academy/track/senior) | 10 | 100 | 200 | 10 |
| 合计 | 44 | 272 | 544 | 44 |

逻辑学从命题、量词、三段论和自然演绎开始，逐步处理归纳与溯因、日常谬误、贝叶斯更新、因果与模态。哲学覆盖先秦诸子、古希腊、近代认识论、伦理、正义、科学与语言。各专题提供一个可质疑的例子。12 组真值表和 12 篇开放短论单独记录。

初高中各含语文、数学、英语、物理、化学、生物学、历史和地理，另有初中道德与法治、信息科技，高中思想政治、信息技术。每科先选 10 个知识点。不同地区与教材进度可能不同，可按概念搜索。不承诺覆盖所有教材章节、中高考考点或地区考纲。

## 四条可立即尝试的学习路线

1. **分清必要和充分。** 在[看清箭头方向](https://yshuai.github.io/shijie-learning/#academy/lesson/logic.condition.arrow)把「只有登记才可领取」翻成符号，再去[雨后的花园](https://yshuai.github.io/shijie-learning/#academy/proof/garden)构造前提全真、结论为假的情况。试着解释为什么一张湿地面的照片无法证明刚下过雨。
2. **从答对走到知道。** 读[什么才算知道](https://yshuai.github.io/shijie-learning/#academy/unit/philosophy.knowledge)，写一段[碰巧答对算知道吗](https://yshuai.github.io/shijie-learning/#academy/essay/knowing)。提出一个面对新题也应成立的检验，再想一个反对自己结论的例子。
3. **从公式走到迁移。** 在[相似图形与面积比](https://yshuai.github.io/shijie-learning/#academy/lesson/junior.math.similar)里，长宽同时变为 3 倍，若答 3，提示会引导检查遗漏的另一个方向。若答 6，会指出相加与相乘的差别。然后试着从面积比反推长度比。
4. **验证 AI 给你的结论。** 从[概率与证据更新](https://yshuai.github.io/shijie-learning/#academy/unit/logic.probability)进入[高中信息技术](https://yshuai.github.io/shijie-learning/#academy/unit/senior.computing)，先解释「准确率高」会掩盖什么错误。再到 [AI 验收台](https://yshuai.github.io/shijie-learning/#bench)，亲自设定误放与误拒的上限，并保留一批没用于调参的新题。

每节的「延伸」连接另一节并给出一道比较问题。154 组双向联系覆盖全部 272 个知识点。可以先写下两节共用的规则，再说明换了什么条件，哪里不能类推。延伸问题供思考，未计入客观分。

## 怎样判定「通过」

| 观察对象 | 记录什么 | 如何使用 |
| --- | --- | --- |
| 一道题 | 答案、设备时间、提示、把握程度、本人选择的错因 | 未使用提示、当天未因本题错误或提示被锁定，并且答对，才是独立答对 |
| 一个知识点 | 两道不同题各自的当前状态 | 基础和迁移都独立答对才通过。两道题各自在后续到期时再次独立答对，记为「隔日巩固」 |
| 一个单元 | 当前通过的知识点数 | 至少达到总数的 80%，小数向上取整。逻辑或哲学单元为 3/3，初高中各科为 8/10。可自由浏览其他单元 |
| 一天 | 当天做过的不同题数 | 可设 3、5、10、15、20 题。重做同一题不增加今日题数。达成练习量不代表知识点通过 |
| 最近七天 | 每道题在窗口内第一次提交的证据，及所有提交的分布 | 首答分为无提示答对、无提示答错和有提示三组。柱形图统计所有提交，含重做。基础首答对而迁移首答错会优先显示 |
| 哲学短论 | 草稿和四个维度的自评 | 本地模型标出结构线索，写作者按标准复核。开放观点没有预设正确立场 |
| 真值表 | 选定的赋值能否构成反例，或完整枚举是否证明有效 | 每个有限命题问题按 2 或 3 个变项枚举全部情况。只记录已完成的组，不计入客观题通过数 |

**复习安排。** 答错或在题内借助提示后，该题重新进入待巩固，当天再答对算订正。次日可以独立复测。每次按期独立答对后，下次间隔依次为 1、3、7、14、30、60 天，后续维持 60 天。提前做对不跳级。学习推荐在所选方向内优先安排到期题，再补没做完的配对题，之后处理摸底发现的薄弱点和新题。复习页仍能查阅全部方向。

**出错时怎么解释。** 390 道单选题的 780 个干扰项分别有反馈。154 道填空另有 272 个已列出的误答形式，部分形式共享解释。未匹配的误答使用该节通用提示，正确答案按白名单和有限的文本规范化识别，英语短语保留分词。任意代数等价式、同义表达等可能被漏判。错误反馈是供你核对的假设。你可以另选「概念混淆」「漏看条件」「推理断步」「计算或拼写」「拿不准，猜的」。

## 通过规则背后的资料

- [EEF 掌握学习综述](https://educationendowmentfoundation.org.uk/education-evidence/teaching-learning-toolkit/mastery-learning/)讨论了把学习内容划成小单元、达到较高标准后继续学习的做法。这里选用 80% 和两道配对题，作为容易解释的初始产品规则。
- [美国教育科学研究院学习与教学指南](https://ies.ed.gov/ncee/wwc/practiceguide/1)讨论间隔练习、测验提取、例题与自主解题。上述具体复习间隔由项目设定，仍需真实学习者的延迟测验验证。
- [卡内基梅隆大学评分量规指南](https://www.cmu.edu/teaching/assessment/assesslearning/rubrics.html)启发短论的逐项标准。立场要回答问题，依据要解释支持关系，异议要提出并回应强反例，边界要写出适用条件或改判所需的证据。
- 交互参考 [LogicPenguin](https://github.com/frabjous/logicpenguin) 和 [Khan Academy Perseus](https://github.com/Khan/perseus)。本项目把课程文本、判定和显示分开，真值表由表达式树枚举生成。

## 教材与延伸阅读

### 初高中

选题参照教育部发布的[义务教育课程方案和课程标准（2022 年版）](https://www.moe.gov.cn/srcsite/A26/s8001/202204/t20220420_619921.html)、[普通高中课程方案和相关学科课程标准（2017 年版 2020 年修订）](https://www.moe.gov.cn/srcsite/A26/s8001/202006/t20200603_462199.html)。可通过[国家中小学智慧教育平台](https://basic.smartedu.cn/)查阅与学校相符的教材。高中历史的制度分工可对照[三省六部的沿革](https://www.ccdi.gov.cn/toutiao/201910/t20191031_203359.html)。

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

1. 在 `curriculum/logic.txt`、`philosophy.txt`、`junior.txt` 或 `senior.txt` 中按现有格式维护单元与知识点。每节一个讲解、一个例子、一个提示和恰好两题。第一题测基础，第二题改变语境、条件或求解方向。
2. 选择题给每个错误选项配解释。填空题用 `=` 引出可接受的答案，可用半角分号分隔别名。在 `missteps.txt` 中列出典型误答及建议，在 `connections.txt` 中添加一条双向联系。新单元还需在 `diagnostic.txt` 对应顺序添加一题摸底。
3. 短论题见 `debates.txt`。真值表问题与语料统计规则见 `src/workshops.mjs`。重新运行 `npm run build` 生成共享课程、网页和目录。运行 `npm run test:all` 及移动端测试，并核对题目是否只有一个最佳选项、解释是否成立。
4. 档案沿用 `shijie.study.v1`。旧题 ID、题序、选择项原文和已存摸底的顺序影响导入校验。修改既有评测语义时要设计迁移和跨端回归样例。不要直接编辑生成的 `index.html` 或 `miniprogram/catalog.js`。

记录按本机日历计算。超过 6000 条作答时，客户端会压缩到最多 5500 条，每题至多保留 14 条，优先保留改变复习安排的提交与最后一次答案。此后各项统计按保留记录重算。需长期保留原始轨迹时，请定期导出个人档案。
