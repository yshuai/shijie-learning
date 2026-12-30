const assert = require('node:assert/strict')
const fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path')
const T = require('../miniprogram/town'),
  M = T.missions
const { stateMachine } = require('../family/server.cjs')
function grid(points) {
  let g = M.empty
  for (const [i, h] of Object.entries(points)) g = M.put(g, +i, h)
  return g
}
const castle = grid({ 30: 2, 31: 1, 39: 3 })
const mirror = grid({ 32: 2, 31: 1, 41: 3 })
const move = grid({ 31: 2, 32: 1, 40: 3 })
const rotated = grid({ 32: 2, 41: 1, 31: 3 })
const repeat = grid({ 30: 1, 31: 1, 39: 3 })
const swap = grid({ 30: 2, 31: 2, 39: 2 })
const go = (goal, work) => M.diagnose(goal, work)
assert.equal(go(castle, castle).skill, null)
assert.equal(go(castle, move).skill, 0)
assert.equal(go(castle, mirror).title, '左右镜像')
assert.equal(go(castle, rotated).title, '顺时针转了 90°')
assert.equal(go(castle, swap).skill, 4)
assert.equal(go(castle, repeat).skill, 3)
assert.equal(go(castle, grid({ 30: 2, 31: 1, 39: 2 })).skill, 2)
assert.equal(go(castle, grid({ 31: 1, 39: 2 })).skill, 0)
assert.deepEqual(go(castle, swap).diff, [
  { i: 31, delta: -1 },
  { i: 39, delta: 1 },
])
assert.equal(go(castle, swap).need, 1)
assert.equal(go(castle, swap).extra, 1)
assert.equal(M.label(0), 'A1')
assert.equal(M.label(80), 'I9')
// Independently verify that no two small solid buildings can satisfy the same printed clues.
const unique = new Map()
for (let n = 1; n < 4096; n++) {
  const s = grid(Object.fromEntries([10, 11, 12, 19, 20, 21].map((i, k) => [i, (n >> (2 * k)) & 3])))
  const { ink, front, right } = M.drawing(s, 3)
  const key = JSON.stringify([ink, front, right])
  assert(!unique.has(key))
  unique.set(key, s)
}
let count = 0
for (let seed = 0; seed < 48; seed++)
  for (let skill = 0; skill < 5; skill++)
    for (let tier = 0; tier <= 3; tier++)
      for (let seat = 0; seat <= 1; seat++) {
        const s = M.variant(seed, seat, skill, tier)
        assert(M.plan(s))
        const g = M.measures(s)
        assert(g.volume <= 50 && g.volume >= 4)
        const view = M.drawing(s, skill)
        assert.equal(new Set(view.map).size, 81)
        const amounts = Array(81).fill(0)
        for (let z = 1; z <= g.height; z++) {
          const layer = M.drawing(s, 2, z).ink
          layer.forEach((v, i) => (amounts[i] += Number(!!v)))
        }
        assert.equal(s, amounts.join(''))
        if (skill === 1) assert.equal(view.map[0], 72)
        if (skill === 3) assert(view.ink.includes('●'))
        if (skill === 4)
          assert.equal(view.volume - view.ink.reduce((n, v) => n + (+v || 0), 0), +s[view.ink.indexOf('?')])
        const h = M.variant(seed + 121, seat, skill, tier)
        const d = go(s, h)
        assert.equal(d.have.volume + d.need - d.extra, d.want.volume)
        let fixed = h
        for (const { i, delta } of d.diff) fixed = M.put(fixed, i, +h[i] + delta)
        assert.equal(fixed, s)
        count++
      }
let d = T.blank(37),
  day = 20000
const command = (slot, kind, rest = {}) => ({
  op: 'mission',
  kind,
  slot,
  id: d.office?.jobs[slot]?.id,
  was: d.office?.rev[slot] || 0,
  ...rest,
})
const action = (seat, slot, kind, payload = {}) => {
  const before = JSON.stringify(d)
  const q = command(slot, kind, payload)
  const success = M.act(d, q, seat, day)
  if (!success) assert.equal(JSON.stringify(d), before)
  else assert(M.valid(d.office))
  return success
}
const post = { mode: 0, name: 0, goal: castle }
const change = (slot, goal) => {
  const s = d.office.jobs[slot].work
  for (let cell = 0; cell < 81; cell++) {
    const n = +goal[cell] - s[cell]
    for (let k = 0; k < Math.abs(n); k++)
      assert(action(slot % 2, slot, 'brick', { cell, delta: Math.sign(n) }))
  }
}
for (const goal of [M.empty, '9'.repeat(81), '1'.repeat(80), [], null, 1, 'a', '<script>'])
  assert(!action(0, 1, 'post', { ...post, goal }))
