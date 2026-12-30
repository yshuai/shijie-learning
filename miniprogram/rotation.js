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
      another: null,
    }
    s.forms = group.forms.map(
      (q) => (by[q.id] = { q, tr: s.tr, u: s.u, t: s.t, band: s, first: null, last: null, wrong: 0 }),
    )
    return s
  }

  function sameTask(a, b) {
    return a.method === b.method && formatOf(a) === formatOf(b)
  }
  function question(e) {
    return index[e.id].forms.find((x) => x.id === e.id)
  }
  function repeated(s, id) {
    if (!s.anchor) return false
    if (id === s.last.id || (s.problem && id === s.problem.id) || (s.another && id === s.another.id))
      return true
    // With two open pairs, exclude both originals and the latest drill.
    // A prior hinted form may be the only other question left.
    return id === s.anchor.id && !(s.another && s.last.id !== s.problem.id && s.last.id !== s.another.id)
  }
  function canRotate(s) {
    return s.used === s.forms.length || !!(s.anchor && s.anchor.own && s.anchor.adjacent)
  }
  function availablePartner(s, miss) {
    const ref = question(miss)
    return s.forms.some(
      (x) => sameTask(ref, x.q) && (!x.first || (canRotate(s) && !repeated(s, x.q.id) && x.q.id !== miss.id)),
    )
  }
  function corrected(s, miss = s.problem) {
    return (
      !!miss &&
      !miss.ok &&
      s.forms.some((r) => r.q.id === miss.id && r.last.ok && !r.last.hint && r.last.i > miss.i)
    )
  }
  // A direct link to an easier operation must not clear a harder one.
  // Decide from attempts before this answer, also when replaying an import.
  // A hinted but still unanswered partner is practice, never a clean pass.
  function differentTask(s, r) {
    if (!s.problem || s.problem.ok || (r.first && !canRotate(s))) return false
    return !sameTask(question(s.problem), r.q) && availablePartner(s, s.problem)
  }
  function adjacent(s, q) {
    return !!(s.problem && !s.problem.ok && !sameTask(question(s.problem), q))
  }
  function candidate(s, r) {
    return !r.first || s.used === s.forms.length || (canRotate(s) && !adjacent(s, r.q))
  }
  function apply(r, event, i, exposed) {
    const s = r.band,
      when = day(event.at),
      ok = correct(r.q, event.input),
      fresh = !r.first && !(exposed && exposed <= event.at),
      prior = s.anchor,
      due = !!prior && when >= s.due,
      same = repeated(s, event.id)
    // Prefer a new form. If all exact siblings were used early, take one
    // unfamiliar problem before coming back to the original operation.
    const other = due && differentTask(s, r)
    const swap = due && !same && !other && candidate(s, r) && !event.drill
    const own = !!(ok && !event.hint && !event.drill && (!prior || swap))
    const baseline = s.problem || prior
    const original = swap && baseline ? question(baseline) : null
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
      adjacent: swap && adjacent(s, r.q),
      same,
      other,
      due,
      afterMiss: !!(s.problem && !s.problem.ok),
      error: s.problem && !s.problem.ok ? s.problem.i : -1,
      correction: !!(
        (s.problem && !s.problem.ok && s.problem.id === event.id) ||
        (s.another && s.another.id === event.id)
      ),
      correctedBefore: corrected(s),
      baseline: baseline ? baseline.i : -1,
      echo,
      method: original && original.method && original.method === r.q.method ? r.q.method : '',
      prior: prior ? prior.id : '',
      previous: s.last ? s.last.i : -1,
    }
    if (!r.first) {
      r.first = e
      s.used++
    }
    if (!ok || e.hint) {
      s.level = 0
      s.due = when + 1
      s.anchor = e
      s.proof = null
      // Every tier has either one task or two pairs. A later mistake in
      // another pair must not replace the first one in the review queue.
      if (!ok && s.problem && !s.problem.ok && !sameTask(question(s.problem), r.q)) s.another = s.problem
      if (!ok || !s.problem || s.problem.ok) s.problem = e
      // Earlier work can be pruned after a reset. A carry lists only actual
      // wrong forms left open at that boundary, never a grade or a date.
      if (event.carry) {
        const pending = ok ? [] : [e]
        for (const form of event.carry) {
          const row = s.forms.find((x) => x.q.form === form)
          if (row && row.miss && !pending.some((x) => sameTask(question(x), row.q))) pending.push(row.miss)
        }
        s.problem = pending[0] || e
        s.another = pending[1] || null
      }
      e.open = [s.problem, s.another].filter((x) => x && x !== e && !x.ok).map((x) => x.i)
      if (!ok) {
        for (const row of s.forms) if (sameTask(r.q, row.q)) row.recovery = null
        r.miss = e
        r.wrong++
        s.wrong++
        s.miss = e
      }
    } else if (own) {
      // A correct answer involving a different step cannot verify or
      // discharge the mistake, even when it was a new question.
      if (!e.adjacent) {
        if (e.afterMiss) {
          for (const row of s.forms) if (row.miss && sameTask(r.q, row.q)) row.recovery = e
        }
        s.problem = s.another
        s.another = null
      }
      s.level = s.problem ? 0 : Math.min(periods.length, s.level + 1)
      s.due = when + (s.level ? periods[s.level - 1] : 1)
      s.anchor = e
      if (swap && fresh && !s.problem) s.proof = e
    }
    r.last = s.last = e
    // If the latest pair has run out of unused forms, test the other
    // error on its still-unseen partner before rotating old questions.
    if (s.another) {
      const active = availablePartner(s, s.problem),
        queued = availablePartner(s, s.another)
      if (active === queued ? s.problem.i < s.another.i : queued) {
        const next = s.another
        s.another = s.problem
        s.problem = next
      }
    }
    return e
  }

  function finish(s, hints, today, by, seen) {
    s.ready = !!s.anchor && today >= s.due
    s.repair = !!s.anchor && !s.level
    s.wait = s.repair && !s.ready
    // Exclude both the scheduling attempt and a subsequent drill. On equal
    // exposure use stable form order. When recycling use the least recent
    // eligible form from the matching pair.
    const base = s.problem || s.anchor
    const ref = base && question(base)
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
      r.adjacent = adjacent(s, r.q)
      r.saved = !!(s.another && !r.last && sameTask(question(s.another), r.q))
      r.issue = [s.problem, s.another].find((x) => x && !x.ok && x.id === r.q.id)
      r.corrected = !!r.issue && corrected(s, r.issue)
      r.eligible = !r.assisted && !r.other && (!s.anchor || (s.ready && !repeat && candidate(s, r)))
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
        (seen?.[r.q.id] ? 12 : 0) +
        (r.last ? 16 : 0) +
        (r.other ? 32 : 0) +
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
        ? alternate && !alternate.row.saved
          ? alternate.row
          : s.forms.find((r) => s.problem && r.q.id === s.problem.id)
        : s.next
    s.assisted = s.next.assisted
    s.fresh = !s.next.last && !s.assisted && !seen?.[s.next.q.id]
    s.type = s.assisted ? '看过提示' : s.fresh ? '未做新题' : '旧题轮换'
    s.corrected = corrected(s)
    s.label = s.another
      ? s.ready
        ? '到期复测 · 两处待查'
        : '两处待查 · 明日复测'
      : s.wait && s.anchor.own && s.anchor.adjacent
        ? '原做法待复测 · 明日轮换'
        : s.wait && s.anchor.own
          ? '还剩一处 · 明日复测'
          : s.ready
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
    const events = d.events.map((e, i) => apply(by[e.id], e, i, d.anki?.[by[e.id].band.t.id]?.seen?.[e.id]))
    for (const s of rows) finish(s, d.hints, today, by, d.anki?.[s.t.id]?.seen)
    return { rows, by, events }
  }

  // Return the affected row without rebuilding 623 unrelated lessons.
  function latest(d, id, today) {
    const by = Object.create(null)
    const s = start(index[id], by)
    for (const r of s.forms) if (r.q.sharedWith) start(index[r.q.sharedWith], by)
    d.events.forEach((e, i) => {
      if (by[e.id]) apply(by[e.id], e, i, d.anki?.[by[e.id].band.t.id]?.seen?.[e.id])
    })
    finish(s, d.hints, today, by, d.anki?.[s.t.id]?.seen)
    return by[id]
  }

  function compact(d, today) {
    const { events, rows } = replay(d, today)
    const keep = new Set()
    const steps = new Map()
    const carry = new Map()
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
      for (const e of [s.miss, s.proof]) if (e) keep.add(e.i)
      const history = steps.get(index[s.q.id]) || []
      // Start at the last reset before the latest submission. Include the
      // first clearance of each outstanding mistake as well as the last
      // six intervals. Older drills may occupy the same day as a test.
      const reset = history.filter((e) => (!e.ok || e.hint) && e !== s.last).pop()
      const streak = history.filter((e) => e.own && !e.adjacent && (!reset || e.i > reset.i))
      if (reset) {
        keep.add(reset.i)
        const peers = reset.open.map((i) => events[i])
        for (const e of peers) keep.add(e.i)
        if (history.some((e) => !e.ok && e.i < reset.i))
          carry.set(
            reset.i,
            peers.map((e) => question(e).form),
          )
      }
      const first = streak.slice(0, reset ? Math.max(1, reset.open.length + (reset.ok ? 0 : 1)) : 1)
      if (reset) first.push(...history.filter((e) => e.i > reset.i && e.own && e.adjacent).slice(-2))
      for (const e of [...first, ...streak.slice(-periods.length), s.anchor, s.last]) {
        keep.add(e.i)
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
      if (carry.has(i)) e = { ...e, carry: carry.get(i) }
      // A drill must not turn into a test just because a nearby attempt
      // was pruned. This flag can only withhold credit.
      return [!events[i].own && !events[i].swap && events[i].prior ? { ...e, drill: true } : e]
    })
  }
  return { tierName, kind, formatOf, replay, latest, compact, hinted }
}
if (typeof module !== 'undefined') module.exports = createRotation
