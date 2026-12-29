const assert = require('node:assert/strict')
const fs = require('node:fs')
const S = require('../miniprogram/study')
const now = (n) => new Date(2026, 5, 1 + n, 12).getTime()
const clock = (n) => S.day(now(n))
const view = (d, n = 0) => S.view(d, now(n))
const plan = (d, n = 0) => view(d, n).plan
const count = (dict, n) => assert.equal(Object.keys(dict).length, n)
count(S.grades, 12)
count(S.termsOf, 20)
count(S.terms, 110)
count(S.chapters, 432)
const lessons = S.topics.filter((t) => t.chapter)
assert.equal(lessons.length, 551)
assert.equal(
  lessons.reduce((n, t) => n + t.needs.length, 0),
  808,
)
const gradeTopics = Object.values(S.grades).flatMap((g) => g.topics)
assert.equal(gradeTopics.length, lessons.length)
assert.deepEqual(new Set(gradeTopics), new Set(lessons.map((t) => t.id)))
const seeded = S.blank()
for (const term of Object.values(S.terms)) {
  assert(term.chapters.length >= 2)
  assert.deepEqual(
    term.topics,
    term.chapters.flatMap((id) => S.chapters[id].topics),
  )
  assert.equal(S.report(seeded, term.id).list.length, 0)
  S.setGoal(seeded, term.target)
  for (const id of term.chapters) {
    const c = S.chapters[id],
      info = S.report(seeded, term.id)
    assert.equal(info.next, c)
    assert.equal(S.topic[id].chapter, id)
    assert(!info.full && S.locationOf(id).includes(term.label))
    assert.equal(S.groups[c.target].scope, term.stage)
    S.scan(seeded, id, c.options[0], true, now(0))
  }
  assert(S.report(seeded, term.id).full)
  assert.equal(S.report(seeded, term.id).right, term.chapters.length)
}
assert.deepEqual(S.validate(JSON.parse(JSON.stringify(seeded))), seeded)
assert.equal(view(seeded).pass, 0)
assert.equal(view(seeded).seen, 0)
assert.equal(S.follow('grade-junior.6'), undefined)
assert.equal(S.follow('grade-junior.3').key, 'grade-junior.4')
assert.equal(S.follow('term-junior.math.6'), undefined)
assert.equal(
  S.follow('chapter-junior.math.angle').key,
  S.chapters[S.terms['junior.math.2'].chapters[0]].target,
)
const old = require('../mobile/test/contract.json').saved
const upgraded = S.validate(old)
assert.equal(upgraded.focus, '')
assert.deepEqual(upgraded.scans, {})
assert.deepEqual(upgraded, { ...old, focus: '', scans: {} })
const derivative = 'senior.math.derivative',
  slope = 'junior.math.slope'
const goal = (key = 'topic-' + derivative) => {
  const d = S.blank()
  S.setGoal(d, key)
  return d
}
const answer = (d, id, n, correct = true, hint = false, sure = true) => {
  const q = S.item[id]
  return S.submit(d, id, correct ? q.answers[0] : q.options[1] || '错误答案', hint, sure, now(n))
}
const probe = (d, id, i, sure = true, n = 0) =>
  S.scan(d, id, i < 0 ? '' : S.chapters[id].options[i], sure, now(n))
for (const change of [
  (d) => (d.focus = '__proto__'),
  (d) => (d.focus = 0),
  (d) => (d.scope = 'junior'),
  (d) => (d.scans = null),
  (d) => (d.scans = []),
  (d) => (d.scans.bad = {}),
  (d) => (d.scans[derivative].input = 'x'),
  (d) => (d.scans[derivative].at = -1),
  (d) => (d.scans[derivative].sure = 'no'),
  (d) => (d.scans[derivative].input = ''),
  (d) => (d.scans.constructor = {}),
]) {
  const d = goal()
  probe(d, derivative, 0)
  change(d)
  assert.throws(() => S.validate(d))
}
assert.throws(() => S.setGoal(S.blank(), 'topic-unknown'))
assert.throws(() => S.setScope(S.blank(), 'invalid'))
assert.throws(() => S.scan(S.blank(), derivative, 'invalid', false))
const test = goal()
probe(test, derivative, 1)
probe(test, 'senior.math.counting', -1)
probe(test, 'senior.math.conditional', 0, false)
assert.deepEqual(
  S.report(test, 'senior.math.4').list.map((r) => r.rank),
  [0, 2, 3],
)
assert(!test.scans['senior.math.counting'].sure)
S.setScope(test, 'junior')
assert.equal(test.focus, '')
assert.equal(test.scope, 'junior')
assert.equal(S.validate(test).scope, 'junior')

// Each target gets its own route. A prerequisite may be in another subject
// or a lower grade. It must always precede the parent in the displayed route.
const fresh = goal(),
  v = view(fresh)
