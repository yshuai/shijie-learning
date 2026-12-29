const assert = require('node:assert/strict')
const fs = require('node:fs')
const S = require('../miniprogram/study')
const catalog = require('../miniprogram/catalog')
const data = JSON.parse(fs.readFileSync('mobile/assets/course.json', 'utf8'))
assert.deepEqual(catalog, data)
assert.deepEqual(
  S.tracks.map((t) => t.units.length),
  [12, 12, 10, 10],
)
assert.equal(S.topics.length, 623)
assert.equal(S.items.length, 12 * S.topics.length)
assert(S.correct(S.item['junior.english.be.5'], 'are，is'))
for (const [id, input, answer] of require('../mobile/test/units.json')) {
  assert.equal(S.correct(S.item[id], input), answer, id + ' ' + input)
}
for (const [id, aliases] of Object.entries(catalog.aliases)) {
  for (const value of aliases) assert(S.correct(S.item[id], value), id + ' ' + value)
}
assert.match(S.diagnosis(S.item['junior.computing.transfer.1'], '24.0 MB'), /字节/)
for (const t of S.topics) {
  assert(t.related.length > 0)
  for (const other of t.related)
    assert(S.topic[other.id].related.some((r) => r.id === t.id && r.ask === other.ask))
}
const time = (offset) => new Date(2026, 5, 1 + offset, 12).getTime()
const d = S.blank()
assert.equal(S.data.examples, 200)
assert.equal(S.signals('我认为……。我认为可以保留复议。')[0].match, '我认为')
assert(S.signals('我认为……。因为。。。有人会说！！！如果？！').every((r) => !r.match))
const progress = (offset = 0) => S.view(d, time(offset))
const a = S.items[0],
  b = S.items[1]
const act = (item, day, answer = item.answers[0], hint = false, sure = true) =>
  S.submit(d, item.id, answer, hint, sure, time(day))
const old = S.blank()
delete old.checks
assert.deepEqual(S.validate(old).checks, {})
for (const tr of S.tracks) {
  const checked = S.blank()
  for (const [i, u] of tr.units.entries()) {
    assert.equal(S.diagnostic(checked, tr.id).next.id, u.id)
    assert.throws(() => S.probe(checked, tr.id, 'invalid', true))
    const choice = i === 1 ? '' : u.check.options[i === 2 || i === 3 ? 1 : 0]
    S.probe(checked, tr.id, choice, i !== 0 && i !== 2)
    assert.deepEqual(S.validate(checked), checked)
    if (i < tr.units.length - 1) assert.equal(S.view(checked, time(0)).next.q.id, a.id)
  }
  const x = S.diagnostic(checked, tr.id)
  assert(x.full)
  assert.equal(x.blind, 1)
  assert.equal(x.skip, 1)
  assert.equal(x.right, tr.units.length - 3)
  assert.deepEqual(
    x.list.slice(0, 5).map((r) => r.rank),
    [0, 1, 2, 3, 4],
  )
  assert.throws(() => S.probe(checked, tr.id, '', false))
  const v = S.view(checked, time(0))
  assert.equal(v.pass, 0)
  assert.equal(v.seen, 0)
  assert.equal(v.plan.leader.id, tr.units[3].check.topic)
  assert(v.plan.path.some((s) => s.s.id === v.next.t.id))
  if (tr.id === 'logic') d.checks.logic = checked.checks.logic
  S.submit(checked, v.next.q.id, v.next.q.answers[0], false, true, time(0))
  if (!v.next.t.chapter) {
    assert.equal(S.view(checked, time(0)).next.q.id, v.next.t.items[1].id)
    assert.equal(S.view(checked, time(1)).next.q.id, v.next.t.items[2].id)
  } else {
    assert.notEqual(S.view(checked, time(0)).next.q.id, v.next.q.id)
    assert(S.view(checked, time(1)).due.some((r) => r.q.id === v.next.t.items[2].id))
  }
  for (const mutate of [
    (o) => (o[0].input = 'zz'),
    (o) => (o[1].sure = true),
    (o) => (o[0].id = 'invalid'),
    (o) => o.push(o[0]),
  ]) {
    const invalid = structuredClone(checked)
    mutate(invalid.checks[tr.id])
    assert.throws(() => S.validate(invalid))
  }
}
const recoveredChecks = d.checks
d.checks = {}
assert.equal(progress().next.q.id, a.id)
for (const q of S.items) {
  for (const answer of q.answers) assert(S.correct(q, answer), q.ask)
  for (const other of q.options.slice(1)) assert(!S.correct(q, other), q.ask)
  if (!q.options.length) assert(Object.keys(q.traps).length > 0, q.id)
  else assert.deepEqual(Object.keys(q.traps).sort(), q.options.slice(1).sort(), q.id)
  for (const [response, advice] of Object.entries(q.traps)) {
    assert(!S.correct(q, response), q.id + response)
    assert.equal(S.diagnosis(q, response), advice)
    assert.equal(S.diagnosis(q, q.answers[0]), '')
  }
  assert(!S.correct(q, ''))
  assert(!S.correct(q, '完全无关的一段文字'))
  assert(q.why.length >= 10, q.id)
  if (q.options.length) assert.deepEqual(S.shuffle(q.options).slice().sort(), q.options.slice().sort())
}
const decimals = [
  ['junior.math.slope.2', '－２．０', true],
  ['senior.math.trig.2', '−.６００', true],
  ['junior.physics.circuit.1', '０．５ 安', true],
  ['junior.physics.circuit.1', '.50A', true],
  ['junior.physics.circuit.1', '5', false],
  ['junior.physics.circuit.1', '0.50001A', false],
  ['junior.physics.circuit.1', '0.5kA', false],
  ['junior.english.simple.2', ' Play ', true],
  ['junior.english.progressive.1', 'ＩＳ    crying ', true],
  ['junior.english.progressive.1', 'iscrying', false],
  ['junior.english.simple.2', 'p l a y', false],
  ['junior.math.number.1', '1 0', false],
  ['junior.computing.sheet.2', '=a3 + b3', true],
  ['junior.computing.bits.2', '01001', false],
  ['junior.math.number.2', '13', false],
]
assert.match(S.diagnosis(S.item['senior.computing.precision.2'], '８０．０ ％'), /分母/)
assert.match(S.diagnosis(S.item['junior.math.similar.1'], '３．０倍'), /边长/)
assert.match(S.diagnosis(S.item['junior.english.passive.1'], 'wasbuilt'), /空格/)
assert.equal(S.diagnosis(S.item['junior.math.similar.1'], '53'), '')
for (const [id, answer, result] of decimals)
  assert.equal(S.correct(S.item[id], answer), result, id + answer)
