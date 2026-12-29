// One shared economy, two independent learning histories. No network or wall-clock penalties.
const Town = (() => {
  const key = 'shijie.town.v1'
  const goods = ['鲜果', '木料', '石材']
  const roles = ['四年级 · 规划师', '小升初 · 调度员']
  const sites = [
    ['橘子园', '果树', '山脚下的空地要种上第一批果树。'],
    ['松林', '树苗', '木匠想要一片能持续供材的松林。'],
    ['石料场', '石台', '桥墩缺石材，河边需要切石的工作台。'],
    ['草莓棚', '苗床', '学校想在午餐时吃上新鲜草莓。'],
    ['竹工坊', '竹架', '船厂要用竹排运送新一批木料。'],
    ['青砖窑', '砖模', '雨季快到了，居民想用石砖铺路。'],
  ]
  const units = sites.map((s) => s[1])
  const keys = [
    ['tiles', 'fence', 'boxes'],
    ['share', 'water', 'linear'],
  ]
  const names = {
    tiles: '面积布局',
    fence: '围栏周长',
    boxes: '整批分装',
    share: '分数分货',
    water: '按比分配',
    linear: '反推箱量',
  }
  const gaps = [1, 3, 7, 14, 30]
  const districts = [
    ['河畔学堂', '学堂开放后，每次生产多留 2 份鲜果。', [12, 8, 0, 15]],
    ['风车磨坊', '磨坊带动工坊，每次生产多留 2 份木料。', [0, 12, 8, 18]],
    ['石拱桥', '石桥接通山路，每次生产多留 2 份石材。', [8, 0, 12, 18]],
    ['远航灯塔', '大船进港，此后每单增加 8 枚镇币。', [16, 16, 16, 36]],
  ]
  const today = (at = Date.now()) => {
    const t = new Date(at)
    return Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 86400000
  }
  const blank = (seed = Math.floor(Math.random() * 65536)) => ({
    v: 1,
    seed,
    round: 0,
    goal: -1,
    fairs: 0,
    stock: [0, 0, 0, 0],
    levels: [0, 0, 0, 0, 0, 0],
    built: [0, 0, 0, 0],
    skills: {},
    log: [],
    job: null,
  })
  const int = (x, min = 0, max = 1000000000) => Number.isSafeInteger(x) && x >= min && x <= max
  const vector = (v, n, hi) => Array.isArray(v) && v.length === n && v.every((x) => int(x, 0, hi))
  function read(raw) {
    if (!raw) return blank()
    const d = JSON.parse(raw)
    if (
      !d ||
      d.v !== 1 ||
      !int(d.goal, -1, 3) ||
      !int(d.fairs) ||
      !int(d.seed) ||
      !int(d.round) ||
      !vector(d.stock, 4) ||
      !vector(d.levels, 6) ||
      !vector(d.built, 4, 1) ||
      !d.skills ||
      !Array.isArray(d.log) ||
      d.log.length > 30
    )
      throw Error('城镇档案异常')
    for (const k of Object.keys(d.skills)) {
      const t = d.skills[k]
      if (
        !Object.prototype.hasOwnProperty.call(names, k) ||
        !int(t.due) ||
        !int(t.level, 0, 5) ||
        !int(t.attempts) ||
        !int(t.failed) ||
        !int(t.last) ||
        !int(t.round) ||
        !Array.isArray(t.seen)
      )
        throw Error('学习记录异常')
    }
    for (const r of d.log)
      if (
        !r ||
        !int(r.site, 0, 5) ||
        !int(r.round) ||
        !int(r.date) ||
        !vector(r.gain, 4) ||
        ![r.steps, r.results].every(
          (xs) => Array.isArray(xs) && xs.length === 2 && xs.every((x) => typeof x === 'string'),
        )
      )
        throw Error('流水异常')
    if (d.job) {
      const j = d.job
      if (
        typeof j.west !== 'boolean' ||
        !int(j.site, 0, 5) ||
        !['layout', 'handoff', 'split', 'report'].includes(j.phase) ||
        !keys[0].includes(j.a) ||
        !keys[1].includes(j.b) ||
        !int(j.x, 1, 10) ||
        !int(j.y, 1, 10) ||
        !int(j.choice, 0, 1) ||
        !int(j.amount, 0, 200) ||
        !vector(j.errors, 2) ||
        !vector(j.help, 2, 2) ||
        !int(j.goal, 1, 100) ||
        !int(j.limit, 4, 10) ||
        !int(j.pack, 1, 10) ||
        !vector(j.depth, 2, 2)
      )
        throw Error('项目异常')
      if (j.previous != null && !int(j.previous, 1, 110)) throw Error('历史产量损坏')
      if (j.phase === 'report' && !d.log.length) throw Error('缺少货单')
      if (j.phase !== 'layout' && (!int(j.laid) || !int(j.divisor, 3, 14))) throw Error('缺少交接')
      if (j.phase !== 'layout' && j.b === 'linear' && (j.divisor < 6 || j.divisor % 2))
        throw Error('交接损坏')
      if (
        !Array.isArray(j.reasons) ||
        j.reasons.length !== 2 ||
        !int(j.dealSeed) ||
        !solutions(j).length ||
        (j.phase !== 'layout' && !valid(j))
      )
        throw Error('图纸不完整')
    }
    return d
  }
  // Old practice affects initial difficulty and priority, never grants a town pass.
  function profile(d, i, books = [], date = today()) {
    return keys[i]
      .map((k, idx) => {
        const s = d.skills[k]
        const records = (books[i]?.records || []).filter((x) => x.k === k).slice(-6)
        const weak = records.some((e) => e.hint || !e.ok) && !records.slice(-2).every((e) => e.ok && !e.hint)
        const days = new Set(records.filter((e) => e.ok && !e.hint && !e.repeat).map((e) => e.day)).size
        const depth = s ? Math.min(2, s.level) : weak ? 0 : Math.min(days, 2)
        const due = s ? s.due : 0
        const ready = !!s && due <= date
        const rank = ready
          ? 300 + Math.min(50, date - due) * 4 + (s.level === 0 ? 6 : 0)
          : !s
            ? 200 + (weak ? 20 : 0) - idx
            : 100 -
              Math.min(15, due - date) +
              Math.min(36, (d.round - s.round) * 8) -
              (s.round === d.round - 1 ? 55 : 0)
        const status = ready
          ? '到期换情境'
          : !s
            ? weak
              ? '积木岛曾卡住'
              : days
                ? '已有练习基础'
                : '初次尝试'
            : due - date === 1
              ? '明天回访'
              : due - date + ' 天后回访'
        return {
          k,
          name: names[k],
          rank,
          depth,
          status,
          due,
          ready,
          level: s ? s.level : 0,
          attempts: s ? s.attempts : 0,
          failed: s ? s.failed : 0,
          reason: ready
            ? '到期了，换个条件独立试试。'
            : !s
              ? weak
                ? '之前这一步用过提示或答错过，从小规模开始。'
                : days
                  ? '根据积木岛的独立练习调整规模。'
                  : '先试一个新方法。'
              : '穿插不同任务。提前加练不延长复习间隔。',
        }
      })
      .sort((a, b) => b.rank - a.rank)
  }
  const resource = (n) => n % 3
  function cost(d, i) {
    const item = districts[i]
    const next = item[2].slice()
    const need = next.map((x, n) => Math.max(0, x - d.stock[n]))
    const built = !!d.built[i]
    return {
      id: i,
      name: item[0],
      bonus: item[1],
      prices: next,
      need,
      built,
      can: !built && !need.some(Boolean),
    }
  }
  function fair(d) {
    const n = d.fairs
    const bills = [
      [50, 18, 14, 45],
      [16, 54, 22, 52],
      [22, 28, 60, 60],
    ]
    const prices = bills[n % 3].map((x) => x + Math.min(25, Math.floor(n / 3) * 5))
    const need = prices.map((x, i) => Math.max(0, x - d.stock[i]))
    return {
      name: ['丰收野餐会', '木船赛', '星光石雕展'][n % 3],
      prices,
      need,
      open: d.built.every(Boolean),
      can: d.built.every(Boolean) && !need.some(Boolean),
    }
  }
  function recommend(d) {
    const projects = districts.map((_, i) => cost(d, i)).filter((p) => !p.built)
    const want = projects.sort(
      (a, b) => a.need.reduce((s, x) => s + x, 0) - b.need.reduce((s, x) => s + x, 0),
    )[0]
    const last = d.log[0]?.site
    const target = d.goal >= 0 ? cost(d, d.goal) : want || fair(d)
    const score = (i) =>
      (target.need[i % 3] ? 80 : 0) +
      Math.min(target.need[i % 3], 36) -
      Math.min(12, d.levels[i]) * 3 -
      (i === last ? 45 : 0)
    return sites.map((_, i) => i).sort((a, b) => score(b) - score(a))[0]
  }
  function valid(j, x = j.x, y = j.y) {
    if (!int(x, 1, j.limit) || !int(y, 1, j.limit)) return false
    if (j.a === 'tiles') return x * y === j.goal
    if (j.a === 'fence') return (x + y) * 2 === j.goal
    return x === j.pack && x * y === j.goal
  }
  function solutions(j) {
    const rows = []
    for (let x = 1; x <= j.limit; x++)
      for (let y = 1; y <= j.limit; y++) {
        const cells = Array.from({ length: y }, () => Array(x).fill(1)).flat()
        const edge = Array(x).fill(1).concat(Array(y).fill(1)).length * 2
        if ((j.a === 'fence' ? edge : cells.length) === j.goal && (j.a !== 'boxes' || j.pack === x))
          rows.push([x, y])
      }
    return rows
  }
  // The south face gets extra light / a loading bay. Two equal-area designs
  // need not produce the same shipment. The second role inherits this yield.
  // After a first delivery, road access can move to a different side.
  const side = (j) => !!j.west
  const frontage = (j) => (side(j) ? j.y : j.x)
  const yieldOf = (j) => j.x * j.y + frontage(j)
  function fingerprint(j, i) {
    if (!i) return j.a + ':' + j.goal + ':' + (j.a === 'boxes' ? j.pack : 0)
    const c = contracts(j)[j.choice]
    return [j.b, c.total, c.parts, c.public, c.fixed].join(':')
  }
  function chooseLayout(d, j) {
    const old = d.skills[j.a]?.seen || []
    const candidates = []
    for (let y = 2; y <= j.limit; y++)
      for (let x = 2; x <= j.limit; x++) {
        const goal = j.a === 'fence' ? 2 * (x + y) : x * y
        if (j.a !== 'boxes' && x === y) continue
        const trial = { ...j, goal, pack: x }
        const fp = fingerprint(trial, 0)
        if (!candidates.some((c) => c.fp === fp)) candidates.push({ goal, pack: x, fp })
      }
    const fresh = candidates.filter((x) => !old.includes(x.fp))
    const pick = fresh.length ? fresh : candidates.filter((x) => x.fp !== old[old.length - 1])
    const n = (d.seed + d.round * 17 + j.site * 7) % pick.length
    return pick[n]
  }
  function create(d, id, books = [], date = today()) {
    if (!int(id, 0, 5)) throw Error('选址错误')
    const pair = [0, 1].map((i) => profile(d, i, books, date)[0])
    const j = {
      phase: 'layout',
      west: d.round > 0 && (d.round + id) % 2 === 0,
      site: id,
      a: pair[0].k,
      b: pair[1].k,
      depth: pair.map((p) => p.depth),
      reasons: pair.map((p) => p.reason),
      limit: 6 + pair[0].depth * 2,
      x: 1,
      y: 1,
      amount: 0,
      choice: 0,
      errors: [0, 0],
      help: [0, 0],
      notice: '',
      dealSeed: d.seed + d.round * 11 + id,
      started: date,
    }
    const { goal, pack } = chooseLayout(d, j)
    j.goal = goal
    j.pack = pack
    if (j.a === 'boxes') j.x = pack
    if (!solutions(j).length) throw Error('未找到可用布局')
    return j
  }
  // Package into equal lots. Add only the necessary donated units, disclosed
  // on the manifest, so both contracts always have integral feasible plans.
  function contracts(j) {
    const raw = yieldOf(j)
    const parts = j.divisor || (j.b === 'linear' ? 6 + 2 * j.depth[1] : 3 + j.depth[1] + (j.dealSeed % 2))
    const extra = (parts - (raw % parts)) % parts
    const total = raw + extra
    return (j.b === 'linear' ? [parts / 2, 2] : [parts - 1, 1]).map((publicLots, i) => {
      const sold = parts - publicLots
      const fixed = j.b === 'linear' ? publicLots * (total / parts) : 0
      const unit = total / parts
      const count = j.b === 'linear' ? (i ? sold / 2 : sold) : 0
      const target = j.b === 'linear' ? unit * (i ? 2 : 1) : publicLots * unit
      const keep = publicLots * unit
      const text =
        j.b === 'water'
          ? '留镇与外卖的数量比为 ' + publicLots + '∶' + sold + '。'
          : j.b === 'share'
            ? '给小镇留总数的 ' + publicLots + '/' + parts + '，其余出售。'
            : '给小镇留 ' + fixed + ' 份，剩下的平均装进 ' + count + ' 辆车出售。'
      const c = {
        name: i ? '商队优先' : '居民优先',
        total,
        extra,
        raw,
        parts,
        public: publicLots,
        sold,
        fixed,
        count,
        target,
        keep,
        text,
      }
      // Solve from the actual manifest by enumeration, independent of the
      // construction formula. Reject ambiguous conditions before play.
      const good = []
      for (let n = 0; n <= total; n++) if (matches(j, c, n)) good.push(n)
      if (good.length !== 1 || good[0] !== target || keep <= 0 || keep >= total) throw Error('货单校验失败')
      return c
    })
  }
  function matches(j, c, n) {
    if (!int(n, 0, c.total)) return false
    if (j.b === 'water') return n * c.sold === (c.total - n) * c.public
    if (j.b === 'share') return n * c.parts === c.public * c.total
    return c.fixed + c.count * n === c.total
  }
  function loadManifest(d, j) {
    const previous = d.skills[j.b]?.seen || []
    const min = j.b === 'linear' ? 6 + 2 * j.depth[1] : 3 + j.depth[1]
    const step = j.b === 'linear' ? 2 : 1
    const order = [0, 1, 2].map((k) => min + step * ((k + j.dealSeed) % 3))
    j.divisor =
      order.find((divisor) =>
        [0, 1].every((choice) => !previous.includes(fingerprint({ ...j, divisor, choice }, 1))),
      ) || order[0]
  }
  function account(d, j, i, date) {
    const k = i ? j.b : j.a
    const fp = fingerprint(j, i)
    const t = d.skills[k] || (d.skills[k] = { level: 0, due: 0, last: 0, attempts: 0, failed: 0, seen: [] })
    const repeat = t.seen.includes(fp)
    const clean = !j.errors[i] && !j.help[i]
    const eligible = clean && !repeat && date >= t.due && t.last !== date
    t.attempts++
    if (!clean) {
      t.level = 0
      t.failed++
      t.due = date + 1
    } else if (eligible) {
      t.due = date + (gaps[t.level] || 30)
      t.level = Math.min(5, t.level + 1)
      t.last = date
    }
    t.round = d.round
    t.seen = [...t.seen.filter((x) => x !== fp), fp].slice(-5)
    return clean ? (repeat ? '相同条件加练' : eligible ? '独立完成' : '提前加练') : '修正或提示后完成'
  }
  function task(j) {
    const unit = units[j.site]
    if (j.a === 'tiles') return '有 ' + j.goal + ' 格用来摆放' + unit + '。规划一块长方形场地，刚好摆满。'
    if (j.a === 'fence')
      return '有 ' + j.goal + ' 米围栏。每格边长 1 米，用完围栏围成一个长方形，四边都要围。'
    return '摆放' + unit + '共需 ' + j.goal + ' 格，每行正好 ' + j.pack + ' 格。排到刚好用完。'
  }
  function explain(j, i) {
    if (!i)
      return j.a === 'fence'
        ? '围一圈有两条长和两条宽，先把围栏分成相等的两半。'
        : j.a === 'boxes'
          ? '每行的数量固定，用总数除以每行的数量。'
          : '想想哪些两个数相乘能得到位置总数。'
    return j.b === 'linear'
      ? '先留出小镇的份额，再把余下的平均装车。'
      : j.b === 'water'
        ? '把比的前后两项加起来，算出总份数，再求一份。'
        : '先用总量除以分母，再乘分子。'
  }
  function hint(j, i) {
    const text = explain(j, i)
    if (j.help[i] < 2) return text
    if (!i) {
      const [x, y] = solutions(j)[0]
      return text + ' 试试宽 ' + x + ' 格、深 ' + y + ' 格。'
    }
    return text + ' 试着调到 ' + contracts(j)[j.choice].target + ' 份。'
  }
  function layoutResult(j) {
    const v = j.a === 'fence' ? (j.x + j.y) * 2 : j.x * j.y
    const n = v - j.goal
    if (j.a === 'boxes' && j.x !== j.pack) return '每行需要 ' + j.pack + ' 个，先调整宽度。'
    return (
      (j.a === 'fence' ? '沿四边走了一圈，围栏' : '按当前布局，位置') +
      (n > 0 ? '多了 ' : '少了 ') +
      Math.abs(n) +
      (j.a === 'fence' ? ' 米。' : ' 个。') +
      '再调整尺寸。'
    )
  }
  function proof(j) {
    const c = contracts(j)[j.choice]
    return [
      j.a === 'fence'
        ? '围栏 (' + j.x + ' + ' + j.y + ') × 2 = ' + j.goal + ' 米'
        : j.a === 'boxes'
          ? j.goal + ' ÷ ' + j.x + ' = ' + j.y + ' 行'
          : j.x + ' × ' + j.y + ' = ' + j.goal + ' 格',
      j.b === 'linear'
        ? '每车 (' + c.total + ' − ' + c.fixed + ') ÷ ' + c.count + ' = ' + c.target + ' 份'
        : '留镇 ' + c.total + ' ÷ ' + c.parts + ' × ' + c.public + ' = ' + c.keep + ' 份',
    ]
  }
  function describe(d) {
    const j = d.job
    if (!j) return null
    const c = contracts(j)[j.choice],
      li = j.b === 'linear'
    const reserve = li ? c.fixed : j.amount,
      ship = li ? j.amount * c.count : c.total - reserve
    const bonus = d.built[3] * 8
    const a = j.phase === 'layout' ? 0 : 1
    return {
      front: frontage(j),
      side: side(j) ? '左侧一列' : '下方一行',
      title: sites[j.site][0],
      good: goods[resource(j.site)],
      stage: a,
      task: task(j),
      quantity: yieldOf(j),
      contract: c,
      li,
      ship,
      reserve,
      bonus,
      price: ship + bonus,
      hint: j.help[a] ? hint(j, a) : '',
      proof: proof(j),
      role: roles[a],
      skill: names[a ? j.b : j.a],
      reason: j.reasons[a],
      size: ['起步', '进阶', '挑战'][j.depth[a]],
    }
  }
  function step(d, op, n, books = [], date = today()) {
    const j = d.job
    if (op === 'visit' && !j && int(n, 0, 5)) {
      d.job = create(d, n, books, date)
      return true
    }
    if (op === 'goal' && !j && int(n, 0, 3) && !d.built[n]) {
      d.goal = d.goal === n ? -1 : n
      return true
    }
    if (op === 'fair' && !j) {
      const f = fair(d)
      if (!f.can) return false
      d.stock = d.stock.map((x, k) => x - f.prices[k])
      d.fairs++
      return true
    }
    if (op === 'build' && !j && int(n, 0, 3)) {
      const p = cost(d, n)
      if (!p.can) return false
      d.stock = d.stock.map((x, i) => x - p.prices[i])
      d.built[n] = 1
      if (d.goal === n) d.goal = -1
      return true
    }
    if (!j) return false
    if (j.phase === 'report') {
      if (op !== 'home') return false
      d.job = null
      return true
    }
    if (j.phase === 'handoff') {
      if (op === 'revise' && j.a !== 'boxes') {
        j.previous = yieldOf(j)
        j.phase = 'layout'
        j.divisor = 0
        return true
      }
      if (op !== 'take') return false
      j.first = account(d, j, 0, j.laid)
      j.phase = 'split'
      j.notice = ''
      return true
    }
    const i = j.phase === 'layout' ? 0 : 1
    if (!i && op === 'change' && !j.errors[0] && !j.help[0] && !j.previous) {
      d.job = null
      return true
    }
    if (op === 'hint') {
      j.help[i] = Math.min(2, j.help[i] + 1)
      return true
    }

    if (!i && op === 'cell' && int(n, 0, j.limit * j.limit - 1)) {
      j.x = (n % j.limit) + 1
      j.y = Math.floor(n / j.limit) + 1
      j.notice = ''
      return true
    }
    if (!i && ['x', 'y'].includes(op) && int(n, 1, j.limit)) {
      j[op] = n
      j.notice = ''
      return true
    }
    if (i && op === 'contract' && int(n, 0, 1)) {
      j.choice = n
      j.amount = 0
      j.notice = ''
      return true
    }
    if (i && op === 'amount' && int(n, 0, contracts(j)[j.choice].total)) {
      j.amount = n
      j.notice = ''
      return true
    }
    if (!i && op === 'deliver') {
      if (!valid(j)) {
        j.errors[0]++
        j.notice = layoutResult(j)
        return true
      }
      j.laid = date
      loadManifest(d, j)
      j.notice = ''
      j.phase = 'handoff'
      return true
    }
    if (i && op === 'ship') {
      const m = describe(d),
        c = m.contract
      if (!matches(j, c, j.amount)) {
        j.errors[1]++
        j.notice = m.li
          ? '留镇和装车合计 ' + (m.reserve + m.ship) + ' 份，清单共 ' + c.total + ' 份。'
          : j.amount < c.keep
            ? '留镇比例偏低，试着从商队调回一些。'
            : '留镇比例偏高，试着多运一些出去。'
        return true
      }
      const second = account(d, j, 1, date)
      const gain = d.built.map((b, k) =>
        k === 3 ? m.price : 2 * b + (k === resource(j.site) ? m.reserve : 0),
      )
      d.stock = d.stock.map((v, k) => v + gain[k])
      d.levels[j.site]++
      d.round++
      j.phase = 'report'
      j.notice = ''
      d.log.unshift({
        round: d.round,
        site: j.site,
        date,
        gain,
        steps: m.proof,
        results: [j.first, second],
        contract: c.name,
      })
      d.log = d.log.slice(0, 30)
      return true
    }
    return false
  }
  return {
    frontage,
    fair,
    key,
    goods,
    sites,
    roles,
    names,
    districts,
    blank,
    read,
    today,
    profile,
    cost,
    recommend,
    create,
    valid,
    solutions,
    contracts,
    matches,
    describe,
    step,
  }
})()
if (typeof module !== 'undefined') module.exports = Town
