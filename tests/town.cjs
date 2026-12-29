const assert = require('node:assert/strict')
const fs = require('node:fs')
const T = require('../miniprogram/town')
const F = require('../miniprogram/forge')
const date = T.today(new Date(2026, 11, 31, 14))
const reload = (d) => T.read(JSON.stringify(d))
const action = (d, op, n, at = date) => assert(T.step(d, op, n, [], at), op)
const book = (k, weak = false) => ({
  records: [
    { k, ok: !weak, day: date - 3 },
    { k, ok: !weak, day: date - 2 },
  ],
})
let lessons = [book('boxes', true), book('water', true)]
const chosenTown = T.blank(6)
action(chosenTown, 'goal', 2)
assert.equal(T.recommend(chosenTown) % 3, 2)
chosenTown.stock = [20, 0, 20, 20]
action(chosenTown, 'build', 2)
assert.equal(chosenTown.goal, -1)
assert.deepEqual(chosenTown.stock, [12, 0, 8, 2])
const a = T.blank(42)
assert.equal(T.create(a, 0, lessons, date).a, 'boxes')
assert.equal(T.create(a, 0, lessons, date).b, 'water')
assert.deepEqual(T.create(a, 0, [book('tiles'), book('share')], date).depth, [2, 2])
assert.equal(T.profile(a, 0, [], date)[0].k, 'tiles')
assert.equal(T.today(new Date(2027, 0, 1, 1)), date + 1)
assert.throws(() => T.read('{"v":1}'))
assert.throws(() => reload({ ...a, stock: [-1, 0, 0, 0] }))
assert(!T.step(a, 'build', 0))
assert(!T.step(a, 'visit', 9))
assert(!T.step(a, 'fair'))
action(a, 'visit', 0)
assert(!T.step(a, 'ship'))
action(a, 'deliver')
assert(a.job.notice)
assert(!T.step(a, 'change'))
const place = (d, x, y, time = date) => {
  action(d, 'cell', (y - 1) * d.job.limit + x - 1, time)
  action(d, 'deliver', 0, time)
  assert.equal(d.job.phase, 'handoff')
}
const [x, y] = T.solutions(a.job).find(([x, y]) => x !== y)
place(a, x, y)
const q = T.describe(a).quantity
action(a, 'revise')
assert.deepEqual(a.skills, {})
place(a, y, x)
assert.notEqual(q, T.describe(a).quantity)
action(a, 'take')
assert.equal(a.skills.tiles.failed, 1)
assert.equal(a.skills.tiles.level, 0)
assert.equal(a.skills.tiles.due, date + 1)
const c = T.contracts(a.job)
assert(c[0].keep > c[1].keep)
action(a, 'amount', c[0].target)
action(a, 'ship')
assert.equal(a.skills.share.level, 1)
assert.equal(a.skills.share.due, date + 1)
assert.equal(T.profile(a, 0, [], date)[0].k, 'fence')
assert.equal(T.profile(a, 0, [], date + 1)[0].k, 'tiles')
const b = T.blank(6)
action(b, 'visit', 1)
action(b, 'hint')
action(b, 'hint')
assert(T.describe(reload(b)).hint.includes('试试'))
place(b, ...T.solutions(b.job)[0])
action(b, 'take')
action(b, 'ship')
assert(b.job.notice)
assert.equal(b.round, 0)
action(b, 'contract', 1)
action(b, 'amount', T.contracts(b.job)[1].target)
action(b, 'ship')
assert.equal(b.skills.share.level, 0)
assert.equal(b.skills.tiles.level, 0)
assert.equal(b.skills.tiles.due, date + 1)
// Isolate retrieval dates and verify increasing spacing without counting early repeats.
const spaced = T.blank(15)
for (const [n, offset] of [0, 1, 4, 11, 25, 55].entries()) {
  const day = date + offset
  for (const k of ['fence', 'boxes', 'water', 'linear'])
    spaced.skills[k] = { level: 1, due: day + 75, attempts: 1, failed: 0, seen: [], last: day - 1, round: 0 }
  action(spaced, 'visit', n % 6, day)
  assert.equal(spaced.job.a, 'tiles')
  assert.equal(spaced.job.b, 'share')
  place(spaced, ...T.solutions(spaced.job)[0], day)
  action(spaced, 'take', 0, day)
  action(spaced, 'amount', T.contracts(spaced.job)[0].target, day)
  action(spaced, 'ship', 0, day)
  assert.equal(spaced.skills.tiles.due, day + [1, 3, 7, 14, 30, 30][n])
  assert.equal(spaced.skills.share.due, spaced.skills.tiles.due)
  action(spaced, 'home', 0, day)
}
let count = 0,
  plans = 0
