part of 'academy.dart';

/// One answer in its original context. Recomputed from the chronological
/// notebook, so a retry never replaces the outcome of an earlier test.
class Graded {
  final Attempt answer;
  final int index, when, previous, error, baseline;
  final bool echo, other, adjacent;
  final bool ok,
      own,
      fresh,
      swap,
      same,
      due,
      afterMiss,
      correctedBefore,
      correction;
  final String prior, method;
  List<int> open = const [];
  Graded(
    this.answer,
    this.index,
    this.when,
    this.previous, {
    required this.ok,
    required this.own,
    required this.fresh,
    required this.swap,
    required this.adjacent,
    required this.same,
    required this.due,
    required this.afterMiss,
    required this.error,
    required this.correctedBefore,
    required this.correction,
    required this.baseline,
    required this.echo,
    required this.other,
    required this.prior,
    required this.method,
  });
  String get id => answer.id;
  bool get hint => answer.hint;
  String get contrast {
    final shared = method.isEmpty ? '' : '两题的共同步骤是「$method」。';
    if (adjacent && fresh && !hint) {
      final lead = echo ? '这次答的是原题的正确答案。先核对这次的问题。' : '';
      final change = shared.isEmpty ? '两题考查的步骤不同。' : '$shared两题的作答形式不同。';
      return '$lead$change这次只检验同层应用，原来的错处还需单独复测。';
    }
    if (echo) {
      final intro = correctedBefore ? '原题已改对，换题后又出错。' : '';
      final action = shared.isEmpty
          ? '先核对两题分别在问什么，再按新条件重做。'
          : '$shared按新条件再做一次。';
      return '$intro这次答的是原题的正确答案。你可能记住了上次的结果。$action';
    }
    if (!(afterMiss && swap && fresh && !hint)) return '';
    if (ok) return '$shared换了条件和答案，你仍能独立解出。下次到期再试，看看能否保持。';
    final before = correctedBefore ? '原题已改对，换题后又出错。' : '上次和这次都答错了。';
    if (shared.isNotEmpty) return '$before$shared对照两次解法，圈出发生变化的条件。';
    return '$before试着找出两题共用的规则，再圈出发生变化的条件。';
  }

  String get evidence {
    if (hint) return ok ? '借助提示答对' : '看过提示仍答错';
    if (swap) {
      if (!fresh) return ok ? '旧题轮换答对' : '旧题轮换答错';
      if (adjacent) return ok ? '同层新题答对' : '同层新题答错';
      return ok ? (afterMiss ? '错后换新题答对' : '隔日新题答对') : '隔日新题答错';
    }
    if (!ok) return answer.sure ? '很有把握，仍有偏差' : '这一步需要回看';
    if (own) return '独立答对';
    if (correction) return '原题已订正';
    return same || !fresh ? '原题练习答对' : '同层加练答对';
  }
}

/// One concrete exercise keeps its first and last submissions. Spacing,
/// repair and verification are properties of the shared difficulty band.
class ItemProgress {
  final PracticeBand band;
  final Question question;
  Graded? first, result, miss, recovery;
  int wrong = 0;
  bool pending = false, assisted = false;
  bool get other => band.differentTask(this);
  bool get adjacent => band.adjacent(question);
  bool get saved =>
      band.another != null &&
      last == null &&
      band.matches(band.another!, question);
  Graded? get issue {
    for (final x in [band.problem, band.another]) {
      if (x != null && !x.ok && x.id == question.id) return x;
    }
    return null;
  }

  bool get eligible =>
      !assisted &&
      !other &&
      (band.anchor == null ||
          (ready && !band.repeated(question.id) && band.candidate(this)));
  String get preview {
    if (assisted) return '提示练习';
    if (band.anchor == null) return '首次练习';
    if (eligible) {
      return last != null
          ? '旧题轮换'
          : adjacent
          ? '同层新题'
          : repair
          ? '新题复测'
          : '新题复习';
    }
    if (issue != null || band.problem?.id == question.id) return '原题订正';
    return last != null ? '原题练习' : '同层加练';
  }

