part of 'academy.dart';

// The same graph and evidence are consumed by miniprogram/planner.js.
// Neither primer checks nor chapter probes are scored as practice.
const _labels = ['有把握却答错', '答错', '暂时不会', '答对但没把握', '有把握且答对'];
int _rank(String input, bool sure, String expected) => input == expected
    ? (sure ? 4 : 3)
    : input.isEmpty
    ? 2
    : sure
    ? 0
    : 1;

class StudyGroup {
  final String key, label, scope;
  final List<Topic> topics;
  StudyGroup(this.key, this.label, this.scope, this.topics);
}

abstract class Survey {
  final String id, label, stage;
  final List<Chapter> chapters = [];
  final List<Topic> topics = [];
  late final StudyGroup target;
  Survey(this.id, this.label, this.stage);
  List<ScanAnswer> answers(Notebook d) => [
    for (final c in chapters)
      if (d.scans[c.id] != null) d.scans[c.id]!,
  ];
  Chapter? next(Notebook d) =>
      chapters.where((c) => !d.scans.containsKey(c.id)).firstOrNull;
}

class Grade extends Survey {
  final List<Term> terms = [];
  Grade(super.id, super.label, super.stage);
  String get shortName => label.replaceAll('年级', '').replaceAll('学期', '');
}

class Term extends Survey {
  final Grade grade;
  final Unit unit;
  final String book;
  Term(String id, this.grade, this.unit, this.book)
    : super(id, grade.label, grade.stage);
}

class Chapter {
  final String id, name, ask, why;
  final List<String> options;
  final Term term;
  final StudyGroup target;
  Chapter(Json c, this.term, this.target)
    : id = c['id'],
      name = c['name'],
      ask = c['ask'],
      why = c['why'],
      options = strings(c['options']);
  List<Topic> get topics => target.topics;
}

class ScanAnswer {
  final Chapter chapter;
  final String input;
  final bool sure;
  final int at;
  ScanAnswer(this.chapter, this.input, this.sure, this.at) {
    if (at < 0 ||
        at > 4102444800000 ||
        (input.isEmpty ? sure : !chapter.options.contains(input))) {
      throw const FormatException('无效的章节答案');
    }
  }
  int get rank => _rank(input, sure, chapter.options.first);
  String get label => _labels[rank];
  Json toJson() => {'input': input, 'sure': sure, 'at': at};
}

class Curriculum {
  final Catalog catalog;
  final Map<String, Grade> grades = {};
  final Map<String, Term> terms = {};
  final Map<String, List<Term>> termsOf = {};
  final Map<String, Chapter> chapters = {};
  final Map<String, StudyGroup> groups = {};
  final Map<String, StudyGroup> _following = {};

