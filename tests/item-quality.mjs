// Cheap authoring checks for two shortcuts: carrying a printed result to
// another form and picking the longest answer without reading the question.
import assert from 'node:assert/strict'
import { catalog } from '../src/catalog.mjs'
import { checkKeys, methods } from '../src/variants.mjs'
import { reviewQuantity } from '../src/units.mjs'

function group(a, b) {
  return [{ items: [a, b].map((s, i) => ({ tier: 1, id: 'example.' + i, answers: [s] })) }]
}
for (const [a, b] of [
  ['12 厘米', '12 cm'],
  ['-6.00', '−6 米'],
  ['75%', '3/4'],
  ['.50', '1/2'],
  ['《新青年》', '《新青年》杂志'],
  ['东北', '东北方'],
  ['？', '问号'],
  ['感叹号', '!'],
  ['A  B', 'ＡＢ'],
]) {
  for (const tier of [1, 2, 3]) {
    const topics = group(a, b)
    topics[0].items[1].tier = tier
    assert.throws(() => checkKeys(topics, {}), /变式答案重复/)
  }
}
assert.throws(() => checkKeys(group('2 m', '200 cm'), { 'example.1': ['2米'] }), /变式答案重复/)
for (const [a, b] of [
  ['x < 0', 'x ≤ 0'],
  ['1/3', '3'],
  ['P ∧ Q', 'P ∨ Q'],
  ['2²', '2'],
  ['上升 10%', '下降 10%'],
]) {
  checkKeys(group(a, b), {})
}

// Misnumbered forms and groups with only one item of a given response
// format would silently prevent an otherwise matched delayed retest.
function sample(rows) {
  const items = Array.from({ length: 4 }, (_, i) => ({
    tier: 1,
    form: i + 1,
    options: i % 2 ? ['a', 'b', 'c'] : [],
  }))
  methods(new Map([['test.topic', { items }]]), '# test\n' + rows)
  return items.map((q) => q.method)
}
assert.deepEqual(sample('topic 1 13|求斜边|求直角边'), ['求斜边', '求直角边', '求斜边', '求直角边'])
assert.throws(() => sample('topic 1 13|求斜边'), /未配对的复测题/)
for (const row of [
  'topic 1 12|跨题型',
  'topic 1 31|倒序编号',
  'topic 1 13|重复步骤|重复步骤',
  'topic 1 13|空白列||错误',
  'topic 1 13|缺失步骤|',
  'topic 1 13|有效的分组\ntopic 1 13|重复标注',
  'topic 1 113|重复编号',
  'other 1 13|知识点未知',
  'topic 2 13|没有题目',
  'topic 1 135|不存在的编号',
]) assert.throws(() => sample(row), { name: 'AssertionError' })

const groups = new Map()
const sentences = new Map()
for (const track of catalog.tracks) {
  for (const unit of track.units) {
    const name = ['philosophy', 'logic'].includes(track.id) ? track.id : unit.id
    const list = groups.get(name) || []
    for (const t of unit.topics) {
      // Also catch a reused exercise *between* tiers: a new Chinese
      // instruction or a story with the same numbers need not be a variant.
      const arithmetic = new Map()
      for (const q of t.items) {
        // MC options are reshuffled. Explain a choice by its content.
        if (q.options.length) {
          const references = [q.why, ...Object.values(q.traps)]
          for (const explanation of references) {
            assert.doesNotMatch(
              explanation,
              /第一(?:项|个选项)|首(?:项|组|句)|[ABCD] ?项|选项 ?[A-D]|(?:^|，)第一(?:组|式|种)/,
              q.id + ' 请用选项内容解释，避免引用打乱前的次序',
            )
            if (!/[.][12]$/.test(q.id)) assert(!explanation.startsWith('第一句'), q.id)
          }
        }
        if (name.endsWith('.english')) {
          const stem = q.ask.split(/\p{Script=Han}/u)[0].toLowerCase().replace(/\W/g, '')
          if (stem.length >= 13) {
            assert(!sentences.has(stem), q.id + ' 与 ' + sentences.get(stem) + ' 英文题干相同')
            sentences.set(stem, q.id)
          }
        }
        const numbers = q.ask.match(/\d+(?:\.\d+)?/g) || []
        const value = reviewQuantity(q.answers[0])
        if (value != null && numbers.length >= 2) {
          const key = numbers.sort().join(',') + '=' + value
          assert(!arithmetic.has(key), q.id + ' 与 ' + arithmetic.get(key) + ' 数值条件和结果相同')
          arithmetic.set(key, q.id)
        }
      }
      for (const q of t.items.slice(2)) {
        if (q.options.length) list.push(q)
      }
    }
    groups.set(name, list)
  }
}

// When tied, give the heuristic its expected credit after shuffling. For
// example two equally long top choices give it half a hit, not a full hit.
function guess(items, select) {
  assert(items.length)
  let hits = 0
  for (const q of items) {
    const lengths = q.options.map((x) => x.length)
    const best = select(...lengths)
    if (q.answers[0].length === best) hits += 1 / lengths.filter((x) => x === best).length
  }
  return hits / items.length
}
const all = [...groups.values()].flat()
const pct = (x) => (100 * x).toFixed(1) + '%'
for (const [name, items] of groups) {
  assert(guess(items, Math.max) < 0.41, name + ' 请检查正确项是否往往最长')
  assert(guess(items, Math.min) < 0.41, name + ' 请检查正确项是否往往最短')
}
const long = guess(all, Math.max)
const short = guess(all, Math.min)
assert(long < 0.37 && short < 0.37)
console.log(
  '新增选择题 ' + all.length + ' 道 · 仅凭长度的预期命中率，选最长 ' + pct(long) + '，选最短 ' + pct(short),
)
