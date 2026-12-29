import 'dart:io';

import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:study/academy.dart';
import 'package:study/journal.dart';
import 'package:study/lessons.dart';
import 'package:study/main.dart';
import 'package:study/route_pages.dart';
import 'package:study/school.dart';
import 'package:study/ui.dart';

void main() {
  final book = Catalog.parse(File('assets/course.json').readAsStringSync());
  final school = book.school;
  Future<void> show(
    WidgetTester tester,
    Journal journal,
    double width, {
    double scale = 1,
  }) async {
    tester.view.devicePixelRatio = 1;
    tester.view.physicalSize = Size(width, 720);
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    addTearDown(journal.dispose);
    await tester.pumpWidget(
      scale == 1
          ? Shijie(journal)
          : StudyScope(
              journal: journal,
              child: MaterialApp(
                theme: buildTheme(),
                home: const SchoolPage(),
                builder: (context, child) => MediaQuery(
                  data: MediaQuery.of(context)
                      .copyWith(textScaler: TextScaler.linear(scale)),
                  child: child!,
                ),
              ),
            ),
    );
    await tester.pumpAndSettle();
  }

  Future<void> reach(WidgetTester t, String label) async {
    final f = find.text(label);
    if (f.hitTestable().evaluate().isNotEmpty) return;
    if (f.evaluate().isEmpty) {
      await t.dragUntilVisible(
        f,
        find.byType(ListView).first,
        const Offset(0, -270),
        maxIteration: 30,
      );
      await t.pumpAndSettle();
    }
    await t.ensureVisible(f.first);
    await t.pumpAndSettle();
  }

  Future<void> tap(WidgetTester t, String label) async {
    await reach(t, label);
    await t.tap(find.text(label).hitTestable().first);
    await t.pumpAndSettle();
  }

  Future<void> back(WidgetTester t) async {
    await t.binding.handlePopRoute();
    await t.pumpAndSettle();
  }

  Future<void> exit(WidgetTester t) async {
    await t.pumpWidget(const SizedBox.shrink());
    await t.pumpAndSettle();
  }

  for (final width in [320.0, 390.0, 900.0]) {
    testWidgets(
      'term scan, resume, route, failed prerequisite and next day at $width',
      (t) async {
        var now = DateTime(2026, 9, 1, 12);
        final j = Journal(book, Notebook(), now: () => now);
        await show(t, j, width);
        final term = school.terms['senior.math.4']!;
        await tap(t, '按教材选课');
        await tap(t, term.label);
        await tap(t, '数学');
        await tap(t, '逐章摸底 · 4 题');
        await tap(t, term.chapters.first.options[1]);
        await tap(t, '我很有把握');
        await tap(t, '提交并继续');
        expect(j.data.focus, term.target.key);
        expect(j.data.scans.values.single.rank, 0);
        await back(t);
        await tap(t, '继续逐章摸底 · 1/4');
        for (final c in term.chapters.skip(1)) {
          expect(find.text(c.ask), findsOneWidget);
          await tap(t, '暂时不会，跳过');
        }
        expect(j.progress.passed, 0);
        expect(j.progress.seen, isEmpty);
        expect(j.progress.plan.leader.id, 'senior.math.derivative');
        await tap(t, '查看今日任务');
        expect(find.byType(PlanPage), findsOneWidget);
        final r = j.progress.plan.tasks.first.row;
        expect(r.topic.name, '函数定义域');
        await tap(t, '未来 7 天安排');
        expect(find.byType(OutlookPage), findsOneWidget);
        expect(find.textContaining('明天 · '), findsOneWidget);
        expect(find.textContaining('预计练习'), findsOneWidget);
        expect(j.data.events, isEmpty);
        await back(t);
        expect(find.byType(PlanPage), findsOneWidget);
        await t.drag(find.byType(ListView).first, const Offset(0, 650));
        await t.pumpAndSettle();
        await tap(t, '开始今日任务');
        expect(find.text(r.question.ask), findsOneWidget);
        await tap(t, r.question.options[1]);
        await tap(t, '提交答案');
        expect(j.progress.plan.done.length, 1);
        expect(
          j.progress.plan.tasks.where(
            (x) => x.row.topic.id == 'senior.math.derivative',
          ),
          isEmpty,
        );
        await tap(t, '查看更新后的路线');
        expect(find.byType(PlanPage), findsOneWidget);
        await reach(t, '等前置复测');
        await reach(t, '未来 7 天到期复习');
        final label = '${dateText(DateTime(2026, 9, 2))} · 1 题';
        await tap(t, label);
        expect(find.text('复习预告'), findsOneWidget);
        await back(t);
        now = DateTime(2026, 9, 2, 0, 1);
        j.refreshDay();
        await t.pumpAndSettle();
        expect(j.progress.plan.done, isEmpty);
        final retest = j.progress.plan.tasks
            .singleWhere(
              (x) =>
                  x.row.topic == r.topic &&
                  x.row.question.tier == r.question.tier,
            )
            .row;
        expect(retest.question.id, isNot(r.question.id));
        expect(retest.question.format, r.question.format);
        expect(retest.last, isNull);
        expect(retest.preview, '新题复测');
        await exit(t);
      },
    );
  }
  testWidgets(
    'quick placement shares an answer, preview and reset with large text',
    (t) async {
      final j = Journal(book, Notebook());
      await show(t, j, 320, scale: 1.45);
      final grade = school.grades['junior.1']!;
      await tap(t, grade.label);
      await tap(t, '全科抽测 · 8 题');
      for (final c in grade.chapters) {
        await tap(t, c.options.first);
        await tap(t, '我很有把握');
        await tap(t, c == grade.chapters.last ? '提交并查看报告' : '提交并继续');
      }
      expect(j.data.focus, grade.target.key);
      expect(school.terms['junior.math.1']!.answers(j.data).single.rank, 4);
      await tap(t, '查前置知识');
      expect(find.byType(RoutePage), findsOneWidget);
      expect(j.data.focus, grade.target.key);
      await tap(t, '设为目标并安排任务');
      expect(j.data.focus, startsWith('topic-'));
      await back(t);
      await back(t);
      await tap(t, '重新摸底');
      await tap(t, '重新开始');
      expect(j.data.scans, isEmpty);
      await exit(t);
    },
  );
  testWidgets(
    'a chapter can be selected without testing, task completion stops at budget',
    (t) async {
      final j = Journal(book, Notebook());
      final term = school.terms['junior.math.1']!;
      await show(t, j, 390);
      await tap(t, '按教材选课');
      await tap(t, term.label);
      await tap(t, '数学');
      await tap(t, '按本章排课');
      expect(j.data.focus, startsWith('chapter-'));
      await tap(t, '3 题');
      expect(j.data.goal, 3);
      await back(t);
      await t.drag(find.byType(ListView).first, const Offset(0, 800));
      await t.pumpAndSettle();
      await tap(t, term.topics.first.name);
      expect(find.byType(LessonPage), findsOneWidget);
      await tap(t, '查前置知识与学习路线');
      await tap(t, '设为目标并安排任务');
      expect(j.progress.plan.total, 1);
      for (final q in book.questions.values.take(3)) {
        j.data.record(
          book,
          q,
          q.answers.first,
          hint: false,
          sure: true,
          now: j.clock(),
        );
      }
      j.update();
      await t.pumpAndSettle();
      expect(j.progress.plan.tasks, isEmpty);
      expect(find.text('开始今日任务'), findsNothing);
      expect(find.text('今日目标已完成'), findsOneWidget);
      await exit(t);
    },
  );
}
