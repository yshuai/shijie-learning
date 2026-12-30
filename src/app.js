const $ = (id) => document.getElementById(id)
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
const norm = (s) =>
  String(s)
    .normalize('NFKC')
    .toLowerCase()
    .trim()
    .replace(/[.。!！?？]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
const key = 'shijie.learn.v1'
const empty = () => ({ records: [], custom: [], drafts: {} })
let db = empty(),
  persist = true
try {
  db = JSON.parse(localStorage.getItem(key)) || db
} catch {
  persist = false
}
let page = 'home',
  filter = 'all',
  lastPage = 'home',
  session = null,
  paused = false,
  started = 0,
  autoPaused = false,
  toastTimer
const navItems = [
  ['home', 'home', '学习首页'],
  ['lab', 'layers', '工程实战'],
  ['library', 'grid', '练习库'],
  ['reviews', 'history', '学习复盘'],
  ['skills', 'chart', '能力档案'],
]
if (classroom) navItems.push(['academy', 'book', '系统课程'])
const shortNav = ['首页', '实战', '练习', '复盘', '档案', '课程']
const courses = () => [...base, ...Engineering.courses, ...db.custom]
const getCourse = (id) => courses().find((c) => c.id === id)
const task = (c, id) => tasks(c).find((q) => q.id === id)
const records = (c) => db.records.filter((r) => r.cid === c.id)
const latest = (c) => records(c)[0]
const dateKey = (ts) => new Date(ts).toLocaleDateString('sv-SE')
const today = () => dateKey(Date.now())
const dateText = (ts) =>
  new Date(ts).toLocaleString('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
const seconds = (ms) => Math.floor(ms / 1000)
const timer = (ms) =>
  [Math.floor(seconds(ms) / 60), seconds(ms) % 60].map((x) => String(x).padStart(2, '0')).join(':')
const done = (c) => records(c).some((r) => dateKey(r.time) === today() && r.ok)
const active = (c) => db.drafts[c.id]
const first = (r) => r.ok && !r.hint && !r.retry && !r.repeat
const save = () => {
  try {
    localStorage.setItem(key, JSON.stringify(db))
  } catch {
    if (persist) toast('浏览器存储不可用，建议导出记录')
    persist = false
  }
}
const btn = (action, label, style = 'primary', disabled = false) =>
  `<button class="btn ${style}" onclick="${action}" ${disabled ? 'disabled' : ''}>${label}</button>`
const chip = (text, style = '') => `<span class="chip ${style}">${text}</span>`
const icoButton = (act, i, title) =>
  `<button class="iconBtn" aria-label="${title}" title="${title}" onclick="${act}">${icon(i, 20)}</button>`
function toast(text) {
  $('toast').textContent = text
  $('toast').className = 'show'
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => ($('toast').className = ''), 2900)
}
function closeModal() {
  if ($('modal').open) $('modal').close()
}
function dialog(title, body) {
  $('modal').innerHTML =
    `<div class="row"><h2>${title}</h2>${icoButton('closeModal()', 'x', '关闭')}</div>${body}`
  if (!$('modal').open) $('modal').showModal()
  $('modal').scrollTop = 0
}
$('modal').onclick = (e) => {
  if (
    e.target === $('modal') &&
    e.clientX &&
    (e.clientX < $('modal').getBoundingClientRect().left ||
      e.clientX > $('modal').getBoundingClientRect().right ||
      e.clientY < $('modal').getBoundingClientRect().top ||
      e.clientY > $('modal').getBoundingClientRect().bottom)
  )
    closeModal()
}
function shell() {
  const items=navItems.map(([p,i,t],n)=>{
    const selected = page === p || (p==='lab' && ['compiler','bench','checklist','sandbox'].includes(page))
    return `<button aria-label="${t}" ${selected?'class="here" aria-current="page"':''} onclick="go('${p}')">${icon(i)}<span class="navLong">${t}</span><span class="navShort">${shortNav[n]}</span></button>`
  })
  $('nav').innerHTML =
    `<div class="wrap navIn"><button class="brand" onclick="go('home')">${logo}<span>拾阶</span></button><nav>${items.join('')}</nav><div class="tools"><button class="local" onclick="settings()"><i></i>${persist ? '本地运行' : '临时模式'}</button>${icoButton('settings()', 'settings', '数据与设置')}</div></div>`
}
function go(to, keep = false, fromLink = false) {
  if (classroom && !fromLink) {
    if (to === 'academy' && location.hash !== '#academy') {location.hash = 'academy';return}
    if (to !== 'academy' && location.hash.startsWith('#academy')) history.pushState(null,'','#'+to)
  }
  if (session) {
    checkpoint()
    save()
    session = null
  }
  closeModal()
  if (to === 'lab' && !keep && page !== 'learn') labTrack = null
  page = to
  paused = autoPaused = false
  if (!keep) filter = 'all'
  shell()
  $('app').innerHTML = to === 'academy' && classroom ? Academy.render() : { home, library, reviews, skills, lab, compiler, bench, checklist, sandbox }[
    page
  ]()
  if (!keep) window.scrollTo(0, 0)
}
function due(c) {
  let last = latest(c)
  if (!last) return false
  let at = new Date(last.time)
  at.setDate(at.getDate() + (last.ok ? (last.repeat && !last.retry && !last.hint ? 7 : 1) : 0))
  return today() >= dateKey(at)
}
function chooseTask(c) {
  const all = tasks(c),
    log = records(c)
  if(c.type===0){
    const probe=AnkiLoop.sudoku(all,log)
    if(probe)return probe
  }
  const unseen = all.filter((q) => !log.some((r) => r.qid === q.id))
  if (c.type === 1 && log.length) {
    const recent = task(c, log[0].qid)
    if (due(c) && log[0].ok && log[0].repeat && !unseen.length) return recent
    const related = unseen.find((q) => q.answer === recent.answer)
    if (related && (!log[0].ok || log[0].hint || log[0].retry || due(c))) return related
    const fresh = unseen.find((q) => !log.some((r) => task(c, r.qid).answer === q.answer))
    if (fresh) return fresh
  }
  if (unseen.length) return unseen[0]
  return all
    .slice()
    .sort((a, b) => log.find((r) => r.qid === a.id).time - log.find((r) => r.qid === b.id).time)[0]
}
function recommended() {
  const pending = base.filter((c) => !done(c))
  return pending.find(active) || pending.find(due) || pending[0]
}
function courseCard(c, lib = false) {
  let selected = active(c),
    finished = done(c),
    hasDue = due(c)
  const action = selected ? '继续练习' : finished ? '再练一题' : hasDue ? '开始复习' : '开始练习'
  return `<div class="course theme${c.type}">
 <button class="cover" onclick="start('${c.id}')"><div><span class="kicker">${esc(c.tag)}</span><h3>${esc(c.name)}</h3></div>${drawing(c.type)}</button>
 <div class="cbody"><p>${esc(c.desc)}</p><div class="row"><span class="meta">${finished ? icon('check') + '今日已完成' : selected ? icon('history', 16) + '进行中' : lib ? icon('layers', 16) + tasks(c).length + ' 道练习' : icon('clock', 16) + '约 ' + c.minutes + ' 分钟'}</span>
 ${btn("start('" + c.id + "')", action + icon('arrow', 16), 'text')}</div></div>${lib && c.type === 3 ? icoButton("removeCourse('" + c.id + "')", 'trash', '删除练习') : ''}</div>`
}
function sudokuEntry(){
  const last=sd.find(q=>q.id===records(base[0])[0]?.qid)?.id||sd[0].id
  const probe=AnkiLoop.sudoku(sd,records(base[0]))
  const recent=records(base[0]).filter(r=>r.ok&&!r.hint).slice(0,5)
  const speed=recent.length?'最近 '+recent.length+' 次无提示答对 · 平均 '+timer(Math.round(recent.reduce((n,r)=>n+r.ms,0)/recent.length)):'一步推理 · 记录用时与错手'
  return `<div class="sample row"><div><b>数独推理</b><p>${probe?'Anki 换盘检验 · '+probe.label+'<br>':''}${speed}</p><a href="review.html" target="${classroom?'_blank':'_self'}" rel="noopener">整盘研习室</a> ${btn("Recall.logic('"+last+"')","5 张 Anki 卡","text")}</div>${btn("start('logic')",active(base[0])?'继续数独':'练数独')}</div>`
}
function home() {
  let count = base.filter(done).length,
    rec = recommended(),
    mins = base.filter((c) => !done(c)).reduce((t, c) => t + c.minutes, 0)
  const now = new Date(),
    date = now.getMonth() + 1 + ' 月 ' + now.getDate() + ' 日　星期' + '日一二三四五六'[now.getDay()]
  return `<div class="hero">${panorama()}<div class="heroText"><div class="date">${icon('calendar', 16)}${date}</div>
 <h1>${rec ? '今日学习计划' : '今日练习已完成'}</h1>
 <div class="progressLine"><span class="meter">${[0, 1, 2].map((i) => '<i class="' + (i < count ? 'filled' : '') + '"></i>').join('')}</span><strong>${count} / 3</strong> 项已完成 ${rec ? '<span class="lineSep"></span>约 ' + mins + ' 分钟' : '· 明天再来巩固'}</div>
 ${btn(rec ? "start('" + rec.id + "')" : "go('reviews')", (rec ? (active(rec) ? '继续学习' : count ? '下一项练习' : '开始今日练习') : '查看今日复盘') + icon('arrow'))}
 </div></div>
 ${sudokuEntry()}
 ${classroom ? Academy.entrance() : ''}
 ${entryBand()}
 <div class="sectionHead"><h2>专项练习</h2>${btn("go('library')", '全部练习' + icon('right', 16), 'text muted')}</div>
 <div class="deck">${base.map((c) => courseCard(c)).join('')}</div>
 <div class="sectionHead"><h2>最近复盘</h2>${db.records.length ? btn("go('reviews')", '查看全部' + icon('right', 16), 'text muted') : ''}</div>
 ${db.records.length ? logList(db.records.slice(0, 3)) : examplePanel()}`
}
function examplePanel() {
  return `<div class="sample row"><div class="inline"><span class="tile">${icon('history', 24)}</span><div><b>练习后，在这里回看关键一步</b><p>查看当时的选择、提示和重试过程。</p></div></div>${btn('example()', icon('play', 15) + '体验示例复盘', 'outline')}</div>`
}
function heading(title, sub, extra = '') {
  return `<div class="heading row"><div><h1>${title}</h1><p>${sub}</p></div>${extra}</div>`
}
function library() {
  return (
    heading(
      '练习库',
      '选择一项能力，或用自己的材料创建回忆练习。',
      btn('makeCourse()', icon('plus') + '新建练习'),
    ) +
    entryBand() +
    `<div class="deck">${courses()
      .filter((c) => c.type !== 4)
      .map((c) => courseCard(c, true))
      .join(
        '',
      )}<button class="new" onclick="makeCourse()">${icon('plus', 26)}<b>添加自己的练习</b><span>支持批量粘贴问题和答案</span></button></div>
 <div class="sectionHead"><h2>进阶工具</h2></div><div class="sample row"><div class="inline"><span class="tile">${icon('grid', 24)}</span><div><b>数独研习室</b><p>自由探索整盘的多种走法、错手和删数。此工具独立运行，不计入今日进度。</p></div></div><a href="review.html" target="${classroom ? '_blank' : '_self'}" rel="noopener" class="btn outline">打开研习室 ${icon('arrow', 16)}</a></div>`
  )
}
function makeCourse() {
  dialog(
    '新建回忆练习',
    `<form id="make"><label>练习名称<input id="cname" required maxlength="24" placeholder="例如 世界地理"></label><label>练习内容<textarea id="pack" rows="7" required maxlength="20000" placeholder="日本的首都是？ :: 东京 | Tokyo&#10;法国的首都是？ :: 巴黎 | Paris"></textarea></label><p>每行一道题，用 <code>::</code> 分隔问题与答案。多个可接受答案用 <code>|</code> 分开，最多 100 题。按文本匹配，不区分英文大小写。</p><p class="warn" id="formerror"></p><div class="end"><button class="btn primary">保存练习</button></div></form>`,
  )
  $('make').onsubmit = (e) => {
    e.preventDefault()
    const name = $('cname').value.trim(),
      lines = $('pack')
        .value.split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean),
      bad = lines.findIndex(
        (s) =>
          s.split('::').length !== 2 ||
          !s.split('::')[0].trim() ||
          !s.split('::')[1].replaceAll('|', '').trim(),
      )
    if (!name || !lines.length || bad >= 0 || lines.length > 100) {
      $('formerror').textContent =
        bad >= 0
          ? '第 ' + (bad + 1) + ' 条格式有误，请填写「问题 :: 答案」。'
          : '请填写名称和 1–100 道题。'
      return
    }
    db.custom.push({
      id: 'u' + Date.now(),
      name,
      type: 3,
      skill: '主动回忆',
      tag: '自建练习',
      desc: '按自己的材料主动回忆',
      minutes: 1,
      questions: lines.map((s, i) => customQuestion(...s.split('::').map((t) => t.trim()), 'q' + i)),
    })
    save()
    go('library')
    toast('练习已保存')
  }
}
function removeCourse(id) {
  dialog(
    '删除自建练习',
    `<p>确认删除「${esc(getCourse(id).name)}」和它的练习记录吗？此操作无法撤销。</p><div class="end">${btn('closeModal()', '保留', 'outline')}${btn("erase('" + id + "')", '确认删除', 'danger')}</div>`,
  )
}
function erase(id) {
  if (id) {
    db.custom = db.custom.filter((c) => c.id !== id)
    db.records = db.records.filter((r) => r.cid !== id)
    delete db.drafts[id]
  } else {
    session = null
    db = empty()
    resetWorkbench()
  }
  save()
  go(id ? 'library' : 'home')
  toast('已清除')
}
function settings() {
  dialog(
    '数据与设置',
    `<div class="note"><b>${icon('shield')} ${persist ? '本地运行 · 无云端调用' : '临时模式 · 请及时导出'}</b><p>数独按行列宫校验，英语和自建题核对参考答案。写作使用离线短文本分类器，根据示例比较措辞，判断可能有误，最终由你核对。</p></div>
 <p>记录保存在当前浏览器。换浏览器、移动文件或清除网站数据后，记录可能不可用。导出的文件包括回答原文，请妥善保管。</p>
 <div class="setting row"><div><b>本地数据</b><p>${db.records.length} 次提交 · ${db.custom.length} 组自建练习</p></div>${btn('download()', icon('down', 16) + '导出 JSON', 'outline')}</div>
 ${classroom?'<div class="setting row"><div><b>系统课程档案</b><p>逻辑、哲学、初高中与手机备份</p></div><a class="btn outline" href="#academy/settings" onclick="closeModal()">管理档案</a></div>':''}
 <div class="setting row">清除专项和工程练习记录 ${btn('askReset()', '清除数据', 'text red')}</div>`,
  )
}
function askReset() {
  dialog(
    '清除专项和工程练习？',
    `<p>将删除这些练习的作答、草稿和自建题。此操作无法撤销。${classroom?'系统课程档案单独保留。':''}</p><div class="end">${btn('closeModal()', '取消', 'outline')}${btn('erase()', '确认清除', 'danger')}</div>`,
  )
}
function download() {
  checkpoint()
  if (window.ShijieFiles) return window.ShijieFiles.postMessage(JSON.stringify({type: 'json', body: JSON.stringify({version:1, exported:new Date(), ...db},null,2)}))
  let link = document.createElement('a')
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify({ version: 1, exported: new Date(), ...db }, null, 2)], {
      type: 'application/json',
    }),
  )
  link.download = '拾阶-' + today() + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 5000)
}
const outcome = (r) =>
  !r.ok
    ? r.verdict
      ? '待完善'
      : '待重练'
    : r.retry
      ? '重试完成'
      : r.hint
        ? '提示后完成'
        : r.repeat
          ? '复习完成'
          : '独立首答'
