const T = require('../../town')
const F = require('../../forge')
const labels = [...T.goods, '镇币']
const stock = (x) =>
  x
    .map((v, k) => (v ? v + ' ' + labels[k] : ''))
    .filter(Boolean)
    .join(' · ')
Page({
  mail: require('./office'),
  data: { labels, roles: T.roles, log: false, warning: '' },
  onShow() {
    this.clock()
    if (!this.timer) this.timer = setInterval(() => this.clock(), 3000)
  },
  onHide() {
    clearInterval(this.timer)
    this.timer = null
  },
  onUnload() {
    this.onHide()
  },
  clock() {
    try {
      const key = 'creek.break.v1'
      const p = T.pace(wx.getStorageSync(key) || null)
      wx.setStorageSync(key, p)
      const clock = T.limits(p)
      this.setData({ clock })
      return clock.blocked
    } catch {
      this.fail()
      return true
    }
  },
  onLoad() {
    this.desk = null
    this.locked = false
    try {
      this.last = wx.getStorageSync(T.key) || ''
      this.d = T.read(this.last)
      this.books = [0, 1].map((i) => {
        try {
          return F.read(wx.getStorageSync(F.keyFor(i)))
        } catch {
          return F.blank()
        }
      })
      if (!this.last) this.save()
      this.show()
    } catch {
      this.fail()
    }
  },
  fail() {
    this.locked = true
    this.setData({ warning: '未能安全读写小镇，已暂停操作。请检查存储并重新进入。' })
  },
  save() {
    if ((wx.getStorageSync(T.key) || '') !== this.last) throw Error('冲突')
    const raw = JSON.stringify(this.d)
    wx.setStorageSync(T.key, raw)
    this.last = raw
  },
  show() {
    const d = this.d,
      j = d.job,
      m = T.describe(d),
      best = T.recommend(d)
    const skilled = [0, 1].map((i) => T.profile(d, i, this.books))
    const projects = T.districts.map((_, k) => {
      const p = T.cost(d, k)
      return { ...p, bill: stock(p.prices), missing: stock(p.need) }
    })
    const f = T.fair(d)
    const sites = T.sites.map(([name], i) => ({
      i,
      name,
      level: d.levels[i],
      good: labels[i % 3],
      best: i === best,
    }))
    const cells = j
      ? Array.from({ length: j.limit * j.limit }, (_, n) =>
          n % j.limit < j.x && Math.floor(n / j.limit) < j.y
            ? (j.west ? n % j.limit === 0 : Math.floor(n / j.limit) + 1 === j.y)
              ? 'front'
              : 'used'
            : 'free',
        )
      : []
    const records = d.log.map((r) => ({ ...r, name: sites[r.site].name, bill: stock(r.gain) }))
    const other = j ? T.contracts(j)[1 - j.choice] : null
    this.setData({
      plant: j ? T.works(j) : null,
      plantDue: T.pathStatus(d, j?.phase === 'layout' ? 2 : 3),
      revisit: T.pathStatus(d, j?.phase === 'layout' ? 0 : 1),
      waiting: !!d.outgoing,
      route: j && ['layout', 'split'].includes(j.phase) ? T.trail(j) : null,
      goal: d.goal,
      focus: d.goal >= 0 ? projects[d.goal] : null,
      j,
      m,
      sites,
      cells,
      records,
      stock: d.stock,
      round: d.round,
      skilled,
      projects,
      fair: { ...f, n: d.fairs + 1, bill: stock(f.prices), missing: stock(f.need) },
      other,
    })
  },
  transfer(e) {
    if (this.locked || this.clock()) return
    const op = e.currentTarget.dataset.op
    const alert = (title) => wx.showToast({ title, icon: 'none' })
    const write = (next) => {
      try {
        this.d = next
        this.save()
        this.setData({ log: false, roads: false })
        this.show()
        return true
      } catch {
        this.fail()
        return false
      }
    }
    if (op === 'send') {
      const next = T.read(this.last),
        data = T.send(next)
      if (write(next)) wx.setClipboardData({ data, fail: () => alert('复制失败，请重试') })
    } else if (op === 'receive') {
      wx.getClipboardData({
        success: ({ data }) => {
          try {
            write(T.receive(this.d, data))
          } catch (e) {
            wx.showModal({ title: '未能接收', content: e.message, showCancel: false })
          }
        },
        fail: () => alert('请先复制伙伴的接力码'),
      })
    } else if (op === 'cancel') {
      const turn = this.d.outgoing
      wx.showModal({
        title: '确认对方还没接收？',
        content: '撤销后对方无法传回这一棒。',
        success: ({ confirm }) => {
          if (confirm && turn === this.d.outgoing) {
            const next = T.read(this.last)
            delete next.outgoing
            write(next)
          }
        },
      })
    } else if (op === 'plant') this.setData({ panel: !this.data.panel })
    else this.setData({ roads: !this.data.roads })
  },
  action(e) {
    if (this.locked || this.clock()) return
    const { op, v } = e.currentTarget.dataset
    if (op === 'log') {
      this.setData({ log: !this.data.log })
      wx.pageScrollTo({ scrollTop: 0 })
      return
    }
    const phase = this.d.job?.phase
    try {
      if (!T.step(this.d, op, Number(op === 'amount' ? e.detail.value : v), this.books)) return
      this.save()
      this.show()
      if (phase !== this.d.job?.phase || op === 'build' || op === 'fair' || op === 'goal')
        wx.pageScrollTo({ scrollTop: 0 })
    } catch {
      this.fail()
    }
  },
})
