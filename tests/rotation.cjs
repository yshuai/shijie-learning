// Evidence must follow the skill and tier, even if the learner opens any
// question directly. The same checkpoints run on a second implementation.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const S = require('../miniprogram/study')
const createRotation = require('../miniprogram/rotation')
const now = (n) => new Date(2026, 5, 1 + n, 12).getTime()
const local = (n) => S.day(now(n))
const wrong = (q) => q.options[1] || Object.keys(q.traps)[0]
const id = 'junior.math.absolute'
const key = (n) => id + '.' + n
const start = () => {
  const d = S.blank()
  S.setGoal(d, 'topic-' + id)
  return d
}
function answer(d, n, day, ok = true, hint = false) {
  const q = S.item[key(n)]
  return S.submit(d, q.id, ok ? q.answers[0] : wrong(q), hint, true, now(day))
}
const cases = []
for (const topic of ['junior.physics.speed', 'senior.english.whose', 'senior.geography.sun']) {
  for (const i of [0, 1]) {
    const d = S.blank()
    const q = S.topic[topic].items[i]
    S.submit(d, q.id, q.answers[0], false, false, now(0))
    const peer = S.view(d, now(0)).progress[topic].bands[1 - i]
    assert.equal(peer.q.id, topic + (i ? '.3' : '.5'))
    assert(!S.correct(peer.q, q.answers[0]))
  }
}
function snapshot(label, d, n) {
  const v = S.view(S.validate(d), now(n))
  const p = v.progress[id]
  const w = S.week(d, v)
  const expected = {
    score: p.score,
    mastery: S.mastery(p),
    stable: p.stable,
    verified: p.verified,
    touched: p.touched,
    challenge: v.challenge,
    next: p.next.q.id,
    bands: p.bands.map((r) => [
      r.q.id,
      r.type,
      r.label,
      r.level,
      r.anchor && r.due - local(0),
      r.repair,
      r.corrected,
      r.problem?.id || '',
      r.another?.id || '',
      r.proof?.id || '',
      r.used,
      r.practice.q.id,
      S.preview(r.next),
      S.preview(r.practice),
      S.step(r).label,
      S.guide(r.next),
      r.forms.map((slot) => S.variant(slot).status),
    ]),
    due: v.due.map((r) => r.q.id),
    repairs: v.repairs.map((r) => r.q.id),
    tasks: v.plan.tasks.map((x) => [x.row.q.id, x.type]),
    history: v.events.map((e) => [
      e.id,
      e.ok,
      e.own,
      e.swap,
      e.adjacent,
      e.fresh,
      e.afterMiss,
      S.evidence(e),
      S.contrast(e),
      e.error,
      e.baseline,
      e.echo,
    ]),
    feedback: v.events.length ? S.feedback(v.by[v.events.at(-1).id], now(n)) : null,
    week: [
      w.echoes,
      w.n,
      w.hits,
      w.misses,
      w.assisted,
      w.gaps,
      w.tests,
      w.afterMiss,
      w.adjacent,
      w.rotated,
      w.afterCorrection,
      w.comparisons.map((x) => x.index),
      w.focus.slice(0, 5).map((x) => [x.id, x.action]),
    ],
  }
  const saved = structuredClone(d)
  for (const e of saved.events) e.at = S.day(e.at) - local(0)
  for (const id in saved.hints) saved.hints[id] -= local(0)
  cases.push({ label, day: n, saved, expected })
  return { v, p, w }
}

