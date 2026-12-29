const assert = require('node:assert/strict')
const S = require('../miniprogram/study')
const app = require('../miniprogram/app.json')
const fs = require('node:fs')
let instance,
  lastToast,
  clipboard,
  accept,
  route,
  fail = false
const storage = new Map()
global.Page = (spec) => {
  instance = spec
}
global.wx = {
  pageScrollTo() {},
  showToast({ title }) {
    lastToast = title
  },
  getStorageSync(k) {
    return structuredClone(storage.get(k))
  },
  setStorageSync(k, v) {
    if (fail && k.endsWith('.1')) throw new Error('out of space')
    storage.set(k, structuredClone(v))
  },
  removeStorageSync(k) {
    storage.delete(k)
  },
  showModal({ success }) {
    success({ confirm: accept })
  },
  setClipboardData({ data }) {
    clipboard = data
  },
  navigateTo({ url }) {
    route = url
  },
}
assert.equal(app.pages[0], 'pages/study/index')
require('../miniprogram/pages/study/index')
const p = instance
p.setData = (fields) => {
  p.data = { ...p.data, ...fields }
}
const event = (ds, value) => ({ currentTarget: { dataset: ds }, detail: { value } })
const enter = (to, id = '') => p.navigate(event({ to, id }))
const input = (value) => event({}, value)
p.onLoad()
// Advance an open plan through midnight without waiting for a real device.
const wallClock = Date.now
const setAlarm = global.setTimeout
const clearAlarm = global.clearTimeout
let time = new Date(2026, 11, 31, 23, 59, 59).getTime()
let alarm
Date.now = () => time
global.setTimeout = (f, delay) => (alarm = { f, delay })
global.clearTimeout = (token) => {
  if (token === alarm) alarm = null
}
p.onShow()
assert.equal(alarm.delay, 1250)
S.setGoal(p.book, 'topic-junior.math.absolute')
S.submit(p.book, 'junior.math.absolute.1', '11', false, true, time)
enter('plan')
assert.equal(p.data.today.length, 1)
time += alarm.delay
alarm.f()
assert.equal(p.data.today.length, 0)
assert(p.data.rows[0].sub.includes('到期复习'))
// A scheduled row is a different question and may have no answers of its own.
assert.equal(p.data.rows[0].id, 'junior.math.absolute.3')
const skill = 'junior.math.absolute'
const solve = (n, value = S.item[skill + '.' + n].answers[0]) => {
  enter('quiz', skill + '.' + n)
  assert(!p.data.reserved)
  p.input(input(value))
  p.submit()
}
for (const mode of ['bad', 'good', 'hint', 'early', 'two']) {
  p.book = S.blank()
  S.setGoal(p.book, 'topic-' + skill)
  p.home()
  solve(1, '-11')
  p.cause(event({ value: '漏看条件' }))
  assert.equal(p.data.move.id, skill + '.4')
  solve(1)
  assert.equal(p.data.title, '原题已订正')
  enter('lesson', skill)
  assert.equal(p.data.layers[0].slots[1].status, '留待复测')
  enter('quiz', skill + '.3')
  assert(p.data.reserved && !p.data.ask)
  p.submit()
  assert.equal(p.data.screen, 'quiz')
  if (mode === 'early') {
    p.openEarly()
    p.input(input('17'))
    time += 86400000
    alarm.f()
    assert.equal(p.data.pick, '17')
    p.submit()
    assert.equal(p.data.title, '同层加练答对')
    assert.equal(p.data.move.id, skill + '.4')
    solve(4)
    assert.equal(p.data.title, '同层新题答对')
    assert.equal(p.data.total, 0)
    enter('week')
    assert.deepEqual(p.data.adjacent, { n: 1, hits: 1 })
    assert.equal(p.data.scores[1].ratio, '—')
    enter('review')
    time += 86400000
    alarm.f()
    assert.equal(p.data.rows[0].id, skill + '.3')
    solve(3)
    assert.equal(p.data.title, '旧题轮换答对')
    assert.equal(p.data.total, 1)
    continue
  }
  if (mode === 'two') {
    solve(4, '9')
    enter('lesson', skill)
    assert.equal(p.data.layers[0].slots.filter((q) => q.reserved).length, 2)
    enter('review')
    time += 86400000
    alarm.f()
    enter('quiz', skill + '.3')
    assert(p.data.reserved && !p.data.ask)
    assert.equal(p.data.move.id, skill + '.10')
    solve(10)
    assert.equal(p.data.total, 0)
    enter('review')
    time += 86400000
    alarm.f()
    solve(3)
    assert.equal(p.data.total, 1)
    enter('week')
    assert.equal(p.data.scores[1].ratio, '2/2')
    assert.deepEqual(
      p.data.comparisons.map((pair) => pair.steps.map((x) => x.id)),
      [
        [skill + '.1', skill + '.3'],
        [skill + '.4', skill + '.10'],
      ],
    )
    continue
  }
  solve(4)
  assert.equal(p.data.title, '同层加练答对')
  enter('review')
  assert.notEqual(p.data.rows[0].id, skill + '.3')
  time += 86400000
  alarm.f()
  assert.equal(p.data.rows[0].id, skill + '.3')
  assert(p.data.rows[0].sub.includes('漏看条件'))
  enter('quiz', skill + '.3')
  assert.equal(p.data.purpose, '新题复测')
  if (mode === 'hint') {
    p.reveal()
    p.onLoad()
    enter('quiz', skill + '.3')
    assert.equal(p.data.purpose, '提示练习')
  }
  p.input(input(mode === 'bad' ? '11' : '17'))
  p.submit()
  if (mode === 'bad') {
    assert.match(p.data.contrast, /原题的正确答案/)
    assert(p.data.before.includes(S.item[skill + '.1'].ask))
  }
  assert.equal(p.data.total, mode === 'good' ? 1 : 0)
  enter('week')
  assert.equal(p.data.echoes, mode === 'bad' ? 1 : 0)
  assert.equal(p.data.scores[1].ratio, mode === 'bad' ? '0/1' : mode === 'hint' ? '—' : '1/1')
  assert.equal(p.data.corrections.n, mode === 'hint' ? 0 : 1)
  assert.equal(p.data.corrections.hits, mode === 'good' ? 1 : 0)
  assert.equal(p.data.comparisons.length, p.data.corrections.n)
  if (mode !== 'hint') {
    const pair = p.data.comparisons[0]
    p.togglePair(event({ index: pair.index }))
    assert.equal(p.data.openPair, pair.index)
    assert.equal(pair.steps[0].input, '-11')
    assert.equal(pair.steps[1].input, mode === 'bad' ? '11' : '17')
    assert.equal(pair.steps[0].cause, '漏看条件')
    assert(pair.contrast.includes(S.item[skill + '.1'].method))
    p.togglePair(event({ index: pair.index }))
    assert.equal(p.data.openPair, -1)
  }
}
storage.clear()
p.onHide()
assert.equal(alarm, null)
Date.now = wallClock
global.setTimeout = setAlarm
global.clearTimeout = clearAlarm
p.onLoad()
assert.equal(p.data.screen, 'home')
enter('diagnostic')
assert.equal(p.data.rows.length, 4)
enter('check', 'junior')
p.probe(event({}))
assert.equal(lastToast, '请先选择一个答案')
p.confidence(input(true))
p.select(event({ idx: p.data.options.indexOf(S.track.junior.units[0].check.options[1]) }))
p.probe(event({}))
assert.equal(p.data.sure, false)
p.onLoad()
enter('check', 'junior')
assert(p.data.desc.includes('第 2 / 10'))
for (let n = 1; n < 10; n++) p.probe(event({ mode: 'skip' }))
assert.equal(p.data.full, true)
assert(p.data.rows[0].name.includes('有把握却答错'))
assert.equal(p.book.events.length, 0)
accept = false
p.restart()
assert(p.data.full)
accept = true
p.restart()
assert(!p.data.full)
p.home()
enter('school')
assert.equal(p.data.rows.length, 12)
enter('grade', 'senior.4')
assert.equal(p.data.rows.length, 10)
enter('term', 'senior.math.4')
assert.equal(p.data.sections.length, 4)
const course = 'senior.math.4'
enter('scan', course)
assert(!p.data.full)
p.probe(event({}))
assert.equal(lastToast, '请先选择一个答案')
const missed = S.chapters['senior.math.derivative']
p.select(event({ idx: p.data.options.indexOf(missed.options[1]) }))
p.confidence(input(true))
p.probe(event({}))
p.onLoad()
assert.equal(p.book.focus, 'term-' + course)
enter('scan', course)
assert(p.data.desc.includes('第 2 / 4'))
for (let i = 0; i < 3; i++) p.probe(event({ mode: 'skip' }))
assert(p.data.full)
assert(p.data.rows[0].name.includes('有把握却答错'))
enter('route', missed.id)
assert(p.data.path.some((r) => r.id === 'junior.math.slope'))
p.prioritize(event({ key: 'topic-' + missed.id }))
assert.equal(p.data.screen, 'plan')
assert.equal(p.data.rows.length, 5)
assert.equal(p.data.rows[0].id, 'senior.math.algebra.1')
const currentPlan = JSON.stringify(p.book)
enter('outlook')
assert.equal(p.data.calendar.length, 7)
assert(p.data.calendar[0].lessons.some((e) => e.topic === missed.id))
assert.equal(JSON.stringify(p.book), currentPlan)
p.back()
assert.equal(p.data.screen, 'plan')
p.prioritize(event({}))
assert.equal(p.book.focus, '')
p.home()
enter('scan', course)
p.restart()
assert.deepEqual(p.book.scans, {})
enter('grade', 'junior.1')
enter('scan', 'junior.1')
p.probe(event({ mode: 'skip' }))
assert.equal(p.book.focus, 'grade-junior.1')
p.restart()
enter('track', 'junior')
p.scope(event({ id: 'junior' }))
assert.equal(p.book.focus, '')
p.scope(event({ id: 'junior' }))
p.home()
enter('search')
p.search(input('七上 数学'))
assert.equal(p.data.rows.length, S.terms['junior.math.1'].topics.length)
p.home()
for (const tr of S.tracks) {
  enter('track', tr.id)
  assert.equal(p.data.rows.length, tr.units.length)
  for (const u of tr.units) {
    enter('unit', u.id)
    if (S.termsOf[u.id]) {
      assert.deepEqual(
        p.data.rows.map((r) => r.id),
        S.termsOf[u.id],
      )
      const ids = []
      for (const term of S.termsOf[u.id]) {
        enter('term', term)
        ids.push(...p.data.sections.flatMap((c) => c.topics.map((t) => t.id)))
        p.back()
      }
      assert.deepEqual(
        ids,
        u.topics.map((t) => t.id),
      )
    } else assert.equal(p.data.rows.length, u.topics.length)
    for (const t of u.topics) {
      enter('lesson', t.id)
      assert.deepEqual(
        p.data.layers.map((s) => s.slots.length),
        [4, 4, 4],
      )
      for (const q of t.items) {
        enter('quiz', q.id)
        if (p.data.reserved) {
          assert.equal(p.data.ask, '')
          assert.equal(p.data.options.length, 0)
          assert.notEqual(p.data.move.id, q.id)
          p.openEarly()
        }
        assert.equal(p.data.ask, q.ask)
        if (q.options.length) p.select(event({ idx: p.data.options.indexOf(q.answers[0]) }))
        else p.input(input(q.answers[0]))
        p.submit()
        assert.equal(p.data.screen, 'result')
        assert.equal(p.data.ok, true, q.ask)
        p.back()
      }
      p.back()
    }
    p.back()
  }
  p.home()
}
assert.equal(p.data.pass, S.topics.length)
p.onLoad()
assert.equal(p.book.events.length, S.items.length)
enter('passed')
assert.equal(p.data.rows.length, S.topics.length)
p.home()
enter('quiz', S.items[0].id)
p.submit()
assert.equal(lastToast, '请先填写答案')
p.confidence(input(true))
p.select(event({ idx: p.data.options.indexOf(S.items[0].options[1]) }))
p.submit()
p.cause(event({ value: S.causes[0] }))
assert.equal(p.data.total, 1)
p.home()
enter('review')
assert(p.data.desc.includes('1 次很有把握'))
assert(p.data.rows[0].sub.includes(S.causes[0]))
enter('week')
assert(p.data.desc.includes('提交 ' + (S.items.length + 1) + ' 次'))
assert.equal(p.data.weekUnits.length, 44)
assert.equal(p.data.rows.length, 0)
assert.equal(p.data.days.length, 7)
p.home()
enter('search')
p.search(input('康德'))
assert(p.data.rows.length > 0)
enter('lesson', S.topics[0].id)
p.mark()
p.note(input('自记的笔记'))
p.flushText()
p.home()
enter('saved')
assert.equal(p.data.rows.length, 1)
p.home()
enter('proof', 'garden')
p.test(event({ mode: 'valid' }))
assert.equal(p.book.proofs.length, 0)
p.bit(event({ i: 0 }))
p.test(event({ mode: 'row' }))
assert.deepEqual(p.book.proofs, ['garden'])
p.home()
enter('essay', 'fair')
p.edit(input('我主张对同伴开放，因为这能减少争议。'))
p.analyze()
assert.equal(p.data.analysis.length, 4)
p.tick(input(['claim']))
p.home()
enter('settings')
accept = false
p.archive()
assert(!clipboard)
accept = true
p.archive()
assert.equal(JSON.parse(clipboard).writing.fair.ticks[0], 'claim')
p.raw(input('wrong'))
p.restore()
assert.equal(p.book.events.length, S.items.length + 1)
const old = JSON.parse(fs.readFileSync('mobile/test/contract.json')).saved
const fixture = S.validate(old)
p.raw(input(JSON.stringify(old)))
accept = false
p.restore()
assert.equal(p.book.events.length, S.items.length + 1)
accept = true
p.restore()
assert.deepEqual(p.book, fixture)
p.onLoad()
assert.deepEqual(p.book, fixture)
for (const t of S.topics) p.book.notes[t.id] = '复习'.repeat(380)
const beforeFailure = structuredClone(storage)
fail = true
p.save()
assert(p.data.warning.includes('存储空间'))
assert.deepEqual(storage, beforeFailure)
p.onLoad()
assert.deepEqual(p.book, fixture)
fail = false
// 4.8 million UTF-16 code units is the largest manifest the reader accepts.
// Even a valid import must not overwrite the good slot when it won't fit.
const sample = {
  id: 'junior.math.absolute.1',
  input: '0'.repeat(160),
  at: time,
  cause: '',
  hint: false,
  sure: true,
}
const huge = { ...p.book, events: Array(20000).fill(sample) }
const large = JSON.stringify(huge)
assert(large.length > 4800000)
assert.equal(S.validate(huge).events.length, 20000)
p.raw(input(large))
p.restore()
assert.equal(lastToast, '写入失败，记录未改动')
assert.deepEqual(storage, beforeFailure)
assert.deepEqual(p.book, fixture)
for (const t of S.topics) p.book.notes[t.id] = '复习'.repeat(380)
p.save()
p.onLoad()
assert.equal(Object.keys(p.book.notes).length, S.topics.length)
enter('lab')
p.onUnload()
assert.equal(route, '/pages/lab/index')
const source = fs.readFileSync('miniprogram/pages/study/index.wxml', 'utf8')
for (const match of source.matchAll(/bind[a-z]+="([A-Za-z]+)"/g))
  assert.equal(typeof p[match[1]], 'function', match[1])
console.log(
  '微信小程序 · ' + S.items.length + ' 题正答路径、错题归因、反例、短论、导入导出、分片写入失败恢复通过',
)
