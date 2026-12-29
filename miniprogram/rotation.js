// Only answers and dates are stored. Rebuild the schedule from them on every
// load so an exported score cannot bypass the independent-review rules.
const createRotation = ({ tracks, periods, correct, day }) => {
  const bands = [],
    index = Object.create(null)
  const tierName = (tier) => ['基础', '迁移', '挑战'][tier - 1]
  const kind = (q) => tierName(q.tier) + '题 · ' + q.form + '/4'
  const formatOf = (q) => (q.options.length ? '选择' : '填空')
  for (const tr of tracks) {
    for (const u of tr.units) {
      for (const t of u.topics) {
        for (let tier = 1; tier <= 3; tier++) {
          const forms = t.items.filter((q) => q.tier === tier)
          const group = { tr, u, t, tier, forms, name: tierName(tier) }
          bands.push(group)
          for (const q of forms) index[q.id] = group
        }
      }
    }
  }

  const indexSize = Object.keys(index).length

  // A still-open hint follows its question even if the page is closed. A
  // second form on the same day cannot be used to launder that hint either.
  function hinted(d, id, today) {
    return d.hints[id] != null || index[id].forms.some((q) => d.hints[q.id] === today)
  }
  function start(group, by) {
    const s = {
      tr: group.tr,
      u: group.u,
      t: group.t,
      tier: group.tier,
      name: group.name,
      used: 0,
      level: 0,
      due: 0,
      wrong: 0,
      last: null,
      anchor: null,
      miss: null,
      proof: null,
      problem: null,
      reset: null,
    }
    s.forms = group.forms.map(
      (q) => (by[q.id] = { q, tr: s.tr, u: s.u, t: s.t, band: s, first: null, last: null, wrong: 0 }),
    )
    return s
  }

  function repeated(s, id) {
    return !!s.anchor && (id === s.anchor.id || id === s.last.id || !!(s.problem && id === s.problem.id))
  }
  function corrected(s) {
    return (
      !!s.problem &&
      !s.problem.ok &&
      s.forms.some((r) => r.q.id === s.problem.id && r.last.ok && !r.last.hint && r.last.i > s.problem.i)
    )
  }
  // A direct link to an easier operation must not clear a harder one.
  // Decide from attempts before this answer, also when replaying an import.
  // A hinted but still unanswered partner is practice, never a clean pass.
  function differentTask(s, r) {
    if (!s.problem || s.problem.ok || r.first) return false
    const ref = s.forms.find((x) => x.q.id === s.problem.id).q
    const matches = (x) => ref.method === x.q.method && formatOf(ref) === formatOf(x.q)
    return !matches(r) && s.forms.some((x) => !x.first && matches(x))
  }
  function apply(r, event, i) {
    const s = r.band,
      when = day(event.at),
      ok = correct(r.q, event.input),
      fresh = !r.first,
      prior = s.anchor,
      due = !!prior && when >= s.due,
      same = repeated(s, event.id)
    // No credit from retyping a known answer, even weeks later. Until all
    // forms are used, a review must be on a form with no prior submission.
    const other = due && differentTask(s, r)
    const swap = due && !same && !other && (fresh || s.used === s.forms.length) && !event.drill
    const own = !!(ok && !event.hint && !event.drill && (!prior || swap))
    const baseline = s.problem || prior
    const original = swap && baseline ? index[baseline.id].forms.find((q) => q.id === baseline.id) : null
    // Compare content, never the shuffled answer position. A match is a
    // prompt for reflection, not a claim about the learner's intentions.
    const echo = !!(swap && fresh && !ok && !event.hint && correct(original, event.input))
    const e = {
      ...event,
      i,
      when,
      ok,
      own,
      fresh,
      swap,
      same,
      other,
      due,
      afterMiss: !!(s.problem && !s.problem.ok),
      error: s.problem && !s.problem.ok ? s.problem.i : -1,
      correction: !!(s.problem && !s.problem.ok && s.problem.id === event.id),
      correctedBefore: corrected(s),
      baseline: baseline ? baseline.i : -1,
      echo,
      method: original && original.method && original.method === r.q.method ? r.q.method : '',
      prior: prior ? prior.id : '',
      previous: s.last ? s.last.i : -1,
    }
    if (fresh) {
      r.first = e
      s.used++
    }
    if (!ok || e.hint) {
      s.level = 0
      s.due = when + 1
      s.anchor = e
      s.reset = e
      s.proof = null
      if (!ok || !s.problem || s.problem.ok) s.problem = e
      if (!ok) {
        r.wrong++
        s.wrong++
        s.miss = e
      }
    } else if (own) {
      s.level = Math.min(periods.length, s.level + 1)
      s.due = when + periods[s.level - 1]
      s.anchor = e
      s.problem = null
      if (swap && fresh) s.proof = e
    }
    r.last = s.last = e
    return e
  }

  function finish(s, hints, today, by) {
    s.ready = !!s.anchor && today >= s.due
    s.repair = !!s.anchor && !s.level
    s.wait = s.repair && !s.ready
    // Exclude both the scheduling attempt and a subsequent drill. On equal
    // exposure use stable form order. Recycle least-recently used forms only
    // after the whole set has been answered.
    const base = s.problem || s.anchor
    const ref = base && index[base.id].forms.find((q) => q.id === base.id)
    const hasHint = s.forms.some((r) => hints[r.q.id] === today)
    let best, alternate
    for (const r of s.forms) {
      r.level = s.level
      r.due = s.due
      r.ready = s.ready
      r.repair = s.repair
      r.wait = s.wait
      r.pending = hints[r.q.id] != null
      r.assisted = r.pending || hasHint
      const repeat = repeated(s, r.q.id)
      r.other = differentTask(s, r)
      r.eligible =
        !r.assisted &&
        !r.other &&
        (!s.anchor || (s.ready && !repeat && (!r.last || s.used === s.forms.length)))
      r.label = r.pending
        ? '看过提示'
        : !r.last
          ? '未作答'
          : !r.last.ok
            ? '曾答错'
            : r.last.hint
              ? '提示答对'
              : r.last.own
                ? '独立答对'
                : '已练习'
      if (repeat) continue
      // A pending hint on the last unanswered form still needs a recorded
      // answer. In a full set prefer forms without an outstanding hint.
      const different = !r.last && ref && formatOf(ref) !== formatOf(r.q)
      // If this is a repair, keep its precise operation when possible.
      // A timed review after a success still samples the broader skill.
      const otherMethod = !r.last && s.problem && ref.method && ref.method !== r.q.method
      const carry = !r.last && r.q.sharedWith && by[r.q.sharedWith].last
      const rank =
        (r.last ? 32 : 0) +
        (r.other ? 16 : 0) +
        (r.pending ? 8 : 0) +
        (different ? 4 : 0) +
        (otherMethod ? 2 : 0) +
        (carry ? 1 : 0)
      const better = (x) => !x || rank < x.rank || (rank === x.rank && r.last && r.last.i < x.row.last.i)
      if (better(best)) {
        alternate = best
        best = { rank, row: r }
      } else if (better(alternate)) alternate = { rank, row: r }
    }
    s.next = best.row
    s.q = s.next.q
    // While waiting, offer a different practice question to leave the most
    // closely matched unseen one for the delayed test.
    s.practice =
      s.anchor && !s.ready
        ? alternate
          ? alternate.row
          : s.forms.find((r) => s.problem && r.q.id === s.problem.id)
        : s.next
    s.assisted = s.next.assisted
    s.fresh = !s.next.last && !s.assisted
    s.type = s.assisted ? '看过提示' : s.fresh ? '未做新题' : '旧题轮换'
    s.corrected = corrected(s)
    s.label = s.ready
      ? (s.repair ? '到期复测' : '到期复习') + ' · ' + s.type
      : s.wait
        ? (s.corrected ? '原题已订正' : s.anchor.hint ? '已用提示' : '答错') + ' · 明日换题'
        : !s.anchor
          ? '未练习'
          : s.level >= 2
            ? s.proof
              ? '新题已巩固'
              : '轮换已巩固'
            : s.proof
              ? '隔日新题答对'
              : s.anchor.fresh
                ? '独立答对'
                : '轮换答对'
    return s
  }

  function replay(d, today) {
    const by = Object.create(null)
    const rows = bands.map((group) => start(group, by))
    const events = d.events.map((e, i) => apply(by[e.id], e, i))
    for (const s of rows) finish(s, d.hints, today, by)
    return { rows, by, events }
  }

  // Return the affected row without rebuilding 623 unrelated lessons.
  function latest(d, id, today) {
    const by = Object.create(null)
    const s = start(index[id], by)
    for (const r of s.forms) if (r.q.sharedWith) start(index[r.q.sharedWith], by)
    d.events.forEach((e, i) => {
      if (by[e.id]) apply(by[e.id], e, i)
    })
    finish(s, d.hints, today, by)
    return by[id]
  }

  function compact(d, today) {
    const { events, rows } = replay(d, today)
    const keep = new Set()
    const steps = new Map()
    for (const e of events) {
      if (!e.own && e.ok && !e.hint) continue
      const key = index[e.id]
      if (!steps.has(key)) steps.set(key, [])
      steps.get(key).push(e)
    }
    for (const s of rows) {
      if (!s.last) continue
      for (const r of s.forms) {
        if (r.first) {
          keep.add(r.first.i)
          keep.add(r.last.i)
        }
      }
      for (const e of [s.miss, s.reset, s.proof]) if (e) keep.add(e.i)
      // The extra transition supplies the question that started the final
      // streak. Retain the immediate predecessor when it was a drill.
      const history = steps.get(index[s.q.id]) || []
      const tail = history.slice(-periods.length - 1)
      const beginning = tail[0] && tail[0].i
      const lastReset = history.filter((e) => (!e.ok || e.hint) && e.i < beginning).pop()
      if (lastReset) keep.add(lastReset.i)
      for (const e of tail) keep.add(e.i)
      // A later hint resets the interval but must not resurrect a resolved
      // error. Keep the answer that cleared the last miss, even before the tail.
      const cleared = s.miss && history.find((e) => e.i > s.miss.i && e.own)
      if (cleared) keep.add(cleared.i)
      // Preserve the last ID before a test even if an older drill with the
      // same ID gets retained later (e.g. an annotated mistake).
      for (const e of cleared ? [cleared, ...tail] : tail) {
        if (e.previous >= 0 && e.swap) keep.add(e.previous)
      }
    }
    const cap = Math.min(indexSize * 7 - 1, Math.max(5500, keep.size + 512))
    for (let i = events.length - 1; i >= 0 && keep.size < cap; i--) {
      const e = events[i]
      if (e.previous >= 0 && events[e.previous].at === e.at && events[e.previous].id === e.id && !e.cause)
        continue
      if (e.when >= today - 6 || e.cause) keep.add(i)
    }
    return d.events.flatMap((e, i) => {
      if (!keep.has(i)) return []
      // A drill must not turn into a test just because a nearby attempt
      // was pruned. This flag can only withhold credit.
      return [!events[i].own && !events[i].swap && events[i].prior ? { ...e, drill: true } : e]
    })
  }
  return { tierName, kind, formatOf, replay, latest, compact, hinted }
}
if (typeof module !== 'undefined') module.exports = createRotation
