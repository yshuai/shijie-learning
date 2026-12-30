const T = require('../miniprogram/town')
const { stateMachine } = require('../family/server.cjs')
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path')
const d = T.blank(42)
d.land = Array.from({ length: 81 }, () => [0, 0, 0])
d.land[5] = [1, 1, 1]
assert(T.paint(d, 323, 4, 0, 0))
assert.equal(d.land[5][0], 1)
const act = (cell, kind, value, seat = 0, team = 2) =>
  T.construct(d, { cell, kind, value, team, was: T.column(d, cell)[4] }, seat)
assert(act(0, 'add', 1))
assert.equal(T.geometry(d, 0).faces, 5)
assert(act(1, 'add', 2, 1))
assert.equal(T.geometry(d, 0).faces, 8)
assert(act(0, 'add', 3, 1))
assert.equal(T.geometry(d, 0).faces, 12)
assert(!act(0, 'remove', 0))
assert(act(0, 'remove', 0, 1))
assert(act(0, 'plan', 1, 0, 1))
assert(!act(0, 'plan', 2, 1))
assert(act(1, 'plan', 1, 1))
assert(T.geometry(d, 0).complete)
for (let area = 1; area <= 3; area++) {
  const start = area * 81
  assert(act(start, 'preset', area - 1))
  assert(!act(start, 'preset', 0))
  const g = T.geometry(d, area)
  for (const [i, [, goal]] of g.cols.entries())
    for (let z = 0; z < goal; z++) assert(act(start + i, 'add', z % 5, i % 2))
  const done = T.geometry(d, area)
  assert(done.complete)
  assert.equal(done.asym, 0)
  assert.equal(done.volume, done.built[0] + done.built[1])
  assert.equal(
    done.volume,
    done.layers.reduce((a, b) => a + b),
  )
  assert(done.front.includes(6))
}
assert(!act(323 + 1, 'add', 0))
assert(!act(81 + 10, 'add', 5))
assert.deepEqual(T.read(JSON.stringify(d)), d)
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'town18-'))
try {
  const name = path.join(temp, 'town')
  let run = stateMachine(name),
    now = new Date(2026, 1, 8, 10).getTime()
  const poll = (seat = 0, duo = false) => run({ op: 'poll', rev: 1 }, seat, now, duo).limit
  const job = { op: 'construct', cell: 40, kind: 'add', value: 1, was: 0 }
  assert.equal(run(job, 0, now).rev, 1)
  assert(run(job, 1, now).conflict)
  for (let i = 0; i < 90; i++) {
    now += 10000
    poll()
  }
  assert(poll().blocked)
  run = stateMachine(name)
  assert(poll().blocked)
  assert(!poll(1).blocked)
  assert(poll(1, true).blocked)
  assert.equal(run({ ...job, cell: 41 }, 0, now).rev, 1)
  now += 300000
  assert(!poll().blocked)
  for (let i = 0; i < 90; i++) {
    now += 10000
    poll()
  }
  assert(poll().blocked)
  now += 300000
  poll()
  for (let i = 0; i < 60; i++) {
    now += 10000
    poll()
  }
  assert(poll().daily)
  now += 86400000
  assert(!poll().blocked)
} finally {
  fs.rmSync(temp, { recursive: true, force: true })
}
console.log('扩建保档、共同图纸、几何量、顶层保护、三图验收与跨重启休息通过')
