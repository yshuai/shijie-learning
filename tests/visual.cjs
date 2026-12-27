const { chromium } = require('playwright-core'),
  { pathToFileURL } = require('url')
;(async () => {
  const b = await chromium.launch()
  try {
    let p = await b.newPage({ viewport: { width: 1340, height: 900 } })
    p.on('pageerror', console.error)
    await p.goto(pathToFileURL(process.cwd() + '/index.html').href)
    console.log(await p.locator('body').innerText())
    for (let w of [1340, 390]) {
      await p.setViewportSize({ width: w, height: 900 })
      await p.screenshot({ path: '/tmp/yi-' + w + '.png', fullPage: true })
      await p.locator('.cover').first().click({ timeout: 4000 })
      await p.screenshot({ path: '/tmp/yi-study-' + w + '.png', fullPage: true })
      await p.locator('.brand').click()
    }
  } finally {
    await b.close()
  }
})()
