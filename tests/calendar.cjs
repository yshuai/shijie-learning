// Keep an active tab open across midnight. The next calendar day can have
// 23 or 25 hours, and a date change must not clear an answer in progress.
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const withBrowser = require('./browser.cjs')
const S = require('../miniprogram/study')
const base = process.env.SHIJIE_URL || pathToFileURL(path.resolve(__dirname, '../index.html')).href
const examples = [
  ['Asia/Shanghai', '2026-12-31T15:59:00Z', 24, '1 月 1 日'],
  ['America/New_York', '2026-03-08T04:59:00Z', 23, '3 月 8 日'],
  ['America/New_York', '2026-11-01T03:59:00Z', 25, '11 月 1 日'],
]
async function run(browser, example) {
  const [zone, time, hours, label] = example
  const context = await browser.newContext({ timezoneId: zone })
  const page = await context.newPage()
  page.setDefaultTimeout(10000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const id = 'junior.math.absolute.1'
  const d = S.blank()
  S.setGoal(d, 'topic-junior.math.absolute')
  d.current = S.parent(id)
  d.events.push({
    id,
    input: S.item[id].answers[0],
    at: Date.parse(time) - 5000,
    hint: false,
    sure: true,
    cause: '',
  })
  await page.clock.install({ time: new Date(time) })
  await page.addInitScript(
    ({ key, d }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(d))
    },
    { key: S.key, d },
  )
  await page.goto(base + '#academy/plan')
  const plan = page.locator('.acPlanStat')
  assert.match(await plan.innerText(), /今天已练 1 \/ 5/)
  await page.clock.fastForward(90000)
  assert.match(await plan.innerText(), /今天已练 0 \/ 5/)
  assert((await page.locator('.acHeader').first().innerText()).includes(label))
  assert.match(await page.locator('.acTask').first().innerText(), /到期复习/)
  const ms = await page.evaluate(() => Study.untilTomorrow())
  assert(Math.abs(ms / 3600000 - hours) < 0.05, zone + ' ' + time + ' ' + ms)
  const task = page.locator('.acTask').first()
  const target = (await task.getAttribute('href')).split('/').pop()
  assert.notEqual(target, id)
  assert.equal(S.parent(target), S.parent(id))
  assert.equal(S.item[target].tier, S.item[id].tier)
  assert.equal(S.formatOf(S.item[target]), S.formatOf(S.item[id]))
  await task.click()
  assert.equal(await page.locator('#acQuestion').innerText(), S.item[target].ask)
  assert.match(await page.locator('#acPurpose').innerText(), /新题复习/)
  await page.locator('#acInput').fill('11')
  await page.clock.fastForward(ms + 2000)
  assert.equal(await page.locator('#acInput').inputValue(), '11')
  assert.deepEqual(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), S.key), d)
  assert.deepEqual(errors, [])
  await context.close()
}
;(async () => {
  for (const engine of (process.env.SHIJIE_ENGINES || 'chromium').split(',')) {
    await withBrowser(engine, async (browser) => {
      for (const example of examples) await run(browser, example)
    })
    console.log(engine + ' · 跨年、23/25 小时日历、前台自动换日、保留未提交输入通过')
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
