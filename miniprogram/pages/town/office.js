// Native, offline companion. Only the drawing and controls differ from the web version.
const T = require('../../town')
const M = T.missions
const roles = ['一号', '二号']
const title = (slot, j) => (slot < 2 ? M.names[j.name] : M.skills[j.mode] + '练习')
const job = (town, i) => town.office?.jobs[i]
const logs = (town, i) => town.office?.logs[i] || []
const draftKey = (d, k) => 'creek.plan.' + d.seed + '.' + k
const deviceKey = (d) => 'creek.builder.' + d.seed
const blank = (k) => ({
  k,
  page: 'home',
  layer: 1,
  brush: 1,
  help: false,
  remove: false,
  confirm: false,
  slot: k,
  report: false,
})
function graph(values, axes) {
  const out = [{ id: 0, v: axes?.north || '↑', axis: true }]
  for (let x = 0; x < 9; x++) out.push({ id: out.length, v: axes?.xLabels[x] || 'ABCDEFGHI'[x], axis: true })
  for (let i = 0; i < 81; i++) {
    if (!(i % 9)) out.push({ id: out.length, v: axes?.yLabels[i / 9] || 1 + i / 9, axis: true })
    out.push({ id: out.length, v: values[i] === '0' ? '' : values[i], i })
  }
  return out
}
function view(d, a) {
  const k = a.k,
    slot = a.slot
  const tracks = M.route(d.office, k).map((t) => ({
    ...t,
    title: M.skills[t.skill],
    days: Math.max(0, t.due - T.today()),
  }))
  const history = [k, 1 - k, k + 2]
    .flatMap((s) =>
      logs(d, s).map((j, n) => ({
        index: s * 4 + n,
        title: (s === 1 - k ? '我设计 · ' : s >= 2 ? '练习 · ' : '我还原 · ') + title(s, j),
        day: j.day,
      })),
    )
    .sort((x, y) => y.day - x.day)
  const info = {
    page: a.page,
    k,
    who: roles[k],
    other: roles[1 - k],
    tracks,
    history,
    sent: !!job(d, 1 - k),
    inbox: !!job(d, k),
    practice: !!job(d, k + 2),
    brush: a.brush,
    remove: a.remove,
    slot,
    confirm: a.confirm,
    modes: M.modes,
  }
  if (a.page === 'home') return info
  const design = a.page === 'design'
  const j = design ? a.draft : a.receipt || job(d, slot)
  const done = !!a.receipt,
    me = k === slot % 2
  const mode = a.help ? 0 : j.mode
  const sheet = M.drawing(j.goal, mode, a.layer, j.turn)
  const before = done ? j.first : a.report ? j.last : null
  const review = before && M.diagnose(j.goal, before)
  let diff = null
  if (review) {
    const values = Array(81).fill('')
    review.diff.forEach(({ i, delta }) => (values[i] = (delta > 0 ? '+' : '') + delta))
    diff = graph(values)
  }
  return {
    ...info,
    design,
    done,
    me,
    review: review || null,
    diff,
    report: a.report,
    work: graph(design ? j.goal : j.work),
    volume: design ? sheet.volume : M.measures(j.work).volume,
    title: title(design ? 0 : slot, j),
    mode: j.mode,
    shown: M.modes[mode],
    taken: !!j.taken,
    legend: M.legend(sheet, mode, j.turn),
    sheet: graph(sheet.ink, sheet),
    layer: a.layer,
    levels: mode === 2 ? Array.from({ length: sheet.height }, (_, i) => i + 1) : [],
    front: mode === 3 ? sheet.front.join(' ') : '',
    right: mode === 3 ? sheet.right.join(' ') : '',
    help: a.help,
    prompt: M.tips[j.mode],
    checked: !!j.last,
    unchanged: !!j.last && j.last === j.work,
    outcome: done ? (j.first ? '修正后通过' : j.help ? '借助提示通过' : '独立通过') : '',
    turn: M.directions[j.turn],
    canBuild: !design && !done && me && j.taken && !a.report,
    canDrop: !done && !design && slot < 2 && (me || !j.taken),
  }
}
function dispatch(page, op, n) {
  const d = page.d
  if (d.outgoing) return
  if (op === 'open') {
    const v = wx.getStorageSync(deviceKey(d))
    page.desk = blank(v === '1' ? 1 : v === '0' ? 0 : job(d, 1) && !job(d, 0) ? 1 : 0)
  }
  const a = page.desk
  if (!a) return
  const k = a.k
  const store = () => wx.setStorageSync(draftKey(d, k), a.draft)
  const enter = (slot) => Object.assign(a, blank(k), { page: 'site', slot, receipt: null })
  function send(slot, kind, fields = {}) {
    const next = T.read(page.last)
    const q = { kind, slot, id: job(d, slot)?.id, was: d.office?.rev[slot] || 0, ...fields }
    if (!M.act(next, q, k, T.today())) {
      wx.showToast({ title: '请核对位置和图纸', icon: 'none' })
      return false
    }
    page.d = next
    page.save()
    return true
  }
  let jump = true
  if (op === 'exit') {
    page.desk = null
    page.setData({ desk: null })
    page.show()
    wx.pageScrollTo({ scrollTop: 0 })
    return
  }
  if (op === 'home' || op === 'role') {
    const seat = op === 'role' ? n : k
    page.desk = blank(seat)
    wx.setStorageSync(deviceKey(d), String(seat))
  } else if (op === 'design') {
    const cached = wx.getStorageSync(draftKey(d, k))
    a.draft =
      cached &&
      M.grid(cached.goal) &&
      M.names[cached.name] &&
      M.modes[cached.mode] &&
      M.directions[cached.turn]
        ? { ...cached }
        : { goal: M.empty, name: 0, mode: 0, turn: 2 }
    a.page = 'design'
    a.layer = 1
  } else if (op === 'view') enter(n)
  else if (op === 'history') {
    enter(Math.floor(n / 4))
    a.receipt = logs(d, a.slot)[n % 4]
  } else if (op === 'practice') {
    if (send(k + 2, 'practice', { mode: n })) enter(k + 2)
  } else if (a.page === 'design') {
    jump = false
    const j = a.draft
    if (op === 'brush') a.brush = n
    if (op === 'cell') j.goal = M.put(j.goal, n, a.brush)
    if (op === 'example') j.goal = M.sample
    if (op === 'empty') j.goal = M.empty
    if (op === 'mode') {
      j.mode = n
      a.layer = 1
    }
    if (op === 'layer') a.layer = n
    if (op === 'turn') j.turn = (j.turn + 1) % 7
    if (op === 'name') j.name = (j.name + 1) % M.names.length
    store()
    if (op === 'post' && send(1 - k, 'post', j)) {
      enter(1 - k)
      jump = true
    }
  } else if (a.page === 'site') {
    jump = false
    const slot = a.slot
    if (op === 'take' && send(slot, 'take')) jump = true
    if (op === 'layer') a.layer = n
    if (op === 'tool') a.remove = !!n
    if (op === 'cell' && send(slot, 'brick', { cell: n, delta: a.remove ? -1 : 1 }) && !job(page.d, slot)) {
      a.receipt = logs(page.d, slot)[0]
      jump = true
    }
    if (op === 'check') {
      const j = job(d, slot)
      if (j.last === j.work || send(slot, 'check')) {
        a.report = true
        jump = true
      }
    }
    if (op === 'report') {
      a.report = true
      jump = true
    }
    if (op === 'resume') {
      a.report = false
      jump = true
    }
    if (op === 'help') {
      if (a.help || job(d, slot).help || send(slot, 'help')) {
        a.help = !a.help
        jump = true
      }
    }
    if (op === 'ask') a.confirm = !a.confirm
    if (op === 'drop' && a.confirm && send(slot, slot === k ? 'return' : 'recall')) {
      page.desk = blank(k)
      jump = true
    }
  }
  page.setData({ desk: view(page.d, page.desk) })
  if (jump) wx.pageScrollTo({ scrollTop: 0 })
}
module.exports = function mail(event) {
  if (this.locked || this.clock()) return
  try {
    const { op, v } = event.currentTarget.dataset
    dispatch(this, op, Number(v))
  } catch {
    this.fail()
  }
}
