const base = [
  {
    id: 'logic',
    name: '数独推理',
    type: 0,
    skill: '发现隐性唯一',
    tag: '观察与推理',
    minutes: 2,
    desc: '找到数字唯一能放的位置',
  },
  {
    id: 'recall',
    name: '英语回忆',
    type: 1,
    skill: '主动提取短语',
    tag: '记忆与提取',
    minutes: 1,
    desc: '在新语境中想起完整搭配',
  },
  {
    id: 'write',
    name: '论证写作',
    type: 2,
    skill: '区分证据与结论',
    tag: '理解与表达',
    minutes: 3,
    desc: '判断材料能否支持观点',
  },
]
const areas = ['行', '列', '宫']
const pos = (i) => '第 ' + (Math.floor(i / 9) + 1) + ' 行第 ' + ((i % 9) + 1) + ' 列'
const sector = (i, type) =>
  [Math.floor(i / 9), i % 9, Math.floor(i / 27) * 3 + Math.floor((i % 9) / 3)][type]
const region = (t, h) => '第 ' + (h + 1) + ' ' + areas[t]
const zone = (q) => region(q.type, q.h)
function blockers(q, i) {
  return [0, 1, 2]
    .filter((t) => t !== q.type)
    .flatMap((t) => {
      let h = sector(i, t),
        j = [...q.board].findIndex((n, k) => +n === q.d && sector(k, t) === h)
      return j < 0 ? [] : [{ t, h, j }]
    })
}
function boardTask(q, i) {
  const cells = [...q.board]
    .map((_, i) => i)
    .filter((i) => sector(i, q.type) === q.h && q.board[i] === '0')
  const locked = [
    ...new Set(
      cells
        .filter((j) => j !== q.answer)
        .map((j) => {
          const { t, h } = blockers(q, j)[0]
          return region(t, h)
        }),
    ),
  ]
  return {
    ...q,
    cells,
    id: 's' + i,
    label: areas[q.type] + '内唯一位置',
    prompt: zone(q) + ' 的数字 ' + q.d + ' 应该填在哪里？',
    hints: [
      '只看浅绿色区域。先在其他区域找到所有的 ' + q.d + '，然后排除与它们同行、同列或同宫的格子。',
      '已用黄色标出盘面中的 ' + q.d + '。试着排除受这些数字限制的空格。',
      '已划去不能填 ' + q.d + ' 的位置。看看浅绿色区域还剩哪一格。',
    ],
    why:
      locked.join('、') +
      ' 已有 ' +
      q.d +
      '，排除受影响的空格，' +
      zone(q) +
      ' 只剩' +
      pos(q.answer) +
      ' 可以填 ' +
      q.d +
      '。',
  }
}
const sd = [
  {
    board: '000908001705000094001004006000460809000089407000070060800200000010003008500890070',
    type: 0,
    h: 0,
    d: 7,
    answer: 6,
  },
  {
    board: '004180050580000000009000000000269500000800691900000004090708002040006807001340000',
    type: 1,
    h: 5,
    d: 1,
    answer: 50,
  },
  {
    board: '020600910003040000960000807057080000030002000600000301046701080000098030000400000',
    type: 2,
    h: 1,
    d: 8,
    answer: 12,
  },
  {
    board: '530002090000501002000700506206007400401009620093020000000000100600040008004000000',
    type: 0,
    h: 0,
    d: 1,
    answer: 8,
  },
  {
    board: '000409003001008000000007150000000090500000000410000602760080300009034000020090408',
    type: 1,
    h: 6,
    d: 9,
    answer: 15,
  },
  {
    board: '430901700009400280080027000950034000020000008007009004093108000105000003208000000',
    type: 2,
    h: 0,
    d: 2,
    answer: 2,
  },
  {
    board: '003005000010000000002600403600000000000400000000200859000740510905000002001000080',
    type: 0,
    h: 6,
    d: 9,
    answer: 59,
  },
  {
    board: '000864000000029017006007000007082009000000000900000350200050090040201008000040070',
    type: 1,
    h: 5,
    d: 5,
    answer: 41,
  },
  {
    board: '000004600506000001100009080000400000080600900007090300030008410601000000000070050',
    type: 2,
    h: 1,
    d: 6,
    answer: 22,
  },
  {
    board: '007800000068003900530000008000000004009037002000094760020000050100048300000706000',
    type: 0,
    h: 3,
    d: 9,
    answer: 34,
  },
  {
    board: '000847600700650490010000000000900070000000082094020510050000100079005000600000000',
    type: 1,
    h: 1,
    d: 4,
    answer: 73,
  },
  {
    board: '700561004900000870000000600009407000030080700004100000090024060007000050000900100',
    type: 2,
    h: 3,
    d: 7,
    answer: 46,
  },
].map(boardTask)
const phrases = [
  [
    'look forward to',
    '期待',
    '最后一个词是介词，后面可以接名词或动名词。',
    [
      'I ___ seeing you next week.',
      'We ___ meeting the team on Friday.',
      'They ___ the school trip every spring.',
      'I ___ hearing from you soon.',
    ],
    ['look forward for', 'look forward at'],
  ],
  [
    'take part in',
    '参加',
    '中间的词也有“一部分”的意思。',
    [
      'Many students ___ the debate each year.',
      'Will you ___ the race tomorrow?',
      'We often ___ local events.',
      'Do you want to ___ the science fair?',
    ],
    ['take place in', 'take part at'],
  ],
  [
    'pay attention to',
    '留意',
    '中间的名词表示“注意力”。',
    [
      'Please ___ the signs.',
      'You should ___ the last sentence.',
      'Always ___ the details.',
      'I need to ___ my spelling.',
    ],
    ['pay attention for', 'take attention to'],
  ],
]
const en = phrases.flatMap(([answer, meaning, tip, lines, alts], k) =>
  lines.map((line, j) => ({
    id: 'e' + k + j,
    answer,
    meaning,
    line,
    label: '短语填空 · ' + meaning,
    prompt: '用三个单词表达「' + meaning + '」',
    hints: [
      tip,
      '三个单词的首字母是 ' +
        answer
          .split(' ')
          .map((w) => w[0])
          .join(' · ') +
        '。',
      '完整搭配为 ' + answer + '。遮住提示，自己再写一次。',
    ],
    why: answer + ' 表示“' + meaning + '”。' + tip,
    alts,
  })),
)
const writing = [
  [
    '活动问卷',
    '学校对 100 名参加活动的同学做了调查，其中 80 人表示喜欢这次活动。',
    '这次活动提高了学生的学习成绩。',
    '喜欢程度',
    '学习成绩',
    '喜欢|满意|好感|喜爱|喜好|偏好|喜不喜欢|认可|爱好',
    '成绩|分数|学习效果|学业|得分|学习水平|考试|提分',
    '这份问卷只测了喜好，没有比较成绩。可以说，受访的 100 人中有 80 人喜欢这次活动。',
  ],
  [
    '视频数据',
    '课程视频的播放次数从上月的 2,000 次增加到了本月的 3,000 次。',
    '观众对课程内容理解得更透彻了。',
    '播放次数',
    '理解程度',
    '播放|观看|浏览|次数|点击|流量',
    '理解|学会|掌握|学懂|听懂|知识|成效|学习效果',
    '播放量增加了一半，但没有测量观众是否理解了课程。',
  ],
  [
    '读书调查',
    '在 120 名受访读者中，84 人选择了纸质书，其余人选择了电子书。',
    '这批受访者中，超过一半的人选择了纸质书。',
    '选择纸质书的人数',
    '全市读者的偏好',
    '纸质|纸书|84|八十四|七成|70%',
    '全市|市民|所有读者',
    '84 人超过 120 人的一半。结论只针对受访者，范围与调查一致。',
    true,
  ],
  [
    '图书借阅',
    '图书馆今年的图书借阅量比去年增加了 20%。',
    '本市居民的阅读理解能力提高了。',
    '借阅量',
    '阅读理解能力',
    '借阅|借书|册数|借走|借的书',
    '理解|能力|水平|读懂|阅读效果',
    '借阅量只能说明借书数量增加，缺少能比较居民阅读理解能力的测评。',
  ],
  [
    '运动记录',
    '同一个班的 40 人里，30 人完成了本周跑步打卡。',
    '这个班有四分之三的同学完成了本周打卡。',
    '完成打卡的人数',
    '跑步速度',
    '30|三十|打卡|75%|四分之三',
    '速度|跑得快',
    '30 除以 40 是 75%，恰好是四分之三，统计范围和时间也一致。',
    true,
  ],
  [
    '校园食堂',
    '这学期食堂买早餐的学生人数增加了 15%。',
    '学生对早餐口味更满意了。',
    '购买人数',
    '口味满意度',
    '买|购买|消费|人数|客流|销量',
    '满意|口味|喜爱|好吃|喜欢',
    '购买人数有所增加，但没有询问口味满意程度，不能确定满意度提高了。',
  ],
  [
    '社团招新',
    '本学期摄影社有 60 名新成员，其中 36 名是一年级学生。',
    '摄影社的新成员中，一年级学生占多数。',
    '一年级新成员的人数',
    '全校学生人数',
    '一年级|36|六成|60%|三十六',
    '全校|所有学生',
    '60 位新成员中有 36 人是一年级学生，占六成，多于一半。',
    true,
  ],
  [
    '培训记录',
    '32 位学员参加了课程，其中 30 人全勤。',
    '学员已经熟练掌握了课程技能。',
    '出勤情况',
    '技能掌握程度',
    '参加|出勤|到课|全勤|签到|上课',
    '技能|熟练|掌握|能力|学会|独立操作|操作测验',
    '全勤反映出勤情况，不能代替独立操作测验。',
  ],
]
const wr = writing.map(([label, text, claim, a, b, ra, rb, why, yes = false], i) => ({
  id: 'w' + i,
  label,
  text,
  claim,
  a,
  b,
  ra,
  rb,
  why,
  yes,
  prompt: '这份材料能支持下面的结论吗？',
  hints: [
    '把材料里实际记录的信息，和结论想说明的事情分别圈出来。',
    '材料直接记录的是“' + a + '”。结论的范围和指标与它一致吗？',
    why,
  ],
}))
const tasks = (c) => (c.type === 0 ? sd : c.type === 1 ? en : c.type === 2 ? wr : c.questions)
function customQuestion(prompt, raw, id) {
  let [answer, ...others] = raw
    .split('|')
    .map((x) => x.trim())
    .filter(Boolean)
  return {
    id,
    label: prompt.slice(0, 26),
    prompt,
    answer,
    others,
    hints: [
      '试着回忆第一次接触这个知识点的情境。',
      '参考答案以「' + Array.from(answer)[0] + '」开头。',
      '参考答案为 ' + answer,
    ],
    why: '你设置的参考答案为 ' + [answer, ...others].join(' / ') + '。',
  }
}
