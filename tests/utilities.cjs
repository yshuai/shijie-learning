const assert = require('node:assert/strict')
const T = require('../miniprogram/town'),
  M = T.missions
const d = T.blank(0)
function act(kind, data = {}) {
  return M.act(
    d,
    { kind, slot: 0, was: d.office?.rev[0] || 0, id: d.office?.jobs[0]?.id, ...data },
    kind === 'post' ? 1 : 0,
    T.today(),
  )
}
function pass(pattern) {
  const goal = pattern.padEnd(81, '0')
  assert(act('post', { goal, name: 0, mode: 0 }))
  assert(act('take'))
  assert(act('photo', { value: goal }))
  return d.office.logs[0][0].id
}
const id = pass('11111')
assert(!act('install', { id, site: 1, mat: 0, version: 0 }))
assert(!act('install', { id, site: 0, mat: 2, version: 0 }))
assert(act('install', { id, site: 0, mat: 0, version: 0 }))
const tower = pass('33000000033')
d.stock[2] = 3
assert(!act('install', { id: tower, site: 1, mat: 2, version: 0 }))
assert(act('install', { id: tower, site: 1, mat: 2, version: 1 }))
assert.equal(d.stock[2], 0)
assert.equal(M.utility(d.utilities.plots[1].goal, 1, 2).cap, 24)
assert.equal(M.utility('11011'.padEnd(81, '0'), 0, 0).cap, 0)
for (let n = 0; n < 4; n++) pass('111')
const copy = T.read(JSON.stringify(d))
delete copy.utilities
for (const a of [copy, d]) {
  const go = (op, n) => assert(T.step(a, op, n), op)
  go('visit', 0)
  const j = a.job
  const [w, h] = T.solutions(j)[0]
  go('cell', (h - 1) * j.limit + w - 1)
  go('deliver')
  go('take')
  go('amount', T.contracts(j)[0].target)
  go('ship')
  assert.equal(j.phase, 'report')
  assert(!T.step(a, 'ship'))
  T.read(JSON.stringify(a))
}
const [bridge, water] = d.utilities.plots
assert(bridge.total > 0 && bridge.total <= 4)
assert.equal(water.total, Math.min(24, d.job.x * d.job.y))
assert.equal(d.stock[3] - copy.stock[3], Math.ceil(bridge.total / 3))
assert.equal(d.stock[0] - copy.stock[0], Math.ceil(water.total / 3))
console.log(d.job.service)
