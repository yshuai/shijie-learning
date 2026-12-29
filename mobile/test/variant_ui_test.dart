import 'dart:io';

import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:study/academy.dart';
import 'package:study/journal.dart';
import 'package:study/lessons.dart';
import 'package:study/review.dart';
import 'package:study/ui.dart';
import 'package:study/week.dart';

void main() {
  final book = Catalog.parse(File('assets/course.json').readAsStringSync());
  final topic = book.topics['junior.math.geometry']!;
  final first = topic.items.first;
  late DateTime now;
  late Journal journal;

  void init(WidgetTester t, {double width = 360}) {
    t.view.devicePixelRatio = 1;
    t.view.physicalSize = Size(width, 800);
    addTearDown(t.view.resetPhysicalSize);
    addTearDown(t.view.resetDevicePixelRatio);
    now = DateTime(2026, 2, 28, 23, 59);
    journal = Journal(book, Notebook(), now: () => now);
    addTearDown(journal.dispose);
  }

  Future<void> show(WidgetTester t, Widget page, {double scale = 1}) async {
    await t.pumpWidget(
      StudyScope(
        journal: journal,
        child: MaterialApp(
          key: UniqueKey(),
          theme: buildTheme(),
          builder: (context, child) => MediaQuery(
            data: MediaQuery.of(context)
                .copyWith(textScaler: TextScaler.linear(scale)),
            child: child!,
          ),
          home: Scaffold(body: page),
        ),
      ),
    );
    await t.pumpAndSettle();
  }

  Future<void> tap(WidgetTester t, Finder f, {bool up = false}) async {
    if (f.evaluate().isEmpty) {
      await t.dragUntilVisible(
        f,
        find.byType(ListView).first,
        Offset(0, up ? 280 : -280),
      );
      await t.pumpAndSettle();
    }
    await t.ensureVisible(f.first);
    await t.pumpAndSettle();
    await t.tap(f.hitTestable().first);
    await t.pumpAndSettle();
  }

  Future<void> answer(WidgetTester t, String text) async {
    await t.enterText(find.byType(TextField), text);
    await tap(t, find.text('提交答案'));
  }

  Future<void> nextDay(WidgetTester t) async {
    now = now.add(const Duration(days: 1));
    journal.refreshDay();
    await t.pumpAndSettle();
  }

  PracticeBand band() => journal.progress.bands(topic).first;
  Finder slot(Question q) => find.byKey(ValueKey('variant-${q.id}'));

  void addMiss() {
    journal.data
            .record(book, first, '14', hint: false, sure: true, now: now)
            .cause =
        '计算或拼写';
    journal.update();
  }

  for (final width in [320.0, 412.0, 900.0]) {
    testWidgets(
      'correct a miss then test a different answer from review at $width',
      (t) async {
        init(t, width: width);
        addMiss();
        final scale = width == 320 ? 1.4 : 1.0;
        await show(t, const ReviewPage(), scale: scale);
        await tap(t, find.text('订正原题'));
        expect(find.text('原题订正'), findsOneWidget);
        await answer(t, '10');
        expect(find.text('原题已订正'), findsOneWidget);
        expect(journal.progress.good, isEmpty);
        expect(band().corrected, isTrue);
        await t.binding.handlePopRoute();
        await t.pumpAndSettle();
        await nextDay(t);
        final fresh = band().next.question;
        expect(fresh.id, isNot(first.id));
        expect(fresh.answers.first, isNot('10'));
        expect(find.textContaining('上次错因 · 计算或拼写'), findsOneWidget);
        await tap(t, find.byKey(ValueKey('review-${fresh.id}')));
        expect(find.text('新题复测'), findsOneWidget);
        expect(find.text(fresh.ask), findsOneWidget);
        expect(find.textContaining(first.method!), findsNothing);
        expect(find.text(first.ask), findsNothing);
        expect(find.textContaining('参考答案'), findsNothing);
        await answer(t, '10');
        expect(find.text('隔日新题答错'), findsOneWidget);
        expect(band().level, 0);
        expect(journal.progress.events.last.echo, isTrue);
        expect(journal.progress.events.last.method, first.method);
        await tap(t, find.textContaining('上次的基础题'));
        expect(find.textContaining('你可能记住了上次的结果'), findsOneWidget);
        expect(find.textContaining(first.method!), findsOneWidget);
        expect(find.text(first.ask), findsOneWidget);
        expect(find.text('当时答了　14'), findsOneWidget);
        await nextDay(t);
        await show(t, const ReviewPage(), scale: scale);
        final retry = band().next.question;
        expect({first.id, fresh.id}, isNot(contains(retry.id)));
        expect(retry.method, isNot(first.method));
        await tap(t, find.byKey(ValueKey('review-${retry.id}')));
        await answer(t, retry.answers.first);
        expect(find.text('同层新题答对'), findsOneWidget);
        expect(journal.progress.repairs, hasLength(1));
        expect(band().problem!.id, fresh.id);
        expect(band().level, 0);
        expect(band().proof, isNull);
        await nextDay(t);
        await show(t, const ReviewPage(), scale: scale);
        expect(band().next.question, first);
        await tap(t, find.byKey(ValueKey('review-${first.id}')));
        expect(find.text('旧题轮换'), findsOneWidget);
        await answer(t, first.answers.first);
        expect(find.text('旧题轮换答对'), findsOneWidget);
        expect(journal.progress.repairs, isEmpty);
        expect(band().level, 1);
        expect(band().proof, isNull);
        final week = WeekSummary(journal.progress);
        expect(week.afterMiss.label, '0/1');
        expect(week.adjacent.label, '1/1');
        expect(week.tests.label, '1/2');
        expect(week.rotated.label, '1/1');
        expect(week.afterCorrection.label, '0/1');
        expect(week.comparisons.map((e) => e.id), [retry.id, fresh.id]);
        expect(week.echoes, 1);
        await show(t, const WeekPage(), scale: scale);
        await tap(t, find.text('订正后仍出错'));
        expect(find.text(first.ask), findsOneWidget);
        expect(find.text(fresh.ask), findsOneWidget);
        expect(find.text('当时答了　14 · 计算或拼写'), findsOneWidget);
        expect(find.textContaining(first.method!), findsOneWidget);
        expect(find.text('回到讲解与变式题'), findsOneWidget);
        await t.pumpWidget(const SizedBox.shrink());
      },
    );
  }

  testWidgets('reserved slot hides the question and offers a separate drill', (
    t,
  ) async {
    init(t, width: 320);
    addMiss();
    await show(t, LessonPage(topic), scale: 1.4);
    final saved = band().next.question;
    final alternate = band().practice.question;
    await tap(t, slot(saved));
    expect(find.text('留一道新题给复测'), findsOneWidget);
    expect(find.text(saved.ask), findsNothing);
    await tap(t, find.text(band().actionLabel));
    expect(find.text(alternate.ask), findsOneWidget);
    await answer(t, alternate.answers.first);
    expect(band().next.question, saved);
    expect(journal.progress.good, isEmpty);
    await nextDay(t);
    expect(band().next.question, saved);
    await t.pumpWidget(const SizedBox.shrink());
  });

  testWidgets(
    'opening a reserved item before midnight cannot earn delayed credit',
    (t) async {
      init(t);
      addMiss();
      final saved = band().next.question;
      await show(t, LessonPage(topic, question: saved));
      await tap(t, find.text('现在做这道'));
      expect(find.text(saved.ask), findsOneWidget);
      await nextDay(t);
      expect(find.text('跨日加练'), findsOneWidget);
      await answer(t, saved.answers.first);
      expect(journal.progress.events.last.answer.drill, isTrue);
      expect(band().ready, isTrue);
      expect(band().next.question, isNot(saved));
      expect(WeekSummary(journal.progress).tests.n, 0);
      await t.pumpWidget(const SizedBox.shrink());
    },
  );

  testWidgets(
    'a pending hint follows its layer and never earns independent credit',
    (t) async {
      init(t);
      await show(t, LessonPage(topic, question: first));
      await tap(t, find.text('看提示'));
      await tap(t, find.text('返回讲解'));
      final neighbor = band().forms[1].question;
      await tap(t, slot(neighbor));
      expect(find.text('提示练习'), findsOneWidget);
      await answer(t, neighbor.answers.first);
      expect(find.text('借助提示答对'), findsOneWidget);
      expect(band().wait, isTrue);
      await nextDay(t);
      expect(band().next.question, isNot(first));
      expect(band().next.assisted, isFalse);
      await t.pumpWidget(const SizedBox.shrink());
    },
  );

  testWidgets(
    'all four challenge slots are reachable without passing core levels',
    (t) async {
      init(t, width: 320);
      for (final r in journal.progress.bands(topic).last.forms) {
        await show(t, LessonPage(topic), scale: 1.4);
        await tap(t, slot(r.question));
        expect(find.text(r.question.kind), findsOneWidget);
        expect(find.text(r.question.ask), findsOneWidget);
      }
      expect(journal.progress.passed, 0);
      await t.pumpWidget(const SizedBox.shrink());
    },
  );
}
