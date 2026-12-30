import 'dart:convert';
import 'dart:math';

part 'planner.dart';
part 'rotation.dart';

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
  final String? method, sharedWith;
  final int tier, form;
  String get tierName => const ['基础', '迁移', '挑战'][tier - 1];
  String get kind => '$tierName题 · $form/4';
  String get format => options.isEmpty ? '填空' : '选择';
  final List<String> answers, options;
  final Map<String, String> traps;
  Question(Json v)
    : method = v['method'],
      sharedWith = v['sharedWith'],
      tier = v['tier'],
      form = v['form'],
      id = v['id'],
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
  bool drill;
  List<int>? carry;
  Attempt(
    this.id,
    this.input,
    this.at, {
    required this.hint,
    required this.sure,
    this.cause = '',
    this.drill = false,
  });
  DateTime get time => DateTime.fromMillisecondsSinceEpoch(at);
  Json toJson() => {
    'id': id,
    'input': input,
    'at': at,
    'hint': hint,
    'sure': sure,
    'cause': cause,
    if (drill) 'drill': true,
    if (carry != null) 'carry': carry,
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
  // Local pairing evidence is excluded from exported coursework.
  Json anki = {};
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
      check(!evt.containsKey('drill') || evt['drill'] is bool);
      final e = Attempt(
        evt['id'],
        evt['input'],
        evt['at'],
        hint: evt['hint'],
        sure: evt['sure'],
        cause: evt['cause'],
        drill: evt['drill'] ?? false,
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
      if (evt.containsKey('carry')) {
        final forms = evt['carry'];
        check(
          (e.hint || !q!.accepts(e.input)) &&
              forms is List &&
              forms.length <= 2 &&
              forms.every((x) => x is int && x > 0 && x <= 4),
        );
        e.carry = List<int>.from(forms);
      }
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

  bool hinted(Catalog book, Question q, int today) =>
      hints.containsKey(q.id) ||
      book.topics[parentOf(q.id)]!.items.any(
        (item) => item.tier == q.tier && hints[item.id] == today,
      );

  Attempt record(
    Catalog book,
    Question q,
    String input, {
    required bool hint,
    required bool sure,
    required DateTime now,
    bool drill = false,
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
      hint: hint || hinted(book, q, localDay(now)),
      sure: sure,
      drill: drill,
    );
    current = parentOf(q.id);
    events.add(e);
    hints.remove(q.id);
    if (events.length > 6000 &&
        (events.length % 500 == 1 ||
            events.length > book.questions.length * 7)) {
      final keep = Progress(book, this, now).compact();
      events
        ..clear()
        ..addAll(keep);
    }
    return e;
  }
}