  ItemProgress(this.band, this.question);
  bool get reserved =>
      saved ||
      (band.anchor != null && !ready && band.next == this && band.fresh);
  String get status {
    if (reserved) return '留待复测';
    if (ready && band.next == this) return preview;
    if (band.isCorrected(issue)) return '已订正';
    if (recovery != null && !pending) return recovery!.fresh ? '新题通过' : '轮换通过';
    return label;
  }

  String get guide {
    if (assisted) return '本题已用提示，或同层今天看过提示。这次只记练习，明天换题再试。';
    if (band.anchor == null) return '先独立作答。答错或看提示后，明天会换一道同层题。';
    if (eligible) {
      if (last != null) return '可用的同类题都练过了。本次用旧题轮换，单独统计。';
      if (adjacent) return '原做法的配对题已经练过。先换一道同层新题，原做法保留到下次复测。';
      return '这道题还没做过。先回忆方法，独立作答后再看解析。';
    }
    if (saved) return '同层还有另一处错题，已为它留好这道新题。请先做当前推荐的题。';
    if (ready && other) return '这道题练的是另一种做法，只算加练。要复测上次的错题，请做本层推荐的题。';
    if (reserved) return '这是为到期复测预留的新题。现在提交只算加练，可先换另一题。';
    return ready
        ? '这道题练过了。想检验能否独立运用，请做本层安排的复测题。'
        : '可以订正或加练。到期后要换题独立答对，才会推进本层复习。';
  }

  Track get track => band.track;
  Unit get unit => band.unit;
  Topic get topic => band.topic;
  Attempt? get last => result?.answer;
  bool get ok => result?.ok ?? false;
  bool get own => result?.own ?? false;
  bool get ready => band.ready;
  bool get repair => band.repair;
  bool get wait => band.wait;
  int get level => band.level;
  int get due => band.due;
  String get label => pending
      ? '看过提示'
      : last == null
      ? '未作答'
      : !ok
      ? '曾答错'
      : last!.hint
      ? '提示答对'
      : own
      ? '独立答对'
      : '已练习';
  String get title => result!.evidence;
  String get feedback {
    final e = result!;
    final days = max(0, due - band.today);
    final next =
        '${days > 0
            ? days == 1
                  ? '明天'
                  : '$days 天后'
            : '现在可以'}换一道${band.name}题${repair ? '复测' : '复习'}。';
    final note = band.another != null
        ? '这层有两处错题，会分开复测。'
        : band.assisted
        ? '本层有未提交的提示题，答题前请留意提示标记。'
        : band.fresh
        ? ''
        : '可用的同类题已练完，旧题轮换不计入新题验证。';
    if (!ok) {
      final why = question.diagnosis(last!.input);
      final clue = why != null && why != question.why ? why : topic.hint;
      return '$clue 今天可以订正。$next$note';
    }
    if (!own) {
      final reason = e.hint
          ? '看过提示后，需要再独立作答。'
          : e.other
          ? '这道题练的是另一种做法，原来的错题仍待复测。'
          : e.due
          ? '这道题练过，需要换题才能通过复测。'
          : '这次计入练习，不提前增加复习进度。';
      return reason + next + note;
    }
    if (e.adjacent) return '这次答对了，原来的做法还要再试。$next$note';
    if (repair) return '这一处换题答对了。同层还有一处错题，继续保留。$next';
    final intro = e.swap && e.fresh
        ? '这次换了题，没用提示，已记入新题验证。'
        : e.swap
        ? '这道题以前做过，只计入间隔复习。'
        : '';
    return intro +
        (last!.sure ? '' : '这次拿不准但答对了，试着复述理由。') +
        next +
        (e.swap && !e.fresh ? '' : note);
  }
}