const d = start()
const error = answer(d, 1, 0, false)
assert(error.wait && error.band.problem === error.last && error.band.fresh)
d.events[0].cause = '漏看条件'
assert(!answer(d, 1, 0).last.own)
let { v, p, w } = snapshot('即时订正不撤销复测', d, 0)
assert(p.bands[0].corrected && !p.pass)
assert.equal(v.plan.tasks.length, 0)
assert.match(v.plan.leader.label, /漏看条件.*已订正/)
assert.equal(v.plan.future[0].rows[0].q.id, key(3))
assert(!answer(d, 1, 1).last.own)
;({ v, p, w } = snapshot('次日重复原题也不放行', d, 1))
assert.equal(p.bands[0].level, 0)
assert.equal(v.plan.tasks[0].row.q.id, key(3))
assert.equal(w.tests.n, 0)
const retest = answer(d, 3, 1)
assert(retest.last.own && retest.last.afterMiss && retest.last.swap)
answer(d, 2, 1)
;({ v, p, w } = snapshot('换题通过，仍要巩固', d, 1))
assert(p.pass && !p.stable && !p.verified)
assert.equal(v.plan.tasks[0].type, '综合挑战')
assert.deepEqual(w.afterMiss, { n: 1, hits: 1 })
assert.deepEqual(w.afterCorrection, { n: 1, hits: 1 })
assert.equal(w.comparisons[0].status, '订正后答对')
assert.deepEqual(
  w.comparisons[0].steps.map((s) => s.id),
  [key(1), key(3)],
)
assert.equal(w.comparisons[0].steps[0].cause, '漏看条件')
assert.equal(w.comparisons[0].steps[0].input, d.events[0].input)
assert.equal(w.focus[0].action, '后来已通过隔日新题')
assert(!answer(d, 7, 1, false).last.own)
;({ v, p } = snapshot('挑战失误不锁住基础和迁移', d, 2))
assert(p.pass && !v.plan.leader.risk)
assert.equal(v.plan.tasks[0].row.q.id, key(12))
answer(d, 12, 2)
answer(d, 4, 2)
assert(!answer(d, 10, 2).last.swap)
answer(d, 5, 2)
;({ v, p, w } = snapshot('两层都有隔日新题证据', d, 2))
assert(p.stable && p.verified && v.challenge === 1)
assert.deepEqual(w.tests, { n: 4, hits: 4 })
assert.deepEqual(w.afterMiss, { n: 2, hits: 2 })
assert.deepEqual(w.afterCorrection, { n: 1, hits: 1 })
assert.equal(w.comparisons[0].status, '换题答对')
assert.equal(w.comparisons[1].status, '订正后答对')
assert.equal(p.bands[0].type, '旧题轮换')
assert.equal(p.bands[0].q.id, key(1))
assert(!answer(d, 4, 5).last.own)
assert(answer(d, 1, 5).last.own)
;({ v, p, w } = snapshot('旧题轮换单独记，不抬高新题统计', d, 5))
assert.deepEqual(w.tests, { n: 4, hits: 4 })
assert.deepEqual(w.rotated, { n: 1, hits: 1 })
assert(p.verified && p.bands[0].level === 3)
answer(d, 1, 6, false)
;({ p, w } = snapshot('再次失误清除本层验证', d, 7))
assert(!p.verified && !p.stable && !p.pass && p.bands[1].proof)
assert.equal(p.bands[0].q.id, key(3))
;({ w } = snapshot('七天外的旧题不变成首答', d, 13))
assert.equal(w.n, 0)
assert.equal(w.afterCorrection.n, 0)
assert.equal(w.comparisons.length, 0)
const eager = start()
answer(eager, 1, 0, false)
assert.equal(S.view(eager, now(0)).progress[id].bands[0].practice.q.id, key(4))
assert(!answer(eager, 10, 0).last.own)
const drill = answer(eager, 3, 0)
assert(!drill.last.own && !drill.last.swap && drill.wait)
;({ v } = snapshot('当天加练换一道，明天再换一题', eager, 1))
assert.equal(v.plan.tasks[0].row.q.id, key(4))
assert(!answer(eager, 3, 1).last.own)
assert(!answer(eager, 1, 1).last.own)
answer(eager, 4, 1, false)
;({ v, p, w } = snapshot('换题仍错，先补漏再轮换', eager, 2))
assert.equal(p.bands[0].type, '旧题轮换')
assert.deepEqual(w.afterMiss, { n: 0, hits: 0 })
assert.deepEqual(w.adjacent, { n: 1, hits: 0 })
assert.equal(v.plan.tasks[0].row.q.id, key(10))
assert(answer(eager, 10, 2).last.own)
;({ p, w } = snapshot('一处轮换答对，先前的另一处错题还在', eager, 2))
assert(!p.bands[0].proof && p.bands[0].level === 0 && p.bands[0].repair)
assert.equal(p.bands[0].problem.id, key(1))
assert.equal(p.bands[0].q.id, key(3))
assert.deepEqual(w.rotated, { n: 1, hits: 1 })
assert(answer(eager, 3, 3).last.own)
;({ p, w } = snapshot('两处分别轮换后恢复进度，不算新题验证', eager, 3))
assert(!p.bands[0].proof && p.bands[0].level === 1)
assert.deepEqual(w.rotated, { n: 2, hits: 2 })
const split = start()
answer(split, 1, 0, false)
answer(split, 4, 0, false)
assert(answer(split, 1, 0).last.correction)
;({ v, p } = snapshot('两种做法都错，各预留一道匹配题', split, 0))
assert.equal(p.bands[0].practice.q.id, key(4))
assert.equal(p.bands[0].another.id, key(1))
assert.equal(S.variant(v.by[key(1)]).status, '已订正')
for (const n of [3, 10]) assert(S.variant(v.by[key(n)]).reserved)
;({ v, p } = snapshot('到期只打开一处，另一处仍预留', split, 1))
assert(!S.variant(v.by[key(10)]).reserved && S.variant(v.by[key(3)]).reserved)
assert.match(S.guide(v.by[key(3)]), /另一处错题/)
assert.equal(v.plan.tasks[0].row.q.id, key(10))
assert(answer(split, 10, 1).last.own)
;({ p, w } = snapshot('换题通过第一处，不放行另一处', split, 1))
assert.equal(w.focus[0].id, key(1))
assert.equal(w.focus[1].id, key(4))
assert.match(w.focus[1].action, /已通过隔日新题，同层还有待复测的题/)
assert.equal(S.variant(p.bands[0].forms[2]).status, '新题通过')
assert.equal(p.bands[0].level, 0)
assert.equal(p.bands[0].problem.id, key(1))
assert.equal(p.bands[0].q.id, key(3))
assert(!p.bands[0].proof && p.bands[0].corrected && p.bands[0].wait)
assert.deepEqual(w.afterCorrection, { n: 0, hits: 0 })
assert(answer(split, 3, 2).last.own)
;({ p, w } = snapshot('两处各自换题通过，分别回看原题', split, 2))
assert(p.bands[0].proof && p.bands[0].level === 1)
assert.deepEqual(w.afterMiss, { n: 2, hits: 2 })
assert.deepEqual(w.afterCorrection, { n: 1, hits: 1 })
assert.deepEqual(
  w.comparisons.map((x) => x.steps.map((y) => y.id)),
  [
    [key(1), key(3)],
    [key(4), key(10)],
  ],
)
const multiple = start()
answer(multiple, 1, 0, false)
answer(multiple, 4, 0, false)
answer(multiple, 10, 1, false)
;({ p } = snapshot('其中一处用完新题，优先复测有新题的一处', multiple, 2))
assert.equal(p.bands[0].q.id, key(3))
assert.equal(p.bands[0].another.id, key(10))
assert(answer(multiple, 3, 2).last.own)
assert(answer(multiple, 4, 3).last.own)
;({ p } = snapshot('一处新题一处旧题，只计轮换通过', multiple, 3))
assert(!p.bands[0].proof && p.bands[0].level === 1)
const assist = start()
assist.hints[key(3)] = local(0)
assert(S.hinted(assist, key(1), local(0)))
assert(!S.hinted(assist, key(2), local(0)))
assert(answer(assist, 1, 0).last.hint)
;({ v, p } = snapshot('关闭提示页后同层当天仍是辅助练习', assist, 1))
assert.equal(v.plan.tasks[0].row.q.id, key(4))
assert(S.hinted(assist, key(3), local(1)))
assert(!S.hinted(assist, key(4), local(1)))
assert(answer(assist, 3, 1).last.hint)
assert(!S.hinted(assist, key(3), local(1)))
assert(!answer(assist, 4, 1).last.own)
;({ w } = snapshot('提示后加练当天没有新题验证', assist, 1))
assert.equal(w.tests.n, 0)
const transfer = start()
answer(transfer, 3, 0)
answer(transfer, 5, 0, false)
answer(transfer, 6, 0, false)
;({ w } = snapshot('同知识点多个迁移错误只报一个缺口', transfer, 1))
assert.equal(w.gaps, 1)
assert.equal(w.focus.filter((x) => x.rank === 0).length, 2)
const delayed = start()
answer(delayed, 1, 0)
answer(delayed, 3, 1)
answer(delayed, 1, 4)
;({ v, p } = snapshot('还有新题时不能用旧题抢先通过', delayed, 4))
assert.equal(p.bands[0].level, 2)
assert.equal(v.plan.tasks[0].row.q.id, key(4))
const repeat = start()
answer(repeat, 1, 0, false)
answer(repeat, 1, 0)
const secondMiss = answer(repeat, 3, 1, false)
assert.match(S.contrast(secondMiss.last), /原题已改对，换题后又出错/)
;({ p, w } = snapshot('订正后仍失手，比较前后两次', repeat, 1))
assert.deepEqual(w.afterMiss, { n: 1, hits: 0 })
assert.equal(p.bands[0].problem.i, 2)
assert(!p.bands[0].another)
const mixed = start()
answer(mixed, 1, 0, false)
answer(mixed, 3, 1, true, true)
answer(mixed, 4, 1)
;({ p } = snapshot('错题与提示题分别保留，仍有新题', mixed, 2))
assert.equal(p.bands[0].q.id, key(10))
assert(!answer(mixed, 1, 2).last.own)
assert(answer(mixed, 10, 2).last.own)
;({ p, w } = snapshot('提示后答对不同做法的新题，保留原来的错处', mixed, 2))
assert.equal(p.bands[0].problem.id, key(1))
assert(!p.bands[0].proof && p.bands[0].repair)
assert.deepEqual(w.afterMiss, { n: 0, hits: 0 })
assert.deepEqual(w.adjacent, { n: 1, hits: 1 })
assert(answer(mixed, 3, 3).last.own)
;({ p, w } = snapshot('轮换同一步骤通过，只恢复进度', mixed, 3))
assert(!p.bands[0].proof && !p.bands[0].repair)
assert.deepEqual(w.rotated, { n: 1, hits: 1 })
const consumed = start()
answer(consumed, 1, 0, false)
answer(consumed, 3, 0)
;({ p } = snapshot('同类题提前做完，提醒这次检验的范围', consumed, 1))
assert(p.bands[0].next.adjacent)
assert.match(S.guide(p.bands[0].next), /原做法/)
assert(answer(consumed, 4, 1).last.adjacent)
;({ p, v, w } = snapshot('另做同层新题之后，回来轮换原做法', consumed, 2))
assert.equal(p.bands[0].q.id, key(3))
assert(v.by[key(3)].eligible && !v.by[key(10)].eligible)
assert.equal(w.comparisons[0].status, '同层新题答对')
assert(answer(consumed, 3, 2).last.own)
;({ p } = snapshot('轮换已清除错处，剩余新题留给下次', consumed, 3))
assert(!p.bands[0].repair && !p.bands[0].proof)
assert.equal(p.bands[0].q.id, key(10))
const echo = start()
answer(echo, 1, 0, false)
answer(echo, 1, 0)
const again = S.submit(echo, key(3), '１１.０', false, true, now(1))
assert(again.last.echo && !again.last.own)
assert.match(S.contrast(again.last), /你可能记住了/)
;({ w } = snapshot('新题答成前题答案，提示可能沿用旧结果', echo, 1))
assert.equal(w.echoes, 1)
answer(echo, 3, 1)
;({ w } = snapshot('一周前的原题和后来的订正不覆盖复测当时的答案', echo, 7))
assert.deepEqual(w.afterCorrection, { n: 1, hits: 0 })
assert.equal(w.comparisons[0].steps[1].input, '１１.０')
assert.equal(w.comparisons[0].steps[0].id, key(1))
assert.equal(w.comparisons[0].status, '订正后仍出错')
const many = start()
for (const t of S.topics.slice(0, 6)) {
  const q = t.items[0]
  S.submit(many, q.id, wrong(q), false, false, now(0))
  S.submit(many, q.id, q.answers[0], false, false, now(0))
}
for (const [i, t] of S.topics.slice(0, 6).entries()) {
  // The third and fourth concepts test the same step on form 4, not 2.
  const q = t.items[[2, 2, 9, 9, 2, 2][i]]
  assert.equal(q.method, t.items[0].method)
  S.submit(many, q.id, q.answers[0], false, false, now(1))
}
;({ w } = snapshot('对照只展开最近五组，汇总仍覆盖六次错后复测', many, 1))
assert.deepEqual(w.afterCorrection, { n: 6, hits: 6 })
assert.deepEqual(
  w.comparisons.map((x) => x.index),
  [17, 16, 15, 14, 13],
)
const overnight = start()
answer(overnight, 1, 0, false)
assert(!S.submit(overnight, key(4), S.item[key(4)].answers[0], false, true, now(1), true).last.own)
;({ v } = snapshot('跨午夜提交提前加练，仍保留到期新题', overnight, 1))
assert.equal(v.plan.tasks[0].row.q.id, key(3))
const alternate = start()
answer(alternate, 1, 0, false)
answer(alternate, 1, 0)
const extra = S.view(alternate, now(1)).by[key(4)]
assert(!extra.eligible && extra.other)
assert.match(S.guide(extra), /只算加练/)
assert.equal(S.preview(extra), '同层加练')
const other = answer(alternate, 4, 1)
assert(other.last.other && !other.last.own && !other.last.swap)
assert.match(S.feedback(other, now(1)).body, /仍待复测/)
;({ v, p, w } = snapshot('手选同层但不同解法的题，不清除原错误', alternate, 1))
assert(!p.bands[0].proof && p.bands[0].corrected)
assert.equal(w.afterCorrection.n, 0)
assert.equal(v.plan.tasks[0].row.q.id, key(3))
assert(answer(alternate, 3, 1).last.own)
;({ v, p, w } = snapshot('改做同解法的新题后完成复测', alternate, 1))
assert.equal(w.afterCorrection.hits, 1)
assert.equal(p.bands[0].proof.id, key(3))
const pending = start()
answer(pending, 1, 0, false)
pending.hints[key(3)] = local(0)
;({ v, p } = snapshot('匹配题打开过提示，其他做法不能代替', pending, 1))
assert.equal(p.bands[0].q.id, key(3))
assert(!v.by[key(3)].eligible && !v.by[key(4)].eligible)
assert(!answer(pending, 3, 1).last.own)
;({ v, p } = snapshot('提示题作答后仍有未做的同层新题', pending, 2))
assert.equal(p.bands[0].q.id, key(4))
assert(v.by[key(4)].eligible)
const archived = start()
answer(archived, 1, 0, false)
answer(archived, 4, 0, false)
answer(archived, 1, 0, true, true)
answer(archived, 4, 0)
const subset = createRotation({
  tracks: [{ units: [{ topics: [S.topic[id]] }] }],
  periods: S.periods,
  correct: S.correct,
  day: S.day,
})
archived.events = subset.compact(archived, local(15))
assert.deepEqual(archived.events.at(-2).carry, [3, 1])
;({ p } = snapshot('压缩导出后两种做法仍分别待查', archived, 15))
assert.equal(p.bands[0].another.id, key(1))
assert(answer(archived, 10, 15).last.own)
assert(answer(archived, 3, 16).last.own)
answer(archived, 10, 17, false)
answer(archived, 10, 17)
archived.events = subset.compact(archived, local(31))
;({ p } = snapshot('清理旧记录后不把已解决的另一处带回来', archived, 31))
assert.equal(p.bands[0].another, null)
assert.equal(p.bands[0].q.id, key(4))
for (const carry of [null, [1, 2, 3], ['2'], [0], [5], {}]) {
  const broken = structuredClone(archived)
  broken.events[0].carry = carry
  assert.throws(() => S.validate(broken))
}
const file = 'mobile/test/rotation_cases.json'
if (process.argv.includes('--fixture')) fs.writeFileSync(file, JSON.stringify(cases, null, 2) + '\n')
else assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), cases)