let r = act(a, 0, a.options[1])
d.events.at(-1).cause = S.causes[0]
assert(!r.last.ok && !r.level && r.wait)
assert.equal(progress().confidentWrong, 1)
assert.equal(progress().next.q.id, b.id)
assert(!act(a, 0).last.own)
assert(act(b, 0).last.own)
assert.equal(progress().pass, 0)
assert.equal(progress().seen, 2)
assert.equal(progress().good, 1)
assert.equal(progress(1).due.length, 2)
const variant = (q, n) => progress(n).by[q.id].band.q
assert.equal(progress(1).next.q.id, S.items[2].id)
assert.equal(act(a, 1).level, 0)
assert.equal(act(variant(a, 1), 1).level, 1)
assert.equal(act(variant(b, 1), 1).level, 2)
assert.equal(act(b, 1).level, 2)
assert.equal(progress(1).pass, 1)
assert.equal(progress(1).stable, 0)
assert.equal(act(variant(a, 2), 2).level, 2)
assert.equal(progress(2).stable, 1)
for (const [day, level, next] of [
  [3, 2, 5],
  [5, 3, 12],
  [12, 4, 26],
  [26, 5, 56],
  [56, 6, 116],
  [116, 6, 176],
]) {
  const row = act(variant(a, day), day)
  assert.equal(row.level, level)
  assert.equal(row.due - S.day(time(0)), next)
}
d.hints[a.id] = S.day(time(117))
assert.equal(act(a, 117).level, 0)
assert.equal(progress(117).pass, 0)
assert(!act(a, 117).last.own)
assert.equal(act(variant(a, 118), 118).level, 1)
d.scope = 'senior'
d.checks = recoveredChecks
assert.equal(progress(118).next.tr.id, 'senior')
d.marks.push(S.topics[0].id)
d.notes[S.topics[0].id] = '只在本机 <b> & “我的笔记”'
d.proofs.push('garden')
d.writing.fair = { text: '我认为可以考虑需求，因为每个人的处境不同。', ticks: ['claim', 'reason'] }
assert.deepEqual(S.validate(JSON.parse(JSON.stringify(d))), d)
for (const mutate of [
  (o) => (o.goal = 7),
  (o) => (o.scope = 'x'),
  (o) => o.proofs.push('__proto__'),
  (o) => (o.events[0].id = 'stale'),
  (o) => (o.events[0].input = 'fake'),
  (o) => (o.events[0].at = -1),
  (o) => (o.events[0].sure = '0'),
  (o) => (o.events[0].drill = 'yes'),
  (o) => (o.writing.fair.text = 'x'.repeat(2501)),
  (o) => (o.writing.fair.ticks = ['???']),
  (o) => (o.notes.constructor = '<img>'),
]) {
  const invalid = structuredClone(d)
  mutate(invalid)
  assert.throws(() => S.validate(invalid))
}
assert.equal(S.view(d, time(118)).pass, 1)
const full = S.blank()
for (const q of S.items) S.submit(full, q.id, q.answers[0], false, true, time(0))
const stats = S.view(full, time(1))
assert.equal(stats.pass, S.topics.length)
assert.equal(stats.completed, 44)
assert.equal(stats.due.length, S.topics.length * 3)
assert.equal(stats.stable, 0)
const long = S.blank()
const sample = { id: a.id, at: time(0), hint: false, sure: false, cause: '', input: a.answers[0] }
long.events = Array.from({ length: 6000 }, () => ({ ...sample }))
S.submit(long, b.id, b.answers[0], false, true, time(1))
assert.equal(long.events.length, 3)
const large = S.blank()
for (let i = 0; i < 6000; i++) {
  const q = S.items[i % S.items.length]
  const at = S.parent(q.id) === S.parent(a.id) ? time(0) : time(61 * Math.floor(i / S.items.length))
  const bad = i === 0
  large.events.push({ ...sample, id: q.id, at, input: bad ? q.options[1] : q.answers[0], hint: q === b })
}
const before = S.view(large, time(0))
S.submit(large, a.id, a.answers[0], false, true, time(0))
assert(large.events.length <= S.items.length * 7)
const after = S.view(S.validate(JSON.parse(JSON.stringify(large))), time(0))
assert(!after.by[a.id].last.own && after.by[a.id].repair)
for (const q of S.items)
  for (const prop of ['level', 'due', 'repair'])
    assert.equal(after.by[q.id][prop], before.by[q.id][prop], q.id + prop)