class PracticeBand {
  final Track track;
  final Unit unit;
  final Topic topic;
  final int tier, today, order;
  late final List<ItemProgress> forms;
  late final ItemProgress next, practice;
  int used = 0, level = 0, due = 0, wrong = 0;
  Graded? last, anchor, miss, proof, problem, another;
  bool assisted = false;
  String get name => forms.first.question.tierName;
  String get action => ready || problem?.id == practice.question.id
      ? practice.preview
      : anchor != null
      ? '同层加练'
      : '开始练习';
  String get actionLabel => '$action · $name ${practice.question.form}/4';
  bool get ready => anchor != null && today >= due;
  bool get repair => anchor != null && level == 0;
  bool get wait => repair && !ready;
  bool seenInAnki = false;
  bool get fresh => next.last == null && !assisted && !seenInAnki;
  String get type => assisted
      ? '看过提示'
      : fresh
      ? '未做新题'
      : '旧题轮换';
  bool repeated(String id) {
    if (anchor == null) return false;
    if (id == last!.id || id == problem?.id || id == another?.id) return true;
    return id == anchor!.id &&
        !(another != null &&
            last!.id != problem!.id &&
            last!.id != another!.id);
  }

  bool get canRotate =>
      used == forms.length || (anchor?.own == true && anchor!.adjacent);
  bool adjacent(Question q) => problem?.ok == false && !matches(problem!, q);
  bool candidate(ItemProgress r) =>
      r.first == null ||
      used == forms.length ||
      (canRotate && !adjacent(r.question));
  bool get corrected => isCorrected(problem);
  bool isCorrected(Graded? previous) =>
      previous != null &&
      !previous.ok &&
      forms.any(
        (r) =>
            r.question.id == previous.id &&
            r.ok &&
            !r.result!.hint &&
            r.result!.index > previous.index,
      );
  String get label {
    if (another != null) return ready ? '到期复测 · 两处待查' : '两处待查 · 明日复测';
    if (wait && anchor!.own && anchor!.adjacent) return '原做法待复测 · 明日轮换';
    if (wait && anchor!.own) return '还剩一处 · 明日复测';
    if (ready) return '${repair ? '到期复测' : '到期复习'} · $type';
    if (wait) {
      return '${corrected
          ? '原题已订正'
          : anchor!.hint
          ? '已用提示'
          : '答错'} · 明日换题';
    }
    if (anchor == null) return '未练习';
    if (level >= 2) return proof != null ? '新题已巩固' : '轮换已巩固';
    return proof != null
        ? '隔日新题答对'
        : anchor!.fresh
        ? '独立答对'
        : '轮换答对';
  }

  PracticeBand(
    this.track,
    this.unit,
    this.topic,
    this.tier,
    this.today,
    this.order,
  ) {
    forms = [
      for (final q in topic.items)
        if (q.tier == tier) ItemProgress(this, q),
    ];
  }

  // Match the step as well as the topic, even for a manually opened form.
  bool matches(Graded origin, Question q) {
    final ref = forms.firstWhere((x) => x.question.id == origin.id).question;
    return q.method == ref.method && q.format == ref.format;
  }

  bool availablePartner(Graded origin) => forms.any(
    (x) =>
        matches(origin, x.question) &&
        (x.first == null ||
            (canRotate &&
                !repeated(x.question.id) &&
                x.question.id != origin.id)),
  );

  bool differentTask(ItemProgress row) {
    if (problem?.ok != false || (row.first != null && !canRotate)) {
      return false;
    }
    return !matches(problem!, row.question) && availablePartner(problem!);
  }

  Graded apply(ItemProgress r, Attempt a, int i, [int? exposed]) {
    final when = localDay(a.time);
    final ok = r.question.accepts(a.input);
    final fresh = r.first == null && (exposed == null || exposed > a.at);
    final prior = anchor;
    final dueNow = prior != null && when >= due;
    final same = repeated(a.id);
    final other = dueNow && differentTask(r);
    final swap = dueNow && !same && !other && candidate(r) && !a.drill;
    final own = ok && !a.hint && !a.drill && (prior == null || swap);
    final baseline = problem ?? prior;
    final original = swap && baseline != null
        ? forms.firstWhere((v) => v.question.id == baseline.id).question
        : null;
    final echo = swap && fresh && !ok && !a.hint && original!.accepts(a.input);
    final e = Graded(
      a,
      i,
      when,
      last?.index ?? -1,
      ok: ok,
      own: own,
      fresh: fresh,
      swap: swap,
      adjacent: swap && adjacent(r.question),
      same: same,
      due: dueNow,
      afterMiss: problem?.ok == false,
      error: problem?.ok == false ? problem!.index : -1,
      correction:
          (problem?.ok == false && problem!.id == a.id) || another?.id == a.id,
      baseline: baseline?.index ?? -1,
      echo: echo,
      other: other,
      method: original?.method == r.question.method
          ? r.question.method ?? ''
          : '',
      correctedBefore: corrected,
      prior: prior?.id ?? '',
    );
    if (r.first == null) {
      r.first = e;
      used++;
    }
    if (!ok || a.hint) {
      level = 0;
      due = when + 1;
      anchor = e;
      proof = null;
      if (!ok && problem?.ok == false && !matches(problem!, r.question)) {
        another = problem;
      }
      if (!ok || problem == null || problem!.ok) problem = e;
      // A compacted boundary carries only earlier wrong submissions.
      if (a.carry != null) {
        final pending = <Graded>[if (!ok) e];
        for (final form in a.carry!) {
          final row = forms.firstWhere((x) => x.question.form == form);
          if (row.miss != null &&
              !pending.any((x) => matches(x, row.question))) {
            pending.add(row.miss!);
          }
        }
        problem = pending.firstOrNull ?? e;
        another = pending.elementAtOrNull(1);
      }
      e.open = [
        for (final x in [problem, another])
          if (x != null && x != e && !x.ok) x.index,
      ];
      if (!ok) {
        for (final row in forms) {
          if (matches(e, row.question)) row.recovery = null;
        }
        r.miss = e;
        r.wrong++;
        wrong++;
        miss = e;
      }
    } else if (own) {
      if (!e.adjacent) {
        if (e.afterMiss) {
          for (final row in forms) {
            if (row.miss != null && matches(e, row.question)) row.recovery = e;
          }
        }
        problem = another;
        another = null;
      }
      level = problem != null ? 0 : min(reviewIntervals.length, level + 1);
      due = when + (level == 0 ? 1 : reviewIntervals[level - 1]);
      anchor = e;
      if (swap && fresh && problem == null) proof = e;
    }
    r.result = last = e;
    if (another != null) {
      final active = availablePartner(problem!),
          queued = availablePartner(another!);
      if (active == queued ? problem!.index < another!.index : queued) {
        final next = another;
        another = problem;
        problem = next;
      }
    }
    return e;
  }

  void finish(
    Map<String, int> hints,
    Map<String, ItemProgress> by, [
    Json? seen,
  ]) {
    ItemProgress? best, alternate;
    int bestRank = 128, alternateRank = 128;
    final base = problem ?? anchor;
    final ref = base == null
        ? null
        : forms.firstWhere((r) => r.question.id == base.id).question;
    final hasHint = forms.any((r) => hints[r.question.id] == today);
    for (final r in forms) {
      final id = r.question.id;
      r.pending = hints.containsKey(id);
      r.assisted = r.pending || hasHint;
      if (repeated(id)) continue;
      final different =
          r.last == null && ref != null && ref.format != r.question.format;
      final otherMethod =
          r.last == null &&
          problem != null &&
          ref?.method != null &&
          ref!.method != r.question.method;
      final carry =
          r.last == null &&
          r.question.sharedWith != null &&
          by[r.question.sharedWith]?.last != null;
      final rank =
          (seen?[r.question.id] != null ? 12 : 0) +
          (r.last == null ? 0 : 16) +
          (r.other ? 32 : 0) +
          (r.pending ? 8 : 0) +
          (different ? 4 : 0) +
          (otherMethod ? 2 : 0) +
          (carry ? 1 : 0);
      bool better(ItemProgress? other, int oldRank) =>
          other == null ||
          rank < oldRank ||
          (rank == oldRank &&
              r.result != null &&
              r.result!.index < other.result!.index);
      if (better(best, bestRank)) {
        alternate = best;
        alternateRank = bestRank;
        best = r;
        bestRank = rank;
      } else if (better(alternate, alternateRank)) {
        alternate = r;
        alternateRank = rank;
      }
    }
    next = best!;
    practice = anchor != null && !ready
        ? alternate != null && !alternate.saved
              ? alternate
              : forms.firstWhere((r) => r.question.id == problem!.id)
        : next;
    assisted = next.assisted;
    seenInAnki = seen?[next.question.id] != null;
  }
}