// Exercise every possible wrong starting form in every track. The proposed
// retest must differ in both ID and answers, but keep the level and skill.
const all = S.view(S.blank()).rows
for (let i = 0; i < 4; i++) {
  const d = S.blank()
  for (const band of all) {
    const q = band.forms[i].q
    d.events.push({ id: q.id, input: wrong(q), hint: false, sure: true, cause: '', at: now(0) })
  }
  const waiting = S.view(d, now(0))
  const v = S.view(S.validate(d), now(1))
  assert.equal(v.due.length, S.topics.length * 3)
  for (const band of v.due) {
    const a = band.forms[i].q,
      b = band.q
    assert.equal(band.problem.id, a.id)
    assert.equal(S.parent(a.id), S.parent(b.id))
    assert.equal(a.tier, b.tier)
    assert.equal(S.formatOf(a), S.formatOf(b))
    assert(a.method && a.method === b.method, a.id)
    assert(!S.guide(band.next).includes(a.method), a.id)
    for (const row of band.forms) {
      const exact = row.q.method === a.method && S.formatOf(row.q) === S.formatOf(a)
      assert.equal(row.eligible, row.q !== a && exact, row.q.id)
    }
    const today = waiting.by[a.id].band
    assert.equal(today.q.id, b.id)
    assert.notEqual(today.practice.q.id, a.id)
    assert.notEqual(today.practice.q.id, b.id)
    assert(!today.practice.eligible && band.next.eligible)
    assert.equal(S.preview(band.next), '新题复测')
    assert.notEqual(a.id, b.id)
    for (const answer of a.answers) assert(!S.correct(b, answer), a.id)
    for (const answer of b.answers) assert(!S.correct(a, answer), b.id)
    assert(band.fresh)
  }
}