const methods = new Set()
for (let seed = 0; seed < 80; seed++) {
  let d = T.blank(seed)
  for (let n = 0; n < 48; n++) {
    const day = date + Math.floor(n / 2)
    const site = T.recommend(d)
    action(d, 'visit', site, day)
    const j = d.job
    methods.add(j.a)
    methods.add(j.b)
    const pool = T.solutions(j)
    assert(pool.length)
    for (const [x, y] of pool) {
      assert(T.valid(j, x, y))
      if (j.a === 'fence') assert.equal(j.goal, 2 * (x + y))
      else assert.equal(j.goal, x * y)
      if (j.a === 'boxes') assert.equal(x, j.pack)
      plans++
    }
    place(d, ...pool[(seed + n) % pool.length], day)
    d = reload(d)
    assert.equal(d.job.phase, 'handoff')
    action(d, 'take', 0, day)
    const [pub, sale] = T.contracts(d.job)
    assert(pub.keep > sale.keep)
    for (const p of [pub, sale]) {
      const answers = []
      for (let n = 0; n <= p.total; n++) {
        const ok =
          j.b === 'linear'
            ? p.fixed + n * p.count === p.total
            : j.b === 'water'
              ? n * p.sold === (p.total - n) * p.public
              : n * p.parts === p.total * p.public
        if (ok) answers.push(n)
      }
      assert.deepEqual(answers, [p.target])
      assert.equal(p.raw, j.x * j.y + (j.west ? j.y : j.x))
      assert.equal(p.total, p.raw + p.extra)
      assert(p.extra >= 0 && p.extra < p.parts)
      count++
    }
    const i = (seed + n) % 2
    action(d, 'contract', i, day)
    const chosen = [pub, sale][i]
    assert(!T.step(d, 'amount', chosen.total + 1))
    action(d, 'amount', chosen.target, day)
    d = reload(d)
    const before = d.stock.slice()
    action(d, 'ship', 0, day)
    assert.equal(d.round, n + 1)
    assert.equal(d.job.phase, 'report')
    assert.equal(d.stock[3] - before[3], chosen.total - chosen.keep + d.built[3] * 8)
    for (let r = 0; r < 3; r++)
      assert.equal(d.stock[r] - before[r], (site % 3 === r ? chosen.keep : 0) + d.built[r] * 2)
    assert(!T.step(d, 'ship'))
    d = reload(d)
    action(d, 'home', 0, day)
    for (let k = 0; k < 4; k++) {
      if (T.cost(d, k).can) {
        action(d, 'build', k)
        assert(!T.step(d, 'build', k))
      }
    }
    if (T.fair(d).can) action(d, 'fair')
    assert(d.stock.every((x) => x >= 0))
  }
  assert(d.built.every(Boolean), seed)
  assert(d.fairs > 0, seed)
  assert.equal(d.log.length, 30)
}
assert.equal(methods.size, 6)
const store = new Map()
let page
global.wx = {
  getStorageSync: (k) => store.get(k),
  setStorageSync: (k, v) => store.set(k, v),
  pageScrollTo() {},
}
global.Page = (p) => (page = p)
require('../miniprogram/pages/town/index')
page.setData = (fields) => Object.assign(page.data, fields)
const tap = (op, v) => page.action({ currentTarget: { dataset: { op, v } }, detail: { value: v } })
page.onLoad()
tap('visit', 0)
const [w, h] = T.solutions(page.d.job)[0]
tap('cell', (h - 1) * page.d.job.limit + w - 1)
tap('deliver')
page.onLoad()
assert.equal(page.data.j.phase, 'handoff')
tap('take')
tap('amount', page.data.m.contract.target)
tap('ship')
tap('home')
tap('log')
assert.equal(page.data.records.length, 1)
assert(!store.has(F.keyFor(0)))
store.set(T.key, 'other')
tap('visit', 1)
assert(page.data.warning)
assert.equal(store.get(T.key), 'other')
for (const [, fn] of fs
  .readFileSync('miniprogram/pages/town/index.wxml', 'utf8')
  .matchAll(/bind[a-z]+="(\w+)"/g))
  assert.equal(typeof page[fn], 'function')
console.log(
  '溪湾镇 · ' +
    plans +
    ' 张规划图、' +
    count +
    ' 份合同、80 座小镇各 48 单、跨年间隔、分工、库存与微信交接通过',
)