assert(!action(0, 0, 'post', post))
assert(!action(0, 1, 'post', { ...post, mode: -1 }))
assert(action(0, 1, 'post', post))
assert(action(1, 0, 'post', post))
assert(!action(1, 1, 'brick', { cell: 0, delta: 1 }))
assert(!action(0, 1, 'post', post))
assert(!action(0, 1, 'take'))
assert(action(1, 1, 'take'))
assert(!action(0, 1, 'recall'))
assert(!action(1, 1, 'check'))
assert(!action(0, 1, 'brick', { cell: 0, delta: 1 }))
assert(!action(1, 1, 'brick', { cell: 80, delta: 2 }))
assert(!action(1, 1, 'brick', { cell: 81, delta: 1 }))
assert(!action(1, 1, 'brick', { cell: 80, delta: -1 }))
assert(action(1, 0, 'recall'))
assert(action(1, 0, 'post', post))
assert(action(0, 0, 'return'))
change(1, mirror)
assert(!M.route(d.office, 1).length)
assert(action(1, 1, 'check'))
assert(!action(1, 1, 'check'))
assert(!M.route(d.office, 0).length)
assert.equal(M.route(d.office, 1)[0].skill, 1)
assert.equal(M.route(d.office, 1)[0].due, day)
change(1, move)
assert(action(1, 1, 'check'))
assert.equal(M.route(d.office, 1).length, 1)
change(1, castle)
assert.equal(d.office.jobs[1], null)
const pass = d.office.logs[1][0]
assert.equal(pass.first, mirror)
assert.equal(pass.last, move)
assert.equal(pass.tries, 2)
assert(!action(0, 3, 'practice', { mode: 1 }))
assert(!action(1, 3, 'practice', { mode: 0 }))
assert(action(1, 3, 'practice', { mode: 1 }))
assert(!action(1, 3, 'practice', { mode: 1 }))
assert(action(1, 3, 'help'))
change(3, d.office.jobs[3].goal)
assert.equal(M.route(d.office, 1)[0].level, 0)
assert.equal(M.route(d.office, 1)[0].due, day + 1)
day++
for (const gap of [1, 3, 7, 14, 30, 30]) {
  assert(action(1, 3, 'practice', { mode: 1 }))
  const next = d.office.jobs[3].goal
  assert.notEqual(next, castle)
  assert(!d.office.logs[3].some((j) => j.goal === next))
  change(3, next)
  assert(!action(1, 3, 'practice', { mode: 1 }))
  assert.equal(M.route(d.office, 1)[0].due, day + gap)
  day += gap
}
assert.equal(d.office.logs[3].length, 4)
assert.equal(M.route(d.office, 1)[0].passes, 6)
assert.equal(M.route(d.office, 1)[0].errors, 1)
assert(action(0, 1, 'post', post))
assert(action(1, 1, 'take'))
change(1, mirror)
assert(action(1, 1, 'check'))
assert.equal(M.route(d.office, 1)[0].level, 0)
assert.equal(M.route(d.office, 1)[0].errors, 2)
const code = T.send(d)
assert(!action(1, 1, 'help'))
assert.throws(() => T.receive({ ...T.blank(), office: d.office }, code))
d = T.receive(T.blank(), code)
change(1, castle)
assert.deepEqual(T.read(JSON.stringify(d)), d)
const bad = structuredClone(d)
bad.office.logs[1][0].goal = '0'
assert.throws(() => T.read(JSON.stringify(bad)))
for (let turn = 0; turn < 7; turn++) {
  const v = M.drawing(castle, 1, 1, turn)
  const wrong = v.ink.map((x) => x || 0).join('')
  assert.equal(go(castle, wrong).turn, turn)
  v.map.forEach((i, k) => {
    const a = v.xLabels[k % 9],
      b = v.yLabels[Math.floor(k / 9)]
    assert.equal(isNaN(Number(a)) ? a + b : b + a, M.label(i))
  })
}
// All five misconceptions produce a new, solvable task only for the builder.
// Rejected photos, stale requests and revisions cannot replace a newer model.
for (const [skill, work] of [move, mirror, grid({ 30: 2, 31: 1, 39: 2 }), repeat, swap].entries()) {
  const e = T.blank(65)
  const submit = (seat, kind, fields = {}) =>
    M.act(e, { slot: 1, kind, id: 1, was: e.office?.rev[1] || 0, ...fields }, seat, 105)
  assert(submit(0, 'post', { mode: 0, goal: castle, name: 2 }))
  assert(!submit(1, 'photo', { value: work }))
  assert(submit(1, 'take'))
  assert(!submit(0, 'photo', { value: work }))
  assert(!submit(1, 'photo', { value: M.empty }))
  assert(!submit(1, 'photo', { value: '6'.repeat(82) }))
  assert(submit(1, 'photo', { value: work }))
  assert(!submit(1, 'photo', { value: castle, was: 2 }))
  assert(!submit(1, 'photo', { value: work }))
  assert.equal(e.office.jobs[1].first, work)
  assert(submit(1, 'photo', { value: castle }))
  assert.equal(e.office.logs[1][0].photo, true)
  assert.deepEqual(M.route(e.office, 0), [])
  const t = M.route(e.office, 1)[0]
  assert.equal(t.skill, skill)
  assert(M.act(e, { slot: 3, kind: 'practice', was: 0, mode: t.skill }, 1, 105))
  const drill = e.office.jobs[3]
  assert.equal(drill.mode, skill)
  assert.notEqual(drill.goal, castle)
  assert(M.act(e, { slot: 3, kind: 'photo', was: 1, id: drill.id, value: drill.goal }, 1, 105))
  assert.equal(M.route(e.office, 1)[0].due, 106)
  assert.equal(M.route(e.office, 1)[0].passes, 1)
  assert.deepEqual(T.read(JSON.stringify(e)), e)
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'creek-missions-'))
try {
  const file = path.join(tmp, 'world.json')
  let run = stateMachine(file)
  let now = new Date(2026, 1, 1, 12).getTime()
  const q = { op: 'mission', kind: 'post', slot: 0, was: 0, ...post }
  assert(run({ ...q, player: 1 }, 0, now).conflict)
  assert.equal(run(q, 1, now).rev, 1)
  assert(run(q, 1, now).conflict)
  const take = { op: 'mission', slot: 0, kind: 'take', id: 1, was: 1 }
  assert(!run(take, 0, now).conflict)
  const place = { ...take, kind: 'brick', cell: 30, delta: 1, was: 2 }
  assert(run({ ...place, player: 0 }, 1, now).conflict)
  assert.equal(run(place, 0, now).rev, 3)
  run = stateMachine(file)
  assert(run(place, 0, now).conflict)
  for (let i = 0; i < 90; i++) run({ op: 'poll' }, 0, (now += 10000))
  const held = run({ ...place, was: 3 }, 0, now)
  assert(held.limit.blocked)
  assert.equal(held.town.office.jobs[0].work[30], '1')
  assert.equal(held.rev, 3)
  assert.equal(run({ ...place, was: 3 }, 0, now + 300000).rev, 4)
} finally {
  fs.rmSync(tmp, { recursive: true, force: true })
}
// Two simulated years with every district full. Exercise the real relay size cap,
// enforce new variants and forbid same-day loops across all five practice tracks.
function twoYears() {
  const d = T.blank(1876)
  let day = 20300,
    total = 0,
    drills = 0,
    transfers = 0,
    bytes = 0
  const issue = (s, kind, extra = {}) => {
    const q = { kind, slot: s, id: d.office?.jobs[s]?.id, was: d.office?.rev[s] || 0, ...extra }
    const owner = ['post', 'recall'].includes(kind) ? 1 - s : s % 2
    assert(M.act(d, q, owner, day))
    assert(M.valid(d.office))
  }
  for (let i = 0; i < 324; i++) {
    assert(T.paint(d, i, (i % 9) + 1, i % 2, 0))
    for (let z = 0; z < 6; z++) assert(T.construct(d, { kind: 'add', cell: i, value: z % 5, was: z }, i % 2))
    assert(T.construct(d, { kind: 'plan', cell: i, value: 6, was: 6, team: 2 }, i % 2))
  }
  for (let a = 0; a < 730; a++, day++) {
    for (let k = 0; k < 2; k++) {
      const mode = (a + k) % 5,
        turn = (a + k) % 7,
        goal = M.variant(1500 + a, k, mode, a % 4)
      issue(k, 'post', { mode, goal, turn, name: mode })
      issue(k, 'take')
      if (a % 3 === 1) {
        const s = M.put(goal, 0, +goal[0] === 0 ? 1 : 0)
        issue(k, 'photo', { value: s })
      }
      issue(k, 'photo', { value: goal })
      total++
      let visited = new Set()
      for (;;) {
        let t = M.route(d.office, k)[0]
        if (!t || t.due > day) break
        assert(!visited.has(t.skill))
        visited.add(t.skill)
        issue(k + 2, 'practice', { mode: t.skill })
        const g = d.office.jobs[k + 2]
        assert(g.goal !== goal)
        if (g.mode === 1) assert(M.drawing(g.goal, 1, 1, g.turn).map.some((i, n) => g.goal[i] !== g.goal[n]))
        if (a % 27 === 1) issue(k + 2, 'help')
        issue(k + 2, 'photo', { value: g.goal })
        drills++
      }
    }
    if (a % 10 === 0) {
      const w = T.read(JSON.stringify(d)),
        raw = T.send(w)
      bytes = Math.max(bytes, raw.length)
      assert.deepEqual(T.receive(T.blank(), raw).office, d.office)
      transfers++
    }
  }

  assert.equal(total, 1460)
  assert(drills > 730)
  assert.equal(transfers, 73)
  assert(bytes < 48000)
}
twoYears()
console.log('工程信箱 · ' + count + ' 份变式、4095 组三视图、五类偏差、独立复习、权限、接力与休息锁通过')