  Curriculum(this.catalog, Json v) {
    StudyGroup add(
      String key,
      String label,
      String stage,
      List<Topic> topics,
    ) => groups[key] = StudyGroup(key, label, stage, topics);
    void sequence(Iterable<StudyGroup> ordered) {
      StudyGroup? previous;
      for (final group in ordered) {
        if (previous != null) _following[previous.key] = group;
        previous = group;
      }
    }

    for (final stage in (v['semesters'] as Json).entries) {
      for (final (i, name) in strings(stage.value).indexed) {
        final id = '${stage.key}.${i + 1}';
        grades[id] = Grade(id, name, stage.key);
      }
    }
    for (final c in (v['chapters'] as List).cast<Json>()) {
      final u = catalog.units[parentOf(c['id'])]!;
      final grade = grades['${parentOf(u.id)}.${c['term']}']!;
      final key = '${u.id}.${c['term']}';
      final term = terms.putIfAbsent(key, () {
        final result = Term(key, grade, u, c['book']);
        grade.terms.add(result);
        (termsOf[u.id] ??= []).add(result);
        return result;
      });
      final items = u.topics.where((t) => t.chapter == c['id']).toList();
      final target = add(
        'chapter-${c['id']}',
        '${u.name} · ${c['name']}',
        grade.stage,
        items,
      );
      final chapter = Chapter(c, term, target);
      chapters[chapter.id] = chapter;
      term.chapters.add(chapter);
      term.topics.addAll(items);
      grade.topics.addAll(items);
    }
    for (final t in terms.values) {
      t.target = add(
        'term-${t.id}',
        '${t.label} · ${t.unit.name}',
        t.stage,
        t.topics,
      );
    }
    for (final g in grades.values) {
      for (final t in g.terms) {
        // The quick scan reuses one real answer from each subject.
        g.chapters.add(t.chapters[(t.chapters.length - 1) ~/ 2]);
      }
      g.target = add('grade-${g.id}', '${g.label} · 全科学习', g.stage, g.topics);
    }
    for (final stage in catalog.tracks) {
      sequence(
        grades.values.where((g) => g.stage == stage.id).map((g) => g.target),
      );
      for (final u in stage.units) {
        final books = termsOf[u.id];
        if (books != null) {
          add('unit-${u.id}', '${stage.name} · ${u.name}', stage.id, u.topics);
          sequence(books.map((t) => t.target));
          sequence(books.expand((t) => t.chapters).map((c) => c.target));
        }
        sequence(
          u.topics.map(
            (t) => add('topic-${t.id}', '${u.name} · ${t.name}', stage.id, [t]),
          ),
        );
      }
    }
  }
  StudyGroup? follow(String? key) => _following[key];
  String locationOf(Topic t) {
    final c = chapters[t.chapter];
    if (c == null) return catalog.units[parentOf(t.id)]!.name;
    return '${c.term.label} · ${c.term.unit.name} · ${c.name}';
  }
}

typedef _Diagnostic = ({int rank, String source, int at});

/// An unobserved prerequisite is a question to check, not a known deficit.
class Evidence {
  final Topic topic;
  final List<ItemProgress> rows;
  final ItemProgress? issue, due;
  final bool risk, clear, uncertain;
  final int priority, at;
  final String label;
  String get id => topic.id;
  Evidence._(
    this.topic,
    this.rows,
    this.issue,
    this.due,
    this.risk,
    this.clear,
    this.uncertain,
    this.priority,
    this.at,
    this.label,
  );

  factory Evidence._read(Progress v, Topic t, _Diagnostic? probe, int at) {
    final core = v.pair(t), challenge = v.bands(t).last;
    final rows = [
      ...core,
      if (v.pass(t) || challenge.anchor != null) challenge.next,
    ];
    final issue =
        core.where((r) => r.wait && !r.band.problem!.ok).firstOrNull ??
        core.where((r) => r.wait).firstOrNull ??
        core.where((r) => r.repair && !r.band.problem!.ok).firstOrNull ??
        core.where((r) => r.repair).firstOrNull;
    final due =
        rows.where((r) => r.ready && r.repair).firstOrNull ??
        rows.where((r) => r.ready).firstOrNull;
    var label = '尚未练习', priority = 12;
    var risk = false, clear = false, uncertain = true;
    if (issue != null) {
      final e = issue.band.problem!.answer;
      final wrong = !issue.band.problem!.ok;
      final gap = rows[1] == issue && rows[0].level > 0 && wrong;
      final confident = wrong && e.sure && !e.hint;
      risk = true;
      uncertain = false;
      label = gap
          ? '基础对，迁移错'
          : confident
          ? '很有把握却答错'
          : wrong
          ? '练习答错'
          : e.hint
          ? '借助提示'
          : '订正待复测';
      if (e.cause.isNotEmpty && wrong) label += ' · ${e.cause}';
      if (issue.band.corrected) label += ' · 已订正待换题';
      priority = confident
          ? 0
          : wrong
          ? 1
          : 2;
    } else if (core.any((r) => r.band.anchor != null)) {
      clear = true;
      uncertain = false;
      label = v.verified(t)
          ? '两层新题验证'
          : v.stable(t)
          ? '隔日换题巩固'
          : v.pass(t)
          ? '基础和迁移已通过'
          : '已通过一层';
      priority = due != null
          ? (due.repair ? 2 : 3)
          : v.pass(t)
          ? (challenge.anchor != null ? 20 : 15)
          : 4;
      if (probe != null && probe.at > at && probe.rank < 4) {
        label += ' · 新摸底${_labels[probe.rank]}';
        risk = probe.rank < 2;
        if (risk) {
          clear = false;
          priority = min(priority, 5 + probe.rank);
        }
        at = probe.at;
      }
    } else if (probe != null) {
      label = '${probe.source} · ${_labels[probe.rank]}';
      priority = const [5, 6, 7, 8, 14][probe.rank];
      risk = probe.rank <= 1;
      clear = probe.rank == 4;
      uncertain = !risk && !clear;
      at = probe.at;
    }
    if (challenge.ready && issue == null) {
      priority = min(priority, challenge.repair ? 2 : 3);
      if (challenge.repair) label += ' · 挑战待复测';
    }
    final signal = v.data.anki[t.id];
    if (signal != null && signal['at'] > at && issue == null) {
      final day = localDay(DateTime.fromMillisecondsSinceEpoch(signal['at']));
      if (day <= v.today && day >= v.today - 30) {
        at = signal['at'];
        if (signal['status'] == 'risk') {
          priority = min(priority, 2);
          clear = false;
          uncertain = false;
          risk = true;
          label = 'Anki 首次回想失败 · 先查前置，再换题验证';
        } else if (signal['status'] == 'slow') {
          priority = min(priority, 4);
          label = 'Anki 回想费力 · 用独立练习确认';
        } else if (signal['status'] == 'recall' && !v.verified(t)) {
          priority = min(priority, 4);
          label = 'Anki 跨日回想成功 · 待迁移检验';
        }
      }
    }
    return Evidence._(
      t,
      rows,
      issue,
      due,
      risk,
      clear,
      uncertain,
      priority,
      at,
      label,
    );
  }
}

