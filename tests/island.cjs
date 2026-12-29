const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const withBrowser = require('./browser.cjs')
const F = require('../miniprogram/forge')
const S = require('../miniprogram/study')
const base = process.env.SHIJIE_URL || pathToFileURL(path.resolve(__dirname, '../index.html')).href
const a = 'junior.math.absolute.1'
async function run(browser, width) {
  const c = await browser.newContext({ viewport: { width, height: 844 }, timezoneId: 'Asia/Shanghai' })
  const p = await c.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(process.env.SHIJIE_URL ? 50000 : 6000)
  const now = Date.UTC(2027, 0, 12, 4)
  await p.clock.install({ time: new Date(now) })
  const d = S.blank()
  for (const id of [a, 'logic.statements.claim.1', a]) {
    const q = S.item[id]
    S.submit(
      d,
      id,
      q.options.length ? q.options.find((x) => x !== q.answers[0]) : '-11',
      false,
      true,
      now - 86400000,
    )
  }
  await p.addInitScript(
    ({ k, d }) => {
      if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(d))
    },
    { k: S.key, d },
  )
  const go = (route) => p.goto(base + '#academy/' + route)
  const act = (name, value, root = '#island') =>
    p
      .locator(root + ' [data-is="' + name + '"]' + (value == null ? '' : '[data-value="' + value + '"]'))
      .first()
      .click()
  const read = (i) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), F.keyFor(i))
  const fit = async () =>
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), width + ' overflow')
  await go('island')
  await p.waitForSelector('.isFeature')
  assert.match(await p.innerText('.isFeature'), /错了 2 次/)
  await act('start', 'abs')
  const first = await p.innerText('.isExercise h2')
  const val = first.match(/\d+/)[0]
  assert(!['11', '17'].includes(val))
  await p.fill('#isAnswer', '11')
  await p.click('#isForm [type=submit]')
  assert.match(await p.innerText('.isResult'), /上次的结果/)
  await act('start', 'abs')
  const second = await p.innerText('.isExercise h2')
  assert.notEqual(second.match(/\d+/)[0], val)
  await act('hint')
  await p.reload()
  await act('start', 'abs')
  assert.equal(await p.innerText('.isExercise h2'), second)
  await p.fill('#isAnswer', second.match(/\d+/)[0])
  await p.click('#isForm [type=submit]')
  assert.match(await p.innerText('.isResult'), /提示后答对/)
  assert.equal((await read(2)).earned, 6)
  await act('home')
  await act('start', 'pair/logic.statements.claim/11')
  const choices = await p.locator('.isInputs label').allTextContents()
  assert.equal(choices.length, 4)
  await p.locator('.isInputs label').first().click()
  await p.click('#isForm [type=submit]')
  await p.waitForSelector('.isResult')
  await fit()
  await act('profile', 0)
  await act('material', 3)
  await act('build', 0, '.isPad')
  assert.equal((await read(0)).board[0], '3')
  await act('puzzle')
  await fit()
  const blueprint = F.sketch(await read(0), 0)
  for (let i = 0; i < 16; i++) for (let j = 0; j < blueprint.target[i]; j++) await act('cell', i, '.isDraw')
  await p.waitForSelector('[data-is="continue"]')
  assert.equal((await read(0)).earned, 7)
  await act('continue')
  await act('clue')
  assert.match(await p.innerText('.isPuzzle'), /列应为/)
  await act('profile', 1)
  assert.equal((await read(1)).board[0], '')
  await act('puzzle')
  assert.match(await p.innerText('.isPuzzle'), /顺时针/)
  await act('home')
  await act('start', 'share')
  await fit()
  await go('island/four')
  await p.waitForSelector('.isKids')
  assert.equal((await read(0)).stage, 1)
  await p.reload()
  await p.waitForSelector('.isKids')
  assert.equal((await read(0)).board[0], '3')
  await p.clock.fastForward(86400000)
  await go('island/' + a)
  await p.waitForSelector('#isAnswer')
  const answer = (await p.innerText('.isExercise h2')).match(/\d+/)[0]
  await p.fill('#isAnswer', answer)
  await p.click('#isForm [type=submit]')
  await p.waitForSelector('.isResult')
  assert((await read(2)).records.at(-1).ok)
  const after = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)), S.key)
  assert.deepEqual(after, d)
  assert.deepEqual(errors, [])
  await c.close()
}
;(async () => {
  for (const engine of (process.env.SHIJIE_ENGINES || 'chromium').split(',')) {
    await withBrowser(engine, async (b) => {
      await run(b, engine === 'chromium' ? 320 : 390)
    })
    console.log(engine, '错题匹配、延迟复测、重组、提示、独立档案、图纸变换、建造与重载通过')
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
