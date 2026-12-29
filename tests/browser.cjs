const fs = require('node:fs')
const path = require('node:path')
const { tmpdir } = require('node:os')
const browsers = require('playwright-core')
module.exports = async function withBrowser(type, run) {
  // Firefox's macOS application directory is separate from its profile.
  // Put both under test control without touching a local Firefox account.
  const isolatedHome =
    type === 'firefox' && process.platform === 'darwin'
      ? fs.mkdtempSync(path.join(tmpdir(), 'shijie-browser-'))
      : null
  try {
    if (isolatedHome) {
      // Create these first so the system doesn't provision home-folder ACLs.
      for (const directory of ['Library/Application Support', 'Downloads'])
        fs.mkdirSync(path.join(isolatedHome, directory), { recursive: true, mode: 0o700 })
    }
    const options = isolatedHome ? { env: { ...process.env, CFFIXED_USER_HOME: isolatedHome } } : {}
    const browser = await browsers[type].launch(options)
    try {
      await run(browser)
    } finally {
      await browser.close()
    }
  } finally {
    if (isolatedHome)
      await fs.promises.rm(isolatedHome, { force: true, recursive: true, maxRetries: 6, retryDelay: 100 })
  }
}
