import 'dart:convert';
import 'dart:math';

part 'planner.dart';

typedef Json = Map<String, dynamic>;
const formatName = 'shijie.study.v1';
const planOptions = [3, 5, 10, 15, 20];
const reviewIntervals = [1, 3, 7, 14, 30, 60];
const reasons = ['概念混淆', '漏看条件', '推理断步', '计算或拼写', '拿不准，猜的'];

int localDay(DateTime local) {
  final d = local.toLocal();
  return DateTime.utc(d.year, d.month, d.day).millisecondsSinceEpoch ~/
      Duration.millisecondsPerDay;
}

String parentOf(String id) => id.substring(0, id.lastIndexOf('.'));
String normalize(String s, {bool words = false}) {
  final compact = s
      .trim()
      .replaceAllMapped(
        RegExp('[！-～]'),
        (m) => String.fromCharCode(m[0]!.codeUnitAt(0) - 65248),
      )
      .replaceAll(RegExp('[‘’]'), "'")
      .replaceAll(RegExp('[−–﹣]'), '-')
      .replaceAllMapped(RegExp(r'(\d)\s+(?=\d)'), (m) => '${m[1]}·')
      .replaceAll(RegExp(r'\s+'), words ? ' ' : '');
  // Case changes the meaning of bit and byte symbols.
  final text =
      !words &&
          RegExp(
            r'^[+-]?[\d.]+(?:[KMGT]i?)?B(?:/s|ps)?$',
            caseSensitive: false,
          ).hasMatch(compact)
      ? compact
      : compact.toLowerCase();
  return text
      .replaceFirstMapped(RegExp(r'^([+-]?)\.'), (m) => '${m[1]}0.')
      .replaceFirstMapped(RegExp(r'^\+(\d)'), (m) => m[1]!)
      .replaceFirstMapped(RegExp(r'^(-?\d+)\.0+(?=$|[^\d.])'), (m) => m[1]!)
      .replaceFirstMapped(
        RegExp(r'^(-?\d+\.\d*?[1-9])0+(?=$|[^\d.])'),
        (m) => m[1]!,
      );
}

List<T> _read<T>(Json v, String key, T Function(Json) f) =>
    (v[key] as List).cast<Json>().map(f).toList(growable: false);
List<String> strings(dynamic v) => (v as List).cast<String>().toList();

class Question {
  final String id, ask, why;
  final List<String> answers, options;
  final Map<String, String> traps;
  Question(Json v)
    : id = v['id'],
      ask = v['ask'],
      why = v['why'],
      answers = strings(v['answers']),
      options = strings(v['options']),
      traps = (v['traps'] as Map).cast<String, String>();
  List<String> _aliases = const [];
  late final _accepted = {
    ...answers,
    ..._aliases,
  }.map((a) => normalize(a, words: id.contains('.english.'))).toSet();
  bool accepts(String input) => options.isEmpty
      ? _accepted.contains(normalize(input, words: id.contains('.english.')))
      : answers.contains(input);

  String? diagnosis(String input) {
    if (traps.containsKey(input)) return traps[input];
    if (options.isNotEmpty || accepts(input)) return null;
    final words = id.contains('.english.');
    final err = normalize(input, words: words);
    for (final entry in traps.entries) {
      if (normalize(entry.key, words: words) == err) return entry.value;
    }
    if (words && answers.any((a) => normalize(a) == normalize(input))) {
      return '检查单词之间的空格，按英语短语的正常写法分词。';
    }
    return null;
  }
}

class Connection {
  final String id, ask;
  Connection(Json v) : id = v['id'], ask = v['ask'];
}

class Topic {
  final List<Connection> related;
  final String id, name, lesson, example, hint;
  final String? chapter;
  final List<String> needs;
  final List<Question> items;
  Topic(Json v)
    : id = v['id'],
      name = v['name'],
      lesson = v['lesson'],
      example = v['example'],
      hint = v['hint'],
      chapter = v['chapter'],
      needs = v.containsKey('needs') ? strings(v['needs']) : const [],
      related = _read(v, 'related', Connection.new),
      items = _read(v, 'items', Question.new);
}