class RouteStep {
  final Evidence state;
  final String parent;
  final bool blocked;
  bool get base => parent.isNotEmpty;
  RouteStep(this.state, this.parent, this.blocked);
}

class StudyTask {
  final ItemProgress row;
  final String type, reason, root;
  final bool conditional;
  StudyTask(this.row, this.type, this.reason, this.root, this.conditional);
}

/// Rebuilds from local evidence. Supplying [preview] never changes the saved goal.
class LearningPlan {
  final Progress view;
  Catalog get _book => view.book;
  Notebook get _data => view.data;
  final Map<String, _Diagnostic> _diagnostics = {};
  final Map<String, int> _last = {};
  final Map<String, Evidence> _states = {};
  final Map<String, bool> _gaps = {};
  final Set<String> _added = {}, _inspected = {}, _upcoming = {};
  final List<RouteStep> path = [];
  final List<StudyTask> pool = [];
  final Map<int, List<ItemProgress>> future = {};
  late final List<StudyTask> tasks, later;
  late final List<ItemProgress> done;
  late final List<Evidence> trouble;
  late final StudyGroup? focus, nextGroup;
  late final String title;
  late final Evidence leader;
  late final int passed, total, outside;
  late final missing = path.where((x) => x.base && x.state.risk).toList();
  late final untested = path.where((x) => x.base && x.state.uncertain).toList();
  bool get finishedToday => done.length >= _data.goal;

