import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:study/academy.dart';
import 'package:study/week.dart';

void main() {
  final book = Catalog.parse(File('assets/course.json').readAsStringSync());
  final cases = (jsonDecode(
    File('test/rotation_cases.json').readAsStringSync(),
  ) as List).cast<Json>();
  DateTime date(int offset) => DateTime(2026, 6, 1 + offset, 12);
  final firstDay = localDay(date(0));
  Map<String, int> count(TestCount x) => {'n': x.n, 'hits': x.hits};
  const id = 'junior.math.absolute';
  final t = book.topics[id]!;
  for (final c in cases) {
    test('Web / WeChat / Flutter · ${c['label']}', () {
      final raw = c['saved'] as Json;
      for (final evt in raw['events'] as List) {
        evt['at'] = date(evt['at']).millisecondsSinceEpoch;
      }
      (raw['hints'] as Json).updateAll((k, v) => firstDay + (v as int));
      final d = Notebook.read(jsonEncode(raw), book);
      final v = Progress(book, d, date(c['day']));
      final w = WeekSummary(v);
      final result = v.events.isEmpty ? null : v.by[v.events.last.id]!;
      expect({
        'score': v.score(t),
        'mastery': v.mastery(t),
        'stable': v.stable(t),
        'verified': v.verified(t),
        'touched': v.used(t),
        'challenge': v.challenges,
        'next': v.nextFor(t).question.id,
        'bands': [
          for (final r in v.bands(t))
            [
              r.next.question.id,
              r.type,
              r.label,
              r.level,
              r.anchor == null ? null : r.due - firstDay,
              r.repair,
              r.corrected,
              r.problem?.id ?? '',
              r.another?.id ?? '',
              r.proof?.id ?? '',
              r.used,
              r.practice.question.id,
              r.next.preview,
              r.practice.preview,
              r.actionLabel,
              r.next.guide,
              [for (final slot in r.forms) slot.status],
            ],
        ],
        'due': [for (final r in v.due) r.question.id],
        'repairs': [for (final r in v.repairs) r.question.id],
        'tasks': [
          for (final x in v.plan.tasks) [x.row.question.id, x.type],
        ],
        'history': [
          for (final e in v.events)
            [
              e.id,
              e.ok,
              e.own,
              e.swap,
              e.adjacent,
              e.fresh,
              e.afterMiss,
              e.evidence,
              e.contrast,
              e.error,
              e.baseline,
              e.echo,
            ],
        ],
        'feedback': result == null
            ? null
            : {'title': result.title, 'body': result.feedback},
        'week': [
          w.echoes,
          w.n,
          w.hits,
          w.misses,
          w.assisted,
          w.gaps,
          count(w.tests),
          count(w.afterMiss),
          count(w.adjacent),
          count(w.rotated),
          count(w.afterCorrection),
          w.comparisons.map((e) => e.index).toList(),
          [
            for (final x in w.focus.take(5)) [x.row.question.id, x.action],
          ],
        ],
      }, c['expected']);
    });
  }

  test('skip a legacy result that was already seen in another tier', () {
    for (final id in [
      'junior.physics.speed',
      'senior.english.whose',
      'senior.geography.sun',
    ]) {
      final topic = book.topics[id]!;
      for (final i in [0, 1]) {
        final d = Notebook();
        final q = topic.items[i];
        d.record(
          book,
          q,
          q.answers.first,
          hint: false,
          sure: false,
          now: date(0),
        );
        final peer = Progress(
          book,
          d,
          date(0),
        ).bands(topic)[1 - i].next.question;
        expect(peer.id, id + (i == 0 ? '.5' : '.3'));
      }
    }
  });

  test('pending hints survive app restarts, follow their own form and expire across siblings', () {
    final d = Notebook()..hints[t.items[2].id] = firstDay;
    Attempt answer(Question q, int n) => d.record(
      book,
      q,
      q.answers.first,
      hint: false,
      sure: true,
      now: date(n),
    );
    expect(answer(t.items[0], 0).hint, isTrue);
    expect(answer(t.items[1], 0).hint, isFalse);
    expect(d.hinted(book, t.items[3], firstDay + 1), isFalse);
    expect(answer(t.items[2], 1).hint, isTrue);
    expect(d.hints, isEmpty);
    expect(Progress(book, d, date(1)).by[t.items[2].id]!.wait, isTrue);
  });

  test('all 7476 possible mistakes get a different answer from the same difficulty', () {
    for (var form = 1; form <= 4; form++) {
      final d = Notebook();
      for (final q in book.questions.values.where((q) => q.form == form)) {
        d.record(
          book,
          q,
          q.traps.keys.first,
          hint: false,
          sure: true,
          now: date(0),
        );
      }
      final waiting = Progress(book, d, date(0));
      final v = Progress(book, d, date(1));
      expect(v.due.length, book.topics.length * 3);
      for (final row in v.due) {
        final a = book.questions[row.band.problem!.id]!;
        final b = row.question;
        expect(a.form, form);
        expect(b.form, isNot(form));
        expect(parentOf(b.id), parentOf(a.id));
        expect(b.tier, a.tier);
        expect(b.format, a.format);
        expect(a.method, isNotNull, reason: a.id);
        expect(b.method, a.method, reason: a.id);
        expect(row.guide, isNot(contains(a.method!)), reason: a.id);
        for (final slot in row.band.forms) {
          final q = slot.question;
          expect(
            slot.eligible,
            q != a && q.method == a.method && q.format == a.format,
            reason: q.id,
          );
        }
        expect(
          waiting.bands(row.topic)[row.band.tier - 1].practice.question.id,
          isNot(b.id),
        );
        expect(a.answers.any(b.accepts), isFalse, reason: b.id);
        expect(b.answers.any(a.accepts), isFalse, reason: a.id);
        expect(row.band.fresh, isTrue);
      }
    }
  });

  test(
    'review evidence and the next form survive repeated compaction and export',
    () {
      final d = Notebook();
      final forms = t.items.where((q) => q.tier == 1).toList();
      for (var i = 0; i < 6000; i++) {
        final q = forms[i % forms.length];
        d.record(
          book,
          q,
          (i % 71) == 0 ? q.traps.keys.first : q.answers.first,
          hint: i % 127 == 0,
          sure: true,
          now: date(i ~/ 3),
        );
      }
      final expected = Notebook.read(jsonEncode(d), book);
      final q = forms.first;
      expected.events.add(
        Attempt(
          q.id,
          q.answers.first,
          date(2000).millisecondsSinceEpoch,
          hint: false,
          sure: true,
        ),
      );
      d.record(
        book,
        q,
        q.answers.first,
        hint: false,
        sure: true,
        now: date(2000),
      );
      expect(d.events.length, lessThan(100));
      expect(d.events.any((a) => a.drill), isTrue);
      List<Object?> state(Notebook source) {
        final v = Progress(book, source, date(2000));
        final s = v.bands(t).first;
        return [
          s.level,
          s.due,
          s.used,
          s.proof?.id,
          s.next.question.id,
          s.problem?.id,
          s.another?.id,
          s.miss?.when,
          s.corrected,
          for (final r in s.forms) r.first!.when,
        ];
      }

      expect(state(Notebook.read(jsonEncode(d), book)), state(expected));
    },
  );
}