class DiagnosticQuestion {
  final String topic, ask, why;
  final List<String> options;
  DiagnosticQuestion(Json v)
    : topic = v['topic'],
      ask = v['ask'],
      why = v['why'],
      options = strings(v['options']);
}

class Unit {
  final String id, name, goal;
  final List<Topic> topics;
  final DiagnosticQuestion check;
  Unit(Json v)
    : id = v['id'],
      name = v['name'],
      goal = v['goal'],
      topics = _read(v, 'topics', Topic.new),
      check = DiagnosticQuestion(v['check']);
  int get target => (topics.length * 0.8).ceil();
}

class Track {
  final String id, name, tag, intro;
  final List<Unit> units;
  Track(Json v)
    : id = v['id'],
      name = v['name'],
      tag = v['tag'],
      intro = v['intro'],
      units = _read(v, 'units', Unit.new);
  Iterable<Topic> get topics => units.expand((u) => u.topics);
}

class Prompt {
  final String id, name, ask, a, b, probe;
  Prompt(Json v)
    : id = v['id'],
      name = v['name'],
      ask = v['ask'],
      a = v['a'],
      b = v['b'],
      probe = v['probe'];
}

class Criterion {
  final String id, name, check, cue;
  final List<String> markers;
  Criterion(Json v)
    : id = v['id'],
      name = v['name'],
      check = v['check'],
      cue = v['cue'],
      markers = strings(v['markers']);
  String? signal(String text) {
    for (final m in markers) {
      for (final occurrence in m.allMatches(text)) {
        final tail = text
            .substring(occurrence.end)
            .split(RegExp(r'[。！？；\n.!?;]'))
            .first
            .replaceAll(RegExp(r'[^\u3400-\u9fffA-Za-z0-9]'), '');
        if (tail.length >= 3) return m;
      }
    }
    return null;
  }
}

class ProofCase {
  final List<bool> inputs, results;
  final bool result, counter;
  ProofCase(Json v)
    : inputs = (v['inputs'] as List).cast<bool>(),
      results = (v['results'] as List).cast<bool>(),
      result = v['result'],
      counter = v['counter'];
}

class Proof {
  final String id, name, ask, legend, conclusion, why;
  final List<String> vars, premises;
  final List<ProofCase> rows;
  Proof(Json v)
    : id = v['id'],
      name = v['name'],
      ask = v['ask'],
      legend = v['legend'],
      conclusion = v['conclusion'],
      why = v['why'],
      vars = strings(v['vars']),
      premises = strings(v['premises']),
      rows = _read(v, 'rows', ProofCase.new);
  bool get valid => rows.every((row) => !row.counter);
}

class Catalog {
  late final Curriculum school;
  final List<Track> tracks;
  final List<Proof> proofs;
  final List<Prompt> prompts;
  final List<Criterion> rubric;
  final int examples;
  final Map<String, Unit> units = {};
  final Map<String, Topic> topics = {};
  final Map<String, Question> questions = {};
  final Map<String, Track> track = {};
  Catalog(Json v)
    : tracks = _read(v, 'tracks', Track.new),
      proofs = _read(v, 'proofs', Proof.new),
      prompts = _read(v, 'prompts', Prompt.new),
      rubric = _read(v, 'rubric', Criterion.new),
      examples = v['examples'] {
    if (v['version'] != 1) throw const FormatException('课程包版本不匹配');
    for (final tr in tracks) {
      track[tr.id] = tr;
      for (final u in tr.units) {
        units[u.id] = u;
        for (final t in u.topics) {
          topics[t.id] = t;
          for (final q in t.items) {
            questions[q.id] = q;
          }
        }
      }
    }
    for (final entry in (v['aliases'] as Json).entries) {
      questions[entry.key]!._aliases = strings(entry.value);
    }
    school = Curriculum(this, v);
  }
  factory Catalog.parse(String text) => Catalog(jsonDecode(text) as Json);
}

class Attempt {
  final String id, input;
  final bool hint, sure;
  final int at;
  String cause;
  Attempt(
    this.id,
    this.input,
    this.at, {
    required this.hint,
    required this.sure,
    this.cause = '',
  });
  DateTime get time => DateTime.fromMillisecondsSinceEpoch(at);
  Json toJson() => {
    'id': id,
    'input': input,
    'at': at,
    'hint': hint,
    'sure': sure,
    'cause': cause,
  };
}