assert.deepEqual(
  S.data.proofs.map((p) => p.rows.filter((r) => r.counter).length),
  [1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 2],
)
for (const p of S.data.proofs) {
  assert.equal(p.rows.length, 2 ** p.vars.length)
  for (const row of p.rows) assert.equal(row.counter, row.results.every(Boolean) && !row.result)
}
const fixture = {
  inputs: decimals,
  saved: d,
  expected: { pass: 1, today: 118, first: a.id, level: 1, second: b.id, next: progress(118).next.q.id },
}
const practice = S.blank()
const practiceAt = (q, n, input = q.answers[0], hint = false, sure = true) =>
  S.submit(practice, q.id, input, hint, sure, time(n))
practiceAt(S.items[14], -7)
practiceAt(a, -6)
practiceAt(b, -4, b.options[2])
practiceAt(b, -4)
practiceAt(S.items[4], -3)
practiceAt(S.items[12], -2, undefined, true)
practiceAt(S.items[36], 0, S.items[36].options[1], false, false)
practiceAt(S.items[14], 0)
practiceAt(S.items[24], 1)
const w = S.week(practice, S.view(practice, time(0)))
assert.deepEqual(
  w.days.map((v) => v.count),
  [1, 0, 2, 1, 1, 0, 2],
)
assert.deepEqual(
  [w.total, w.active, w.n, w.hits, w.misses, w.assisted, w.sure, w.blind, w.gaps],
  [7, 5, 5, 2, 2, 1, 3, 1, 1],
)
assert.deepEqual(
  w.focus.map((f) => f.rank),
  [2, 3, 0],
)
assert.equal(w.focus[0].recovered, false)
assert.equal(w.focus.at(-1).action, '后来已通过隔日新题')
assert.equal(w.units[0].n, 4)
assert.equal(S.week(S.blank()).total, 0)
const file = 'mobile/test/contract.json'
if (process.argv.includes('--fixture')) fs.writeFileSync(file, JSON.stringify(fixture, null, 2) + '\n')
else {
  const bundled = JSON.parse(fs.readFileSync(file, 'utf8'))
  assert.deepEqual(bundled.inputs, decimals)
  S.validate(bundled.saved)
}
console.log(
  '课程与跨端协议通过 · ' +
    S.items.length +
    ' 道题、44 道方向摸底、12 组推理、错因、延迟复习及 6001 条作答容量测试',
)
