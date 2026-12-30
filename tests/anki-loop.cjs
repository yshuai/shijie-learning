const assert = require('node:assert/strict')
const S = require('../miniprogram/study')
const now = Date.now(),
  topic = 'junior.math.expand',
  q = S.topic[topic].items[0]
const d = S.blank()
d.goal = 3
const signal = { status: 'risk', at: now - 2000, seen: { [q.id]: now - 3000 } }
Object.defineProperty(d, 'anki', { value: { [topic]: signal } })
let v = S.view(d, now)
assert.equal(v.plan.leader.id, topic)
assert.equal(v.plan.tasks.length, 3)
assert.equal(v.plan.tasks[0].type, '确认前置')
assert.equal(v.plan.untested.length, 2)
assert.equal(v.plan.missing.length, 0)
assert.notEqual(v.plan.tasks[2].row.q.id, q.id)
assert(!v.progress[topic].pass)
assert(!JSON.stringify(d).includes('anki'))
signal.status = 'recall'
v = S.view(d, now)
assert.match(v.plan.leader.label, /迁移/)
assert(!v.progress[topic].verified)
d.events.push({ id: q.id, input: q.answers[0], at: now - 10, hint: false, sure: true })
v = S.view(d, now)
assert.equal(v.events[0].fresh, false)
assert.equal(v.progress[topic].touched, 1)
assert(!v.plan.leader.label.includes('Anki'))
assert.equal(v.plan.tasks.length, 2)
d.events = []
signal.at = now - 35 * 86400000
assert.notEqual(S.view(d, now).plan.leader.id, topic)
signal.at = now - 100
S.setScope(d, 'senior')
assert(S.view(d, now).plan.leader.id.startsWith('senior.'))
console.log('复习证据不会代答、过期、跳过前置、挤占限额或跨越选科')
