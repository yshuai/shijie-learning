import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:study/academy.dart';
import 'package:study/journal.dart';
import 'package:study/week.dart';

void main() {
  final book = Catalog.parse(File('assets/course.json').readAsStringSync());
  final fixture =
      jsonDecode(File('test/contract.json').readAsStringSync()) as Json;
  final root = DateTime(2026, 6, 1, 12);
  DateTime day(int n) => DateTime(root.year, root.month, root.day + n, 12);
  final a = book.questions.values.first, b = book.questions.values.elementAt(1);

  test('unit aliases and the case-sensitive bit/byte distinction', () {
    final shared =
        jsonDecode(File('test/units.json').readAsStringSync()) as List;
    for (final row in shared) {
      expect(
        book.questions[row[0]]!.accepts(row[1]),
        row[2],
        reason: row.toString(),
      );
    }
    final all =
        jsonDecode(File('assets/course.json').readAsStringSync())['aliases']
            as Json;
    for (final entry in all.entries) {
      expect(
        strings(entry.value).every(book.questions[entry.key]!.accepts),
        isTrue,
        reason: entry.key,
      );
    }
    expect(
      book.questions['junior.computing.transfer.1']!.diagnosis('24.0 MB'),
      contains('字节'),
    );
  });

  test('all bundled items, choices, aliases and truth assignments', () {
    expect(book.units.length, 44);
    expect(book.topics.length, 623);
    expect(book.questions.length, 12 * book.topics.length);
    for (final t in book.topics.values) {
      expect(t.related, isNotEmpty);
      for (final other in t.related) {
        expect(
          book.topics[other.id]!.related.any(
            (r) => r.id == t.id && r.ask == other.ask,
          ),
          isTrue,
        );
      }
    }
    final d = Notebook();
    for (final q in book.questions.values) {
      expect(q.answers.every(q.accepts), isTrue, reason: q.ask);
      if (q.options.isEmpty) {
        expect(q.traps, isNotEmpty, reason: q.ask);
      } else {
        expect(q.traps.keys.toSet(), q.options.skip(1).toSet(), reason: q.ask);
      }
      for (final entry in q.traps.entries) {
        expect(q.accepts(entry.key), isFalse, reason: q.ask);
        expect(q.diagnosis(entry.key), entry.value);
        expect(q.diagnosis(q.answers.first), isNull);
      }
      if (q.id == 'senior.computing.precision.2') {
        expect(q.diagnosis('８０．０ ％'), contains('分母'));
      }
      if (q.id == 'junior.english.passive.1') {
        expect(q.diagnosis('wasbuilt'), contains('空格'));
      }
      expect(q.options.skip(1).any(q.accepts), isFalse);
      expect(q.accepts(''), isFalse);
      d.record(book, q, q.answers.first, hint: false, sure: true, now: root);
    }
    final p = Progress(book, d, day(1));
    expect(p.completed, 44);
    expect(p.passed, book.topics.length);
    expect(p.retained, 0);
    expect(p.due.length, book.topics.length * 3);
    for (final q in book.questions.values) {
      d.record(book, q, q.answers.first, hint: false, sure: true, now: day(1));
    }
    expect(Progress(book, d, day(2)).retained, book.topics.length);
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
    expect(jsonDecode(jsonEncode(data)), {
      ...fixture['saved'] as Json,
      'focus': '',
      'scans': {},
    });
    final wanted = fixture['expected'];
    final p = Progress(book, data, day(wanted['today']));
    // Old repeat-only corrections no longer waive the new-question check.
    expect(p.passed, 0);
    expect(p.by[wanted['first']]!.level, 0);
    expect(p.by[wanted['first']]!.band.next.question.form, 2);
    // The legacy answers survive. The first unstudied chapter now follows textbook order.
    expect(p.next.question.id, 'senior.chinese.image.1');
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
        book,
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
    void variant(Question q, int n) {
      final band = Progress(book, d, day(n)).by[q.id]!.band;
      record(band.next.question, n);
    }

    record(a, 1);
    expect(Progress(book, d, day(1)).passed, 0);
    variant(a, 1);
    variant(b, 1);
    record(b, 1);
    expect(Progress(book, d, day(1)).passed, 1);
    expect(Progress(book, d, day(1)).by[b.id]!.level, 2);
    expect(Progress(book, d, day(1)).retained, 0);
    variant(a, 2);
    expect(Progress(book, d, day(2)).retained, 1);
    d.hints[a.id] = localDay(day(3));
    record(a, 3);
    expect(d.events.last.hint, true);
    record(a, 3);
    expect(Progress(book, d, day(3)).passed, 0);
    variant(a, 4);
    expect(Progress(book, d, day(4)).passed, 1);
  });

  test(
    'compacting 6001 attempts preserves spacing and same-day corrections',
    () {
      final d = Notebook(), items = book.questions.values.toList();
      for (int i = 0; i < 6000; i++) {
        final q = items[i % items.length];
        d.record(
          book,
          q,
          i == 0 ? q.options[1] : q.answers.first,
          hint: q == b,
          sure: true,
          now: parentOf(q.id) == parentOf(a.id)
              ? root
              : day(61 * (i ~/ items.length)),
        );
      }
      final before = Progress(book, d, root);
      d.record(book, a, a.answers.first, hint: false, sure: true, now: root);
      expect(d.events.length, lessThanOrEqualTo(book.questions.length * 7));
      final after = Progress(book, Notebook.read(jsonEncode(d), book), root);
      expect(after.by[a.id]!.own, isFalse);
      expect(after.by[a.id]!.repair, isTrue);
      for (final q in items) {
        final old = before.by[q.id]!, current = after.by[q.id]!;
        expect(current.level, old.level, reason: q.id);
        expect(current.due, old.due, reason: q.id);
        expect(current.repair, old.repair, reason: q.id);
      }
    },
  );

  test(
    'seven-day window separates volume, first answers, transfer and feedback',
    () {
      final d = Notebook(), items = book.questions.values.toList();
      void answer(
        int index,
        int when, {
        bool miss = false,
        bool sure = true,
        bool hint = false,
      }) {
        final q = items[index];
        d.record(
          book,
          q,
          miss ? q.options[1] : q.answers.first,
          hint: hint,
          sure: sure,
          now: day(when),
        );
      }

      answer(14, -7);
      answer(0, -6);
      answer(1, -4, miss: true);
      answer(1, -4);
      answer(4, -3);
      answer(12, -2, hint: true);
      answer(36, 0, miss: true, sure: false);
      answer(14, 0);
      answer(24, 1);
      final w = WeekSummary(Progress(book, d, root));
      expect(w.days.map((v) => v.count), [1, 0, 2, 1, 1, 0, 2]);
      expect(
        [
          w.total,
          w.active,
          w.n,
          w.hits,
          w.misses,
          w.assisted,
          w.sure,
          w.blind,
          w.gaps,
        ],
        [7, 5, 5, 2, 2, 1, 3, 1, 1],
      );
      // A resolved transfer error stays visible, after the open mistakes.
      expect(w.focus.map((f) => f.rank), [2, 3, 0]);
      expect(w.focus.last.action, '后来已通过隔日新题');
      expect(w.focus.first.row.recovery, isNull);
      expect(w.units.values.first.total, 4);
      expect(WeekSummary(Progress(book, Notebook(), root)).total, 0);
    },
  );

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
      restored.data.notes[book.topics.keys.first] = '本地测试笔记';
      await restored.flush();
      await restored.replace(Notebook());
      expect(
        Notebook.read(await file.backup.readAsString(), book).notes,
        isEmpty,
      );
      await file.file.writeAsBytes([0xff, 0xfe]);
      final reset = await Journal.fromLocal(book, file);
      expect(reset.data.notes, isEmpty);
      expect(reset.data.goal, 5);
      expect(reset.warning, contains('上一次有效存档'));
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
    expect(book.rubric.first.signal('我认为……。我认为可以保留复议。'), '我认为');
    expect(
      book.rubric.every((r) => r.signal('我认为……。因为。。。有人会说！！！如果？！') == null),
      isTrue,
    );
  });
}