  LearningPlan(this.view, {Topic? preview}) {
    final school = _book.school;
    focus =
        school.groups[preview == null ? _data.focus : 'topic-${preview.id}'];
    nextGroup = school.follow(focus?.key);
    final scope = _book.track[_data.scope];
    final topics =
        focus?.topics ?? scope?.topics.toList() ?? _book.topics.values.toList();
    title = focus?.label ?? scope?.name ?? '全部方向';
    for (final tr in _book.tracks) {
      final log = view.diagnostic(tr);
      if (log.length != tr.units.length) continue;
      for (final e in log) {
        _diagnostics[e.unit.check.topic] = (
          rank: e.rank,
          source: '入门摸底',
          at: 0,
        );
      }
    }
    for (final e in _data.scans.values) {
      _diagnostics[e.chapter.id] = (rank: e.rank, source: '章节摸底', at: e.at);
    }
    for (final e in _data.events) {
      _last[parentOf(e.id)] = e.at;
    }
    done = [for (final id in view.seen) view.by[id]!];
    final sorted = _prioritize(topics);
    leader = sorted.first;
    trouble = sorted.where((s) => s.risk).toList();
    for (final s in sorted) {
      if (pool.length >= _data.goal + 8 && path.isNotEmpty) break;
      if (s != leader && s.priority == 20) continue;
      _visit(s, s.id, '', s == leader, {});
    }
    final left = max(0, _data.goal - done.length);
    tasks = pool.take(left).toList();
    later = pool.skip(left).take(6).toList();
    final included = {...topics.map((t) => t.id), ..._upcoming};
    for (final row in view.rows) {
      final n = row.due - view.today;
      if (n > 0 &&
          n <= 7 &&
          included.contains(row.topic.id) &&
          row.band.anchor != null) {
        (future[n] ??= []).add(row);
      }
    }
    passed = topics.where(view.pass).length;
    total = topics.length;
    outside = view.due.where((r) => !included.contains(r.topic.id)).length;
  }
  String get message {
    if (finishedToday) return '今日目标已完成，明天会按最新记录重新安排。';
    if (tasks.isEmpty) {
      return future.isNotEmpty
          ? '当前范围暂时没有可练的题，按下方复习日期再来。'
          : '当前范围暂无待办，可以继续下一章。';
    }
    if (missing.isNotEmpty) return '先补有答错或借助提示记录的前置知识，再回到目标。';
    if (untested.isNotEmpty) return '先用一道基础题确认前置知识，答对即可继续。';
    return '先处理错题和到期复习，再练新知识。';
  }

  Evidence _state(String id) => _states.putIfAbsent(
    id,
    () => Evidence._read(
      view,
      _book.topics[id]!,
      _diagnostics[id],
      _last[id] ?? 0,
    ),
  );

  List<Evidence> _prioritize(List<Topic> topics) {
    final active = _data.events.isEmpty
        ? ''
        : parentOf(parentOf(_data.events.last.id));
    final wholeGrade = focus?.key.startsWith('grade-') ?? false;
    final place = <String, int>{},
        positions = <String, int>{},
        order = <String, int>{};
    for (final (i, t) in topics.indexed) {
      final unit = parentOf(t.id);
      final n = positions[unit] ?? 0;
      positions[unit] = n + 1;
      place[t.id] = wholeGrade
          ? n
          : unit == active
          ? -1
          : 0;
      order[t.id] = i;
    }
    final sorted = topics.map((t) => _state(t.id)).toList();
    sorted.sort((a, b) {
      if (a.priority != b.priority) return a.priority.compareTo(b.priority);
      final review = (a.due?.due ?? 0).compareTo(b.due?.due ?? 0);
      if (review != 0) return review;
      if (a.at != b.at) return b.at.compareTo(a.at);
      if (a.priority == 12 && place[a.id] != place[b.id]) {
        return place[a.id]!.compareTo(place[b.id]!);
      }
      return order[a.id]!.compareTo(order[b.id]!);
    });
    return sorted;
  }

  bool _hasGap(String id) {
    if (_gaps.containsKey(id)) return _gaps[id]!;
    final s = _state(id);
    return _gaps[id] = s.risk || (!s.clear && s.topic.needs.any(_hasGap));
  }

  // Probe direct unknowns once. Only negative evidence opens a deeper branch.
  // A same-day error on a prerequisite defers the dependent task as well.
  bool _visit(
    Evidence s,
    String root,
    String parent,
    bool record,
    Map<String, bool> visited,
  ) {
    if (visited.containsKey(s.id)) return visited[s.id]!;
    final base = parent.isNotEmpty;
    final needs = s.topic.needs;
    var blocked = false, conditional = false;
    if (!s.clear &&
        (base || focus != null || s.priority < 12 || needs.any(_hasGap))) {
      for (final req in [
        ...needs.where(_hasGap),
        ...needs.where((id) => !_hasGap(id)),
      ]) {
        final pre = _state(req);
        if (base && !s.risk && !_hasGap(req)) continue;
        if (pre.clear) {
          if (record && _inspected.add(req)) {
            path.add(RouteStep(pre, s.id, false));
          }
          continue;
        }
        if (_visit(pre, root, s.id, record, visited)) blocked = true;
        conditional = true;
      }
    }
    if (record && _inspected.add(s.id)) path.add(RouteStep(s, parent, blocked));
    _upcoming.add(s.id);
    final wait = s.issue?.wait ?? false;
    if (!blocked && !(s.topic.chapter != null && wait)) {
      _schedule(s, root, parent, conditional);
    }
    return visited[s.id] = blocked || wait;
  }

