const assert = require('node:assert/strict')
const fs = require('node:fs')
const S = require('../miniprogram/study')
const rows = (file) =>
  fs
    .readFileSync(file, 'utf-8')
    .trim()
    .split(/\r?\n/)
    .map((line) => line.split('|'))
const examples = new Set(rows('curriculum/argument.txt').map((x) => x[1]))
const test = rows('tests/argument-eval.txt')
const metrics = Object.fromEntries(
  S.data.rubric.map((r) => [r.id, { name: r.name, tp: 0, fp: 0, fn: 0 }]),
)
const seen = new Set()
let exact = 0
for (const [labels, text] of test) {
  assert(text && !examples.has(text) && !seen.has(text), text)
  seen.add(text)
  const gold = new Set(labels === 'neutral' ? [] : labels.split(','))
  const pred = S.signals(text)
  let same = true
  assert([...gold].every((k) => Object.hasOwn(metrics, k)))
  for (const { id, match } of pred) {
    const m = metrics[id]
    if (gold.has(id)) match ? m.tp++ : m.fn++
    else if (match) m.fp++
    if (gold.has(id) !== !!match) same = false
  }
  if (same) exact++
  else if (process.argv.includes('--errors'))
    console.log({ text, labels, matches: pred.filter((p) => p.match).map((p) => p.match) })
}
const total = { name: '微平均', tp: 0, fp: 0, fn: 0 }
for (const v of Object.values(metrics)) for (const field of ['tp', 'fp', 'fn']) total[field] += v[field]
const pct = (n) => (n * 100).toFixed(1) + '%'
const table = [...Object.values(metrics), total].map((m) => ({
  ...m,
  precision: pct(m.tp / (m.tp + m.fp)),
  recall: pct(m.tp / (m.tp + m.fn)),
}))
assert.equal(examples.size, S.data.examples)
assert.equal(test.length, 80)
console.log(
  '教学样例，共 ' +
    examples.size +
    ' 条训练材料，' +
    test.length +
    ' 条独立编写的回归样例，标签集合完全一致 ' +
    exact +
    ' 条',
)
console.table(table)
assert(
  total.tp / (total.tp + total.fp) >= 0.8 && total.tp / (total.tp + total.fn) >= 0.65,
  '检查提示词的漏判、误判及其原因',
)