/// Rebuild from local answers without trusting any saved score.
class Progress {
  late final LearningPlan plan = LearningPlan(this);
  final Catalog book;
  final Notebook data;
  final int today;
  final Map<String, ItemProgress> by = {};
  final List<ItemProgress> due = [], repairs = [], rows = [];
  final Map<String, List<PracticeBand>> _bands = {};
  final List<Graded> events = [];
  final Set<String> seen = {}, good = {};
  int independent = 0, totalWrong = 0, confidentWrong = 0;
  Progress(this.book, this.data, DateTime now) : today = localDay(now) {
    int order = 0;
    for (final tr in book.tracks) {
      for (final u in tr.units) {
        for (final t in u.topics) {
          final group = _bands[t.id] = <PracticeBand>[];
          for (var tier = 1; tier <= 3; tier++) {
            final s = PracticeBand(tr, u, t, tier, today, order++);
            group.add(s);
            for (final r in s.forms) {
              by[r.question.id] = r;
            }
          }
        }
      }
    }
    for (final (i, a) in data.events.indexed) {
      final row = by[a.id]!;
      final e = row.band.apply(
        row,
        a,
        i,
        data.anki[parentOf(a.id)]?['seen']?[a.id],
      );
      events.add(e);
      if (!e.ok) {
        totalWrong++;
        if (a.sure) confidentWrong++;
      }
      if (e.own) independent++;
      if (e.when == today) {
        seen.add(a.id);
        if (e.own) good.add(a.id);
      }
    }
    for (final group in _bands.values) {
      for (final s in group) {
        s.finish(data.hints, by, data.anki[s.topic.id]?['seen']);
        rows.add(s.next);
        if (s.ready) due.add(s.next);
        if (s.repair) repairs.add(s.next);
      }
    }
    int flag(bool b) => b ? 1 : 0;
    int compare(int a, int b, ItemProgress x, ItemProgress y) => a != 0
        ? a
        : b != 0
        ? b
        : x.band.order - y.band.order;
    due.sort(
      (a, b) => compare(flag(b.repair) - flag(a.repair), a.due - b.due, a, b),
    );
    repairs.sort((a, b) {
      final x = a.band.problem!.answer, y = b.band.problem!.answer;
      return compare(flag(y.sure) - flag(x.sure), y.at - x.at, a, b);
    });
  }

