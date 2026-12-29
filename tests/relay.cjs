const assert = require('node:assert/strict')
const T = require('../miniprogram/town')
const go = (d, op, n) => assert(T.step(d, op, n), op)
for (let seed = 0; seed < 32; seed++) {
  let a = T.blank(seed),
    b = T.blank()
  go(a, 'visit', 0)
  const j = a.job
  j.training = [(seed >> 3) & 1, (seed >> 4) & 1]
  const route = (d, i) => {
    const info = T.trail(d.job)
    const x = (seed + i) % 2 ? 3 : 1,
      y = seed & 2 ? 0 : 2
    const moves = (Math.floor(seed / 4) + i) % 2 ? [x, x, y] : [y, y, x]
    for (let k = 3; k < 2 * (info.size - 1); k++) moves.push(k % 2 ? moves[2] : moves[0])
    for (const k of moves) go(d, 'route', k)
    assert(T.trail(d.job).ok)
  }
  route(a, 0)
  const [w, h] = T.solutions(j)[0]
  go(a, 'cell', (h - 1) * j.limit + w - 1)
  go(a, 'deliver')
  const first = T.send(a)
  assert.equal(T.send(a), first)
  assert(!T.step(a, 'take'))
  assert.throws(() => T.receive(a, first))
  assert.throws(() => T.receive(b, first.slice(0, -1)))
  b = T.receive(b, first)
  assert.throws(() => T.receive(b, first))
  go(b, 'take')
  route(b, 1)
  const ship = T.contracts(b.job)[0]
  go(b, 'amount', ship.target)
  go(b, 'ship')
  assert.deepEqual(b.stock, [ship.keep + 3, 0, 0, ship.total - ship.keep + 4])
  assert.deepEqual(
    b.paths.map((t) => t.level),
    [1, 1],
  )
  const second = T.send(b)
  assert.throws(() => T.receive(T.blank(), second))
  a = T.receive(T.read(JSON.stringify(a)), second)
  assert.throws(() => T.receive(a, second))
  go(a, 'home')
  go(a, 'visit', 1)
  assert.equal(T.trail(a.job).size, 5)
  go(a, 'route', 0)
  go(a, 'route', 4)
  const third = T.send(a)
  assert.throws(() => T.receive(b, first))
  b = T.receive(b, third)
  assert.equal(b.job.site, 1)
  assert.equal(b.job.redo[0], 1)
}
console.log('双机交接 · 32 种地形与难度组合、库存、复习、断点、旧码拦截通过')
