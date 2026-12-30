const fs = require('node:fs')
const assert = require('node:assert/strict')
const T = require('../miniprogram/town'),
  M = T.missions
let page, clipboard
const storage = new Map()
global.Page = (p) => (page = p)
global.wx = {
  getStorageSync: (k) => structuredClone(storage.get(k)),
  setStorageSync: (k, v) => storage.set(k, structuredClone(v)),
  getClipboardData: ({ success }) => success({ data: clipboard }),
  setClipboardData: ({ data }) => {
    clipboard = data
  },
  showModal: (a) => assert.fail(a.content),
  showToast() {},
  pageScrollTo() {},
}
require('../miniprogram/pages/town/index')
page.setData = (fields) => Object.assign(page.data, structuredClone(fields))
// Optional local Developer Tools compiler. Test real WXML conditions and button
// bindings as well as the plain Node handler calls used in portable CI.
let render
if (process.env.SHIJIE_WCC) {
  const xml = require('node:child_process').execFileSync(
    process.env.SHIJIE_WCC,
    ['./pages/town/index.wxml', './pages/town/office.wxml'],
    { cwd: 'miniprogram', encoding: 'utf8' },
  )
  const ctx = { window: {}, console }
  require('node:vm').runInNewContext(xml, ctx)
  render = ctx.$gwx('./pages/town/index.wxml')
}
function buttons(node) {
  const out = []
  if (node.tag === 'wx-button') out.push(node.attr)
  for (const child of node.children || []) if (typeof child === 'object') out.push(...buttons(child))
  return out
}
const action = (op, v, method = 'mail') => {
  if (render && !page.d.outgoing && !page.data.clock?.blocked) {
    const choices = buttons(render(page.data, {}))
    assert(
      choices.some(
        (a) =>
          a.bindtap === method &&
          a['data-op'] === op &&
          (method === 'transfer' || v == null || Number(a['data-v']) === v) &&
          !a.disabled,
      ),
      'Missing active control ' + op + ' ' + v,
    )
  }
  page[method]({ currentTarget: { dataset: { op, v } } })
  assert.equal(page.data.warning, '')
}
for (const file of ['index', 'office']) {
  for (const [, fn] of fs
    .readFileSync('miniprogram/pages/town/' + file + '.wxml', 'utf8')
    .matchAll(/bind[a-z]+="(\w+)"/g))
    assert.equal(typeof page[fn], 'function')
}
const d = T.blank(123)
const q = (kind, was, fields) =>
  assert(M.act(d, { slot: 1, kind, id: 1, was, ...fields }, kind === 'post' ? 0 : 1, T.today()))
q('post', 0, { goal: M.sample, mode: 3, name: 1 })
q('take', 1)
q('brick', 2, { cell: 31, delta: 1 })
clipboard = T.send(d)
page.onLoad()
action('receive', 0, 'transfer')
action('open')
assert.equal(page.data.desk.k, 1)
action('view', 1)
assert.equal(page.data.desk.volume, 1)
assert.equal(page.data.desk.front, '0 0 0 3 1 0 0 0 0')
for (const i of [32, 32, 41, 41, 41]) action('cell', i)
action('check')
assert.equal(page.data.desk.review.skill, 1)
assert.equal(page.data.desk.diff.filter((c) => c.v && !c.axis).length, 4)
action('resume')
action('tool', 1)
for (const i of [32, 32, 41, 41, 41]) action('cell', i)
action('tool', 0)
for (const i of [30, 30, 39, 39, 39]) action('cell', i)
assert.equal(page.data.desk.outcome, '修正后通过')
action('home')
assert.equal(page.data.desk.tracks[0].days, 0)
action('practice', 1)
assert(page.data.desk.legend.includes('左右镜像'))
assert.notEqual(page.d.office.jobs[3].goal, M.sample)
action('help')
const target = page.d.office.jobs[3].goal
for (let i = 0; i < 81; i++) for (let n = 0; n < +target[i]; n++) action('cell', i)
assert.equal(page.data.desk.outcome, '借助提示通过')
action('home')
assert.equal(page.data.desk.tracks[0].days, 1)
action('history', 4)
assert.equal(page.data.desk.review.title, '左右镜像')
action('home')
action('design')
action('example')
action('empty')
action('brush', 2)
action('cell', 17)
action('mode', 2)
action('post')
action('home')
action('role', 0)
action('view', 0)
action('take')
action('layer', 2)
assert.equal(page.data.desk.sheet.find((x) => x.i === 17).v, '■')
action('cell', 17)
action('home')
action('exit')
action('send', 0, 'transfer')
const saved = T.receive(d, clipboard)
assert.equal(saved.office.jobs[0].work[17], '1')
assert.equal(saved.office.logs[1][0].tries, 1)
assert.equal(saved.office.tracks[1][1].passes, 0)
const code = storage.get(T.key)
action('open')
assert.equal(page.data.desk, null)
assert.equal(storage.get(T.key), code)
const limit = T.pace(null)
limit.used = 2400000
storage.set('creek.break.v1', limit)
storage.set(T.key, JSON.stringify(saved))
page.onLoad()
page.clock()
action('open')
assert.equal(page.data.desk, null)
assert(page.data.clock.daily)
console.log('微信工程信箱 · 跨端接力、交验、镜像变式、换席出图、分层与休息锁通过')
