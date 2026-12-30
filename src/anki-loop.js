// The pairing key and pending cards stay outside course backups.
const AnkiLoop = (() => {
  const prefix = 'shijie.loop.'
  function read(key, empty) {
    try {
      return JSON.parse(localStorage.getItem(prefix + key)) ?? empty
    } catch {
      return empty
    }
  }
  const write = (k, v) => localStorage.setItem(prefix + k, JSON.stringify(v))
  let running = false,
    message = '',
    epoch = 0
  const enabled = () => !!read('pair', '') || !!window.ShijieAnki
  function refresh() {
    if (
      typeof Academy !== 'undefined' &&
      /^#academy(\/(plan|anki))?$/.test(location.hash) &&
      !document.querySelector('dialog[open]')
    )
      Academy.updateLoop()
    const status = document.getElementById('loopStatus')
    if (status) status.textContent = summary()
  }
  const due = () =>
    Object.values(read('topics', {})).reduce((n, x) => n + (Number.isSafeInteger(x.due) ? x.due : 0), 0)
  const summary = () => {
    const at = read('at', 0),
      n = read('queue', []).length
    return (
      (message || (enabled() ? '已配对' : '未配对')) +
      (n ? ' · ' + n + ' 组待发送' : '') +
      (at ? ' · 到期 ' + due() + ' 张' : '') +
      (at ? ' · 上次同步 ' + new Date(at).toLocaleString() : '')
    )
  }
  async function sync() {
    const key = read('pair', '')
    if (!key || running) return
    const run = epoch
    running = true
    message = '连接本机 Anki…'
    const s = document.getElementById('loopStatus')
    if (s) s.textContent = summary()
    try {
      do {
        const entry = read('queue', [])[0]
        const abort = new AbortController()
        const timer = setTimeout(() => abort.abort(), 18000)
        let answer
        try {
          const reply = await fetch('http://127.0.0.1:39464/recall', {
            method: 'POST',
            cache: 'no-store',
            redirect: 'error',
            credentials: 'omit',
            headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
            body: JSON.stringify(entry ? { batch: entry.batch } : {}),
            signal: abort.signal,
          })
          if (!reply.ok) throw Error(reply.status)
          answer = await reply.json()
        } finally {
          clearTimeout(timer)
        }
        if (run !== epoch || read('pair', '') !== key) return
        if (
          !answer.topics ||
          !Number.isInteger(answer.added) ||
          Object.values(answer.topics).some(
            (x) =>
              !x ||
              !Number.isSafeInteger(x.at) ||
              !x.seen ||
              !Object.values(x.seen).every(Number.isSafeInteger),
          )
        )
          throw Error()
        write('topics', answer.topics)
        write('at', Date.now())
        if (entry)
          write(
            'queue',
            read('queue', []).filter((e) => e.uid !== entry.uid),
          )
        message = entry ? '已送达 5 张 · 新增 ' + answer.added + ' 张，其余已存在' : '已同步'
      } while (read('queue', []).length)
    } catch (e) {
      if (run === epoch)
        message =
          e.message === '403'
            ? '请检查配对码和 Anki 用户'
            : '暂未连接。请打开电脑 Anki，允许本机连接。已缓存的进度仍可使用。'
    } finally {
      running = false
      refresh()
    }
  }
  function pair() {
    const code = document.getElementById('loopKey').value.trim()
    if (!/^[a-f0-9]{48}$/.test(code)) {
      document.getElementById('loopStatus').textContent = '请复制插件菜单中的网页配对码。'
      return
    }
    if (enabled()) return
    try {
      write('pair', code)
    } catch {
      document.getElementById('loopStatus').textContent = '请允许本机存储后再配对。'
      return
    }
    document.getElementById('loopKey').value = ''
    sync()
  }
  function disconnect() {
    if (!confirm('断开并清除本机配对、待发卡和 Anki 统计？Anki 里的卡片和课程作答会保留。')) return
    clear()
    refresh()
  }
  function clear() {
    epoch++
    message = ''
    for (const k of ['queue', 'topics', 'at', 'pair']) localStorage.removeItem(prefix + k)
  }
  function enqueue(batch) {
    if (window.ShijieAnki) {
      window.ShijieAnki.postMessage(JSON.stringify(batch))
      return
    }
    if (!enabled()) throw Error('未配对')
    const queue = read('queue', [])
    if (queue.length >= 50) throw Error('待发队列已满，请先同步。')
    queue.push({ uid: Date.now() + '-' + Math.random(), batch })
    write('queue', queue)
    sync()
  }
  function attach(d) {
    Object.defineProperty(d, 'anki', { value: read('topics', {}), configurable: true, enumerable: false })
  }
  function sudoku(items, log) {
    const signals = window.ShijieSignals || read('topics', {})
    const target = items
      .filter((q) => {
        const x = signals[q.id]
        return (
          x &&
          ['risk', 'slow'].includes(x.status) &&
          x.at > Date.now() - 30 * 86400000 &&
          !log.some(
            (r) => r.time > x.at && r.ok && !r.hint && items.find((y) => y.id === r.qid)?.type === q.type,
          )
        )
      })
      .sort((a, b) => signals[b.id].at - signals[a.id].at)[0]
    if (!target) return
    return items
      .filter((q) => q.type === target.type && q.id !== target.id)
      .sort(
        (a, b) => (log.find((r) => r.qid === a.id)?.time || 0) - (log.find((r) => r.qid === b.id)?.time || 0),
      )[0]
  }
  function panel(v) {
    const rows = Object.entries(read('topics', {})).sort((a, b) => b[1].at - a[1].at)
    const lines = rows
      .map(([id, x]) => {
        const t = Study.topic[id],
          p = v.progress[id]
        if (!t && !/^s\d+$/.test(id)) return ''
        const target = t ? '#academy/route/' + id : '#sudoku'
        const verdict = {
          risk: '回想不稳 · 需要检查',
          slow: '回想费力',
          recall: '跨日回想成功 · 待验证',
          thin: '还需跨日证据',
          new: '尚未复习',
        }[x.status]
        const checked = p?.verified && p.bands.slice(0, 2).every((b) => b.proof.at > x.at)
        return (
          '<a class="acPaper acLink" href="' +
          target +
          '"><b>' +
          esc(t?.name || '数独 · ' + id) +
          '</b><p>' +
          esc(checked ? '拾阶两层新题已验证' : verdict) +
          '</p><small>' +
          esc(
            x.cards +
              ' 张 · 到期 ' +
              (x.due || 0) +
              ' 张 · 成功回想 ' +
              x.days +
              ' 天 · 最近五次重来 ' +
              x.misses +
              ' 次',
          ) +
          '</small></a>'
        )
      })
      .join('')
    return `<section class="acPaper"><h2>Anki · 双向复习</h2><p id="loopStatus" role="status">${esc(summary())}</p>
    ${enabled() ? '<button class="btn primary" onclick="AnkiLoop.sync()">立即同步</button> <button class="btn text" onclick="AnkiLoop.disconnect()">断开</button>' : `<p>桌面 Anki 安装<a href="https://github.com/yshuai/shijie-learning/releases/download/v1.15.0/shijie.ankiaddon">拾阶插件</a>并重启。在工具菜单复制网页配对码，只在本机官方网页版粘贴。</p><input id="loopKey" type="password" autocomplete="off" maxlength="48" placeholder="私人配对码"><button class="btn primary" onclick="AnkiLoop.pair()">连接本机 Anki</button>`}
    <p>配对后，AI 草稿五张全部核对即自动发送。普通卡组可点发送。后台不调用付费模型。<a href="#academy/plan">查看今天的任务</a></p>
    <details><summary>怎样判断掌握？</summary>每张卡每天只取第一次回想。重来会提示检查前置知识，困难表示回想费力。跨日答好不同卡后，再用拾阶独立新题检验。评分不增加课程分数。仅同步拾阶卡片和近期复习摘要，断开会清除本地同步缓存。</details></section><div class="acGrid acSpace">${lines}</div>`
  }
  if (classroom) {
    setTimeout(sync, 1000)
    window.addEventListener('focus', () => {
      if (Date.now() - read('at', 0) > 15000) sync()
    })
    setInterval(() => {
      if (!document.hidden) sync()
    }, 300000)
  }
  return { due, sudoku, attach, enqueue, enabled, summary, sync, panel, pair, disconnect, clear }
})()
