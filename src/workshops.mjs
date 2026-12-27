import assert from 'node:assert/strict'

const rubric = [
  ['claim', '立场', '我明确回答了问题，说明了关键词的含义。', '试着用一句话写出“我主张……”。'],
  [
    'reason',
    '依据',
    '我给出了理由或例子，并说明它为何支持结论。',
    '举出具体例子，再解释它如何支持你的立场。',
  ],
  [
    'objection',
    '异议',
    '我准确表达了有力的反对意见，并作出回应。',
    '写出一个理性的人可能反对你的理由，再回应它。',
  ],
  ['limit', '边界', '我指出适用条件，或什么证据会让我改变看法。', '换一个情境，写下结论何时要调整。'],
].map(([id, name, check, cue]) => ({ id, name, check, cue }))

// A tiny local, interpretable classifier. Fit class-exclusive character
// n-grams seen in multiple examples. Unseen structures are left to the writer.
function train(entries) {
  const counts = new Map()
  const labels = [...rubric.map((x) => x.id), 'neutral']
  const lines = new Set()
  for (const [label, line] of entries) {
    assert(labels.includes(label) && line && !lines.has(line))
    lines.add(line)
    const tokens = new Set()
    for (let size = 2; size <= 8; size++) {
      for (let i = 0; i + size <= line.length; i++) tokens.add(line.slice(i, i + size))
    }
    for (const t of tokens) {
      if (!counts.has(t)) counts.set(t, new Map())
      if (line.startsWith(t)) counts.get(t).prefix = (counts.get(t).prefix || 0) + 1
      const row = counts.get(t)
      row.set(label, (row.get(label) || 0) + 1)
    }
  }
  return rubric.map((r) => {
    const markers = Array.from(counts)
      .filter(
        ([t, vals]) =>
          vals.size === 1 &&
          vals.get(r.id) >= 2 &&
          (t.length >= 3
            ? vals.prefix >= 2
            : vals.prefix >= 2 &&
              !['我的', '有人', '一种', '在我', '我不', '也有', '这是', '若无', '反对'].includes(t)),
      )
      .map(([t]) => t)
      .filter(
        (t, i, all) =>
          !all.some((u) => u !== t && u.startsWith(t) && counts.get(u).prefix === counts.get(t).prefix),
      )
      .sort((a, b) => b.length - a.length)
    assert(markers.length, r.id)
    return { ...r, markers }
  })
}

const not = (a) => ['¬', a],
  and = (a, b) => ['∧', a, b],
  or = (a, b) => ['∨', a, b],
  imp = (a, b) => ['→', a, b],
  iff = (a, b) => ['↔', a, b]
const p = 'P',
  q = 'Q',
  r = 'R'
const values = (expr, state) => {
  if (typeof expr === 'string') return state[expr]
  const [op, x, y] = expr
  const a = values(x, state)
  if (op === '¬') return !a
  const b = values(y, state)
  return { '∧': a && b, '∨': a || b, '→': !a || b, '↔': a === b }[op]
}
function print(expr, nested = false) {
  if (typeof expr === 'string') return expr
  const [op, a, b] = expr
  if (op === '¬') return op + print(a, true)
  const s = print(a, true) + ' ' + op + ' ' + print(b, true)
  return nested ? '(' + s + ')' : s
}

