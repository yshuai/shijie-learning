import { readFileSync, readdirSync, statSync } from 'node:fs'
import assert from 'node:assert/strict'
import { runInNewContext } from 'node:vm'
import { packCatalog } from '../src/pack-catalog.mjs'
import { catalog } from '../src/catalog.mjs'

function verify(source, json, native) {
  const module = { exports: {} }
  const wx = {
    base64ToArrayBuffer(text) {
      return Uint8Array.from(Buffer.from(text, 'base64')).buffer
    },
  }
  const context = native ? { module, wx, TextDecoder } : { module }
  runInNewContext(source, context, { timeout: 10000 })
  // Compare strings rather than prototype identities from different realms.
  const actual = JSON.stringify(module.exports)
  assert(actual === json, '小程序解压后的课程与原始数据不符')
}
for (const s of ['二次方程<π🧮', 'Á', 'a', 'ab', 'abc']) {
  const json = JSON.stringify({ value: s, sequence: '中'.repeat(4094) + '🧩' + s })
  verify(packCatalog(json), json, false)
}
const partial = process.argv.includes('--partial')
const original = JSON.stringify(catalog)
const packed = partial ? packCatalog(original) : readFileSync('miniprogram/catalog.js', 'utf8')
verify(packed, original, false)
verify(packed, original, true)
if (!partial) {
  const mobile = JSON.parse(readFileSync('mobile/assets/course.json', 'utf8'))
  assert(JSON.stringify(mobile) === original, 'Flutter 课程数据不同')
  const web = readFileSync('index.html', 'utf8').match(/^const Syllabus = (.+);$/m)
  assert(web && JSON.stringify(JSON.parse(web[1])) === original, '离线网页课程数据不同')
}
const bytes = readdirSync('miniprogram', { recursive: true })
  .filter((file) => /\.(js|json|wxml|wxss)$/.test(file) && !/(^|\/)\./.test(file))
  .reduce((n, file) => n + (file === 'catalog.js' ? Buffer.byteLength(packed) : statSync('miniprogram/' + file).size), 0)
assert(bytes < 2 * 1024 * 1024, '小程序源码体积超过 2 MiB，请检查新增资源')
console.log('题库解压一致，小程序源码合计 ' + Math.ceil(bytes / 1024) + ' KiB')