class Draft {
  String text;
  final Set<String> ticks;
  Draft([this.text = '', Set<String>? checked]) : ticks = checked ?? {};
  Json toJson() => {'text': text, 'ticks': ticks.toList()};
}

/// A separate, single sample per unit. No diagnostic result can award credit
/// on a practice question, or count against an established review streak.
class ProbeAnswer {
  final Unit unit;
  final String input;
  final bool sure;
  ProbeAnswer(this.unit, this.input, this.sure) {
    if (input.isEmpty ? sure : !unit.check.options.contains(input)) {
      throw const FormatException('无效的摸底答案');
    }
  }
  bool get correct => input == unit.check.options.first;
  int get rank => _rank(input, sure, unit.check.options.first);
  String get label => _labels[rank];
  Json toJson() => {'id': unit.id, 'input': input, 'sure': sure};
}

List<ProbeAnswer> byPriority(Iterable<ProbeAnswer> log) => [
  for (int i = 0; i <= 4; i++) ...log.where((v) => v.rank == i),
];

/// Interchange format. Stored answers are evidence, never trusted scores.
class Notebook {
  int goal = 5;
  String scope = '', current = '', focus = '';
  final List<Attempt> events = [];
  final Set<String> marks = {}, proofs = {};
  final Map<String, int> hints = {};
  final Map<String, String> notes = {};
  final Map<String, Draft> writing = {};
  final Map<String, List<ProbeAnswer>> checks = {};
  final Map<String, ScanAnswer> scans = {};
  void setGoal(StudyGroup? group) {
    focus = group?.key ?? '';
    if (group != null) scope = group.scope;
  }

  void setScope(String id) {
    scope = id;
    focus = '';
  }

  int get probeCount => checks.values.fold(
    scans.length,
    (count, answers) => count + answers.length,
  );
  String get summary =>
      '${events.length} 条作答、$probeCount 道摸底、${proofs.length} 组推理、${marks.length} 个收藏、${notes.length} 篇笔记、${writing.length} 篇短论';
  Json toJson() => {
    'format': formatName,
    'events': events,
    'marks': marks.toList(),
    'proofs': proofs.toList(),
    'notes': notes,
    'writing': writing,
    'checks': checks,
    'scans': scans,
    'focus': focus,
    'hints': hints,
    'current': current,
    'scope': scope,
    'goal': goal,
  };
  Notebook();
  factory Notebook.read(String body, Catalog book) {
    void check(bool b) {
      if (!b) throw const FormatException('学习档案内容有误');
    }

    Set<String> ids(dynamic raw, Iterable<String> all) {
      final list = strings(raw);
      check(list.length <= all.length && list.every(all.contains));
      return list.toSet();
    }

    final v = jsonDecode(body) as Json;
    final d = Notebook();
    check(v['format'] == formatName && planOptions.contains(v['goal']));
    d.goal = v['goal'];
    d.scope = v['scope'];
    d.current = v['current'];
    check(d.scope == '' || book.track.containsKey(d.scope));
    check(d.current == '' || book.topics.containsKey(d.current));
    if (v.containsKey('focus')) {
      d.focus = v['focus'];
      check(d.focus == '' || book.school.groups[d.focus]?.scope == d.scope);
    }
    if (v.containsKey('scans')) {
      for (final entry in (v['scans'] as Json).entries) {
        final c = book.school.chapters[entry.key];
        check(c != null);
        final e = entry.value as Json;
        d.scans[entry.key] = ScanAnswer(c!, e['input'], e['sure'], e['at']);
      }
    }
    d.marks.addAll(ids(v['marks'], book.topics.keys));
    d.proofs.addAll(ids(v['proofs'], book.proofs.map((p) => p.id)));
    final checks = v.containsKey('checks')
        ? v['checks'] as Json
        : <String, dynamic>{};
    for (final entry in checks.entries) {
      final track = book.track[entry.key];
      final rows = (entry.value as List).cast<Json>();
      check(track != null && rows.length <= track.units.length);
      d.checks[entry.key] = [
        for (final (i, row) in rows.indexed)
          if (row['id'] == track!.units[i].id)
            ProbeAnswer(track.units[i], row['input'], row['sure'])
          else
            throw const FormatException('摸底题目顺序有误'),
      ];
    }
    final raw = v['events'] as List;
    check(
      raw.length <=
          max(6000, book.questions.length * (reviewIntervals.length + 1)),
    );
    for (final evt in raw.cast<Json>()) {
      final e = Attempt(
        evt['id'],
        evt['input'],
        evt['at'],
        hint: evt['hint'],
        sure: evt['sure'],
        cause: evt['cause'],
      );
      final q = book.questions[e.id];
      check(
        q != null &&
            e.at >= 0 &&
            e.at <= 4102444800000 &&
            e.input.trim().isNotEmpty &&
            e.input.length <= 160 &&
            (q.options.isEmpty || q.options.contains(e.input)) &&
            (e.cause.isEmpty || reasons.contains(e.cause)),
      );
      d.events.add(e);
    }
    d.notes.addAll((v['notes'] as Map).cast<String, String>());
    check(
      d.notes.entries.every(
        (e) => book.topics.containsKey(e.key) && e.value.length <= 800,
      ),
    );
    d.hints.addAll((v['hints'] as Map).cast<String, int>());
    check(
      d.hints.entries.every(
        (e) =>
            book.questions.containsKey(e.key) &&
            e.value >= 0 &&
            e.value <= 50000,
      ),
    );
    (v['writing'] as Json).forEach((id, value) {
      final String text = value['text'];
      check(book.prompts.any((p) => p.id == id) && text.length <= 2500);
      d.writing[id] = Draft(
        text,
        ids(value['ticks'], book.rubric.map((r) => r.id)),
      );
    });
    return d;
  }

