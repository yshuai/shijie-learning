const assert = require('node:assert/strict')
const S = require('../miniprogram/study')
const F = require('../miniprogram/forge')
const sample = F.blank()
sample.salt = 305
const keys = Object.keys(F.rules)
let generated = 0,
  mutations = 0
for (const k of keys) {
  const unique = new Set()
  for (let seed = 0; seed < 1000; seed++) {
    const q = F.compile(k, seed)
    assert(F.audit(q), JSON.stringify(q))
    assert.deepEqual(q, F.compile(k, seed))
    assert(
      q.ask.length >= 7 && !/undefined|NaN|Infinity/.test(q.ask) && (q.english || !/[ABCD]/.test(q.ask)),
      q.ask,
    )
    assert(q.why.includes((q.english ? ' → ' : ' = ') + q.answer))
    unique.add(q.fp)
    generated++
    if (seed >= 20) continue
    for (const change of [
      { answer: String(+q.answer + 1) },
      { ask: q.english ? q.ask.replace('___', 'bad') : q.ask.replace(/\d+/, (n) => String(+n + 1)) },
      { ask: q.ask + '米' },
      { why: q.why + '错' },
      { hint: '错误方法' },
      { fp: '' },
      { seed: -1 },
      { options: ['bad'] },
      { k: 'constructor' },
    ]) {
      assert(!F.audit({ ...q, ...change }), k + ' ' + JSON.stringify(change))
      mutations++
    }
  }
  assert(unique.size >= 15, k + ' 数值变式太少')
}
for (const expr of [
  '0÷0',
  '5÷3',
  '√(−1)',
  '4^90',
  '2+1)',
  '3=3',
  '2×',
  '1.1',
  'process.exit()',
  '9007199254740992',
])
  assert.throws(() => F.evaluate(expr))
assert.equal(F.evaluate('−2×3+(12−4)÷2'), -2)
const now = Date.now(),
  today = F.day(now),
  wrong = (id, at = now) => ({ id, ok: false, at })
let routed = 0,
  joined = 0
const mapped = new Set()
for (const [path, k] of Object.entries(F.lookup)) {
  const [id, slot] = path.split(':')
  const t = S.topic[id]
  const q = t.items.find((q) => q.tier === Number(slot[0]) && q.form === Number(slot[1]))
  assert.equal(F.method(t, q).key.split('@')[0], k, path)
  mapped.add(id)
}
for (const q of S.items) {
  const [row] = F.source([wrong(q.id)], S.topic)
  const task = F.next(sample, row)
  assert(task, q.id)
  assert(F.accepted(task.q, row.pool))
  if (row.pool) {
    joined++
    assert(row.pool.every((p) => p.tier === q.tier && p.method === q.method))
    for (const p of row.pool) for (const a of Object.keys(p.traps)) assert(!S.correct(p, a), p.id)
    const proposals = task.q.ask.split('\n\n').slice(0, 2)
    const ok = proposals.map((s) => {
      const original = row.pool.find((x) => s.startsWith(s.slice(0, 4) + x.ask + '\n'))
      assert(original, s)
      return S.correct(original, s.split('\n提交了「')[1].slice(0, -1))
    })
    assert.equal(task.q.answer, ok[0] ? (ok[1] ? '都符合' : '只有甲符合') : ok[1] ? '只有乙符合' : '都不符合')
    assert(!F.accepted({ ...task.q, why: '错误解析' }, row.pool))
  } else {
    routed++
    assert(!row.skip.includes(task.q.answer))
  }
  const d = structuredClone(sample)
  const result = F.mark(d, row, task, task.q.answer)
  assert(result.win)
  assert.notEqual(F.next(d, { ...row, last: result.record }).q.answer, task.q.answer)
}
const a = 'junior.math.absolute.1',
  b = 'junior.math.absolute.4'
const signals = F.source([wrong(a), wrong(b), wrong(b), wrong(b)], S.topic)
const d = structuredClone(sample)
const plan = (i = 0) => F.plan(d, 2, signals, today + i)
assert.equal(plan()[0].key, 'opposite')
const row = plan()[0],
  task = F.next(d, row)
