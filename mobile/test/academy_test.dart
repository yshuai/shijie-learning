import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:study/academy.dart';
import 'package:study/journal.dart';

void main() {
  final book = Catalog.parse(File('assets/course.json').readAsStringSync());
  final fixture =
      jsonDecode(File('test/contract.json').readAsStringSync()) as Json;
  final root = DateTime(2026, 6, 1, 12);
  DateTime day(int n) => DateTime(root.year, root.month, root.day + n, 12);
  final a = book.questions.values.first, b = book.questions.values.elementAt(1);

  test('all bundled items, choices, aliases and truth assignments', () {
    expect(book.units.length, 44);
    expect(book.topics.length, 172);
    expect(book.questions.length, 344);
    final d = Notebook();
    for (final q in book.questions.values) {
      expect(q.answers.every(q.accepts), isTrue, reason: q.ask);
      expect(q.options.skip(1).any(q.accepts), isFalse);
      expect(q.accepts(''), isFalse);
      d.record(q, q.answers.first, hint: false, sure: true, now: root);
    }
    final p = Progress(book, d, day(1));
    expect(p.completed, 44);
    expect(p.passed, 172);
    expect(p.retained, 0);
    expect(p.due.length, 344);
    for (final q in book.questions.values) {
      d.record(q, q.answers.first, hint: false, sure: true, now: day(1));
    }
    expect(Progress(book, d, day(2)).retained, 172);
    for (final proof in book.proofs) {
      expect(proof.rows.length, 1 << proof.vars.length);
      for (final row in proof.rows) {
        expect(row.counter, row.results.every((v) => v) && !row.result);
      }
    }
    for (final pair in fixture['inputs']) {
      expect(
        book.questions[pair[0]]!.accepts(pair[1]),
        pair[2],
        reason: pair[0],
      );
    }
  });

  test('JS-created fixture round trips and schedules the same topic', () {
    final data = Notebook.read(jsonEncode(fixture['saved']), book);
    expect(jsonDecode(jsonEncode(data)), fixture['saved']);
    final wanted = fixture['expected'];
    final p = Progress(book, data, day(wanted['today']));
    expect(p.passed, wanted['pass']);
    expect(p.by[wanted['first']]!.level, wanted['level']);
    expect(p.next.question.id, wanted['next']);
    expect(p.confidentWrong, 1);
    expect(data.notes.values.first, contains('<b>'));
    expect(data.writing['fair']!.ticks.length, 2);
    expect(p.diagnostic(book.track['logic']!).length, 12);
    expect(p.weakSpot, isNull);
    data.scope = '';
    final log = byPriority(p.diagnostic(book.track['logic']!));
    expect(log.take(5).map((a) => a.rank), [0, 1, 2, 3, 4]);
    expect(p.weakSpot!.topic.id, log.first.unit.check.topic);
  });

  test('wrong and helped attempts stay in remediation until another day', () {
    final d = Notebook();
    void record(Question q, int n, {bool bad = false, bool hint = false}) {
      d.record(
        q,
        bad ? q.options[1] : q.answers.first,
        hint: hint,
        sure: true,
        now: day(n),
      );
    }

    record(a, 0, bad: true);
    record(a, 0);
    record(b, 0);
    expect(Progress(book, d, root).passed, 0);
    expect(Progress(book, d, root).repairs.length, 1);
    expect(Progress(book, d, day(1)).due.length, 2);
    record(a, 1);
    record(b, 1);
    record(b, 1);
    expect(Progress(book, d, day(1)).passed, 1);
    expect(Progress(book, d, day(1)).by[b.id]!.level, 2);
    expect(Progress(book, d, day(1)).retained, 0);
    record(a, 2);
    expect(Progress(book, d, day(2)).retained, 1);
    d.hints[a.id] = localDay(day(3));
    record(a, 3);
    expect(d.events.last.hint, true);
    record(a, 3);
    expect(Progress(book, d, day(3)).passed, 0);
    record(a, 4);
    expect(Progress(book, d, day(4)).passed, 1);
  });

  test('invalid files are rejected before restoration', () {
    final valid = jsonEncode(fixture['saved']);
    for (final mutate in <void Function(Json)>[
      (d) => d['goal'] = 8,
      (d) => d['scope'] = 'mystery',
      (d) => d['checks']['logic'][0]['id'] = 'unknown',
      (d) => d['checks']['logic'][1]['sure'] = true,
      (d) => d['checks']['logic'][0]['input'] = 'unknown',
      (d) => d['proofs'] = ['unknown'],
      (d) => d['events'][0]['id'] = 'wrong.q',
      (d) => d['events'][0]['sure'] = 'true',
      (d) => d['events'][0]['at'] = -1,
      (d) => d['hints'] = {'unknown': 1},
      (d) => d['notes'] = {'x': 42},
      (d) => d['writing']['fair']['ticks'] = ['unknown'],
    ]) {
      final saved = jsonDecode(valid) as Json;
      mutate(saved);
      expect(() => Notebook.read(jsonEncode(saved), book), throwsA(anything));
    }
  });

  test(
    'local file handles queued writes and recovers the previous save',
    () async {
      final dir = await Directory.systemTemp.createTemp('shijie-tests');
      addTearDown(() => dir.delete(recursive: true));
      final file = LocalFile(dir);
      final j = await Journal.fromLocal(book, file);
      j.data.goal = 10;
      j.update();
      j.data.goal = 15;
      j.update();
      j.data.goal = 20;
      await j.flush();
      expect((await Journal.fromLocal(book, file)).data.goal, 20);
      await file.file.writeAsString('{');
      final restored = await Journal.fromLocal(book, file);
      expect(restored.data.goal, 15);
      expect(restored.warning, isNotNull);
      expect(dir.listSync().any((f) => f.path.contains('broken')), isTrue);
      await restored.flush();
      expect((await Journal.fromLocal(book, file)).data.goal, 15);
    },
  );

  test('structural signals are advisory and separate from human ticks', () {
    const text = '我认为应当补考，因为平时也可能失误。有人会说这样不公平，但可统一机会。如果没有监考就应暂缓。';
    expect(book.rubric.every((r) => r.signal(text) != null), isTrue);
    expect(book.rubric.every((r) => r.signal('我觉得很有意思。') == null), isTrue);
    expect(
      book.rubric.every((r) => r.signal('我认为。因为。有人会说。如果。') == null),
      isTrue,
    );
    expect(Draft(text).ticks, isEmpty);
  });
}