for (const t of lessons) {
  const p = S.plan(fresh, v, t.id)
  assert.equal(p.leader.id, t.id)
  assert.equal(p.path.at(-1).s.id, t.id)
  assert.equal(p.untested.length, t.needs.length)
  assert.equal(p.missing.length, 0)
  assert.equal(p.tasks.length, t.needs.length + 2)
  assert.deepEqual(
    p.tasks.slice(0, -2).map((x) => x.row.t.id),
    t.needs,
  )
  assert.equal(p.tasks.at(-1).row.q.id, t.id + '.2')
  for (const step of p.path) if (step.base) assert(S.topic[step.parent].needs.includes(step.s.id))
}
for (const g of Object.values(S.groups)) {
  S.setGoal(fresh, g.key)
  const p = S.plan(fresh, v)
  assert(g.ids.includes(p.leader.id), g.key)
  const qs = p.tasks.map((x) => x.row.q.id)
  assert(qs.length && qs.length <= fresh.goal && new Set(qs).size === qs.length, g.key)
}
const cases = []
function checkpoint(label, d, n = 0) {
  const p = plan(S.validate(d), n)
  const ids = p.tasks.map((x) => x.row.q.id)
  assert.equal(new Set(ids).size, ids.length)
  assert(ids.every((id) => !p.done.some((r) => r.q.id === id)))
  assert(p.tasks.length <= Math.max(0, d.goal - p.done.length))
  const relative = structuredClone(d)
  const calendar = S.outlook(d, now(n))
  assert.deepEqual(d, relative, '预排不能改写学习记录')
  assert.equal(calendar.length, 7)
  for (const [i, date] of calendar.entries()) {
    assert.equal(date.n, i + 1)
    assert.equal(date.at, now(n + i + 1))
    assert(date.list.length <= d.goal)
    assert.equal(date.reviews, date.list.filter((x) => x.review).length)
    assert.equal(new Set(date.list.map((x) => x.id)).size, date.list.length)
  }
  for (const e of [...Object.values(relative.scans), ...relative.events]) e.at = S.day(e.at) - clock(0)
  cases.push({
    label,
    day: n,
    saved: relative,
    expected: {
      leader: p.leader.id,
      title: p.title,
      message: p.message,
      passed: p.passed,
      total: p.total,
      next: p.nextGroup?.key ?? '',
      outside: p.outside,
      path: p.path.map(({ s, parent, blocked }) => [
        s.id,
        parent,
        s.label,
        s.risk,
        s.uncertain,
        blocked,
      ]),
      tasks: p.tasks.map((x) => [x.row.q.id, x.type, x.reason, x.root, x.conditional]),
      later: p.later.map((x) => x.row.q.id),
      done: p.done.map((r) => r.q.id),
      future: p.future.map((x) => [x.n, x.rows.map((r) => r.q.id)]),
      trouble: p.trouble.map((s) => s.id),
      outlook: calendar.map(({ list }) => list.map((x) => [x.id, x.type, x.review])),
    },
  })
  return p
}
const mixed = goal('grade-junior.5')
const survey = S.grades['junior.5']
assert.equal(survey.chapters.length, survey.terms.length)
assert(new Set(plan(mixed).tasks.map((x) => x.row.u.id)).size > 1)
for (const [i, id] of survey.chapters.entries()) {
  probe(mixed, id, i === 2 ? 1 : 0)
  assert.equal(S.report(mixed, S.chapters[id].termId).list.length, 1)
}
assert(S.report(mixed, survey.id).full)
assert.equal(checkpoint('全科抽测记录可用于分册，按错题定起点', mixed).leader.id, survey.chapters[2])
const d = goal()
probe(d, derivative, 1)
let p = checkpoint('导数摸底失误，未知前置各试一题', d)
assert.equal(p.untested.length, 3)
assert.equal(p.path.length, 4)
assert.equal(p.tasks.at(-2).conditional, true)
probe(d, slope, 1, false)
p = checkpoint('跨学段回溯有证据的前置缺口', d)
assert.equal(p.missing[0].s.id, slope)
assert.equal(p.tasks[0].row.t.id, 'junior.math.function')
assert.equal(p.tasks[2].type, '补前置')
answer(d, p.tasks[0].row.q.id, 0, false)
d.events.at(-1).cause = '概念混淆'
p = checkpoint('前置再错会展开更早的基础，当天冻结依赖分支', d)
assert(!p.tasks.some((x) => [slope, derivative].includes(x.row.t.id)))
assert(p.path.at(-1).blocked)
assert(p.path.some((x) => x.s.label.includes('概念混淆')))
answer(d, d.events[0].id, 0)
p = checkpoint('当日订正没有解除间隔复测', d)
assert.equal(p.done.length, 1)
assert(p.path.at(-1).blocked)
assert(p.future[0].rows.some((x) => x.q.id === S.parent(d.events[0].id) + '.3'))
p = checkpoint('第二天恢复，依赖分支放行', d, 1)
assert(!p.path.at(-1).blocked)
const mastered = goal()
for (const id of S.topic[derivative].needs) answer(mastered, id + '.1', -1)
probe(mastered, derivative, 1)
p = checkpoint('前置均已有独立证据，直接练目标', mastered)
assert.equal(p.tasks[0].row.t.id, derivative)
assert.equal(p.missing.length + p.untested.length, 0)
answer(mastered, derivative + '.1', 0)
answer(mastered, derivative + '.2', 0, false)
p = checkpoint('只在迁移出错', mastered)
assert.equal(p.leader.label, '基础对，迁移错')
assert(!p.tasks.length)
p = checkpoint('迁移错题在普通到期复习前', mastered, 1)
assert.equal(p.tasks[0].row.q.id, derivative + '.5')
const assisted = goal('term-junior.math.1')
answer(assisted, 'junior.math.absolute.1', 0, true, true)
p = checkpoint('提示题与同节迁移题不在当天重复', assisted)
assert(!p.tasks.some((x) => x.row.t.id === 'junior.math.absolute'))
assert.equal(p.future[0].n, 1)
p = checkpoint('隔日提示题优先复测', assisted, 1)
assert.equal(p.tasks[0].row.q.id, 'junior.math.absolute.3')
const budget = goal('grade-senior.3')
budget.goal = 3
for (let i = 0; i < 3; i++) answer(budget, S.topics[i].items[0].id, 0)
p = checkpoint('跨方向计入今日目标，任务不超额', budget)
assert(!p.tasks.length)
assert.equal(p.later.length, 6)
p = checkpoint('本地日期翻页，重置今日限额', budget, 1)
assert.equal(p.tasks.length, 3)
assert.equal(p.outside, 3)
const scan = goal('term-senior.math.4')
probe(scan, 'senior.math.counting', 1, false)
probe(scan, 'senior.math.conditional', 1)
probe(scan, derivative, 0)
p = checkpoint('优先有把握却答错的章节点', scan)
assert.equal(p.leader.id, 'senior.math.conditional')
const newer = goal('topic-junior.math.absolute')
answer(newer, 'junior.math.absolute.1', -1)
answer(newer, 'junior.math.absolute.2', -1)
probe(newer, 'junior.math.absolute', 1)
p = checkpoint('较新摸底与已通过记录不一致，保留正式进度', newer)
assert(p.leader.risk && p.passed === 1)
const general = S.blank()
for (const [i, u] of S.track.junior.units.entries())
  S.probe(general, 'junior', u.check.options[i === 3 ? 1 : 0], true)
