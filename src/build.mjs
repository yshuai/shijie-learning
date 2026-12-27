import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const get = (f) => readFileSync(f, 'utf8')
const js = [
  'art',
  'content',
  'classifier',
  '../miniprogram/domain',
  'lab',
  'workbench',
  'simulation',
  'app',
]
  .map((f) => get(f + '.js'))
  .join('\n')
new Function(js)
writeFileSync(
  '../index.html',
  `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#fafaf6"><title>拾阶 · AI 学习教练</title><style>${get('style.css') + get('lab.css')}</style></head><body><header id="nav"></header><main id="app"></main><dialog id="modal"></dialog><div id="toast" role="status"></div><script>'use strict';\n${js}</script></body></html>`,
)
