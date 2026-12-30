const assert = require('node:assert/strict')
const T = require('../miniprogram/town')
require('./browser.cjs')('chromium', async (b) => {
  const p = await b.newPage({ viewport: { width: 375, height: 820 } })
  p.on('pageerror', console.error)
  p.setDefaultTimeout(4000)
  await p.goto(
    require('node:url').pathToFileURL(require('path').resolve('index.html')).href + '#academy/town',
  )
  const tap = (op, n) =>
    p
      .locator('[data-town="net' + op + '"]' + (n == null ? '' : '[data-v="' + n + '"]'))
      .first()
      .click()
  const read = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)).net, T.key)
  await tap('Toggle')
  await tap('Start', 1)
  assert.deepEqual(T.network(await read()).served, [3, 3, 3])
  assert.equal(await p.locator('animateMotion').count(), 3)
  await tap('Storm')
  const n = (await read()).cells.indexOf(2)
  assert(n >= 0)
  await tap('Seat', 1)
  await tap('Tool', 2)
  await tap('Cell', n)
  assert.equal((await read()).fixes, 1)
  await tap('Layer', 1)
  await tap('Tool', 1)
  await tap('Cell', 7)
  assert(!T.network(await read()).pump)
  await tap('Layer', 2)
  assert.equal(await p.locator('animateMotion').count(), 0)
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  console.log('Mobile network OK')
}).catch((e) => {
  console.error(e)
  process.exitCode = 1
})