  List<PracticeBand> bands(Topic t) => _bands[t.id]!;
  List<ItemProgress> pair(Topic t) => [
    for (final s in bands(t).take(2)) s.next,
  ];
  int score(Topic t) => bands(t).take(2).where((r) => r.level > 0).length;
  int used(Topic t) => bands(t).fold(0, (n, s) => n + s.used);
  bool touched(Topic t) => bands(t).any((r) => r.anchor != null);
  bool pass(Topic t) => score(t) == 2;
  bool stable(Topic t) => bands(t).take(2).every((r) => r.level >= 2);
  bool verified(Topic t) => bands(t).take(2).every((r) => r.proof != null);
  String mastery(Topic t) {
    if (verified(t)) return '基础与迁移均已在到期时独立做对新题。';
    final core = bands(t).take(2);
    if (core.any((s) => s.repair)) {
      return '先订正，再隔天换题。只改对原题，还不能判断是否会用。';
    }
    if (pass(t)) {
      if (core.any((s) => s.proof == null && s.used == s.forms.length)) {
        return '两层都已通过。部分题组已做完，旧题轮换和新题验证分开统计。';
      }
      final missing = core
          .where((s) => s.proof == null)
          .map((s) => s.name)
          .join('、');
      return '两层都已通过。$missing还需在到期时换新题验证。';
    }
    return '基础、迁移各独立答对一题即可通过。挑战选做，不影响后续学习。';
  }

