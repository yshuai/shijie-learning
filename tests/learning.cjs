// Real browser coverage for grade selection, diagnostics, remediation and
// persisted goals. Run the same flows against the live Pages build if supplied.
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const path = require('node:path')
const withBrowser = require('./browser.cjs')
const S = require('../miniprogram/study')
const base = process.env.SHIJIE_URL || pathToFileURL(path.resolve(__dirname, '../index.html')).href
const engines = (process.env.SHIJIE_ENGINES || 'chromium').split(',')
;(async () => {
  for (const engine of engines) {
    await withBrowser(engine, async (browser) => {
      for (const width of engine === 'chromium' ? [1280, 390, 320] : [380]) {
        const context = await browser.newContext({ viewport: { width, height: 840 } })
        const page = await context.newPage()
        page.setDefaultTimeout(base.startsWith('file:') ? 5000 : 25000)
        const errors = []
        page.on('pageerror', (e) => {
          errors.push(e.message)
          console.error(e.message)
        })
        if (base.startsWith('file:'))
          page.on('request', (req) => {
            if (!req.url().startsWith('file:')) errors.push(req.url())
          })
        const storage = () => page.evaluate(() => JSON.parse(localStorage.getItem('shijie.study.v1')))
        const select = (s) => page.locator(s).first()
        const action = (key) => select('[data-school="' + key + '"]').click()
        const wait = async (route) => {
          await page.waitForFunction(
            (r) => location.hash === '#academy/' + r && !!document.querySelector('.school h1'),
            route,
          )
          await page.waitForTimeout(60)
          assert(
            await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
            engine + ' ' + width + ' ' + route,
          )
        }
        const link = async (route) => {
          await select('a[href="#academy/' + route + '"]').click()
          await wait(route)
        }
        const go = async (route) => {
          await page.goto(base + '#academy/' + route)
          await wait(route)
        }
        const text = (s) => select(s).innerText()
        const answer = async (id, i = 0, sure = false) => {
          const value = S.chapters[id].options[i]
          await page.getByText(value, { exact: true }).first().click()
          if (sure) await select('#acScanSure').check()
          await select('#acScan button[type=submit]').click()
        }
        await page.goto(base)
        await link('school')
        assert.equal(await page.locator('.acSemester').count(), 12)
        await link('grade/senior.4')
        assert.equal(await page.locator('a[href^="#academy/term/"]').count(), 10)
        await link('term/senior.math.4')
        assert.equal(await page.locator('.acChapter').count(), 4)
        await link('scan/senior.math.4')
        const ids = S.terms['senior.math.4'].chapters
        await answer(ids[0], 1, true)
        assert.equal((await storage()).focus, 'term-senior.math.4')
        await page.reload()
        assert.equal(await text('#acScanQuestion'), S.chapters[ids[1]].ask)
        await action('defer:senior.math.4')
        assert.equal((await storage()).scans[ids[1]].sure, false)
        await answer(ids[2], 0, false)
        await answer(ids[3], 0, true)
        assert.match(await text('.school h1'), /摸底报告/)
        assert.equal((await storage()).events.length, 0)
        await link('route/senior.math.derivative')
        assert.match(await text('.acPath'), /一次函数/)
        await action('focus:topic-senior.math.derivative')
        await wait('plan')
        await action('inspect')
        assert.equal(await page.evaluate(() => document.activeElement.id), 'acPlanPath')
        assert.match(await text('.acRoute'), /待确认/)
        assert.equal(await page.locator('.acTask').count(), 5)
        const first = 'senior.math.algebra.1'
        await link('quiz/' + first)
        const q = S.item[first]
        if (q.options.length) await page.getByText(q.options[1], { exact: true }).first().click()
        else await select('#acInput').fill('错误')
        await select('#acSure').check()
        await select('#acQuiz button[type=submit]').click()
        await action('cause:0:0')
        assert.equal((await storage()).events[0].cause, S.causes[0])
        await link('plan')
        assert.match(await text('.acRoute'), /建议补练/)
        assert.match(await text('.acRoute'), /等前置复测/)
        assert.match(await text('.acForecast'), /明天/)
        assert.equal(await page.locator('.acTask[href*="derivative"]').count(), 0)
        const beforeOutlook = await storage()
        await link('outlook')
        assert.equal(await page.locator('.acOutlook').count(), 7)
        assert.match(await text('.acOutlook'), /明天/)
        assert.match(await text('.acOutlook'), /函数定义域/)
        assert.deepEqual(await storage(), beforeOutlook)
        await link('plan')
        await page.reload()
        assert.match(await text('.acRoute'), /概念混淆/)
        await link('school')
        await link('grade/junior.1')
        await link('scan/junior.1')
        const grade = S.grades['junior.1']
        for (const [i, id] of grade.chapters.entries()) await answer(id, i === 1 ? 1 : 0, true)
        assert.match(await text('.school h1'), /全科.*摸底报告/)
        assert.equal((await storage()).scope, 'junior')
        await go('term/junior.math.1')
        assert.match(await text('.acBanner'), /继续摸底.*1\/6/)
        await go('scan/junior.1')
        await action('rescan:junior.1')
        await action('cancel')
        assert.equal(Object.keys((await storage()).scans).length, grade.terms.length + 4)
        await action('rescan:junior.1')
        await action('restart-scan:junior.1')
        assert.equal(Object.keys((await storage()).scans).length, 4)
        assert.equal((await storage()).events.length, 1)
        await go('unit/junior.math')
        await link('term/junior.math.1')
        await action('focus:chapter-junior.math.absolute')
        await wait('plan')
        assert.equal((await storage()).focus, 'chapter-junior.math.absolute')
        await link('quiz/junior.math.absolute.1')
        await action('hint')
        await link('lesson/junior.math.absolute')
        await link('route/junior.math.absolute')
        await link('plan')
        await action('unfocus')
        assert.equal((await storage()).focus, '')
        await link('search')
        await select('#acSearch').fill('七上 数学')
        assert.equal(await page.locator('#acResults a').count(), S.terms['junior.math.1'].topics.length)
        await go('scan/senior.computing.6')
        await action('defer:senior.computing.6')
        await link('settings')
        await select('#acScope').selectOption('logic')
        const saved = await storage()
        assert.equal(saved.focus, '')
        assert.equal(saved.scope, 'logic')
        S.validate(saved)
        await go('route/constructor')
        assert.equal(await text('.school h1'), '系统课程')
        assert.deepEqual(errors, [])
        await context.close()
        console.log(
          engine + ' ' + width + 'px · 教材、跨册摸底、报告、回溯、每日任务、重入、重测及目标切换通过',
        )
      }
    })
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