  Attempt record(
    Catalog book,
    Question q,
    String input, {
    required bool hint,
    required bool sure,
    required DateTime now,
  }) {
    final response = input.trim();
    if (response.isEmpty ||
        response.length > 160 ||
        (q.options.isNotEmpty && !q.options.contains(response))) {
      throw const FormatException('请先填写有效答案');
    }
    final e = Attempt(
      q.id,
      response,
      now.millisecondsSinceEpoch,
      hint: hint || hints[q.id] == localDay(now),
      sure: sure,
    );
    current = parentOf(q.id);
    events.add(e);
    hints.remove(q.id);
    if (events.length > 6000) {
      // Keep changes to the schedule even when the most recent attempts
      // are a long series of corrections on the same day.
      final replay = Progress(book, Notebook(), now);
      final all = <String, List<int>>{}, steps = <String, List<int>>{};
      for (final (i, ev) in events.indexed) {
        (all[ev.id] ??= []).add(i);
        if (replay.by[ev.id]!.apply(ev)) (steps[ev.id] ??= []).add(i);
      }
      final selected = <int>{};
      final extras = <int>[];
      for (final entry in all.entries) {
        final log = entry.value, important = steps[entry.key]!;
        final critical = {
          log.last,
          ...important.reversed.take(reviewIntervals.length),
        };
        selected.addAll(critical);
        extras.addAll(
          (log.length <= 14 ? log : important).reversed
              .where((i) => !critical.contains(i))
              .take(14 - critical.length),
        );
      }
      extras.sort((a, b) => b.compareTo(a));
      selected.addAll(extras.take(max(0, 5500 - selected.length)));
      final keep = [
        for (final (i, ev) in events.indexed)
          if (selected.contains(i)) ev,
      ];
      events
        ..clear()
        ..addAll(keep);
    }
    return e;
  }
}