  void _schedule(Evidence s, String root, String parent, bool conditional) {
    final base = parent.isNotEmpty;
    final rows = s.rows.where((r) => r.band.anchor == null || r.ready).toList();
    final gate = base ? '学习「${_book.topics[parent]!.name}」前，' : '';
    void insert(ItemProgress row, String type, String reason, bool pending) {
      final id = row.question.id;
      if (view.seen.contains(id) || !_added.add(id)) return;
      pool.add(StudyTask(row, type, reason, root, pending));
    }

    if (base && s.uncertain) {
      if (rows.isNotEmpty) {
        insert(
          rows.first,
          '确认前置',
          '$gate先查「${s.topic.name}」。证据不足，暂不判为薄弱项。',
          conditional,
        );
      }
      return;
    }
    int rank(ItemProgress r) => r.repair
        ? 0
        : r.ready
        ? 1
        : 2;
    rows.sort(
      (a, b) => rank(a) != rank(b)
          ? rank(a).compareTo(rank(b))
          : s.rows.indexOf(a).compareTo(s.rows.indexOf(b)),
    );
    for (final row in rows) {
      final apply = row.question.tier == 2;
      final type = base
          ? '补前置'
          : row.repair
          ? '隔日复测'
          : row.ready
          ? '到期复习'
          : row.question.tier == 3
          ? '综合挑战'
          : s.risk && !apply
          ? '针对练习'
          : apply
          ? '迁移检验'
          : s.priority < 10
          ? '独立检验'
          : '学习新知';
      final detail = row.ready
          ? '${row.band.name}层换题复习 · ${row.band.type}。'
          : row.question.tier == 3
          ? '两层已通过，尝试更复杂的条件。挑战不影响前置进度。'
          : apply
          ? '换个情境，检验能否独立运用。'
          : '先做基础题，检验理解。';
      final reason =
          gate + (s.priority < 10 || base ? '${s.label}。' : '') + detail;
      insert(row, type, reason, conditional || (apply && s.rows[0].level == 0));
    }
  }
}

/// Read-only scenario. Only real submissions in [Notebook] affect progress.
/// Assume each day's initial list is completed, retaining any existing hints.
/// Calendar boundaries are local, including when the UTC offset changes.
typedef ProjectedTask = ({
  Question question,
  Topic topic,
  String type,
  bool review,
});

class ForecastDay {
  final DateTime date;
  final List<ProjectedTask> tasks;
  int get reviews => tasks.where((x) => x.review).length;
  ForecastDay(this.date, this.tasks);
}

List<ForecastDay> outlook(Catalog book, Notebook data, DateTime now) {
  final trial = Notebook()
    ..goal = data.goal
    ..scope = data.scope
    ..focus = data.focus
    ..events.addAll(data.events)
    ..hints.addAll(data.hints)
    ..checks.addAll(data.checks)
    ..scans.addAll(data.scans);
  final days = <ForecastDay>[];
  for (int n = 0; n <= 7; n++) {
    final date = DateTime(now.year, now.month, now.day + n, 12);
    final v = Progress(book, trial, date);
    final tasks = v.plan.tasks;
    if (n > 0) {
      days.add(
        ForecastDay(date, [
          for (final x in tasks)
            (
              question: x.row.question,
              topic: x.row.topic,
              type: x.type,
              review: x.row.ready,
            ),
        ]),
      );
    }
    if (n == 7) break;
    final end = DateTime(
      now.year,
      now.month,
      now.day + n + 1,
    ).millisecondsSinceEpoch;
    for (final (i, x) in tasks.indexed) {
      final q = x.row.question;
      trial.events.add(
        Attempt(
          q.id,
          q.answers.first,
          end - tasks.length + i,
          hint: trial.hinted(book, q, v.today),
          sure: true,
        ),
      );
      trial.hints.remove(q.id);
    }
  }
  return days;
}
