const F = require('../../forge')
const S = require('../../study')
const msg = (title) => wx.showToast({ title, icon: 'none' })
Page({
  data: {
    groups: F.groups.map((g) => g[0]),
    materials: ['松木', '绿叶', '红瓦', '水晶', '拆下'],
    mat: 0,
    mode: 'hub',
    input: '',
    notice: '',
  },
  onLoad(options = {}) {
    const prev = getCurrentPages().slice(-2)[0]
    const source = (prev && prev.book) || S.blank()
    this.signals = F.course(S, source, options.focus)
    this.switchTo(2)
    const hit = this.signals.find((r) => r.focus)
    if (hit) {
      this.open(hit.key)
      hit.focus = false
    }
  },
  check() {
    this.setData({ audit: F.selfCheck(Date.now()) })
  },
  onShow() {
    if (this.d && this.data.mode === 'hub') this.refresh()
  },
  switchTo(i) {
    this.key = F.keyFor(i)
    this.i = i
    this.lock = false
    try {
      this.last = wx.getStorageSync(this.key) || ''
      this.d = F.read(this.last)
      if (!this.last) this.save()
    } catch (_) {
      this.lock = true
      this.d = F.blank()
    }
    this.setData({ mat: 0, i, name: F.groups[i][1], mode: 'hub', notice: '' })
    this.refresh()
  },
  save() {
    if (this.lock) return
    try {
      if ((wx.getStorageSync(this.key) || '') !== this.last) throw Error()
      const s = JSON.stringify(this.d)
      wx.setStorageSync(this.key, s)
      this.last = s
    } catch (_) {
      this.lock = true
      this.setData({ lock: true })
      msg('请检查本地存储并重开工坊')
    }
  },
  refresh() {
    const r = F.plan(this.d, this.i, this.signals)
    const tiles = r.map(({ key, label, status, wrong, evidence, tier, level, pool }) => ({
      key,
      label,
      status,
      wrong,
      evidence,
      tier,
      level,
      kind: pool ? '原题重组' : '本地生成',
    }))
    this.setData({
      lock: this.lock,
      rows: tiles,
      top: tiles[0],
      board: this.d.board.map((s) => ({ n: s.length, m: s.slice(-1) })),
      remaining: F.balance(this.d),
      mission: F.mission(this.d),
      done: this.d.records.filter((e) => e.day === F.day()).length,
    })
  },
  profile(e) {
    this.switchTo(Number(e.currentTarget.dataset.i))
  },
  back() {
    this.setData({ mode: 'hub' })
    this.refresh()
    wx.pageScrollTo({ scrollTop: 0 })
  },
  puzzle() {
    this.setData({ mode: 'puzzle', sketch: F.sketch(this.d, this.i), notice: '', helped: !!this.d.helped })
    wx.pageScrollTo({ scrollTop: 0 })
  },
  draw(e) {
    if (this.lock || this.data.mode !== 'puzzle') return
    const { op, i } = e.currentTarget.dataset
    if (!F.sketchAction(this.d, this.i, op, Number(i))) return
    this.save()
    const sketch = F.sketch(this.d, this.i)
    this.setData({ sketch, notice: op === 'clue' ? sketch.help : '', helped: !!this.d.helped })
  },
  material(e) {
    this.setData({ mat: Number(e.currentTarget.dataset.i) })
  },
  place(e) {
    if (this.lock) return
    if (!F.build(this.d, Number(e.currentTarget.dataset.i), this.data.mat)) {
      msg('请检查库存和层数')
      return
    }
    this.save()
    this.refresh()
  },
  next(e) {
    this.open(e.currentTarget.dataset.k)
  },
  open(k) {
    this.row = F.plan(this.d, this.i, this.signals).find((x) => x.key === k)
    if (!this.row) return
    const task = F.next(this.d, this.row)
    if (!task) {
      msg('未找到通过验收的题')
      return
    }
    this.task = task
    const q = task.q
    this.setData({
      mode: 'quiz',
      k,
      label: this.row.label,
      ask: q.ask,
      english: !!q.english,
      kind: task.repeat ? '旧题轮换' : q.kind,
      options: q.options || [],
      input: '',
      hint: this.d.hints[q.k] != null ? q.hint : '',
      result: null,
    })
    wx.pageScrollTo({ scrollTop: 0 })
  },
  hint() {
    if (this.lock || this.data.mode !== 'quiz') return
    this.d.hints[this.task.q.k] = F.day()
    this.save()
    this.setData({ hint: this.task.q.hint })
  },
  type(e) {
    this.setData({ input: e.detail.value })
  },
  submit() {
    if (this.lock || this.data.mode !== 'quiz') return
    try {
      const result = F.mark(this.d, this.row, this.task, this.data.input)
      this.save()
      this.setData({ mode: 'result', result, why: this.task.q.why, before: this.row.before || '' })
      this.refresh()
    } catch (e) {
      msg(e.message)
    }
  },
})