class ItemProgress {
  final Track track;
  final Unit unit;
  final Topic topic;
  final Question question;
  final int today;
  int level = 0, due = 0, blocked = -1, wrong = 0;
  bool ok = false, own = false;
  Attempt? last;
  ItemProgress(this.track, this.unit, this.topic, this.question, this.today);
  bool get ready => last != null && today >= due;
  bool get repair => last != null && level == 0;
  bool get wait => repair && !ready;
  String get label => last == null
      ? '未练习'
      : ready
      ? '今日复习'
      : repair
      ? (ok ? '明日再测' : '待订正')
      : level >= 2
      ? '已巩固'
      : '独立答对';
  bool apply(Attempt e) {
    final when = localDay(e.time);
    ok = question.accepts(e.input);
    own = ok && !e.hint && blocked != when;
    final advance = own && (level == 0 || when >= due);
    if (!ok || e.hint) {
      level = 0;
      due = when + 1;
      blocked = when;
      if (!ok) wrong++;
    } else if (advance) {
      level = min(reviewIntervals.length, level + 1);
      due = when + reviewIntervals[level - 1];
    }
    last = e;
    return !ok || e.hint || advance;
  }

  String get title => !ok
      ? (last!.sure ? '很有把握，仍有偏差' : '这一步需要回看')
      : !own
      ? (last!.hint ? '借助提示答对' : '已订正')
      : level > 1
      ? '复习通过'
      : '独立答对';
  String get feedback {
    if (!ok) {
      return '${question.diagnosis(last!.input) ?? topic.hint} 即时重做算订正，明天再独立检验。';
    }
    if (!own) return '这次已记录为练习。明天不看提示再答一次，才能独立通过。';
    final prefix = last!.sure ? '' : '这次拿不准但答对了，试着复述理由。';
    return prefix + (due > today ? '安排在 ${due - today} 天后复习。' : '可以开始独立复习。');
  }
}

/// Recompute from answers after every import. The client can grade offline
/// and share a file with the browser without transferring an opaque score.
class Progress {
  late final LearningPlan plan = LearningPlan(this);
  final Catalog book;
  final Notebook data;
  final int today;
  final Map<String, ItemProgress> by = {};
  final List<ItemProgress> due = [], repairs = [];
  final Set<String> seen = {}, good = {};
  int independent = 0, totalWrong = 0, confidentWrong = 0;
  Progress(this.book, this.data, DateTime now) : today = localDay(now) {
    for (final track in book.tracks) {
      for (final u in track.units) {
        for (final t in u.topics) {
          for (final q in t.items) {
            by[q.id] = ItemProgress(track, u, t, q, today);
          }
        }
      }
    }
    for (final e in data.events) {
      final row = by[e.id]!..apply(e);
      if (!row.ok) {
        totalWrong++;
        if (e.sure) confidentWrong++;
      }
      if (row.own) independent++;
      if (localDay(e.time) == today) {
        seen.add(e.id);
        if (row.own) good.add(e.id);
      }
    }
    final order = {for (final (i, id) in by.keys.indexed) id: i};
    for (final row in by.values) {
      if (row.ready) due.add(row);
      if (row.repair) repairs.add(row);
    }
    int flag(bool b) => b ? 1 : 0;
    int compare(int a, int b, ItemProgress x, ItemProgress y) => a != 0
        ? a
        : b != 0
        ? b
        : order[x.question.id]!.compareTo(order[y.question.id]!);
    due.sort(
      (a, b) => compare(a.due - b.due, flag(b.repair) - flag(a.repair), a, b),
    );
    repairs.sort(
      (a, b) => compare(
        flag(b.last!.sure) - flag(a.last!.sure),
        b.last!.at - a.last!.at,
        a,
        b,
      ),
    );
  }
  List<ItemProgress> pair(Topic t) => t.items.map((q) => by[q.id]!).toList();
  int score(Topic t) => pair(t).where((r) => r.level > 0).length;
  bool touched(Topic t) => t.items.any((q) => by[q.id]!.last != null);
  bool pass(Topic t) => score(t) == 2;
  bool stable(Topic t) => pair(t).every((r) => r.level >= 2);
  int unitPass(Unit u) => u.topics.where(pass).length;
  bool done(Unit u) => unitPass(u) >= u.target;
  int get passed => book.topics.values.where(pass).length;
  int get retained => book.topics.values.where(stable).length;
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
    final rows = pair(t);
    return rows.where((r) => r.ready).firstOrNull ??
        rows.where((r) => r.last == null).firstOrNull ??
        rows.where((r) => r.repair).firstOrNull ??
        rows.first;
  }

  ItemProgress get next =>
      plan.pool.firstOrNull?.row ?? nextFor(plan.leader.topic);
}
