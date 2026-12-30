import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:study/academy.dart';

void main() {
  test(
    'Anki sends an uncertain prerequisite to the plan, never grants credit',
    () {
      final book = Catalog.parse(File('assets/course.json').readAsStringSync());
      final now = DateTime.now(), at = now.millisecondsSinceEpoch - 1000;
      const id = 'junior.math.expand';
      final q = book.topics[id]!.items.first;
      final d = Notebook()..goal = 3;
      d.anki = {
        id: {
          'at': at,
          'status': 'risk',
          'seen': {q.id: at},
        },
      };
      var v = Progress(book, d, now);
      expect(v.plan.leader.id, id);
      expect(v.plan.tasks.length, 3);
      expect(v.plan.tasks.first.type, '确认前置');
      expect(v.plan.untested.length, 2);
      expect(v.plan.missing, isEmpty);
      expect(v.plan.tasks[2].row.question.id, isNot(q.id));
      expect(jsonEncode(d), isNot(contains('"anki"')));
      d.anki[id]['status'] = 'recall';
      v = Progress(book, d, now);
      expect(v.plan.leader.label, contains('迁移'));
      expect(v.verified(book.topics[id]!), false);
      d.events.add(
        Attempt(q.id, q.answers.first, at + 1, hint: false, sure: true),
      );
      v = Progress(book, d, now);
      expect(v.events.first.fresh, false);
      expect(v.by[q.id]!.band.used, 1);
      expect(v.plan.tasks.length, 2);
    },
  );
}
