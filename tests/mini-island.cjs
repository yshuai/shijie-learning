const assert = require('node:assert/strict')
const fs = require('node:fs')
const S = require('../miniprogram/study')
const F = require('../miniprogram/forge')
const storage = new Map(),
  book = S.blank(),
  id = 'junior.math.absolute.1'
S.submit(book, id, '-11', false, true)
const first = structuredClone(book)
let p
global.Page = (spec) => {
  p = spec
}
global.getCurrentPages = () => [{ book }, p]
global.wx = {
  getStorageSync: (k) => storage.get(k),
  setStorageSync: (k, v) => storage.set(k, v),
  showToast() {},
  pageScrollTo() {},
}
require('../miniprogram/pages/island/index')
p.setData = (obj) => Object.assign(p.data, obj)
const tap = (fn, data) => p[fn]({ currentTarget: { dataset: data } })
p.onLoad({ focus: id })
assert.equal(p.data.k, 'abs')
assert.equal(p.data.mode, 'quiz')
p.type({ detail: { value: '11' } })
p.submit()
assert(p.data.result.echo)
tap('next', { k: 'abs' })
p.hint()
p.type({ detail: { value: p.task.q.answer } })
p.submit()
assert(!p.data.result.win)
tap('profile', { i: 0 })
tap('place', { i: 5 })
assert.equal(p.data.remaining, 5)
p.puzzle()
for (const [i, n] of p.data.sketch.target.entries())
  for (let j = 0; j < n; j++) tap('draw', { op: 'cell', i })
assert(p.data.sketch.ok)
tap('draw', { op: 'continue' })
p.back()
assert.equal(p.data.remaining, 6)
tap('profile', { i: 1 })
assert.equal(p.data.board[5].n, 0)
p.check()
assert.match(p.data.audit, /抽检通过/)
tap('profile', { i: 0 })
assert.equal(p.data.board[5].n, 1)
assert.equal(p.d.stage, 1)
assert.deepEqual(book, first)
assert.equal(F.read(storage.get(F.keyFor(2))).records.length, 2)
for (const [, method] of fs
  .readFileSync('miniprogram/pages/island/index.wxml', 'utf8')
  .matchAll(/bind[a-z]+="(\w+)"/g))
  assert.equal(typeof p[method], 'function')
console.log('小程序 · 错题直达、答案沿用、提示、建造、图纸、档案隔离和本机抽检通过')
