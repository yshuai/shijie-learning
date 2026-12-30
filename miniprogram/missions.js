// A separate workbench for each builder and their spaced practice.
// The host and offline clients run the same rules. A plan is 81 row-major heights.
const TownMissions = (() => {
  const empty = '0'.repeat(81)
  const skills = ['坐标定位', '方向与旋转', '逐层计数', '视图与遮挡', '体积分配']
  const modes = ['标高图', '转向图', '分层图', '三视图', '算料图']
  const names = ['溪边小屋', '风车塔', '观景台', '港口灯塔', '阶梯花园', '森林城堡']
  const tips = [
    '先在纸上圈出左上角。按字母找列，再按数字找行，先搭一个角当路标。',
    '先找 A1 和最高的柱子。看看字母和数字各往哪边增大，再在工地找相同的地址。',
    '从第一层往上数。每往上一层，只在图上仍有方块的格子加一块。',
    '从正面看，同一列只能看见最高处。换到右侧看每行，再从上方确认前后各有几座塔。',
    '每格高度相加才是总块数。先把已知的高度加起来，再用总数减去它们。',
  ]
  const patterns = [
    [
      [0, 0, 1],
      [1, 0, 1],
      [2, 0, 1],
      [0, 1, 2],
      [0, 2, 1],
    ],
    [
      [0, 0, 1],
      [1, 0, 2],
      [2, 0, 3],
      [2, 1, 1],
    ],
    [
      [0, 0, 1],
      [1, 0, 2],
      [2, 0, 3],
      [1, 1, 1],
      [2, 1, 2],
    ],
    [
      [0, 0, 1],
      [0, 1, 3],
      [1, 1, 2],
      [2, 1, 1],
      [2, 2, 2],
    ],
    [
      [0, 0, 2],
      [1, 0, 1],
      [2, 0, 3],
      [1, 1, 2],
    ],
  ]
  const range = (n) => Array.from({ length: n }, (_, i) => i)
  const cells = range(81)
  const row = (i) => Math.floor(i / 9)
  const col = (i) => i % 9
  const at = (x, y) => y * 9 + x
  const label = (i) => String.fromCharCode(65 + col(i)) + (row(i) + 1)
  const int = (n, max = 1e9) => Number.isSafeInteger(n) && n >= 0 && n <= max
  const grid = (s) => typeof s === 'string' && /^[0-6]{81}$/.test(s)
  const plan = (s) => grid(s) && s !== empty
  const list = (a, n, test) => Array.isArray(a) && a.length === n && a.every(test)
  const put = (s, i, h) => s.slice(0, i) + h + s.slice(i + 1)
  const points = (s) => cells.filter((i) => +s[i])
  function measures(s) {
    const front = range(9).fill(0),
      right = range(9).fill(0),
      layers = range(6).fill(0)
    let volume = 0
    for (const i of points(s)) {
      const h = +s[i]
      volume += h
      front[col(i)] = Math.max(front[col(i)], h)
      right[row(i)] = Math.max(right[row(i)], h)
      for (let z = 0; z < h; z++) layers[z]++
    }
    return { front, right, layers, volume, base: layers[0], height: Math.max(...front) }
  }
  // A silhouette alone usually admits several solutions. Hide a number only if
  // it is forced by unit height or is the sole possible witness for an axis peak.
  function projection(s) {
    const { front, right } = measures(s)
    const cap = cells.map((i) => +s[i] && Math.min(front[col(i)], right[row(i)]))
    return cells.map((i) => {
      if (!cap[i]) return ''
      const sole = (axis, peaks) =>
        cap[i] === peaks[axis(i)] && !cells.some((j) => j !== i && axis(j) === axis(i) && cap[j] === cap[i])
      return cap[i] === 1 || sole(col, front) || sole(row, right) ? '●' : s[i]
    })
  }
  // Map the printed cell to its north-up worksite address.
  const rotations = [
    (x, y) => at(8 - x, y),
    (x, y) => at(x, 8 - y),
    (x, y) => at(8 - y, x),
    (x, y) => at(y, 8 - x),
    (x, y) => at(8 - x, 8 - y),
    (x, y) => at(y, x),
    (x, y) => at(8 - y, 8 - x),
  ]
  const directions = [
    '左右镜像',
    '前后镜像',
    '顺时针转了 90°',
    '逆时针转了 90°',
    '转了半圈',
    '行列互换',
    '沿另一条对角线翻转',
  ]
  function drawing(s, mode, layer = 1, turn = 2) {
    const m = measures(s),
      taken = points(s),
      missing = taken[Math.floor(taken.length / 2)]
    const inverse = rotations[turn === 2 ? 3 : turn === 3 ? 2 : turn]
    const map = cells.map((i) => (mode === 1 ? inverse(col(i), row(i)) : i))
    const across = col(map[0]) !== col(map[1])
    const xLabels = range(9).map((i) => label(map[i])[across ? 0 : 1])
    const yLabels = range(9).map((i) => label(map[i * 9])[across ? 1 : 0])
    const north = mode === 1 ? ['↑', '↓', '→', '←', '↓', '←', '→'][turn] : '↑'
    const ink =
      mode === 3
        ? projection(s)
        : map.map((i) =>
            mode === 2 ? (+s[i] >= layer ? '■' : '') : mode === 4 && i === missing ? '?' : +s[i] ? s[i] : '',
          )
    return { ...m, map, ink, xLabels, yLabels, north }
  }
  const sample = put(put(put(empty, 30, 2), 31, 1), 39, 3)
  function legend(view, mode, turn = 2) {
    return [
      '数字是每格的总层数。空格不搭。',
      '图纸' + directions[turn] + '。按边上的字母和数字找位置。',
      '每个 ■ 代表这一层的一块。切换查看各层。',
      view.ink.includes('●')
        ? '● 要搭，数字是已知高度。根据两幅轮廓推算 ● 的层数。'
        : '只看轮廓会有多种解，已补全高度。',
      '总共 ' + view.volume + ' 块。用剩余的材料算出 ? 处有几层。',
    ][mode]
  }
  function diagnose(goal, work) {
    const want = measures(goal),
      have = measures(work)
    const diff = cells.filter((i) => goal[i] !== work[i]).map((i) => ({ i, delta: +goal[i] - work[i] }))
    const need = diff.reduce((n, a) => n + Math.max(0, a.delta), 0)
    const extra = diff.reduce((n, a) => n + Math.max(0, -a.delta), 0)
    const result = { want, have, diff, need, extra }
    const note = (skill, title, why) => ({ ...result, skill, title, why, tip: tips[skill] })
    if (!diff.length) return { ...result, skill: null, title: '每一格都吻合' }
    const g = points(goal),
      w = points(work)
    if (want.volume === have.volume && g.length === w.length && g.length) {
      const dx = col(w[0]) - col(g[0]),
        dy = row(w[0]) - row(g[0])
      if (
        (dx || dy) &&
        g.every((i, k) => col(i) + dx === col(w[k]) && row(i) + dy === row(w[k]) && goal[i] === work[w[k]])
      )
        return note(
          0,
          '位置偏了',
          '形状和高度相同，整座建筑' +
            (dx ? '向' + (dx > 0 ? '右' : '左') + '偏了 ' + Math.abs(dx) + ' 格' : '') +
            (dx && dy ? '，' : '') +
            (dy ? '向' + (dy > 0 ? '下' : '上') + '偏了 ' + Math.abs(dy) + ' 格' : '') +
            '。图上的 ' +
            label(g[0]) +
            ' 搭在了 ' +
            label(w[0]) +
            '。',
        )
      const k = rotations.findIndex((f) => g.every((i) => goal[i] === work[f(col(i), row(i))]))
      if (k >= 0) {
        const title = directions[k]
        const i = g.find((i) => goal[i] !== work[i])
        return {
          turn: k,
          ...note(
            1,
            title,
            '把北朝上的原图按这个方向变换后，所有高度都能对上。例如 ' +
              label(i) +
              ' 的 ' +
              goal[i] +
              ' 层出现在 ' +
              label(rotations[k](col(i), row(i))) +
              '。',
          ),
          tip:
            k === 0 || k === 1
              ? '用 E 列或第 5 行当镜子的中线。找出离中线同样远的一对格子，再看哪边更高。'
              : tips[1],
        }
      }
    }
    const sameFront = want.front.join('') === have.front.join('')
    const sameSide = want.right.join('') === have.right.join('')
    const occluded = (i, side) =>
      points(goal).some(
        (j) =>
          (side ? row(j) === row(i) : col(j) === col(i)) && j > i && +goal[j] >= Math.max(+goal[i], +work[i]),
      )
    if (
      (sameFront && sameSide) ||
      (sameFront && diff.every((a) => occluded(a.i, false))) ||
      (sameSide && diff.every((a) => occluded(a.i, true)))
    ) {
      const i = diff[0].i
      return note(
        3,
        '轮廓对上了，里面呢？',
        (sameFront && sameSide ? '正面和右侧' : sameFront ? '正面' : '右侧') +
          '的轮廓相同，但 ' +
          label(i) +
          ' 应有 ' +
          goal[i] +
          ' 层，现在是 ' +
          work[i] +
          ' 层。单看轮廓可能会漏掉被挡住的部分。',
      )
    }
    const misplaced = diff.filter((a) => goal[a.i] === '0' || work[a.i] === '0')
    if (misplaced.length) {
      const i = misplaced[0].i
      return note(
        0,
        '再对一下占地',
        '有 ' +
          misplaced.length +
          ' 格的占地不同。' +
          label(i) +
          (goal[i] === '0' ? ' 应留空。' : ' 还没铺底层。') +
          '也可能只是还没有搭完。',
      )
    }
    if (want.volume === have.volume)
      return note(
        4,
        '总数相同，高度分配不同',
        '两边都是 ' +
          want.volume +
          ' 块，占地也一样。把多出的 ' +
          extra +
          ' 块移到缺块的格子，体积不变，形状就会改变。',
      )
    const z = want.layers.findIndex((n, i) => n !== have.layers[i])
    return note(
      2,
      '对照第 ' + (z + 1) + ' 层',
      '底层位置都对。第 ' +
        (z + 1) +
        ' 层需要 ' +
        want.layers[z] +
        ' 块，现在有 ' +
        have.layers[z] +
        ' 块。留意每根柱子从地面数起的高度。',
    )
  }
  // Seeded small variations, independent of device random state. All heights
  // have support; the goal itself remains the acceptance oracle.
  const alternate = [
    [
      [0, 0, 1],
      [0, 1, 1],
      [1, 1, 2],
      [2, 1, 1],
      [2, 2, 1],
    ],
    [
      [0, 1, 1],
      [1, 1, 3],
      [1, 0, 2],
      [2, 2, 1],
    ],
    [
      [1, 0, 2],
      [0, 1, 2],
      [1, 1, 3],
      [2, 1, 2],
      [1, 2, 1],
    ],
    [
      [0, 0, 2],
      [0, 2, 3],
      [1, 0, 1],
      [1, 2, 1],
      [2, 1, 2],
    ],
    [
      [0, 1, 1],
      [1, 0, 2],
      [2, 1, 3],
      [2, 2, 2],
    ],
  ]
  function variant(seed, seat, skill, tier, attempt = 0) {
    let x = (seed + 1 + 1009 * attempt + 8191 * skill + 32771 * seat) >>> 0
    const pick = (n) => {
      x = (Math.imul(1664525, x) + 1013904223) >>> 0
      return Math.floor((x / 4294967296) * n)
    }
    const shiftX = pick(6),
      shiftY = pick(6),
      flip = pick(2),
      rot = skill === 3 ? 0 : pick(4)
    const shape = (pick(2) ? patterns : alternate)[skill].map((p) => p.slice())
    const spare = [
      [3, 0],
      [3, 1],
      [3, 2],
    ]
    for (let j = 0; j < tier; j++) shape.push([...spare[j], 1 + pick(skill === 3 ? 2 : 2 + tier)])
    if (skill === 3) {
      shape[1][2] = 3 + pick(tier + 1)
      shape[3][2] = 1 + pick(2)
    } else {
      const j = pick(shape.length)
      shape[j][2] = 1 + pick(Math.min(6, 3 + tier))
      if (skill === 2) shape[2][2] = 3 + pick(tier + 1)
    }
    let s = empty
    for (let [a, b, h] of shape) {
      if (flip) a = 3 - a
      for (let r = 0; r < rot; r++) [a, b] = [3 - b, a]
      s = put(s, at(shiftX + a, shiftY + b), h)
    }
    return s
  }
  // Slots 0/1 receive peer plans for builders 0/1. Slots 2/3 hold their
  // separate drills. Keep revisions even for vacated slots to reject late taps.
  const fresh = () => ({
    rev: [0, 0, 0, 0],
    jobs: range(4).fill(null),
    logs: range(4).map(() => []),
    tracks: [range(5).fill(null), range(5).fill(null)],
  })
  function validJob(j, rev, done) {
    return (
      j &&
      int(j.id, rev) &&
      j.id > 0 &&
      int(j.mode, 4) &&
      int(j.name, names.length - 1) &&
      int(j.tier, 3) &&
      int(j.turn, 6) &&
      plan(j.goal) &&
      grid(j.work) &&
      (done ? j.work === j.goal && int(j.day) : j.day == null && j.work !== j.goal) &&
      (j.photo == null || typeof j.photo === 'boolean') &&
      typeof j.taken === 'boolean' &&
      typeof j.help === 'boolean' &&
      int(j.tries) &&
      (j.tries
        ? plan(j.first) && j.first !== j.goal && plan(j.last) && j.last !== j.goal
        : j.first === null && j.last === null) &&
      (j.taken || (!j.tries && !j.help && j.work === empty))
    )
  }
  function valid(o) {
    return (
      !!o &&
      list(o.rev, 4, (v) => int(v)) &&
      list(o.jobs, 4, (j, k) => j === null || validJob(j, o.rev[k], false)) &&
      list(
        o.logs,
        4,
        (a, k) => Array.isArray(a) && a.length <= 4 && a.every((j) => validJob(j, o.rev[k], true)),
      ) &&
      list(o.tracks, 2, (t) =>
        list(
          t,
          5,
          (p) =>
            p === null ||
            (p &&
              int(p.turn, 6) &&
              int(p.level, 5) &&
              int(p.due) &&
              int(p.errors) &&
              int(p.passes) &&
              int(p.last) &&
              int(p.count)),
        ),
      )
    )
  }
  function route(o, seat) {
    if (!o) return []
    return o.tracks[seat]
      .map((p, skill) => p && { ...p, skill })
      .filter(Boolean)
      .sort((a, b) => a.due - b.due || a.level - b.level || b.errors - a.errors || a.skill - b.skill)
  }
  const gaps = [1, 3, 7, 14, 30]
  function track(o, seat, skill, day) {
    const t = o.tracks[seat]
    if (!t[skill]) t[skill] = { level: 0, due: day + 1, errors: 0, passes: 0, last: 0, count: 0, turn: 2 }
    return t[skill]
  }
  function assign(o, seed, seat, slot, skill) {
    const t = o.tracks[seat][skill]
    // The older child can start one step up on a clean peer project. After
    // a miss, start small on both seats and grow with independent successes.
    const tier = Math.min(3, Math.floor((t.level + seat) / 2) + (seat && !t.errors ? 1 : 0))
    const avoid = [...o.logs[seat], ...o.logs[slot], o.jobs[seat]].filter(Boolean).map((j) => j.goal)
    const turn = skill === 1 && t.level >= 2 ? (t.turn + t.level) % 7 : t.turn
    // A shape invariant under the selected reflection cannot test that skill.
    for (let attempt = t.count; attempt < t.count + 128 && attempt < 1e9; attempt++) {
      const goal = variant(seed, seat, skill, tier, attempt)
      if (avoid.includes(goal)) continue
      if (skill === 1 && drawing(goal, skill, 1, turn).map.every((i, k) => goal[i] === goal[k])) continue
      t.count = attempt + 1
      return { goal, tier, mode: skill, name: skill, turn }
    }
    return null
  }
  function finish(o, slot, j, day) {
    const seat = slot % 2,
      clean = !j.help && !j.tries
    if (slot >= 2) {
      const t = track(o, seat, j.mode, day)
      if (clean) {
        t.passes++
        t.level = Math.min(5, t.level + 1)
      } else t.level = 0
      t.last = day
      t.due = day + (clean ? gaps[t.level - 1] : 1)
    } else if (!j.tries) {
      // Peer plans can be trivial. Only an independent, fresh drill advances spacing.
      const t = track(o, seat, j.mode, day)
      if (j.mode === 1 && !t.errors) t.turn = j.turn
      if (j.help) t.due = Math.min(day + Number(t.last === day), t.due)
    }
    o.logs[slot].unshift({ ...j, day })
    o.logs[slot].length = Math.min(o.logs[slot].length, 4)
    o.jobs[slot] = null
  }
  // Largest useful level rectangle. Score both orientations, never join detached pads.
  function utility(goal, site, mat) {
    let cap = 0,
      detail = site ? '至少两格相邻等高，塔高至少 2 层' : '横或竖连续至少 3 格，桥面等高'
    const cost = mat ? Math.ceil([...goal].reduce((a, v) => a + Number(v), 0) / 4) : 0
    for (let i = 0; i < 81; i++) {
      const h = +goal[i]
      if (h < 1 + site) continue
      let width = 9 - (i % 9)
      for (let row = i; row < 81 && width; row += 9) {
        let w = 0
        while (w < width && +goal[row + w] === h) w++
        width = w
        const depth = (row - i) / 9 + 1,
          span = Math.max(w, depth),
          lanes = Math.min(w, depth)
        if (!w || span < (site ? 2 : 3)) continue
        const score = site ? w * depth * h : lanes * (span - 1)
        const value = Math.ceil(score * [1, 1.5, 2][mat])
        if (value > cap) {
          cap = value
          detail =
            label(i) +
            ' 起 · ' +
            (site ? w * depth + ' 格平台 × ' + h + ' 层' : lanes + ' 车道 × ' + (span - 1) + ' 段')
        }
      }
    }
    return { cap, cost, detail }
  }
  function validSites(s) {
    return (
      int(s.rev) &&
      list(
        s.plots,
        2,
        (p, k) =>
          p === null ||
          (plan(p.goal) &&
            int(p.mat, 2) &&
            int(p.total) &&
            int(p.slot, 1) &&
            int(p.id) &&
            utility(p.goal, k, p.mat).cap > 0),
      )
    )
  }
  const materials = ['回收木', '木料', '石材']
  function act(d, q, seat, day) {
    if (!q) return false
    const { slot: k, kind, was } = q
    if (d.outgoing || !int(k, 3) || !int(seat, 1) || !int(day)) return false
    const o = d.office || fresh()
    if (was !== o.rev[k] || was >= 1e9) return false
    const builder = k % 2,
      j = o.jobs[k]
    if (kind === 'install') {
      const { site, mat } = q
      const s = d.utilities || { rev: 0, plots: [null, null] }
      if (k > 1 || d.job || !int(site, 1) || !int(mat, 2) || q.version !== s.rev) return false
      const log = o.logs[k].find((x) => x.id === q.id)
      if (!log || s.plots.some((p) => p && p.slot === k && p.id === q.id)) return false
      const { cap, cost } = utility(log.goal, site, mat)
      if (!cap || d.stock[mat] < cost) return false
      d.stock[mat] -= cost
      s.plots[site] = { goal: log.goal, slot: k, id: q.id, mat, total: 0 }
      s.rev++
      d.utilities = s
    } else if (kind === 'post' || kind === 'practice') {
      if (j || !int(q.mode, 4)) return false
      let spec
      if (kind === 'post') {
        if (k >= 2 || seat === builder || !plan(q.goal) || !int(q.name, names.length - 1)) return false
        if (!int(q.turn ?? 2, 6)) return false
        spec = { goal: q.goal, name: q.name, mode: q.mode, tier: 0, turn: q.turn ?? 2 }
      } else {
        const t = route(o, seat)[0]
        if (k < 2 || seat !== builder || !t || t.skill !== q.mode || t.due > day) return false
        spec = assign(o, d.seed, seat, k, t.skill)
        if (!spec) return false
      }
      o.jobs[k] = {
        ...spec,
        id: was + 1,
        taken: k >= 2,
        work: empty,
        first: null,
        last: null,
        help: false,
        photo: false,
        tries: 0,
      }
    } else {
      if (!j || q.id !== j.id) return false
      if (kind === 'recall') {
        if (k >= 2 || j.taken || seat === builder) return false
        o.jobs[k] = null
      } else {
        if (seat !== builder) return false
        if (kind === 'take' && !j.taken) j.taken = true
        else if (kind === 'return' && k < 2) o.jobs[k] = null
        else if (!j.taken) return false
        else if (kind === 'brick') {
          if (!int(q.cell, 80) || ![1, -1].includes(q.delta)) return false
          const n = +j.work[q.cell] + q.delta
          if (!int(n, 6)) return false
          j.work = put(j.work, q.cell, n)
          if (j.work === j.goal) finish(o, k, j, day)
        } else if (kind === 'help' && !j.help) j.help = true
        else if (kind === 'check' || kind === 'photo') {
          const work = kind === 'photo' ? q.value : j.work
          if (!plan(work) || work === j.last) return false
          if (kind === 'photo') {
            j.photo = true
            j.work = work
          }
          if (work === j.goal) finish(o, k, j, day)
          else {
            if (!j.tries) {
              j.first = j.work
              const { skill, turn } = diagnose(j.goal, j.first)
              const t = track(o, seat, skill, day)
              if (turn != null) t.turn = turn
              t.errors++
              t.level = 0
              t.due = day + Number(t.last === day || k >= 2)
            }
            j.tries++
            j.last = j.work
          }
        } else return false
      }
    }
    o.rev[k]++
    d.office = o
    return true
  }
  return {
    utility,
    validSites,
    materials,
    empty,
    sample,
    legend,
    directions,
    skills,
    modes,
    names,
    tips,
    grid,
    plan,
    put,
    label,
    measures,
    drawing,
    diagnose,
    variant,
    valid,
    route,
    act,
  }
})()
if (typeof module !== 'undefined') module.exports = TownMissions
