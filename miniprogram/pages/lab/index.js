const { courses, grade, order } = require('../../domain')
const KEY = 'shijie-engineering-v1'
Page({
  data: {
    screen: 'home',
    rows: [],
    total: 0,
    recent: [],
    step: 0,
    a: -1,
    b: -1,
    hint: 0,
    note: '',
    result: null,
  },
  onLoad() {
    this.log = []
    try {
      const stored = wx.getStorageSync(KEY)
      if (Array.isArray(stored)) this.log = stored
    } catch (e) {
      wx.showToast({ title: '无法读取记录', icon: 'none' })
    }
    this.home()
  },
  change(fields) {
    this.setData(fields)
    wx.pageScrollTo({ scrollTop: 0, duration: 0 })
  },
  home() {
    let total = 0
    const rows = courses.map((c, i) => {
      const count = c.questions.filter((q) => {
        const r = this.log.find((r) => r.qid === q.id)
        return r && r.ok
      }).length
      total += count
      return { name: c.name, mark: c.mark, tag: c.tag, count, i }
    })
    this.change({ screen: 'home', rows, total, recent: this.log.slice(0, 10) })
  },
  choose(e) {
    this.list(Number(e.currentTarget.dataset.i))
  },
  list(i) {
    const c = courses[i]
    const lessons = c.questions.map((q, j) => {
      const r = this.log.find((r) => r.qid === q.id)
      return { j, label: q.label, status: r ? (r.ok ? '已通过' : '待重试') : '开始' }
    })
    this.change({ screen: 'list', title: c.name, tip: c.tip, reading: c.reading, i, lessons })
  },
  back() {
    if (this.data.screen === 'case') this.list(this.data.i)
    else this.home()
  },
  select(e) {
    this.begin(this.data.i, Number(e.currentTarget.dataset.j))
  },
  begin(i, j, record = null) {
    const c = courses[i],
      q = c.questions[j]
    const display = (items) => order().map((n, k) => ({ n, letter: 'ABC'[k], text: items[n] }))
    this.change({
      screen: 'case',
      i,
      j,
      title: c.name,
      q,
      step: 0,
      actions: display(q.actions),
      checks: display(q.checks),
      a: record ? record.a : -1,
      b: record ? record.b : -1,
      note: record ? record.note : '',
      hint: record ? record.hint : 0,
      result: record ? grade(record.a, record.b) : null,
    })
  },
  pick(e) {
    const d = e.currentTarget.dataset
    if (!this.data.result) this.setData({ [d.k]: Number(d.n) })
  },
  memo(e) {
    this.setData({ note: e.detail.value })
  },
  reveal() {
    this.setData({ hint: Math.min(this.data.hint + 1, 3) })
  },
  submit() {
    const { a, b, result, i, j, q, hint, note } = this.data
    if (result || a < 0 || b < 0) return
    const judged = grade(a, b)
    const repeat = this.log.some((r) => r.qid === q.id)
    this.log.unshift({
      i,
      j,
      qid: q.id,
      label: q.label,
      a,
      b,
      note,
      hint,
      ok: judged.ok,
      time: Date.now(),
      repeat,
    })
    try {
      wx.setStorageSync(KEY, this.log)
    } catch (e) {
      wx.showToast({ title: '存储空间不足，未保存', icon: 'none' })
    }
    this.change({ result: judged })
  },
  retry() {
    this.begin(this.data.i, this.data.j)
  },
  next() {
    const { i, j } = this.data
    if (j < 3) this.begin(i, j + 1)
    else this.list(i)
  },
  review(e) {
    const r = this.log[Number(e.currentTarget.dataset.index)]
    this.begin(r.i, r.j, r)
  },
})