function logList(list) {
  return (
    '<div class="logs">' +
    list
      .map((r) => {
        const c = getCourse(r.cid),
          q = task(c, r.qid)
        return `<button class="log row theme${c.type}" onclick="detail('${r.id}')"><span class="inline"><span class="tile">${icon(['grid', 'book', 'edit', 'layers', 'layers'][c.type], 22)}</span><span><b>${esc(c.name)} · ${esc(q.label)}</b><span class="meta">${dateText(r.time)}　${timer(r.ms)}　${r.hint ? '提示 ' + r.hint + ' 级' : '无提示'}</span></span></span><span class="inline">${chip(outcome(r), r.ok ? '' : 'gold')}${icon('right')}</span></button>`
      })
      .join('') +
    '</div>'
  )
}
function insights() {
  const log = db.records
  if (!log.length) return ''
  const pending = log.find(
    (r, i) => !r.ok && !log.slice(0, i).some((x) => x.qid === r.qid && x.cid === r.cid),
  )
  const fixed = log.find(
    (r, i) => r.ok && log.slice(i + 1).some((x) => !x.ok && x.qid === r.qid && x.cid === r.cid),
  )
  const r = pending || fixed || log[0],
    c = getCourse(r.cid),
    q = task(c, r.qid)
  const title = pending ? '建议先重做这一步' : fixed ? '这一步已经改对了' : '下一步，独立验证'
  const next = pending
    ? reason(c, q, r) +
      (r.probe?.answer ? ' ' + probeResult(c, r.probe) : ' 先回看你的回答，再重做一次。')
    : tasks(c).length === 1
      ? '已经完成。隔天盖住参考答案，再独立回忆一次。'
      : fixed
        ? '先前未达标的题目已经通过。换一道同类题，看看能否独立完成。'
        : '最近一次练习已经通过。下一次用新材料验证，比较自己需要多少提示。'
  const id = "'" + c.id + "'"
  return `<div class="insight"><div class="inline">${icon('spark', 22)}<b>${title}</b></div><h3>${esc(c.name)} · ${esc(q.label)}</h3><p>${esc(next)}</p><div class="inline">${btn("detail('" + r.id + "')", '回看依据', 'text')}${btn(pending ? 'start(' + id + ",'" + q.id + "',true)" : 'start(' + id + ')', pending ? '原题重试' : active(c) ? '继续练习' : '再练一题', 'outline')}</div></div>`
}
function reviews() {
  let list = db.records.filter((r) => filter === 'all' || (filter === 'wrong' ? !r.ok : r.cid === filter))
  return (
    heading(
      '学习复盘',
      '回到提交时的情境，检查思路和提示。',
      btn('example()', '查看示例' + icon('right', 16), 'outline'),
    ) +
    insights() +
    `<div class="filters">${[['all', '全部'], ['wrong', '未达标记录'], ...courses().map((c) => [c.id, c.name])].map(([k, t]) => btn("filter='" + k + "';go('reviews',true)", esc(t), filter === k ? 'primary' : 'outline')).join('')}</div>` +
    (list.length
      ? logList(list)
      : '<div class="empty">' +
        icon('history', 36) +
        '<h3>这里还没有练习记录</h3>' +
        btn("go('library')", '挑一项练习' + icon('arrow')) +
        '</div>')
  )
}
function skills() {
  const log = db.records
  return (
    heading('能力档案', '只根据实际提交统计。每个专项的表现单独记录。') +
    engineeringSummary() +
    `<div class="totals">${[
      ['练习天数', new Set(log.map((r) => dateKey(r.time))).size],
      ['独立首答达标', log.filter(first).length],
      ['借助提示达标', log.filter((r) => r.hint && r.ok).length],
      ['累计练习', Math.round((log.reduce((s, r) => s + r.ms, 0) / 60000) * 10) / 10 + ' 分钟'],
    ]
      .map(([l, n]) => '<div><label>' + l + '</label><strong>' + n + '</strong></div>')
      .join('')}</div>
 <div class="sectionHead"><h2>分项表现</h2></div><div class="skillList">${courses()
   .map((c) => {
     let rs = records(c),
       total = rs.filter((r) => !r.repeat && !r.retry).length,
       n = rs.filter(first).length,
       newest = rs[0]
     const independentAfter = rs.filter(
       (r, i) =>
         first(r) &&
         rs
           .slice(i + 1)
           .some(
             (prev) =>
               !prev.ok &&
               prev.qid !== r.qid &&
               (c.type !== 1 || task(c, r.qid).answer === task(c, prev.qid).answer),
           ),
     )
     const note = active(c)
       ? '还有未完成的练习。'
       : !newest
         ? '先独立尝试一道，了解起点。'
         : !newest.ok
           ? '先回看上一题，再做一次针对性练习。'
           : due(c)
             ? '已到复习时间，试试不看提示。'
             : !first(newest)
               ? '已经完成，下一次试着独立作答。'
               : independentAfter.length && c.type !== 3
                 ? '曾遇到困难，后来已在不同题目中独立完成。'
                 : '已独立完成，隔天再测一次。'
     return `<div class="skill row theme${c.type}"><div class="inline"><span class="tile">${icon(['grid', 'book', 'edit', 'layers', 'layers'][c.type], 24)}</span><div><b>${esc(c.name)} · ${c.skill}</b><p>${note}</p></div></div><div class="metric">新题独立达标　${total ? n + ' / ' + total : '待观察'}<div><i style="width:${total ? (n / total) * 100 : 0}%"></i></div></div>${btn("start('" + c.id + "')", active(c) ? '继续练习' : due(c) ? '现在复习' : '去练习', 'outline')}</div>`
   })
   .join(
     '',
   )}</div><p class="foot">新题独立达标仅计每题第一次提交且未用提示。写作包含本人核对的结果。提示后完成、原题重做和复习不会提高新题独立达标数。</p>`
  )
}
function checkpoint() {
  if (!session || paused || !started) return
  session.ms += Date.now() - started
  started = Date.now()
}
setInterval(() => {
  if (session && started && !paused) {
    checkpoint()
    if ($('time')) $('time').textContent = timer(session.ms)
    save()
  }
}, 1000)
addEventListener('pagehide', () => {
  checkpoint()
  save()
})
document.addEventListener('visibilitychange', () => {
  if (!session || !started) return
  if (document.hidden && !paused) {
    checkpoint()
    paused = autoPaused = true
    save()
  } else if (!document.hidden && autoPaused) {
    paused = autoPaused = false
    started = Date.now()
  }
})
function pause() {
  if (paused) {
    paused = false
    started = Date.now()
  } else {
    checkpoint()
    paused = true
  }
  renderSession()
}
function start(id, qid = null, retry = false) {
  closeModal()
  if (!session) lastPage = page
  const c = getCourse(id),
    old = active(c)
  if (old && old.qid === qid && !retry) qid = null
  if (old && qid && (old.qid !== qid || old.phase === 'judge')) {
    dialog(
      '有一题还没结束',
      `<p>可以回到未完成的练习，或放下当前草稿，重做所选题目。已提交的记录会保留。</p><div class="end">${btn("start('" + id + "')", '继续未完成的题', 'outline')}${btn("delete db.drafts['" + id + "'];start('" + id + "','" + qid + "',true)", '重做所选题')}</div>`,
    )
    return
  }
  const q = qid ? task(c, qid) : chooseTask(c)
  const draft =
    old && !qid
      ? old
      : {
          cid: id,
          qid: q.id,
          attempt: Date.now().toString(36),
          value: '',
          choice: null,
          hint: 0,
          ms: 0,
          phase: 'answer',
          retry,
          repeat: records(c).some((r) => r.qid === q.id),
        }
  if (c.type === 4 && !draft.order)
    Object.assign(draft, {
      order: Engineering.order(),
      orderB: Engineering.order(),
      a: null,
      b: null,
      note: '',
    })
  session = db.drafts[id] = draft
  paused = false
  autoPaused = false
  started = draft.phase === 'answer' ? Date.now() : 0
  page = 'learn'
  shell()
  renderSession()
  window.scrollTo(0, 0)
  save()
}
function valid() {
  let s = session,
    t = getCourse(s.cid).type
  if (t === 4) return s.a !== null && s.b !== null
  return t === 0 ? s.value !== '' : !!s.value.trim() && (t !== 2 || s.choice !== null)
}
function editValue(v) {
  session.value = v
  $('send').disabled = !valid()
  save()
}
function selectValue(v) {
  if (session.phase !== 'answer') return
  if (getCourse(session.cid).type === 2) session.choice = v
  else session.value = v
  renderSession()
}
function hint() {
  session.hint = Math.min(3, session.hint + 1)
  renderSession()
  if (innerWidth < 800) $('coach').scrollIntoView({ behavior: 'smooth', block: 'nearest' })
}
function board(q, s, reveal = false) {
  const probed = db.records.find((r) => r.id === s.rid)?.probe
  const explain = reveal && (!probed || probed.answer || probed.skip)

  return `<div class="board" role="group" aria-label="数独盘面">${[...q.board]
    .map((v, i) => {
      let inside = sector(i, q.type) === q.h,
        selectable = inside && v === '0',
        selected = s.value === i
      const classes = [
        inside ? 'zone' : '',
        s.hint >= 2 && +v === q.d ? 'lit' : '',
        s.hint >= 3 && selectable && i !== q.answer ? 'cross' : '',
        selected ? 'picked' : '',
        selected && reveal && i !== q.answer ? 'bad' : '',
        explain && i === q.answer ? 'correct' : '',
      ].join(' ')
      let value = v !== '0' ? v : selected || (explain && i === q.answer) ? q.d : ''
      return `<button class="${classes}" aria-label="${pos(i)}${v !== '0' ? '已有' + v : ''}" ${selectable && !reveal ? 'onclick="selectValue(' + i + ')"' : 'disabled'}>${value}</button>`
    })
    .join('')}</div>`
}
function problem(c, q, s, locked = false) {
  if (c.type === 4) return engineeringProblem(q, s, locked)
  if (c.type === 0)
    return `<p class="small">点击浅绿色区域的一格，填入 ${q.d}。${q.type === 2 ? '宫从左到右、从上到下编号。' : ''}</p>${board(q, s, locked)}`
  if (c.type === 1 || c.type === 3) {
    const line =
      c.type === 1
        ? '<div class="sentence" lang="en">' +
          q.line.replace('___', '<span class="blank">　　　　　</span>') +
          '</div>'
        : ''
    return (
      line +
      (locked
        ? ''
        : `<label>你的答案<input id="answer" placeholder="${c.type === 1 ? '输入英文短语' : '输入你的答案'}" maxlength="500" autocomplete="off" spellcheck="false" value="${esc(s.value)}" oninput="editValue(this.value)" onkeydown="if(event.key==='Enter'&&!event.isComposing&&valid())submitAnswer()"></label>`)
    )
  }
  return `<div class="source"><b>材料</b><p>${q.text}</p><b>结论</b><p>${q.claim}</p></div>${
    locked
      ? ''
      : `<div class="choices">${[true, false].map((v, i) => btn('selectValue(' + v + ')', ['能支持', '不能支持'][i], s.choice === v ? 'activeOption' : 'outline')).join('')}</div>
 <label>写出理由，并给出材料能支持的结论<textarea id="answer" placeholder="材料告诉我们……因此可以说……" oninput="editValue(this.value)" maxlength="600" rows="4">${esc(s.value)}</textarea></label>`
  }`
}
function attemptText(c, r) {
  if (c.type === 4) {
    const q = task(c, r.qid)
    return esc(
      '方案：' + q.actions[r.a] + '\n证据：' + q.checks[r.b] + (r.note ? '\n我的意见：' + r.note : ''),
    ).replaceAll('\n', '<br>')
  }
  return esc(
    c.type === 0
      ? pos(r.value)
      : c.type === 2
        ? (r.choice ? '能支持' : '不能支持') + '。' + r.value
        : r.value,
  )
}
function renderSession() {
  const s = session,
    c = getCourse(s.cid),
    q = task(c, s.qid),
    r = db.records.find((r) => r.id === s.rid),
    locked = s.phase !== 'answer'

  $('app').innerHTML =
    `<div class="study theme${c.type}"><div class="row studyHead">${btn("go('" + lastPage + "')", icon('left', 17) + ' 返回' + (lastPage === 'home' ? '首页' : lastPage === 'lab' ? '工程实战' : ''), 'text muted')}<div class="inline"><span class="meta">${icon('clock', 16)}<span id="time">${timer(s.ms)}</span></span>${!locked ? icoButton('pause()', paused ? 'play' : 'pause', paused ? '继续' : '暂停') : ''}</div></div>
 ${
   paused
     ? `<div class="empty"><h2>练习已暂停</h2>${btn('pause()', icon('play') + '继续练习')}</div>`
     : `<div class="workspace"><div class="question panel">
 <div class="row">${chip(esc(c.name), 'theme')}<span class="small">${esc(c.skill)} · ${s.retry ? '重试' : s.repeat ? '复习' : '新题'}</span></div>
 <h2>${esc(q.prompt)}</h2>
 ${problem(c, q, s, locked)}
 ${!locked ? `<div class="row submitRow"><span class="small">${c.type === 0 ? (s.value === '' ? '尚未选格' : pos(s.value)) : c.type === 2 ? '提交后可自行核对' : c.type === 4 ? '已选 ' + [s.a, s.b].filter((n) => n !== null).length + ' / 2' : '按回车键提交'}</span><button id="send" class="btn primary" onclick="submitAnswer()" ${valid() ? '' : 'disabled'}>提交答案 ${icon('arrow', 17)}</button></div>` : `<div class="answerLine"><b>你的回答</b><p>${attemptText(c, s)}</p></div>`}
 </div><aside id="coach"><div class="panel coach"><div class="inline"><span class="coachBadge">${icon('spark', 21)}</span><b>学习教练</b></div>
 ${!locked ? helpPanel(q, s) : s.phase === 'judge' ? judgePanel(q, s) : resultPanel(c, q, r)}
 </div>
 ${!locked ? `<div class="note"><b>${icon('target', 18)} 本次目标</b><p>${['只看一个区域，从数字出发，逐个排除不可能的位置。', '先不看选项，从语境里主动想起完整的搭配。', '分开看材料测了什么、结论主张了什么。', '不看参考答案，先试着独立回忆。', c.tip][c.type]}</p></div>` : ''}</aside></div>`
 }
 </div>`
  save()
}
function helpPanel(q, s) {
  return `<h3>${s.hint ? '提示 ' + s.hint + ' / 3' : '先试着独立完成'}</h3>
 <p>${s.hint ? esc(q.hints[s.hint - 1]) : '卡住时可以逐级查看提示。使用提示后，这次练习会单独记录。'}</p>
 <div class="steps">${[1, 2, 3].map((i) => '<i class="' + (s.hint >= i ? 'filled' : '') + '"></i>').join('')}</div>
 ${s.hint < 3 ? btn('hint()', icon('bulb', 17) + (s.hint === 0 ? '给我一点提示' : s.hint === 2 ? '查看完整提示' : '再提示一步'), 'outline wide') : '<small>已显示全部提示，试着自己完成。</small>'}`
}
function judgePanel(q, s) {
  let a = s.analysis,
    verdict = q.yes === s.choice
  return `<h3>${verdict ? '判断方向正确' : '再看看结论的范围'}</h3>
 <p>参考判断为「${q.yes ? '能支持' : '不能支持'}」。</p>
 <div class="analysis"><b>本地 AI 初判 · 供核对</b><p>${a.note}</p></div>
 <p><b>参考表达</b><br>${q.why}</p>
 <p class="small">你的原回答是否解释了证据与结论的关系，并给出了符合材料的结论？以你的核对为准。</p>
 ${btn('confirmText(true)', '两项都写到了', 'primary wide')}
 ${btn('confirmText(false)', '还需要补充', 'outline wide')}
 <p class="small">结论判断和理由都通过才记为达标。</p>`
}
function submitAnswer() {
  if (!session || !valid() || session.phase !== 'answer' || paused) return
  checkpoint()
  started = 0
  const s = session,
    c = getCourse(s.cid),
    q = task(c, s.qid)
  if (c.type === 4) {
    record(Engineering.grade(s.a, s.b).ok)
    return
  }
  if (c.type === 2) {
    s.analysis = assess(q, s.value)
    s.phase = 'judge'
    renderSession()
    toCoach()
    return
  }
  const ok =
    c.type === 0
      ? s.value === q.answer
      : [q.answer, ...(q.others || [])].some((a) => norm(s.value) === norm(a))
  record(ok)
}
function confirmText(self) {
  const q = task(getCourse(session.cid), session.qid)
  session.self = self
  session.verdict = q.yes === session.choice
  record(session.verdict && self)
}
function toCoach() {
  if (innerWidth < 801) $('coach').scrollIntoView({ behavior: 'smooth', block: 'start' })
  else window.scrollTo(0, 0)
}
function record(ok) {
  const s = session,
    c = getCourse(s.cid),
    q = task(c, s.qid)
  const r = { ...s, id: s.attempt, time: Date.now(), ok }
  delete r.phase
  if (!ok && c.type !== 4) r.probe = diagnose(c, q, r)
  db.records.unshift(r)
  s.phase = 'result'
  s.rid = r.id
  delete db.drafts[s.cid]
  renderSession()
  toCoach()
}
function options(question, good, others, pass, fail) {
  const choices = [...others]
  choices.splice(Math.floor(Math.random() * (choices.length + 1)), 0, good)
  return { question, good, choices, pass, fail }
}
function diagnose(c, q, r) {
  if (c.type === 0) {
    const conflict = blockers(q, r.value)[0],
      good = pos(conflict.j)
    const blocked = blockers(q, r.value).map((x) => x.j)
    const others = [...q.board]
      .flatMap((v, i) => (+v === q.d && !blocked.includes(i) ? [pos(i)] : []))
      .slice(0, 2)
    if (others.length < 2)
      others.push(
        ...[...q.board]
          .flatMap((v, i) => (v !== '0' && +v !== q.d ? [pos(i)] : []))
          .slice(0, 2 - others.length),
      )
    return options(
      '看原盘，以下哪一格的 ' + q.d + ' 挡住了你选的位置？',
      good,
      others,
      '你能定位冲突。重做时，在落笔前多检查一次交叉区域。',
      '先看' + region(conflict.t, conflict.h) + '。' + good + ' 已有 ' + q.d + '，不能重复。',
    )
  }
  if (c.type === 1)
    return options(
      '如果只看选项，哪一个是完整搭配？',
      q.answer,
      q.alts,
      '有选项时能认出。接下来试着不看选项，主动回忆整个短语。',
      '可以先把这三个词作为一个整体读两遍，再合上提示重写。',
    )
  if (c.type === 2 && r.verdict && r.analysis.supported)
    return options(
      '哪个表达最符合现有证据？',
      q.why,
      [q.yes ? '这些数字适用于所有人。' : q.claim, '材料不足以说明任何事情。'],
      '你找到了有依据的表述。重试时用自己的话写出它。',
      '先把结论缩小到本次统计的人群、时间和指标。',
    )
  if (c.type === 2)
    return options(
      '材料直接记录了哪一项？',
      q.a,
      [q.b, '两项都有'],
      '你找到了直接证据。重写时，交代它为什么能或不能支持原结论。',
      '注意材料只记录了“' + q.a + '”。先复述这条事实，再检查结论。',
    )
  return options(
    '你觉得这次主要卡在哪里？',
    '记忆不完整',
    ['输入失误', '另一种表达', '还没理解'],
    '下一题前先合上答案，主动回忆一次。',
    '可先对照参考答案，核实是否只是表述不同。',
  )
}
function reason(c, q, r) {
  if (c.type === 4) return Engineering.grade(r.a, r.b).reason
  if (c.type === 0) {
    const conflict = blockers(q, r.value)[0]
    return region(conflict.t, conflict.h) + ' 已经有 ' + q.d + '。你选的位置会造成重复。'
  }
  if (c.type === 1) {
    let a = norm(r.value).split(' '),
      b = q.answer.split(' '),
      n = b.filter((w) => a.includes(w)).length
    return n === 2
      ? '你写出了搭配中的两个词。核对遗漏或写错的那一处。'
      : n === 3
        ? '三个词都出现了，请检查顺序与多余的词。'
        : '没有匹配到这次指定的短语。其他表达可能也成立。'
  }
  if (c.type === 2)
    return r.verdict ? '判断方向正确，理由还可以补充。' : '材料实际测量的内容和你选择的判断不一致。'
  return '没有匹配到设置的答案。可能是表达方式不同，重试前先核对。'
}
function reply(i) {
  let r = db.records.find((r) => r.id === session.rid)
  if (!r.probe.answer) {
    r.probe.answer = r.probe.choices[i]
    renderSession()
    toCoach()
  }
}
function probeResult(c, p) {
  if (c.type === 3)
    return (
      ['记忆不完整', '输入失误', '另一种表达', '还没理解']
        .map((x, i) => [
          x,
          [
            p.pass,
            '检查拼写后再试一次。',
            '本题只匹配预设文本。可把同义写法加入下次自建练习。',
            '请先找回原材料，尝试用自己的话解释一遍。',
          ][i],
        ])
        .find((x) => x[0] === p.answer)?.[1] || p.fail
    )
  return p.answer === p.good ? p.pass : p.fail
}
function showSolution() {
  const r = db.records.find((r) => r.id === session.rid)
  r.probe.skip = true
  renderSession()
}
function resultPanel(c, q, r) {
  if (c.type === 4) return engineeringFeedback(c, q, r)
  let p = r.probe,
    ask = p && !p.answer && !p.skip
  let rec = recommended()
  return `<h3>${r.ok ? icon('check', 23) + ' ' + outcome(r) : '值得再看的一步'}</h3>
 ${r.ok ? '' : `<p>${reason(c, q, r)}</p>`}
 ${
   ask
     ? `<div class="probe"><b>${p.question}</b>${p.choices.map((a, i) => btn('reply(' + i + ')', esc(a), 'outline wide')).join('')}</div>${btn('showSolution()', '直接看解析', 'text muted wide')}`
     : `
 ${p?.answer ? '<div class="analysis"><b>追问反馈</b><p>' + probeResult(c, p) + '</p></div>' : ''}
 ${c.type === 1 ? '<div class="phrase">' + q.answer + '</div>' : ''}
 <p>${esc(q.why)}</p>
 ${c.type===0?btn("Recall.logic('"+q.id+"')",'5 道数独变式 · Anki','outline wide'):''}
 ${c.type === 1 ? '<p lang="en">' + q.line.replace('___', q.answer) + '</p>' : ''}
 ${r.ok ? (rec ? btn("start('" + rec.id + "')", '下一项 · ' + esc(rec.name) + icon('arrow'), 'primary wide') : btn("go('reviews')", '查看学习复盘' + icon('arrow'), 'primary wide')) : btn("start('" + c.id + "','" + q.id + "',true)", icon('refresh', 16) + '原题重试', 'primary wide')}
 ${tasks(c).length > 1 ? btn('nextVariant()', icon('layers', 16) + '换一道同类题', 'outline wide') : ''}
 ${btn("detail('" + r.id + "')", '查看本次记录', 'text wide')}`
 }`
}
function nextVariant() {
  let c = getCourse(session.cid),
    q = task(c, session.qid)
  let rest = tasks(c).filter((x) => x.id !== q.id),
    rs = records(c)
  let rank = (a) =>
    [
      +rs.some((r) => r.qid === a.id),
      +(c.type === 1 && a.answer !== q.answer),
      -rs.findIndex((r) => r.qid === a.id),
    ].reduce((v, x, i) => v + x * [1e7, 1e6, 1][i], 0)
  start(c.id, rest.sort((a, b) => rank(a) - rank(b))[0].id)
}
function example() {
  const q = sd[0],
    r = { cid: 'logic', qid: q.id, value: 7, ok: false, hint: 0 }
  r.probe = diagnose(base[0], q, r)
  r.probe.answer = r.probe.good
  detail('', r)
}
function detail(id, sample) {
  let r = sample || db.records.find((r) => r.id === id),
    c = getCourse(r.cid),
    q = task(c, r.qid),
    p = r.probe
  let trail = [['任务', esc(q.prompt)]]
  const previous =
    !sample && db.records.filter((x) => x.cid === r.cid && x.qid === r.qid && x.time < r.time)
  if (previous?.length) trail.push(['上一次 · ' + outcome(previous[0]), attemptText(c, previous[0])])
  if (r.hint) q.hints.slice(0, r.hint).forEach((t, i) => trail.push(['提示 ' + (i + 1), esc(t)]))
  trail.push(['本次提交 · ' + outcome(r), attemptText(c, r)])
  if (!r.ok) trail.push(['反馈', reason(c, q, r)])
  if (r.analysis)
    trail.push(['本地 AI 初判', r.analysis.note], ['本人核对', r.self ? '两项都写到了' : '还需要补充'])
  if (p?.answer)
    trail.push(['追问', p.question + '<br>你的选择：' + esc(p.answer)], ['追问反馈', probeResult(c, p)])
  if (c.type === 4)
    trail.push(
      ['判断与验收', feedbackEvidence(q, r)],
      ['影响路径', esc(q.chain)],
      ['改进措施', esc(q.fix)],
    )
  trail.push(['参考依据', esc(q.why)])
  dialog(
    sample ? '示例复盘 · 数独推理' : esc(c.name) + ' · 复盘',
    `<p class="small">${sample ? '模拟记录，不计入个人表现。' : dateText(r.time) + '　用时 ' + timer(r.ms)}</p>
 ${problem(c, q, r, true)}
 ${c.type===0?btn("Recall.logic('"+q.id+"')",'5 道数独变式 · Anki','outline wide'):''}
 <div class="timeline">${trail.map(([t, x]) => '<div><b>' + t + '</b><p>' + x + '</p></div>').join('')}</div>
 ${btn("start('" + c.id + "','" + q.id + "',true)", '亲自重做这道题' + icon('arrow'), 'primary wide')}`,
  )
}
const deepLinks = ['lab', 'compiler', 'bench', 'checklist', 'sandbox','library','reviews','skills']
function openLink() {
  const id = location.hash.slice(1)
  if(id==='sudoku'){go('home',false,true);start('logic');return}
  if(classroom && id.split('/')[0]==='academy') {
    go('academy',false,true)
    document.querySelector('.school h1')?.focus({preventScroll:true})
    return
  }
  go(deepLinks.includes(id) ? id : 'home',false,true)
}
window.addEventListener('hashchange', openLink)
openLink()
