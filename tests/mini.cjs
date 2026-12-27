const assert = require('node:assert/strict')
const { courses, grade } = require('../miniprogram/domain')
assert.equal(courses.length, 8)
const ids = new Set()
let view,
  stored = []
global.Page = (def) => {
  view = def
}
global.wx = {
  pageScrollTo() {},
  setStorageSync(k, v) {
    stored = structuredClone(v)
  },
  getStorageSync() {
    return structuredClone(stored)
  },
}
require('../miniprogram/pages/lab/index')
view.setData = (patch) => Object.assign(view.data, patch)
view.onLoad()
assert.equal(view.data.total, 0)
for (const [i, c] of courses.entries()) {
  assert.equal(c.questions.length, 4)
  for (const [j, q] of c.questions.entries()) {
    assert(!ids.has(q.id))
    ids.add(q.id)
    assert.equal(new Set(q.actions).size, 3)
    assert.equal(new Set(q.checks).size, 3)
    assert.equal(q.hints.length, 3)
    for (let a = 0; a < 3; a++)
      for (let b = 0; b < 3; b++) assert.equal(grade(a, b).ok, a === 0 && b === 0)
    view.begin(i, j)
    assert.equal(view.data.q.id, q.id)
    view.reveal()
    view.submit()
    assert.equal(view.data.result, null)
    view.pick({ currentTarget: { dataset: { k: 'a', n: 1 } } })
    view.pick({ currentTarget: { dataset: { k: 'b', n: 0 } } })
    view.submit()
    assert(!stored[0].ok)
    view.retry()
    view.pick({ currentTarget: { dataset: { k: 'a', n: 0 } } })
    view.pick({ currentTarget: { dataset: { k: 'b', n: 0 } } })
    view.submit()
    assert(stored[0].ok)
    assert(stored[0].repeat)
  }
}
view.onLoad()
assert.equal(view.data.total, 32)
assert.equal(view.data.recent.length, 10)
view.review({ currentTarget: { dataset: { index: 1 } } })
assert(!view.data.result.ok)
console.log('32 cases, 288 possible decision pairs, 64 persisted mock attempts and replay passed')
