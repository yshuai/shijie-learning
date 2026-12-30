const assert = require('node:assert/strict')
const withBrowser = require('./browser.cjs')
const T = require('../miniprogram/town')
const base =
  process.env.SHIJIE_URL ||
  require('node:url').pathToFileURL(require('node:path').resolve(__dirname, '../index.html')).href
async function run(browser) {
  const make = async () => {
    const p = await browser.newPage({ viewport: { width: 375, height: 830 } })
    p.setDefaultTimeout(process.env.SHIJIE_URL ? 30000 : 6000)
    await p.addInitScript(
      ({ key, state }) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(state))
      },
      { key: T.key, state: T.blank(31) },
    )
    await p.goto(base + '#academy/town')
    await p.waitForSelector('.ctLots')
    return p
  }
  const a = await make(),
    b = await make()
  const click = (p, op, n) =>
    p
      .locator('[data-town="' + op + '"]' + (n == null ? '' : '[data-v="' + n + '"]'))
      .first()
      .click()
  const route = async (p, seq, file) => {
    await p.locator('.ctRoute summary').click()
    for (const k of seq) await click(p, 'route', k)
    assert.match(await p.locator('.ctRoute summary').textContent(), /已接通/)
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    if (process.env.TOWN_SHOTS)
      await p.locator('.ctRoute').screenshot({ path: process.env.TOWN_SHOTS + '/' + file + '.png' })
  }
  const pass = async (p, q) => {
    await click(p, 'relay')
    await click(p, 'send')
    const code = await p.locator('#ctOut').inputValue()
    await p.reload()
    await p.waitForSelector('#ctOut')
    assert.equal(await p.locator('#ctOut').inputValue(), code)
    if (!(await q.locator('#ctIn').count())) await click(q, 'relay')
    await q.fill('#ctIn', code)
    await click(q, 'receive')
  }
  await click(a, 'visit', 0)
  await route(a, [3, 3, 0, 0, 3, 0], 'water')
  async function work(page, steps, file) {
    await page.locator('.ctWorks summary').click()
    for (const n of steps) await click(page, 'work', n)
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    if (process.env.TOWN_SHOTS)
      await page.locator('.ctWorks').screenshot({ path: process.env.TOWN_SHOTS + '/' + file + '.png' })
  }
  await work(a, [0, 2, 5], 'power')
  await click(a, 'cell', 16)
  await click(a, 'deliver')
  await pass(a, b)
  await click(b, 'take')
  await route(b, [0, 0, 1, 1, 0, 1], 'truck')
  await work(b, [0, 1, 2, 6], 'factory')
  const d = await b.evaluate((k) => JSON.parse(localStorage.getItem(k)), T.key)
  const c = T.contracts(d.job)[0]
  await b.locator('#ctRange').evaluate((el, n) => {
    el.value = n
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }, c.target)
  await click(b, 'ship')
  await pass(b, a)
  await click(a, 'home')
  const end = await a.evaluate((k) => JSON.parse(localStorage.getItem(k)), T.key)
  assert.equal(end.round, 1)
  assert.equal(end.stock[1], 4)
  assert.equal(end.stock[0], c.keep + 3)
  await a.close()
  await b.close()
}
;(async () => {
  for (const engine of (process.env.SHIJIE_ENGINES || 'chromium').split(',')) {
    await withBrowser(engine, run)
    console.log(engine, '双机接力往返通过')
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
