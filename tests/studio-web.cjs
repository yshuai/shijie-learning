const assert = require('node:assert/strict')
const T = require('../miniprogram/town')
const withBrowser = require('./browser.cjs')
const base =
  process.env.SHIJIE_URL ||
  require('node:url').pathToFileURL(require('node:path').resolve(__dirname, '../index.html')).href
async function run(browser) {
  const p = await browser.newPage({ viewport: { width: 375, height: 850 } })
  p.setDefaultTimeout(process.env.SHIJIE_URL ? 30000 : 7000)
  await p.addInitScript(() => {
    window.pair = [0, 1].map((index) => ({
      connected: true,
      index,
      axes: [0, 0],
      mapping: 'standard',
      buttons: Array.from({ length: 16 }, () => ({ pressed: false })),
    }))
    Object.defineProperty(navigator, 'getGamepads', { value: () => window.pair })
  })
  const read = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), T.key)
  const act = (name, n) =>
    p
      .locator('button[data-town="' + name + '"]' + (n == null ? '' : '[data-v="' + n + '"]'))
      .first()
      .click()
  const pad = async (k, i) => {
    await p.evaluate(([k, i]) => (window.pair[k].buttons[i].pressed = true), [k, i])
    await p.waitForTimeout(120)
    await p.evaluate(([k, i]) => (window.pair[k].buttons[i].pressed = false), [k, i])
    await p.waitForTimeout(110)
  }
  const fit = async () => assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await p.goto(base + '#academy/town')
  await act('yard')
  await act('area', 3)
  await act('place', 80)
  assert.equal((await read()).land[323][0], 1)
  await act('studio')
  await fit()
  await act('preset', 2)
  await act('brick', 40)
  await act('brick', 40)
  assert.equal(T.geometry(await read(), 3).volume, 2)
  await act('spin', 1)
  await act('cut', -1)
  await act('tool', 2)
  await act('target', 5)
  await act('assign', 1)
  await act('brick', 42)
  assert.equal((await read()).columns[285][1], 5)
  await p.setViewportSize({ width: 1280, height: 720 })
  await act('tv')
  await p.keyboard.press('f')
  await p.keyboard.press('k')
  let g = T.geometry(await read(), 3)
  assert.deepEqual(g.built, [3, 1])
  await pad(0, 0)
  await pad(1, 0)
  await pad(0, 12)
  await pad(1, 13)
  await pad(0, 0)
  await pad(1, 0)
  g = T.geometry(await read(), 3)
  assert.deepEqual(g.built, [4, 2])
  await pad(1, 9)
  await pad(0, 12)
  assert.equal(T.geometry(await read(), 3).volume, 6)
  await p.keyboard.press('Space')
  await p.evaluate(() => {
    window.pair[1].connected = false
  })
  await p.waitForTimeout(150)
  await p.evaluate(() => {
    window.pair[1].connected = true
  })
  await pad(1, 1)
  await pad(1, 1)
  assert.equal(T.geometry(await read(), 3).volume, 5)
  await p.evaluate(() => {
    const p = JSON.parse(localStorage.getItem('creek.break.v1'))
    p.last = Date.now() - 2000
    p.run = 899900
    localStorage.setItem('creek.break.v1', JSON.stringify(p))
  })
  await p.waitForSelector('.bkBreak')
  await p.keyboard.press('f')
  await p.reload()
  await p.waitForSelector('.bkBreak')
  assert.equal(T.geometry(await read(), 3).volume, 5)
  await p.close()
  // Serve the packaged Mac page under an isolated browser route, never contact a real household.
  const tv = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const origin = 'http://127.0.0.1:39462/'
  const html = require('node:fs')
    .readFileSync(require('node:path').resolve(__dirname, '../mobile/assets/legacy/island.html'), 'utf8')
    .replace('</body>', '<script>enterTown()</script></body>')
  const town = T.blank()
  let rev = 0
  await tv.route(origin + '**', async (route) => {
    const req = route.request()
    if (req.method() === 'GET') return route.fulfill({ contentType: 'text/html', body: html })
    assert.equal(req.headers().authorization, 'Bearer ' + 'a'.repeat(48))
    const q = JSON.parse(req.postData())
    if (q.op === 'construct') {
      assert(T.construct(town, q, q.player))
      rev++
    }
    await route.fulfill({ json: { rev, town, seat: 0, trade: 0 } })
  })
  await tv.goto(origin + '#duo=' + 'a'.repeat(48))
  await tv.waitForSelector('.bkTV', { timeout: 8000 })
  assert.equal(tv.url(), origin + '#duo')
  await tv.keyboard.press('f')
  await tv.keyboard.press('k')
  await tv.waitForFunction(() => document.querySelectorAll('.bkPlayer b')[1].textContent.includes('1'))
  await tv.reload()
  await tv.waitForSelector('.bkTV')
  assert.deepEqual(T.geometry(town, 0).built, [1, 1])
  await tv.close()
}
;(async () => {
  for (const engine of (process.env.SHIJIE_ENGINES || 'chromium').split(',')) {
    await withBrowser(engine, run)
    console.log(engine, '触控、两套键位、模拟手柄、重连与休息锁通过')
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
