/* Optional developer utility for re-rendering the checked-in native artwork. */
const { chromium } = require('playwright-core')
const { readFileSync, mkdirSync } = require('node:fs')
const path = require('node:path')
process.chdir(path.resolve(__dirname, '..'))
const { logo, panorama, subjectArt } = new Function(
  readFileSync('src/art.js', 'utf8') +
    readFileSync('src/subject-art.js', 'utf8') +
    ';return {logo,panorama,subjectArt}',
)()
async function draw() {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage()
    async function save(svg, file, width, height = width, bg = 'transparent') {
      await page.setViewportSize({ width, height })
      await page.setContent(
        `<style>*{margin:0}body{background:${bg}}svg{width:100%;height:100%}</style>${svg}`,
      )
      await page.screenshot({ path: file, omitBackground: bg === 'transparent', animations: 'disabled' })
    }
    const assets = 'mobile/assets/',
      android = 'mobile/android/app/src/main/res/',
      ios = 'mobile/ios/Runner/Assets.xcassets/'
    const icon = logo.replace(/<rect[^>]+>/, '').replace('0 0 40 40', '-4 -4 48 48')
    mkdirSync('pwa', { recursive: true })
    for (const n of [180, 192, 512]) await save(icon, 'pwa/icon-' + n + '.png', n, n, '#145746')
    if (process.argv.includes('--web-only')) return
    mkdirSync(assets, { recursive: true })
    await save(
      panorama()
        .replace('0 0 1200 274', '495 0 680 274')
        .replace('id="shade"', 'id="old"')
        .replace('fill="url(#shade)"', 'fill="none"'),
      assets + 'hills.png',
      1360,
      548,
    )
    await save(logo, assets + 'logo.png', 160)
    for (const id of ['logic', 'philosophy', 'junior', 'senior'])
      await save(subjectArt(id), assets + id + '.png', 320)
    for (const [dpi, size] of Object.entries({
      mdpi: 48,
      hdpi: 72,
      xhdpi: 96,
      xxhdpi: 144,
      xxxhdpi: 192,
    })) {
      await save(logo, android + 'mipmap-' + dpi + '/ic_launcher.png', size)
    }
    for (const set of ['AppIcon.appiconset', 'LaunchImage.imageset']) {
      const dir = ios + set + '/'
      for (const i of JSON.parse(readFileSync(dir + 'Contents.json')).images) {
        const size = parseFloat(i.size || '80') * parseInt(i.scale)
        if (i.size) await save(icon, dir + i.filename, size, size, '#145746')
        else await save(logo, dir + i.filename, size)
      }
    }
  } finally {
    await browser.close()
  }
}
draw().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