p = checkpoint('方向摸底也能触发跨章补缺', general)
assert.equal(p.leader.id, S.track.junior.units[3].check.topic)
assert.equal(p.tasks[0].type, '确认前置')
const steady = goal('topic-junior.math.absolute')
for (const q of S.topic['junior.math.absolute'].items) answer(steady, q.id, 0)
p = checkpoint('今日已通过，次日再巩固', steady)
assert.equal(p.tasks.length, 0)
assert.equal(p.future[0].rows.length, 3)
for (const q of S.topic['junior.math.absolute'].items) answer(steady, q.id, 1)
p = checkpoint('两次独立答对，复习间隔延至三天', steady, 1)
assert.equal(p.future[0].n, 3)
const single = goal('topic-junior.math.absolute')
assert.deepEqual(
  S.outlook(single, now(0)).map((x) => x.reviews),
  [2, 1, 0, 2, 1, 0, 0],
)
single.hints['junior.math.absolute.1'] = clock(0)
assert.equal(S.outlook(single, now(0))[0].list[0].type, '隔日复测')
assert.equal(single.events.length, 0)
assert.equal(single.hints['junior.math.absolute.1'], clock(0))
const path = 'mobile/test/route_cases.json'
if (process.argv.includes('--fixture')) fs.writeFileSync(path, JSON.stringify(cases, null, 2) + '\n')
else assert.deepEqual(JSON.parse(fs.readFileSync(path, 'utf8')), cases)
// More than 6,000 distinct schedule changes. Every item can reach level six.
const big = S.blank()
for (const offset of [0, 1, 4, 11, 25, 55, 56])
  for (const q of S.items)
    big.events.push({
      at: now(offset),
      id: q.id,
      input: q.answers[0],
      hint: false,
      sure: true,
      cause: '',
    })
const before = view(S.validate(big), 56)
S.submit(big, S.items[0].id, S.items[0].answers[0], false, true, now(56))
const after = view(S.validate(big), 56)
assert.equal(after.stable, S.topics.length)
assert.deepEqual(
  after.rows.map((r) => [r.level, r.due, r.last.at]),
  before.rows.map((r) => [r.level, r.due, r.last.at]),
)
console.log(
  '教材、依赖图、每日限额、旧档与复习日历通过 · ' +
    lessons.length +
    ' 个知识点，' +
    cases.length +
    ' 组跨端场景',
)
