// Exercise real routes, controls, local storage and day boundaries. Do not
// use the UI's recommendation to compute the expected test question.
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const path = require('node:path')
const withBrowser = require('./browser.cjs')
const S = require('../miniprogram/study')
const base = process.env.SHIJIE_URL || pathToFileURL(path.resolve(__dirname, '../index.html')).href
const topic = 'junior.math.absolute'
const q = (n) => S.item[topic + '.' + n]
const starting = new Date('2026-12-30T04:00:00Z')

async function run(browser, width, mode) {
  const context = await browser.newContext({
    viewport: { width, height: 820 },
    timezoneId: 'Asia/Shanghai',
  })
  try {
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.setDefaultTimeout(7000)
    await page.clock.install({ time: starting })
    const d = S.blank()
    S.setGoal(d, 'topic-' + topic)
    await page.addInitScript(
      ({ d, key }) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(d))
      },
      { d, key: S.key },
    )
    const read = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), S.key)
    const contents = (s) => page.locator(s).first().innerText()
    const body = () => contents('.school')
    const action = (s) =>
      page
        .locator('[data-school="' + s + '"]')
        .first()
        .click()
    const visible = async (sel) => {
      await page.waitForSelector(sel)
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        width + 'px overflow on ' + page.url(),
      )
    }
    const open = async (route, sel) => {
      await page.goto(base + '#academy/' + route)
      await visible(sel)
    }
    const click = async (n, selector = '') => {
      await page
        .locator(selector + 'a[href="#academy/quiz/' + q(n).id + '"]')
        .first()
        .click()
    }
    const fill = async (n, answer = q(n).answers[0]) => {
      await visible('#acQuestion')
      assert.equal(await contents('#acQuestion'), q(n).ask)
      await page.fill('#acInput', answer)
      await page.locator('#acQuiz button[type="submit"]').click()
      await visible('.acMore')
    }
    const nextDay = () => page.clock.fastForward(86400000)
    await open('lesson/' + topic, '.acLadder')
    assert.equal(await page.locator('.acLevel').count(), 3)
    assert.equal(await page.locator('.acSlot').count(), 12)
    assert.equal(await page.locator('.acSlot[aria-label*="挑战题"]').count(), 4)
    await click(1)
    await fill(1, '-11')
    await action('cause:0:1')
    assert((await body()).includes('同层加练'))
    assert(!(await body()).includes(q(3).ask))
    await action('redo')
    await fill(1)
    assert.equal(await contents('.school h1'), '原题已订正')
    await open('lesson/' + topic, '.acReserved')
    assert.equal(await page.locator('.acReserved').first().getAttribute('href'), '#academy/quiz/' + q(3).id)
    await click(3)
    await visible('#acReserve')
    assert(!(await body()).includes(q(3).ask), '保留新题前不预览题干')
    if (mode === 'overnight') {
      await action('open-early')
      await visible('#acInput')
      await page.fill('#acInput', q(3).answers[0])
      await nextDay()
      assert.equal(await page.inputValue('#acInput'), q(3).answers[0])
      await fill(3)
      assert.match(await contents('.school h1'), /加练/)
      assert((await read()).events.at(-1).drill)
      await open('review/due', '.acRevision')
      await click(4)
      await fill(4)
      assert.equal(await contents('.school h1'), '同层新题答对')
      assert.match(await body(), /原来的做法还要再试/)
      await open('week', '.acTestCounts')
      assert.deepEqual(await page.locator('.acTestCounts b').allTextContents(), ['1/1', '—', '—'])
      assert.match(await body(), /另有 1 道同层新题/)
      await nextDay()
      await open('review/due', '.acRevision')
      await click(3)
      assert.match(await contents('#acPurpose'), /旧题轮换/)
      await fill(3)
      await open('week', '.acTestCounts')
      assert.deepEqual(await page.locator('.acTestCounts b').allTextContents(), ['1/1', '—', '1/1'])
      assert.deepEqual(errors, [])
      return
    }
    await click(4, '#acReserve ')
    assert.match(await contents('#acPurpose'), /同层加练/)
    if (mode === 'split') {
      await fill(4, '9')
      assert.match(await body(), /两处错题，会分开复测/)
      await open('lesson/' + topic, '.acReserved')
      assert.equal(await page.locator('.acReserved').count(), 2)
      await nextDay()
      await click(3)
      await visible('#acReserve')
      assert(!(await body()).includes(q(3).ask))
      assert.match(await body(), /另一处错题/)
      await click(10, '#acReserve ')
      await fill(10)
      assert.match(await body(), /同层还有一处/)
      await page.reload()
      await nextDay()
      await open('review/due', '.acRevision')
      await click(3)
      await fill(3)
      await open('week', '.acTestCounts')
      assert.deepEqual(await page.locator('.acTestCounts b').allTextContents(), ['2/2', '2/2', '—'])
      const pairs = page.locator('.acRetakes details')
      for (const [i, a, b] of [
        [0, 1, 3],
        [1, 4, 10],
      ]) {
        await pairs.nth(i).locator('summary').click()
        assert.deepEqual(await pairs.nth(i).locator('h3').allTextContents(), [q(a).ask, q(b).ask])
      }
      assert.deepEqual(errors, [])
      return
    }
    await fill(4)
    assert.equal(await contents('.school h1'), '同层加练答对')
    await open('review/repair', '.acRevision')
    assert.match(await body(), /原题已订正/)
    assert.equal(await page.locator('a[href="#academy/quiz/' + q(3).id + '"]').count(), 0)
    await page.reload()
    await visible('.acRevision')
    await nextDay()
    assert.match(await contents('.acRevision'), /到期复测/)
    if (mode === 'other') {
      await open('quiz/' + q(10).id, '#acInput')
      assert.match(await contents('#acPurpose'), /同层加练/)
      assert.match(await contents('#acGuide'), /复测上次的错题/)
      assert.equal(await page.getAttribute('#acGuide a', 'href'), '#academy/quiz/' + q(3).id)
      await fill(10)
      assert.equal(await contents('.school h1'), '同层加练答对')
      assert.match(await body(), /原来的错题仍待复测/)
    }
    await open('plan', '.acTask')
    assert.equal(await page.locator('.acTask').first().getAttribute('href'), '#academy/quiz/' + q(3).id)
    await page.locator('.acTask').first().click()
    await visible('#acInput')
    assert.match(await contents('#acPurpose'), /新题复测/)
    assert(!(await body()).includes(q(1).ask))
    assert(!(await body()).includes(q(1).method))
    if (mode === 'hint') {
      await action('hint')
      await page.reload()
      await visible('#acHint')
      assert.match(await contents('#acPurpose'), /提示练习/)
    }
    await fill(3, mode === 'miss' ? q(1).answers[0] : q(3).answers[0])
    const title = await contents('.school h1')
    if (mode === 'hint') {
      assert.equal(title, '借助提示答对')
      assert.equal(await page.locator('.acCompare').count(), 0)
    } else {
      assert.equal(title, mode === 'miss' ? '隔日新题答错' : '错后换新题答对')
      if (mode === 'miss') assert.match(await contents('.acCompare'), /原题的正确答案/)
      await page.locator('.acCompare summary').click()
      assert((await contents('.acCompare')).includes(q(1).ask))
      assert((await contents('.acCompare')).includes(q(1).method))
      assert((await contents('.acCompare')).includes('漏看条件'))
    }
    await open('week', '.acTestCounts')
    const counts = await page.locator('.acTestCounts b').allTextContents()
    const expected = mode === 'hint' ? '—' : mode === 'miss' ? '0/1' : '1/1'
    assert.deepEqual(counts, [expected, expected, '—'])
    const details = page.locator('.acRetakes details')
    assert.equal(await details.count(), mode === 'hint' ? 0 : 1)
    if (mode !== 'hint') {
      assert((await body()).includes('原题订正后，独立复测了 1 道新题，答对 ' + expected[0] + ' 道。'))
      assert(!(await details.locator('h3').first().isVisible()))
      await details.locator('summary').click()
      assert.deepEqual(await details.locator('h3').allTextContents(), [q(1).ask, q(3).ask])
      assert((await details.innerText()).includes('当时答了　-11 · 漏看条件'))
      assert((await details.innerText()).includes(q(1).method))
      assert.equal(await details.locator('a').getAttribute('href'), '#academy/lesson/' + topic)
    }
    if (mode === 'miss') assert.match(await body(), /1 次新题错答与原题的正确答案相同/)
    if (mode === 'pass') {
      await open('lesson/' + topic, '.acLadder')
      await click(2)
      await fill(2)
      assert.match(await body(), /必练层通过 2 \/ 2/)
      await open('lesson/' + topic, '.acLadder')
      await click(7)
      await fill(7, '9999')
      assert.match(await body(), /必练层通过 2 \/ 2/)
      await nextDay()
      await open('review/due', '.acRevision')
      await click(10)
      await fill(10)
      await open('review/due', '.acRevision')
      await click(5)
      await fill(5)
      assert.match(await body(), /均已在到期时独立做对新题/)
      await open('lesson/' + topic, '.acLadder')
      assert.match(await contents('.acLadder'), /新题已验证/)
      assert.match(await contents('.acLadder'), /到期复测/)
      const log = await read()
      assert.equal(S.validate(log).events.length, 8)
    }
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
}
;(async () => {
  for (const engine of (process.env.SHIJIE_ENGINES || 'chromium').split(',')) {
    await withBrowser(engine, async (browser) => {
      for (const [width, mode] of [
        [390, 'pass'],
        [320, 'miss'],
        [360, 'other'],
        [340, 'split'],
        [1280, 'hint'],
        [375, 'overnight'],
      ])
        await run(browser, width, mode)
    })
    console.log(engine + ' · 12 道分层入口、留题、隔日换题、错答对照、提示、挑战与周报通过')
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
