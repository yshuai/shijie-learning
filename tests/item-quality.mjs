// Cheap authoring checks for two shortcuts: carrying a printed result to
// another form and picking the longest answer without reading the question.
import assert from 'node:assert/strict'
import { catalog } from '../src/catalog.mjs'
import { checkKeys } from '../src/variants.mjs'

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
  ['A  B', 'ＡＢ'],
]) {
  assert.throws(() => checkKeys(group(a, b), {}), /同档变式答案重复/)
}
for (const [a, b] of [
  ['x < 0', 'x ≤ 0'],
  ['1/3', '3'],
  ['P ∧ Q', 'P ∨ Q'],
  ['2²', '2'],
  ['上升 10%', '下降 10%'],
]) {
  checkKeys(group(a, b), {})
}

const groups = new Map()
for (const track of catalog.tracks) {
  for (const unit of track.units) {
    const name = ['philosophy', 'logic'].includes(track.id) ? track.id : unit.id
    const list = groups.get(name) || []
    for (const t of unit.topics) {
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
