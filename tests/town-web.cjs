const assert = require('node:assert/strict')
const withBrowser = require('./browser.cjs')
const T = require('../miniprogram/town')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const base = process.env.SHIJIE_URL || pathToFileURL(path.resolve(__dirname, '../index.html')).href
async function exercise(browser, width) {
  const c = await browser.newContext({ viewport: { width, height: 840 }, timezoneId: 'Asia/Shanghai' })
  const page = await c.newPage(),
    errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(process.env.SHIJIE_URL ? 45000 : 7000)
  await page.clock.install({ time: new Date('2026-12-31T08:00:00Z') })
  const click = (op, n) =>
    page
      .locator('button[data-town="' + op + '"]' + (n == null ? '' : '[data-v="' + n + '"]'))
      .first()
      .click()
  const read = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), T.key)
  const fit = async () =>
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), width + ' overflow')
  const ship = async () => {
    const j = (await read()).job
    const c = T.contracts(j)[j.choice]
    await page.locator('#ctRange').evaluate((el, n) => {
      el.value = n
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }, c.target)
    assert.equal((await read()).job.amount, c.target)
    await click('ship')
    await fit()
    assert.equal((await read()).job.phase, 'report')
  }
  await page.addInitScript(
    ({ k, v }) => {
      if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(v))
    },
    { k: T.key, v: T.blank(31) },
  )
  await page.goto(base + '#academy/town')
  await page.waitForSelector('.ctLots')
  await fit()
  await click('goal', 2)
  assert.equal((await read()).goal, 2)
  await click('goal', 2)
  await click('visit', 0)
  await click('deliver')
  await page.waitForSelector('.ctWarn')
  await click('hint')
  await page.reload()
  await page.waitForSelector('.ctField')
  await fit()
  assert.equal((await read()).job.help[0], 1)
  const j = (await read()).job
  const [x, y] = T.solutions(j).find(([a, b]) => a !== b)
  await click('cell', (y - 1) * j.limit + x - 1)
  await click('deliver')
  await click('revise')
  await click('cell', (x - 1) * j.limit + y - 1)
  await click('deliver')
  await page.reload()
  await page.waitForSelector('[data-town=take]')
  await click('take')
  assert.equal((await read()).skills.tiles.level, 0)
  await click('contract', 1)
  await page.reload()
  await page.waitForSelector('#ctRange')
  assert.equal((await read()).job.choice, 1)
  await fit()
  await ship()
  const saved = await read()
  assert.equal(saved.skills.share.level, 1)
  assert.equal(saved.round, 1)
  await click('home')
  await click('journal')
  assert.match(await page.innerText('#creek'), /明天回访/)
  await click('close')
  await page.clock.fastForward(86400000)
  await page.reload()
  await page.waitForSelector('.ctLots')
  assert.match(await page.innerText('#creek'), /到期换情境/)
  await click('visit', 1)
  const next = (await read()).job
  assert.equal(next.a, 'tiles')
  assert.notEqual(next.goal, j.goal)
  await click('change')
  // Simulate another tab writing between decisions. The stale copy must not overwrite it.
  const alt = await c.newPage()
  await alt.goto(base + '#academy/town')
  await alt.waitForSelector('.ctLots')
  await alt.locator('.ctLots button').nth(2).click()
  await click('visit', 1)
  await page.waitForSelector('#creek [role=alert]')
  assert.equal((await read()).job.site, 2)
  await click('reload')
  await page.waitForSelector('.ctField')
  assert.deepEqual(errors, [])
  await c.close()
}
;(async () => {
  for (const engine of (process.env.SHIJIE_ENGINES || 'chromium').split(',')) {
    await withBrowser(engine, async (b) => {
      for (const width of engine === 'chromium' ? [320, 1200] : [390]) await exercise(b, width)
    })
    console.log(engine, '双人小镇 · 规划、重排、交接断点、装车、次日换题与多窗口冲突通过')
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