  int unitPass(Unit u) => u.topics.where(pass).length;
  bool done(Unit u) => unitPass(u) >= u.target;
  int get passed => book.topics.values.where(pass).length;
  int get retained => book.topics.values.where(stable).length;
  int get confirmed => book.topics.values.where(verified).length;
  int get challenges =>
      book.topics.values.where((t) => bands(t).last.level > 0).length;
  int get completed => book.units.values.where(done).length;
  List<ProbeAnswer> diagnostic(Track tr) => data.checks[tr.id] ?? const [];
  ItemProgress? get weakSpot {
    final signals = <ProbeAnswer>[];
    for (final tr in book.tracks) {
      if (data.scope.isNotEmpty && tr.id != data.scope) continue;
      final log = diagnostic(tr);
      if (log.length == tr.units.length) signals.addAll(log);
    }
    for (final answer in byPriority(signals)) {
      final t = book.topics[answer.unit.check.topic]!;
      if (answer.rank < 4 && !touched(t)) return nextFor(t);
    }
    return null;
  }

  ItemProgress nextFor(Topic t) {
    final group = bands(t);
    final core = group.take(2);
    final first =
        group.where((s) => s.ready && s.repair).firstOrNull ??
        group.where((s) => s.ready).firstOrNull ??
        core.where((s) => s.anchor == null).firstOrNull ??
        core.where((s) => s.repair).firstOrNull;
    if (first != null) return first.next;
    if (pass(t) && group.last.anchor == null) return group.last.next;
    return group
        .where((s) => s.anchor != null)
        .reduce((a, b) => a.due <= b.due ? a : b)
        .next;
  }

  ItemProgress get next =>
      plan.pool.firstOrNull?.row ?? nextFor(plan.leader.topic);

  /// Keep first exposures, last answers, resets and the final streak together.
  /// A retained drill can withhold credit but never grants one.
  List<Attempt> compact() {
    final keep = <int>{};
    final steps = <PracticeBand, List<Graded>>{};
    for (final e in events) {
      if (!e.own && e.ok && !e.hint) continue;
      (steps[by[e.id]!.band] ??= []).add(e);
    }
    for (final row in rows) {
      final s = row.band;
      if (s.last == null) continue;
      for (final r in s.forms) {
        if (r.first == null) continue;
        keep.add(r.first!.index);
        keep.add(r.result!.index);
      }
      for (final e in [s.miss, s.proof]) {
        if (e != null) keep.add(e.index);
      }
      final history = steps[s] ?? [];
      final reset = history
          .where((e) => (!e.ok || e.hint) && e != s.last)
          .lastOrNull;
      final streak = history
          .where(
            (e) =>
                e.own &&
                !e.adjacent &&
                (reset == null || e.index > reset.index),
          )
          .toList();
      if (reset != null) {
        keep.add(reset.index);
        keep.addAll(reset.open);
        if (history.any((e) => !e.ok && e.index < reset.index)) {
          reset.answer.carry = [
            for (final i in reset.open) by[events[i].id]!.question.form,
          ];
        }
      }
      // Keep the actual clearances even after a very long streak.
      final first = streak.take(
        reset == null ? 1 : max(1, reset.open.length + (reset.ok ? 0 : 1)),
      );
      final tail = streak.skip(max(0, streak.length - reviewIntervals.length));
      final side = history.reversed
          .where(
            (e) =>
                reset != null && e.index > reset.index && e.own && e.adjacent,
          )
          .take(2);
      for (final e in [...first, ...side, ...tail, s.anchor!, s.last!]) {
        keep.add(e.index);
        if (e.previous >= 0 && e.swap) keep.add(e.previous);
      }
    }
    final cap = min(
      book.questions.length * 7 - 1,
      max(5500, keep.length + 512),
    );
    for (int i = events.length - 1; i >= 0 && keep.length < cap; i--) {
      final e = events[i];
      if (e.previous >= 0 &&
          events[e.previous].answer.at == e.answer.at &&
          events[e.previous].id == e.id &&
          e.answer.cause.isEmpty) {
        continue;
      }
      if (e.when >= today - 6 || e.answer.cause.isNotEmpty) keep.add(i);
    }
    final saved = <Attempt>[];
    for (final e in events) {
      if (!keep.contains(e.index)) continue;
      if (!e.own && !e.swap && e.prior.isNotEmpty) e.answer.drill = true;
      saved.add(e.answer);
    }
    return saved;
  }
}
