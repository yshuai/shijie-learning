// One shared economy, two independent learning histories. No network or wall-clock penalties.
const Town = (() => {
  const missions = typeof TownMissions !== 'undefined' ? TownMissions : require('./missions')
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
      typeof d.skills !== 'object' ||
      Array.isArray(d.skills) ||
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
        typeof r.contract !== 'string' ||
        !int(r.site, 0, 5) ||
        !int(r.round) ||
        !int(r.date) ||
        !vector(r.gain, 4) ||
        ![r.steps, r.results].every(
          (xs) => Array.isArray(xs) && xs.length === 2 && xs.every((x) => typeof x === 'string'),
        )
      )
        throw Error('流水异常')
    if (
      d.paths != null &&
      (!Array.isArray(d.paths) ||
        ![2, 4].includes(d.paths.length) ||
        !d.paths.every(
          (t) => t === null || (int(t.level, 0, 5) && int(t.due) && int(t.last) && int(t.shape, 0, 15)),
        ))
    )
      throw Error('复习异常')
    if (d.utilities != null && (!d.office || !missions.validSites(d.utilities))) throw Error('公共工程异常')
    if (d.net != null && !validNet(d.net)) throw Error('线路存档异常')
    if (d.office != null && !missions.valid(d.office)) throw Error('工程信箱异常')
    if (d.outgoing != null && !token(d.outgoing)) throw Error('接力异常')
    if (d.job != null && typeof d.job !== 'object') throw Error('任务异常')
    if (d.job) {
      const j = d.job
      if (
        (j.phase === 'layout' && j.divisor != null && j.divisor !== 0) ||
        typeof j.notice !== 'string' ||
        j.x > j.limit ||
        j.y > j.limit ||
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
      if (j.works != null) {
        const w = j.works
        if (
          !vector(w.grid, 3, 2) ||
          !vector(w.redo, 2, 1) ||
          !Array.isArray(w.code) ||
          w.code.length > 6 ||
          !w.code.every((k) => int(k, 0, 6)) ||
          (['layout', 'handoff'].includes(j.phase) && w.code.length)
        )
          throw Error('工厂记录异常')
      }
      if (j.redo != null && !vector(j.redo, 2, 1)) throw Error('调整记录异常')
      if (j.training != null && !vector(j.training, 2, 5)) throw Error('路线难度异常')
      if (
        j.routes != null &&
        (!Array.isArray(j.routes) ||
          j.routes.length !== 2 ||
          !j.routes.every(
            (r, i) =>
              Array.isArray(r) &&
              r.length <= 12 &&
              r.every((k) => int(k, 0, 3)) &&
              r.length <= trail(j, i).max,
          ))
      )
        throw Error('路线异常')
      if (
        !int(j.started) ||
        !Array.isArray(j.reasons) ||
        !j.reasons.every((x) => typeof x === 'string') ||
        (['split', 'report'].includes(j.phase) && typeof j.first !== 'string')
      )
        throw Error('交接异常')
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
    if (
      d.land != null &&
      (!Array.isArray(d.land) ||
        ![81, 324].includes(d.land.length) ||
        !d.land.every((v) => vector(v, 3) && v[0] <= 9 && v[1] < 2))
    )
      throw Error('地块异常')
    if (
      d.columns != null &&
      (!Array.isArray(d.columns) ||
        d.columns.length !== 324 ||
        !d.columns.every(
          (c) =>
            c === null ||
            (Array.isArray(c) &&
              c.length === 5 &&
              typeof c[0] === 'string' &&
              /^[0-9]{0,6}$/.test(c[0]) &&
              int(c[1], 0, 6) &&
              int(c[2], 0, 2) &&
              int(c[3], 0, 2) &&
              int(c[4])),
        ))
    )
      throw Error('积木档案异常')
    return d
  }
  // Columns use one character per brick. 0–4 and 5–9 identify the two builders.
  const column = (d, k) => d.columns?.[k] || ['', 0, 2, 2, 0]
  function template(kind, i) {
    const x = i % 9,
      y = Math.floor(i / 9),
      a = Math.abs(x - 4),
      b = Math.abs(y - 4)
    if (kind === 0)
      return a <= 3 && b <= 2
        ? a === 3 && b === 2
          ? 6
          : a === 3 || b === 2
            ? a === 0 && y === 6
              ? 0
              : 3
            : 0
        : 0
    if (kind === 1) return Math.max(a, b) <= 2 ? (3 - Math.max(a, b)) * 2 : 0
    return y === 4 ? 6 - a : 0
  }
  function divide(values, split = 0) {
    const teams = Array(81).fill(2),
      work = [0, 0]
    const order = values
      .map((v, i) => i)
      .filter((i) => values[i])
      .sort((a, b) => values[b] - values[a] || (a % 9) - (b % 9) || a - b)
    if (order.length > 1)
      for (const i of order) {
        const k =
          split === 1
            ? i % 9 === 4
              ? 2
              : Number(i % 9 > 4)
            : split === 2
              ? Math.floor(i / 9) === 4
                ? 2
                : Number(i >= 45)
              : Number(work[0] > work[1])
        teams[i] = k
        if (k !== 2) work[k] += values[i]
      }
    return teams
  }
  function construct(d, q, seat) {
    const { cell: k, kind, value, was } = q
    if (d.outgoing || !int(k, 0, 323) || !int(seat, 0, 1)) return false
    const columns = d.columns || Array(324).fill(null)
    if (kind === 'scan') {
      if (
        k % 81 ||
        !vector(value, 81, 6) ||
        !value.some(Boolean) ||
        !int(q.split, 0, 2) ||
        columns.slice(k, k + 81).some((c) => c && (c[0] || c[1]))
      )
        return false
      const teams = divide(value, q.split)
      value.forEach((h, i) => {
        if (h) columns[k + i] = ['', h, 2, teams[i], column(d, k + i)[4] + 1]
      })
    } else if (kind === 'preset') {
      if (k % 81 || !int(value, 0, 2) || columns.slice(k, k + 81).some((c) => c && (c[0] || c[1])))
        return false
      for (let i = 0; i < 81; i++) {
        const height = template(value, i)
        if (height)
          columns[k + i] = ['', height, 2, i % 9 === 4 ? 2 : Number(i % 9 > 4), column(d, k + i)[4] + 1]
      }
    } else {
      let [stack, target, planner, team, v] = column(d, k)
      if (was !== v) return false
      if (kind === 'plan' && int(value, 0, 6) && int(q.team, 0, 2)) {
        if (planner !== 2 && planner !== seat) return false
        target = value
        planner = value ? seat : 2
        team = value ? q.team : 2
      } else if (kind === 'add' && int(value, 0, 4) && stack.length < 6) {
        stack += String(value + seat * 5)
      } else if (kind === 'remove' && stack && Math.floor(+stack.slice(-1) / 5) === seat) {
        stack = stack.slice(0, -1)
      } else return false
      columns[k] = [stack, target, planner, team, v + 1]
    }
    d.columns = columns
    return true
  }
  function geometry(d, area) {
    const cols = Array.from({ length: 81 }, (_, i) => column(d, area * 81 + i))
    const h = cols.map((c) => c[0].length)
    const layers = [0, 0, 0, 0, 0, 0],
      todo = [0, 0, 0],
      built = [0, 0],
      front = Array(9).fill(0)
    let volume = 0,
      base = 0,
      faces = 0,
      target = 0,
      extra = 0,
      asym = 0
    for (let i = 0; i < 81; i++) {
      const [s, goal, , team] = cols[i],
        n = h[i],
        x = i % 9
      target += goal
      todo[team] += Math.max(goal - n, 0)
      extra += Math.max(n - goal, 0)
      if (x < 4 && n !== h[i + 8 - 2 * x]) asym++
      front[x] = Math.max(front[x], n)
      if (!n) continue
      base++
      volume += n
      faces++
      for (const m of [x ? h[i - 1] : 0, x < 8 ? h[i + 1] : 0, h[i - 9] || 0, h[i + 9] || 0])
        faces += Math.max(0, n - m)
      for (let z = 0; z < n; z++) {
        layers[z]++
        built[Math.floor(+s[z] / 5)]++
      }
    }
    return {
      cols,
      h,
      layers,
      todo,
      built,
      front,
      volume,
      base,
      faces,
      target,
      extra,
      asym,
      complete: target > 0 && !extra && !todo.some(Boolean),
    }
  }
  // Count foreground heartbeats only. A real five-minute absence also ends a session.
  function pace(prev, now = Date.now()) {
    const day = today(now)
    const p = prev ? { ...prev } : { day, last: now, used: 0, run: 0, until: 0 }
    const gap = Math.max(0, now - p.last)
    if (day > p.day) {
      p.used = 0
      p.day = day
    }
    if (gap >= 300000 || (p.until && now >= p.until)) {
      p.run = 0
      p.until = 0
    } else if (!p.until && gap <= 12000 && p.used < 2400000) {
      p.used += gap
      p.run += gap
      if (p.run >= 900000) p.until = now + 300000
    }
    p.last = Math.max(now, p.last)
    return p
  }
  function limits(p, now = Date.now()) {
    const daily = p.used >= 2400000,
      wait = Math.max(0, Math.ceil((p.until - now) / 1000))
    const left = Math.max(0, Math.ceil(Math.min(900000 - p.run, 2400000 - p.used) / 60000))
    return {
      daily,
      wait,
      blocked: daily || wait > 0,
      left,
      remaining: Math.max(0, Math.ceil((2400000 - p.used) / 60000)),
    }
  }

  // Three independent layers. Each segment carries a state, author and revision.
  const origins = [21, 0, 42],
    homes = [6, 27, 48]
  function terminal(k, i) {
    return origins[k] === i || homes.includes(i) || (k === 1 && i === 42) || (k === 0 && i === 24)
  }
  function validLayout(g) {
    return (
      Array.isArray(g.cells) &&
      g.cells.length === 147 &&
      Array.isArray(g.wide) &&
      g.wide.length <= 18 &&
      new Set(g.wide).size === g.wide.length &&
      g.wide.every((n) => int(n, 0, 146) && g.cells[n] % 4 !== 0 && !terminal(Math.floor(n / 49), n % 49)) &&
      origins.every((_, k) => g.wide.filter((n) => Math.floor(n / 49) === k).length <= 6)
    )
  }
  function validNet(g) {
    return (
      (g.peak == null || typeof g.peak === 'boolean') &&
      (g.serial == null || int(g.serial)) &&
      (g.wide == null || validLayout(g)) &&
      (g.before == null || (validLayout(g.before) && g.before.cells.every((v) => int(v, 0, 3)))) &&
      int(g.events) &&
      int(g.fixes) &&
      int(g.actor, 0, 1) &&
      int(g.last, 0, 146) &&
      Array.isArray(g.cells) &&
      g.cells.length === 147 &&
      g.cells.every((v, n) => {
        const i = n % 49,
          k = Math.floor(n / 49)
        return int(v) && (terminal(k, i) ? v === 1 : k === 0 && i % 7 === 3 ? v === 0 : true)
      })
    )
  }
  function neighbors(i) {
    return [i - 7, i + 7, i % 7 ? i - 1 : -1, i % 7 < 6 ? i + 1 : -1].filter((x) => x >= 0 && x < 49)
  }
  function network(g) {
    const routes = origins.map((start, k) => {
      const paths = Array(49).fill(null),
        queue = [start]
      paths[start] = [start]
      for (const i of queue)
        for (const x of neighbors(i)) {
          const state = g.cells[49 * k + x] % 4
          if (!paths[x] && (state === 1 || state === 3)) {
            paths[x] = paths[i].concat(x)
            queue.push(x)
          }
        }
      return paths
    })
    const pump = !!routes[1][42]
    const served = routes.map((r, k) => homes.filter((i) => r[i] && (k !== 2 || pump)).length)
    return { routes, pump, served }
  }
  // Dispatch one household at a time over the least costly available route.
  // Loads are requests. Electricity is admitted only if the entire path fits.
  function flow(g, peak = !!g.peak) {
    const demand = peak ? 2 : 1
    const layers = []
    let pump = false
    for (let k = 0; k < 3; k++) {
      const start = origins[k],
        load = Array(49).fill(0),
        draw = load.slice(),
        routes = [],
        values = []
      const size = (i) => (g.wide?.includes(k * 49 + i) ? 2 : 1)
      const cap = (i) => 4 * size(i)
      const segment = (i) => !terminal(k, i)
      const cost = (i, q) => {
        if (!segment(i)) return 1
        if (k === 1) return 1 + (draw[i] + q > cap(i) ? 100 : 0)
        if (k === 0) return 1 + 2 * Math.max(0, load[i] + q - cap(i))
        return Math.ceil((2 + load[i] + q) / size(i))
      }
      const find = (target, q) => {
        const dist = Array(49).fill(Infinity),
          paths = [],
          seen = new Set()
        dist[start] = 0
        paths[start] = [start]
        while (true) {
          let i = -1
          for (let j = 0; j < 49; j++) if (!seen.has(j) && dist[j] < (i < 0 ? Infinity : dist[i])) i = j
          if (i < 0 || i === target) return paths[target]
          seen.add(i)
          for (const x of neighbors(i)) {
            if (!(g.cells[k * 49 + x] % 2)) continue
            const next = dist[i] + cost(x, q)
            if (next < dist[x]) {
              dist[x] = next
              paths[x] = paths[i].concat(x)
            }
          }
        }
      }
      for (const h of k === 1 ? [42, ...homes] : homes) {
        if (k === 2 && !pump) continue
        const q = h === 42 ? 1 : demand
        const path = find(h, q)
        if (!path) continue
        routes[h] = path
        const line = path.filter(segment)
        for (const i of line) load[i] += q
        if (k === 1) {
          const actual = Math.min(q, ...line.map((i) => cap(i) - draw[i]))
          for (const i of line) draw[i] += actual
          values[h] = actual
          if (h === 42) pump = actual === 1
        }
      }
      for (const h of homes) {
        const path = routes[h]
        if (!path || k === 1) continue
        const sum = path.slice(1).reduce((v, i) => v + cost(i, 0), 0)
        values[h] = k === 0 ? sum : Math.max(0, 100 - sum)
      }
      const good = (h) =>
        !!routes[h] &&
        (k === 0
          ? values[h] <= ([6, 27, 48].indexOf(h) === 1 ? 6 : 9) + 4
          : k === 1
            ? values[h] === demand
            : values[h] >= 40)
      layers.push({ routes, load, values, good, count: homes.filter(good).length })
    }
    return { layers, pump, demand, served: layers.map((l) => l.count) }
  }
  function capture(g) {
    return { cells: g.cells.map((v) => v % 4), wide: [...(g.wide || [])] }
  }
  function storm(g, k) {
    if (k == null) return [0, 1, 2].some((i) => storm(g, (g.events + i) % 3))
    const paths = network(g).routes[k]
    const live = new Set((k === 1 ? [...homes, 42] : homes).flatMap((i) => paths[i] || []))
    const choices = [...live].filter((i) => !terminal(k, i) && g.cells[k * 49 + i] % 4 === 1)
    if (!choices.length) return false
    const n = k * 49 + choices[(g.events + Math.floor(choices.length / 2)) % choices.length]
    g.cells[n]++
    g.serial = (g.serial || 0) + 1
    g.events++
    return true
  }
  function wire(d, q, seat) {
    if (d.outgoing || !int(seat, 0, 1)) return false
    const g = d.net
    if (q.kind === 'start') {
      if (g || !int(q.n, 0, 1)) return false
      const cells = Array.from({ length: 147 }, (_, n) => {
        const i = n % 49,
          k = Math.floor(n / 49)
        return +(
          terminal(k, i) ||
          !!(q.n && (i % 7 === 6 || Math.floor(i / 7) === [3, 0, 6][k] || (k === 1 && i % 7 === 0)))
        )
      })
      d.net = { cells, events: 0, fixes: 0, actor: seat, last: 21 }
      return true
    }
    if (!g) return false
    if (q.kind === 'baseline' || q.kind === 'demand') {
      if (q.was !== (g.serial || 0) || !int(q.n, 0, 1)) return false
      if (q.kind === 'baseline' || !g.before) g.before = capture(g)
      if (q.kind === 'demand') g.peak = !!q.n
      g.serial = (g.serial || 0) + 1
      return true
    }
    if (q.kind === 'storm') return q.was === g.events && int(q.n, 0, 2) && storm(g, q.n)
    const n = q.n
    if (
      !int(n, 0, 146) ||
      q.was !== g.cells[n] ||
      terminal(Math.floor(n / 49), n % 49) ||
      (n < 49 && n % 7 === 3)
    )
      return false
    const s = q.was % 4
    let next
    if (q.kind === 'widen' && (s === 1 || s === 3)) {
      const wide = g.wide || []
      if (wide.includes(n)) g.wide = wide.filter((i) => i !== n)
      else {
        if (wide.filter((i) => Math.floor(i / 49) === Math.floor(n / 49)).length >= 6) return false
        g.wide = wide.concat(n)
      }
      next = s
    } else if (q.kind === 'draw' && !s) next = 1
    else if (q.kind === 'remove' && (s === 1 || s === 3)) next = 0
    else if (q.kind === 'repair' && s === 2) {
      next = 1
      g.fixes++
    } else if (
      q.kind === 'shield' &&
      s === 1 &&
      g.cells.slice(n - (n % 49), n - (n % 49) + 49).filter((v) => v % 4 === 3).length < 3
    )
      next = 3
    else return false
    if (!next && g.wide) g.wide = g.wide.filter((i) => i !== n)
    g.serial = (g.serial || 0) + 1
    g.cells[n] = q.was - s + 4 + next
    g.actor = seat
    g.last = n
    return true
  }
  function paint(d, cell, tile, seat, was) {
    if (d.outgoing || !int(cell, 0, 323) || !int(tile, 0, 9) || !int(seat, 0, 1)) return false
    const land =
      d.land?.length === 324 ? d.land : Array.from({ length: 324 }, (_, i) => d.land?.[i] || [0, 0, 0])
    const [old, owner, version] = land[cell]
    if (version !== was || old === tile || (old && owner !== seat)) return false
    land[cell] = [tile, seat, version + 1]
    d.land = land
    return true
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
      training: [0, 1].map((i) => d.paths?.[i]?.level || 0),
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
    const bonus = d.built[3] * 8 + (j.routes && trail(j, 1).ok ? 4 : 0)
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
  // A turn is a single-use baton. No personal course archive travels with it.
  const nonce = () =>
    Array.from({ length: 4 }, () =>
      Math.floor(Math.random() * 0x100000000)
        .toString(16)
        .padStart(8, '0'),
    ).join('')
  const token = (x) => typeof x === 'string' && /^[a-f0-9]{32}$/.test(x)
  function stamp(s) {
    let h = 2166136261
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
    return (h >>> 0).toString(36)
  }
  function send(d) {
    if (!d.outgoing) d.outgoing = nonce()
    const { outgoing, ...body } = d
    const text = JSON.stringify({
      ...body,
      log: d.log.slice(0, 5),
      link: { id: d.link?.id || outgoing, prev: d.link?.turn || null, turn: outgoing },
    })
    return '溪湾2-' + stamp(text) + '-' + text
  }
  function receive(d, code) {
    if (typeof code !== 'string' || code.length > 48000) throw Error('接力码太长')
    const match = /^溪湾2-([a-z0-9]+)-(.*)$/.exec(code.trim())
    if (!match || stamp(match[2]) !== match[1]) throw Error('接力码不完整，请复制整段')
    const next = read(match[2]),
      l = next.link
    if (
      !l ||
      next.outgoing ||
      !token(l.id) ||
      !token(l.turn) ||
      !(l.prev === null || token(l.prev)) ||
      l.turn === l.prev
    )
      throw Error('接力格式错误')
    if (d.outgoing) {
      if (
        l.id !== (d.link?.id || d.outgoing) ||
        l.prev !== d.outgoing ||
        next.round < d.round ||
        next.seed !== d.seed
      )
        throw Error('需要伙伴从本次交接发回的新码')
    } else if (
      d.link ||
      d.net ||
      d.office ||
      d.columns ||
      d.land ||
      d.job ||
      d.round ||
      d.goal !== -1 ||
      d.stock.some(Boolean) ||
      d.built.some(Boolean) ||
      l.prev !== null ||
      l.id !== l.turn
    )
      throw Error('只能在空镇首次接收，或等待上一棒回传。已保留本机进度')
    if (d.outgoing) {
      const older = next.log.length ? next.log[next.log.length - 1].round : 0
      next.log = next.log.concat(d.log.filter((r) => r.round < older)).slice(0, 30)
    }
    return next
  }
  // Gravity-fed water and a programmable courier share a rotated landscape.
  function trail(j, stage = j.phase === 'layout' ? 0 : 1) {
    const truck = stage === 1
    const advanced = (j.training?.[stage] || 0) > 0
    const size = advanced ? 5 : 4,
      end = size - 1
    const flip = (j.dealSeed + stage) % 2,
      reverse = Math.floor(j.dealSeed / 2) % 2
    const at = (x, y) => (reverse ? end - y : y) * size + (flip ? end - x : x)
    const start = at(0, 0),
      dest = at(end, end),
      a = at(1, 2),
      b = at(2, 1)
    const first = (Math.floor(j.dealSeed / 4) + stage) % 2 === 0
    const via = first ? a : b
    const height = (p) =>
      2 * size -
      Math.abs((p % size) - (start % size)) -
      Math.abs(Math.floor(p / size) - Math.floor(start / size))
    const path = j.routes?.[stage] || []
    let pos = start,
      visited = false,
      error = '',
      hit = new Set([pos]),
      steps = ''
    for (const k of path) {
      const n = pos + [-size, 1, size, -1][k]
      steps += '↑→↓←'[k]
      if (n < 0 || n >= size * size || Math.abs((n % size) - (pos % size)) > 1) {
        error = '走出了地图'
        break
      }
      if (!truck && height(n) >= height(pos)) {
        error = '水不能自己上坡，从 ' + height(pos) + ' 米到 ' + height(n) + ' 米需要水泵'
        break
      }
      if (n === (via === a ? b : a)) {
        error = '经过了停用的站点'
        break
      }
      pos = n
      hit.add(n)
      if (pos === via) visited = true
    }
    const ok = !error && pos === dest && visited
    const west = via % size < (via === a ? b : a) % size
    const north = via < (via === a ? b : a)
    const clue = truck
      ? !advanced
        ? 'Stop at the ' + (west ? 'west' : 'east') + ' depot first.'
        : 'Skip the ' + (north ? 'south' : 'north') + ' depot. Visit the other before delivery.'
      : north
        ? '南边的闸门在检修，只能经过另一座闸。'
        : '北边的闸门在检修，只能经过另一座闸。'
    const max = end * 2 + (truck ? 2 : 0)
    return {
      size,
      steps,
      ok,
      max,
      shape: (j.dealSeed % 8) + (advanced ? 8 : 0),
      title: truck ? '编程快递 · 英语与地理' : '引水工程 · 科学与读图',
      note: truck
        ? '从车到港，按照英文货单途经指定仓库。每步耗一格电，接通后本单额外结算 4 镇币。'
        : '从泉到田，途经可用水闸。每步都要流向更低处，数字是海拔米数。灌溉成功，收货时果园增收 3 份鲜果。',
      clue,
      legend: truck
        ? 'west 西 · east 东 · north 北 · south 南 · skip 跳过'
        : '上北下南，左西右东。两座闸门只需经过开放的一座。',
      status: error
        ? '第 ' + steps.length + ' 步' + error
        : ok
          ? '已接通，随本单结算'
          : pos === dest
            ? '到达终点，但没有经过指定站点'
            : path.length === max
              ? '已达步数上限，请撤回调整'
              : visited
                ? '已通过指定站点，继续前往终点'
                : '先找出正确的中转站',
      cells: Array.from({ length: size * size }, (_, i) => ({
        mark:
          i === start
            ? truck
              ? '车'
              : '泉'
            : i === dest
              ? truck
                ? '港'
                : '田'
              : i === a || i === b
                ? truck
                  ? '仓'
                  : '闸'
                : '',
        z: truck ? '' : height(i),
        color: i === pos ? 'here' : hit.has(i) ? 'past' : '',
      })),
    }
  }
  function routeStep(j, n) {
    if (!j || !['layout', 'split'].includes(j.phase) || !int(n, 0, 5)) return false
    const i = j.phase === 'layout' ? 0 : 1
    if (!j.routes) j.routes = [[], []]
    const path = j.routes[i]
    if (!j.redo) j.redo = [0, 0]
    if (n >= 4 && path.length) j.redo[i] = 1
    if (n === 5) path.length = 0
    else if (n === 4) path.pop()
    else if (path.length < trail(j).max) path.push(n)
    else return false
    return true
  }
  // One source per shift. Town services have priority over the factory.
  const commands = ['捡枝', '切段', '压板', '筛砂', '拌料', '制砖', '重复上批', '撤回', '清空']
  function works(j) {
    const w = j.works || { grid: [0, 0, 0], code: [], redo: [0, 0] }
    const seed = j.dealSeed
    let energy = 0
    const shifts = ['早班', '午班', '晚班'].map((name, i) => {
      const need = 1 + ((seed + i) % 3)
      const sunny = i !== 2 && !!(seed & (1 << i))
      const sun = i === 2 ? 0 : need + (sunny ? 2 : -1)
      const wind = need + (sunny ? 0 : 2)
      const value = w.grid[i]
      const output = [0, sun, wind][value]
      const net = output - need
      energy += Math.max(0, net)
      return {
        name,
        need,
        sun,
        wind,
        value,
        net,
        note: !value ? '待接线' : net < 0 ? '缺 ' + -net + ' 格' : net ? '存 ' + net + ' 格' : '刚好够',
      }
    })
    const ready = w.grid.every(Boolean) && shifts.every((s) => s.net >= 0)
    if (!ready) energy = 0
    const swap = !!(seed & 4)
    const recipes = [
      [0, 1, 2],
      [3, 4, 5],
    ]
    if (swap) recipes[1] = [4, 3, 5]
    // Use a distinct production process for the alternate order.
    const labels = commands.slice()
    if (swap) {
      labels[4] = '收石'
      labels[3] = '碎石'
      labels[5] = '压砖'
    }
    const gain = [0, 0]
    let left = energy,
      buffer = [],
      last = null,
      error = ''
    for (const [i, k] of w.code.entries()) {
      const fail = (reason) => {
        error = '第 ' + (i + 1) + ' 步停机 · ' + reason
      }
      if (k === 6) {
        if (buffer.length || last === null) {
          fail('先完成一整批，再重复')
          break
        }
        if (left < 3) {
          fail('再做一批需要 3 格电')
          break
        }
        left -= 3
        gain[last] += 2
        continue
      }
      if (!left) {
        fail('蓄电已用完')
        break
      }
      const type = k < 3 ? 0 : 1
      if ((buffer.length && type !== last) || recipes[type][buffer.length] !== k) {
        fail('工序不匹配，撤回检查上一步')
        break
      }
      left--
      buffer.push(k)
      last = type
      if (buffer.length === 3) {
        gain[type] += 2
        buffer = []
      }
    }
    const status =
      error ||
      (!ready
        ? '三班都要供上电才能开厂'
        : buffer.length
          ? '半成品还差 ' + (3 - buffer.length) + ' 步'
          : left >= 3
            ? '还可以开工一批'
            : '本单生产结束')
    const summary = '木料 +' + gain[0] + ' · 石材 +' + gain[1]
    return {
      shifts,
      ready,
      energy,
      left,
      labels,
      recipes: recipes.map((row) => row.map((k) => labels[k]).join(' → ')),
      gain,
      status,
      summary,
      code: w.code.map((k) => labels[k]).join(' → '),
      ok: !error && !buffer.length && gain[0] + gain[1] > 0 && left < 3,
      shape: [(seed % 3) * 4 + (seed % 4), (swap ? 1 : 0) + energy * 2],
    }
  }
  function operate(j, n) {
    if (!j || !['layout', 'split'].includes(j.phase) || !int(n, 0, j.phase === 'layout' ? 5 : 8)) return false
    const w = j.works || (j.works = { grid: [0, 0, 0], code: [], redo: [0, 0] })
    if (j.phase === 'layout') {
      const i = Math.floor(n / 2),
        v = (n % 2) + 1
      if (w.grid[i] && w.grid[i] !== v) w.redo[0] = 1
      w.grid[i] = v
    } else {
      if (!works(j).energy) return false
      if (n >= 7) {
        if (w.code.length) w.redo[1] = 1
        if (n === 7) w.code.pop()
        else w.code = []
      } else if (w.code.length < 6) w.code.push(n)
      else return false
    }
    return true
  }
  function reviewWorks(d, j, i, date) {
    const w = j.works
    if (!w || (!i && !w.grid.some(Boolean)) || (i && !w.code.length && !w.redo[1])) return
    const r = works(j)
    recordProject(d, i + 2, date, r.shape[i], (i ? r.ok : r.energy === 6) && !w.redo[i])
  }

  function reviewPath(d, j, i, date) {
    if (!j.routes?.[i].length && !j.redo?.[i]) return
    const r = trail(j, i)
    recordProject(d, i, date, r.shape, r.ok && !j.redo?.[i])
  }
  function recordProject(d, i, date, shape, clean) {
    if (!d.paths) d.paths = [null, null]
    if (i >= 2 && d.paths.length === 2) d.paths.push(null, null)
    const t = d.paths[i] || { level: 0, due: 0, last: 0, shape: shape }
    if (!clean) {
      d.paths[i] = { ...t, level: 0, due: date + 1, shape: shape }
    } else if (date >= t.due && date !== t.last && (!d.paths[i] || t.shape !== shape)) {
      d.paths[i] = {
        level: Math.min(5, t.level + 1),
        last: date,
        due: date + (gaps[t.level] || 30),
        shape: shape,
      }
    }
  }
  function pathStatus(d, i, date = today()) {
    const t = d.paths?.[i]
    return !t ? '初次探索' : t.due <= date ? '今天回访' : t.due - date + ' 天后回访'
  }
  function step(d, op, n, books = [], date = today()) {
    const j = d.job
    if (d.outgoing) return false
    if (op === 'work') return operate(j, n)
    if (op === 'route') return routeStep(j, n)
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
      reviewWorks(d, j, 0, j.laid)
      reviewPath(d, j, 0, j.laid)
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
      reviewWorks(d, j, 1, date)
      reviewPath(d, j, 1, date)
      const second = account(d, j, 1, date)
      const gain = d.built.map((b, k) =>
        k === 3 ? m.price : 2 * b + (k === resource(j.site) ? m.reserve : 0),
      )
      if (j.routes && trail(j, 0).ok) gain[0] += 3
      const production = works(j)
      gain[1] += production.gain[0]
      gain[2] += production.gain[1]
      if (d.utilities || d.net) {
        const notes = []
        const served = d.net ? flow(d.net).served : [3, 3, 3]
        for (const k of [0, 1]) {
          const p = d.utilities?.plots[k]
          if (!p && !d.net) continue
          const cap = p ? missions.utility(p.goal, k, p.mat).cap : 1
          const count = served[k ? 2 : 0]
          const used = Math.min(cap, k ? j.x * j.y : m.ship, Math.ceil((cap * count) / 3))
          if (p) p.total += used
          const bonus = Math.ceil(used / 3)
          gain[k ? 0 : 3] += bonus
          notes.push(
            (p ? '' : '临时') +
              (k ? '水塔浇灌 ' + used + ' 格，鲜果 +' + bonus : '货车过桥 ' + used + ' 份，镇币 +' + bonus),
          )
        }
        if (d.net) {
          if (d.net.peak) {
            const extra = served.reduce((a, b) => a + b, 0)
            gain[3] += extra
            notes.push('高峰达标 ' + extra + '/9，镇币 +' + extra)
          }
          gain[3] += served[1]
          notes.push('供电 ' + served[1] + ' 户，镇币 +' + served[1])
          if ((d.round + 1) % 3 === 0 && storm(d.net)) notes.push('灾情！请到管网台检查线路')
        }
        j.service = notes.join(' · ')
      }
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
        steps: m.proof.map(
          (v, i) =>
            v +
            (j.works ? (i ? ' · ' + production.summary : ' · 储电 ' + production.energy + ' 格') : '') +
            (j.routes && trail(j, i).ok ? (i ? ' · 快递 +4 镇币' : ' · 灌溉 +3 鲜果') : ''),
        ),
        results: [j.first, second],
        contract: c.name,
      })
      d.log = d.log.slice(0, 30)
      return true
    }
    return false
  }
  return {
    missions,
    pace,
    limits,
    divide,
    construct,
    column,
    geometry,
    flow,
    network,
    wire,
    terminal,
    neighbors,
    homes,
    origins,
    paint,
    send,
    receive,
    trail,
    works,
    pathStatus,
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