// Prefer a matching operation within a tier, but never sacrifice a new
// question just to reuse a sibling whose answer the student already knows.
for (const [a, b] of [
  [4, 10],
  [10, 4],
  [2, 6],
  [5, 11],
]) {
  const d = S.blank()
  const start = 'junior.math.geometry.' + a
  const expected = 'junior.math.geometry.' + b
  const miss = S.submit(d, start, '0', false, false, now(0))
  assert.equal(miss.band.q.id, expected)
  assert(!S.guide(miss.band.next).includes(miss.q.method))
  const tested = S.submit(d, expected, miss.q.answers[0], false, false, now(1))
  assert(tested.last.echo && S.contrast(tested.last).includes(miss.q.method))
  assert(![start, expected].includes(tested.band.q.id))
  assert(tested.band.fresh)
}

// Every ordered pair of errors, including two attempts at the same item.
// Check both the reserved slots and the path to the first recovery.
let total = 0,
  siblings = 0
function trial(b, first, next, engine) {
  const index = b.forms.map((x) => x.q),
    a = index[first],
    z = index[next]
  const miss = (q, at) => ({ id: q.id, input: wrong(q), at, hint: false, sure: false, cause: '' })
  const e = [miss(a, 1), miss(z, 1)]
  const test = (day) => engine.replay({ events: e, hints: {} }, day).rows[b.tier - 1]
  const pairs = (q, v) => q.method === v.method && q.options.length === v.options.length
  const different = !pairs(a, z)
  total++
  if (different) siblings++
  const w = test(1)
  if (different) {
    assert.equal(w.another?.id, a.id)
    assert.equal(w.problem.id, z.id)
    assert.equal(w.forms.filter((x) => S.variant(x).reserved).length, 2)
    assert(!S.variant(w.practice).reserved)
  } else assert(!w.another)
  let passed = false
  for (let due = 2; due <= 4; due++) {
    const dueState = test(due)
    const r = dueState.next,
      q = r.q
    const origin = S.item[dueState.problem.id]
    assert(r.eligible)
    assert(!r.saved && r.ready && !r.other)
    assert.notEqual(origin.id, q.id)
    const unseen = dueState.forms.filter((slot) => !slot.first && pairs(origin, slot.q))
    if (unseen.length) assert(unseen.includes(r))
    assert.notEqual(q.id, dueState.last.id)
    assert(!origin.answers.some((x) => S.correct(q, x)))
    e.push({ id: q.id, input: q.answers[0], at: due, hint: false, sure: true, cause: '' })
    const after = test(due)
    if (different) {
      assert(!r.last)
      assert.equal(after.repair, due === 2)
      assert(pairs(origin, q))
    }
    if (r.adjacent) {
      assert(!after.proof && after.repair && after.problem.id === origin.id)
    }
    if (!after.repair) {
      assert.equal(after.level, 1)
      if (r.last) assert(!after.proof)
      passed = true
      break
    }
  }
  assert(passed, a.id + ' ' + z.id)
}
for (const t of S.topics) {
  const engine = createRotation({
    tracks: [{ units: [{ topics: [t] }] }],
    periods: S.periods,
    correct: S.correct,
    day: (at) => at,
  })
  const v = engine.replay(S.blank(), 0)
  for (const b of v.rows) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) trial(b, i, j, engine)
}
assert.equal(total, 29904)
assert.equal(siblings, 12008)

