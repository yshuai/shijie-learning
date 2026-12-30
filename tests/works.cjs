const assert = require('node:assert/strict')
const T = require('../miniprogram/town')
const act = (d, k, n) => assert(T.step(d, k, n), k)
for (let seed = 0; seed < 24; seed++) {
  const base = T.blank(seed)
  act(base, 'visit', 0)
  const j = base.job
  const [x, y] = T.solutions(j)[0]
  act(base, 'cell', (y - 1) * j.limit + x - 1)
  let best = 0
  for (let mask = 0; mask < 8; mask++) {
    const d = T.read(JSON.stringify(base))
    const plan = T.works(d.job)
    let sum = 0,
      ok = true
    for (let i = 0; i < 3; i++) {
      const mode = (mask >> i) & 1
      const s = plan.shifts[i],
        net = (mode ? s.wind : s.sun) - s.need
      if (net < 0) ok = false
      sum += net
      act(d, 'work', i * 2 + mode)
    }
    assert.equal(T.works(d.job).energy, ok ? sum : 0)
    if (sum !== 6) continue
    best++
    act(d, 'deliver')
    const peer = T.receive(T.blank(), T.send(d))
    act(peer, 'take')
    assert.equal(T.works(peer.job).energy, 6)
    for (const k of [6, 7, 0, 1, 2, 6]) act(peer, 'work', k)
    assert.deepEqual(T.works(peer.job).gain, [4, 0])
    act(peer, 'work', 8)
    for (const k of [0, 1, 2, ...(seed & 4 ? [4, 3, 5] : [3, 4, 5])]) act(peer, 'work', k)
    const c = T.contracts(peer.job)[0]
    act(peer, 'ship')
    assert.equal(peer.round, 0)
    act(peer, 'amount', c.target)
    act(peer, 'ship')
    assert(!T.step(peer, 'ship'))
    const home = T.receive(d, T.send(peer))
    assert.deepEqual(home.stock, [c.keep, 2, 2, c.total - c.keep])
    assert.equal(home.paths[2].level, 1)
    assert.equal(home.paths[3].level, 0)
  }
  assert.equal(best, 1)
}
console.log('电网与工厂 · 192 组供电、循环、混合生产、错单、双机结算与复习通过')