assert.throws(() => F.mark(d, row, task, '3.4'))
assert.throws(() => F.mark(d, row, { q: { ...task.q, answer: '9' } }, '9'))
assert.equal(d.records.length, 0)
const bad = F.mark(d, row, task, row.old)
assert(!bad.ok && bad.echo)
assert.equal(F.balance(d), 6)
const repeat = (i, help = false) => {
  const r = plan(i).find((r) => r.key === 'opposite')
  const t = F.next(d, r)
  if (help) d.hints[t.q.k] = today + i
  const res = F.mark(d, r, t, t.q.answer, today + i)
  assert(res.ok)
  assert.equal(res.win, !help)
  return plan(i).find((r) => r.key === rKey).count
}
const rKey = 'opposite'
assert.equal(repeat(0), 0)
assert.equal(repeat(1, true), 0)
assert.equal(repeat(1), 0)
assert.equal(repeat(2), 1)
assert.equal(repeat(2), 1)
assert.equal(repeat(3), 2)
assert.equal(plan(3).find((r) => r.key === rKey).due, today + 6)
assert.equal(new Set(d.records.map((e) => e.fp)).size, d.records.length)
assert.equal(F.plan(F.blank(), 2, F.source([wrong(b), wrong(a)], S.topic, a))[0].key, 'abs')
assert.deepEqual(F.read(JSON.stringify(d)), d)
assert.throws(() => F.read('{"board":[]}'))
const exhausted = F.blank()
const pool = F.source([wrong('logic.statements.claim.1')], S.topic)
let rolled = false
for (let i = 0; i < 100; i++) {
  const r = F.plan(exhausted, 2, pool).find((r) => r.pool)
  const task = F.next(exhausted, r)
  const score = F.mark(exhausted, r, task, task.q.answer)
  if (task.repeat) {
    assert(!score.win)
    rolled = true
    break
  }
}
assert(rolled)
for (const i of [0, 1]) {
  const d = F.blank(),
    r = F.plan(d, i, signals)
  assert(!r.some((x) => x.n))
  for (const x of r) assert(F.next(d, x))
  for (let j = 0; j < 6; j++) assert(F.build(d, j, 1))
  assert.equal(F.mission(d).done, 1)
  assert(!F.build(d, 6, 0))
  assert(!F.build(d, 6, 4))
  assert(F.build(d, 0, 4))
  assert.equal(F.balance(d), 1)
  assert.equal(F.mission(d).done, 0)
  assert(!F.build(d, -1, 2))
}
console.log(
  keys.length +
    ' 组规则 · ' +
    generated +
    ' 次编译复算 · ' +
    mutations +
    ' 次错误注入拦截 · ' +
    routed +
    ' 个生成入口（' +
    mapped.size +
    ' 个知识点） · ' +
    joined +
    ' 个同方法重组入口 · 跨日、提示、错因优先与积木检查通过',
)

assert.match(F.selfCheck(13), /本机抽检通过/)
for (let i = 0; i < 1000; i++) {
  const q = F.compile('ladder', i)
  const [length, base] = q.ask.match(/\d+/g).map(Number)
  assert(length <= 100 && base < length && base > 0)
  assert.equal(Number(q.answer) ** 2 + base ** 2, length ** 2)
}
for (const profile of [0, 1]) {
  const d = F.blank()
  for (let i = 0; i < 500; i++) {
    const p = F.sketch(d, profile)
    const target = []
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        target.push(p.base[profile ? (3 - col) * 4 + row : row * 4 + 3 - col])
      }
    }
    assert.notDeepEqual(target, p.base)
    assert.deepEqual(target, p.target)
    assert.equal(p.left, p.total)
    const before = d.earned
    if (i % 2) assert(F.sketchAction(d, profile, 'clue'))
    for (const [j, count] of target.entries()) {
      for (let n = 0; n < count; n++) assert(F.sketchAction(d, profile, 'cell', j))
    }
    assert(F.sketch(d, profile).ok)
    assert(!F.sketchAction(d, profile, 'cell', 1))
    assert.equal(d.earned, before + (i % 2 ? 0 : 1))
    assert(F.sketchAction(d, profile, 'continue'))
    assert.equal(d.stage, i + 1)
  }
}
const two = F.source([wrong('junior.math.similar.1'), wrong('junior.math.similar.7')], S.topic)
assert.equal(two.length, 2)
const same = F.plan(F.blank(), 2, two).filter((x) => x.n)
assert.equal(same.length, 2)
const word = F.plan(F.blank(), 0).find((x) => x.key === 'future')
const field = F.blank()
const verb = F.next(field, word)
assert(F.mark(field, word, verb, verb.q.answer.toUpperCase()).ok)
assert.throws(() => F.mark(field, word, verb, verb.q.answer))
console.log('1,000 个镜像和旋转图纸、情境范围、重复记分、英语大小写、跨层隔离通过')