// Stress the transition boundaries, including retakes after hints, old
// errors before a long streak, duplicate days and reports after compaction.
let seed = 42
const roll = (n) => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) % n
const state = (s) => [
  s.level,
  s.due,
  s.q.id,
  s.practice.q.id,
  s.anchor?.at,
  s.anchor?.id,
  s.problem?.id,
  s.problem?.at,
  s.another?.id,
  s.another?.at,
  s.proof?.at,
  s.miss?.at,
  s.repair,
  s.corrected,
  s.last.ok,
  s.last.own,
  s.last.swap,
  s.forms.map((x) => [x.corrected, x.eligible, x.saved]),
]
for (const t of [S.topics[0], S.topic[id]]) {
  const engine = createRotation({
    tracks: [{ units: [{ topics: [t] }] }],
    periods: S.periods,
    correct: S.correct,
    day: (at) => at,
  })
  seed = 42
  for (let i = 0; i < 7000; i++) {
    const annotated = i >= 3500
    if (i === 3500) seed = 42
    const d = S.blank()
    let today = 0
    for (let j = 0, n = 15 + roll(180); j < n; j++) {
      const q = t.items[[0, 2, 3, 9][Math.floor((roll(101) * 4) / 101)]]
      today += annotated
        ? roll(101) < 13
          ? roll(180)
          : roll(101) < 51
            ? 0
            : 1
        : roll(101) < 39
          ? roll(90)
          : roll(4)
      const ok = roll(101) < (i % 2 ? 95 : 72)
      d.events.push({
        id: q.id,
        input: ok ? q.answers[0] : wrong(q),
        at: today,
        hint: roll(101) < (i % 3 ? 3 : 12),
        sure: false,
        cause: annotated && roll(101) < 8 ? '漏看条件' : '',
      })
    }
    const ref = annotated ? today : today + 10
    const before = state(engine.replay(d, ref).rows[0])
    d.events = engine.compact(d, ref)
    if (!annotated) assert(d.events.length <= 28)
    assert.deepEqual(state(engine.replay(d, ref).rows[0]), before, '压缩后复习进度变化 ' + i)
    if (i % 5 === 0) {
      d.events = engine.compact(d, ref + 31)
      assert.deepEqual(state(engine.replay(d, ref).rows[0]), before, '再次压缩后进度变化 ' + i)
    }
  }
}
console.log(
  '隔日换题通过 · 7,476 种错题起点、29,904 组连续错题、14,000 组长期记录、' + cases.length + ' 组跨端场景',
)