const problems = [
  [
    'garden',
    '雨后的花园',
    '下雨就会地湿。现在地湿了，能断言下过雨吗？',
    'P 下雨 · Q 地湿',
    [imp(p, q), q],
    p,
    '自动浇水也能让地面湿。肯定后件不能确定前件。',
  ],
  [
    'lamp',
    '开关与灯',
    '若合上开关则灯亮。开关已合上，能推出灯亮吗？',
    'P 开关合上 · Q 灯亮',
    [imp(p, q), p],
    q,
    '肯定前件。前提都成立时，灯不亮将违反第一条规则。',
  ],
  [
    'ticket',
    '检票口',
    '持年票就能入场。没持年票，能断言不能入场吗？',
    'P 持年票 · Q 能入场',
    [imp(p, q), not(p)],
    not(q),
    '年票是充分条件。拿单次票也可能入场，这是对否定前件的反例。',
  ],
  [
    'train',
    '晚点通知',
    '若晚点就发通知。没有通知，能推出没晚点吗？',
    'P 晚点 · Q 发通知',
    [imp(p, q), not(q)],
    not(p),
    '否定后件是有效推理。若有晚点却没有通知，就违反了第一条前提。',
  ],
  [
    'library',
    '两座分馆',
    '至少一座分馆开放，甲馆也确实开放。能断言乙馆关闭吗？',
    'P 甲馆开 · Q 乙馆开',
    [or(p, q), p],
    not(q),
    '相容的“或”允许两座馆同时开放。若要求恰好一个，需要另加条件。',
  ],
  [
    'travel',
    '两条路线',
    '至少一条路线可走，甲线走不了。能断言乙线可走吗？',
    'P 甲可走 · Q 乙可走',
    [or(p, q), not(p)],
    q,
    '排除一个选项后，为使析取成立，另一个必须成立。',
  ],
  [
    'bag',
    '背包检查',
    '并非既带水又带伞。能推出至少有一样没带吗？',
    'P 带水 · Q 带伞',
    [not(and(p, q))],
    or(not(p), not(q)),
    '这是德摩根律的一个方向。合取为假，只需至少一项为假。',
  ],
  [
    'pair',
    '同一进度',
    '两人恰好同为完课或同为未完课。能断定两人都已完课吗？',
    'P 甲完课 · Q 乙完课',
    [iff(p, q)],
    and(p, q),
    '双条件说明真值相同。二者皆假也能满足前提。',
  ],
  [
    'chain',
    '三步推理',
    '若通过笔试就进面试，进面试就收邮件。能推出通过笔试就收邮件吗？',
    'P 通过笔试 · Q 进面试 · R 收邮件',
    [imp(p, q), imp(q, r)],
    imp(p, r),
    '链式推理中，若 P 真，两个条件式要求 Q 和 R 依次为真。',
  ],
  [
    'meet',
    '两条捷径',
    '走甲路或乙路都能到湖边。已经到湖边，能推出走了甲或乙吗？',
    'P 走甲路 · Q 走乙路 · R 到湖边',
    [imp(p, r), imp(q, r), r],
    or(p, q),
    '题目没有排除其他路径。两条路都是充分条件，未必覆盖全部可能。',
  ],
  [
    'split',
    '分情况证明',
    '甲乙至少一人值班，甲值班或乙值班都能保证开门。能推出开门吗？',
    'P 甲值班 · Q 乙值班 · R 开门',
    [or(p, q), imp(p, r), imp(q, r)],
    r,
    '两个分支都导向同一结论，且前提保证至少有一个分支成立。',
  ],
  [
    'sale',
    '反向推断',
    '买书会得券，得券会收提醒。收到提醒就必然买了书吗？',
    'P 买书 · Q 得券 · R 收提醒',
    [imp(p, q), imp(q, r), r],
    p,
    '链式蕴涵只保证从 P 推到 R。提醒还可能与其他活动有关。',
  ],
]
function buildProof([id, name, ask, legend, conditions, conclusion, why]) {
  const vars = legend.includes('R ') ? [p, q, r] : [p, q]
  const rows = Array.from({ length: 2 ** vars.length }, (_, i) => {
    const inputs = vars.map((_, n) => !(i & (1 << (vars.length - 1 - n))))
    const state = Object.fromEntries(vars.map((v, j) => [v, inputs[j]]))
    const results = conditions.map((c) => values(c, state))
    const result = values(conclusion, state)
    return { inputs, results, result, counter: results.every(Boolean) && !result }
  })
  assert(
    rows.some((row) => row.results.every(Boolean)),
    id,
  )
  return {
    id,
    name,
    ask,
    legend,
    vars,
    premises: conditions.map((e) => print(e)),
    conclusion: print(conclusion),
    why,
    rows,
  }
}
const lines = (read, id) =>
  read(id)
    .trim()
    .split(/\r?\n/)
    .filter(Boolean)
    .map((x) => x.split('|'))
export function workshops(read) {
  const examples = lines(read, 'argument')
  const prompts = lines(read, 'debates').map(([id, name, ask, a, b, probe]) => {
    assert(id && name && ask && a && b && probe)
    return { id, name, ask, a, b, probe }
  })
  const proofs = problems.map(buildProof)
  for (const group of [prompts, proofs]) assert.equal(new Set(group.map((p) => p.id)).size, group.length)
  return { prompts, proofs, rubric: train(examples), examples: examples.length }
}
