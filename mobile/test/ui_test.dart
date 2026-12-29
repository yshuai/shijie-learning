import 'dart:io';

import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:study/academy.dart';
import 'package:study/diagnostic.dart';
import 'package:study/journal.dart';
import 'package:study/main.dart';
import 'package:study/lessons.dart';
import 'package:study/workshops.dart';
import 'package:study/ui.dart';

void main() {
  final book = Catalog.parse(File('assets/course.json').readAsStringSync());
  Journal init(WidgetTester t, double width, {double height = 870}) {
    t.view.devicePixelRatio = 1.0;
    t.view.physicalSize = Size(width, height);
    addTearDown(t.view.resetPhysicalSize);
    addTearDown(t.view.resetDevicePixelRatio);
    final j = Journal(book, Notebook(), now: () => DateTime(2026, 7, 2, 10));
    addTearDown(j.dispose);
    return j;
  }

  Future<void> locate(WidgetTester t, Finder f, {bool up = false}) async {
    if (f.evaluate().isEmpty) {
      await t.dragUntilVisible(
        f,
        find.byType(ListView).first,
        Offset(0, up ? 340 : -340),
      );
    }
    await t.ensureVisible(f.last);
    await t.pumpAndSettle();
  }

  Future<void> tap(WidgetTester t, String text, {bool up = false}) async {
    final f = text.startsWith('variant-')
        ? find.byKey(ValueKey(text))
        : find.text(text);
    await locate(t, f, up: up);
    await t.tap(f.last);
    await t.pumpAndSettle();
  }

  Future<void> exit(WidgetTester t) async {
    await t.pumpWidget(const SizedBox.shrink());
    await t.pumpAndSettle();
  }

  for (final width in [320.0, 412.0, 920.0]) {
    testWidgets('study, classify a miss and correct it on a $width px device', (
      t,
    ) async {
      final j = init(t, width);
      await t.pumpWidget(Shijie(j));
      await t.pumpAndSettle();
      await tap(t, '开始学习');
      await tap(t, 'variant-logic.statements.claim.1');
      await tap(t, '我很有把握');
      await tap(t, '海王星在哪里？');
      await tap(t, '提交答案');
      expect(find.text('很有把握，仍有偏差'), findsOneWidget);
      await tap(t, '概念混淆');
      await tap(t, '立即订正');
      await tap(t, '海王星有卫星');
      await tap(t, '提交答案');
      expect(find.text('原题已订正'), findsOneWidget);
      expect(j.progress.passed, 0);
      await tap(t, '继续做迁移题');
      await tap(t, '命题，真假尚不清楚');
      await tap(t, '提交答案');
      expect(j.progress.seen.length, 2);
      expect(j.progress.good.length, 1);
      await t.binding.handlePopRoute();
      await t.pumpAndSettle();
      await tap(t, '复习');
      expect(find.textContaining('你标记了 1 次'), findsOneWidget);
      await tap(t, '近 7 天学习报告');
      expect(find.textContaining('提交 3 次'), findsOneWidget);
      await locate(t, find.textContaining('很有把握却答错'));
      expect(find.textContaining('很有把握却答错'), findsOneWidget);
      await t.binding.handlePopRoute();
      await t.pumpAndSettle();
      await tap(t, '作答记录');
      await t.dragUntilVisible(
        find.text('答错'),
        find.byType(ListView).first,
        const Offset(0, -360),
      );
      await t.pumpAndSettle();
      expect(find.text('答错'), findsOneWidget);
      await tap(t, '我的');
      await tap(t, '10 题');
      expect(j.data.goal, 10);
      await tap(t, '课程');
      await tap(t, '高中复习');
      expect(find.text('数学'), findsOneWidget);
      await tap(t, '数学');
      await tap(t, '高一上学期');
      await t.dragUntilVisible(
        find.text('函数定义域'),
        find.byType(ListView).first,
        const Offset(0, -310),
      );
      await t.pumpAndSettle();
      await tap(t, '函数定义域');
      await tap(t, 'variant-senior.math.algebra.2');
      await tap(t, '看提示');
      expect(j.data.hints.isNotEmpty, isTrue);
      await exit(t);
    });
  }
  testWidgets(
    'placement survives re-entry, handles skips and prioritizes a confident error',
    (t) async {
      final j = init(t, 320);
      final track = book.track['junior']!;
      await t.pumpWidget(
        StudyScope(
          journal: j,
          child: MaterialApp(
            theme: buildTheme(),
            home: const DiagnosticIndex(),
          ),
        ),
      );
      await t.pumpAndSettle();
      await tap(t, '初中复习 · 入门摸底');
      await tap(t, track.units[0].check.options.first);
      await tap(t, '提交并继续');
      await tap(t, track.units[1].check.options.last);
      await tap(t, '我很有把握');
      await tap(t, '提交并继续');
      await t.binding.handlePopRoute();
      await t.pumpAndSettle();
      expect(find.textContaining('已答 2 / 10'), findsOneWidget);
      await tap(t, '初中复习 · 入门摸底');
      for (int i = 2; i < track.units.length; i++) {
        expect(find.text(track.units[i].check.ask), findsOneWidget);
        await tap(t, '暂时不会，跳过');
      }
      expect(find.text('初中复习 · 摸底报告'), findsOneWidget);
      expect(j.progress.passed, 0);
      expect(j.progress.seen, isEmpty);
      expect(j.progress.plan.leader.id, track.units[1].check.topic);
      expect(j.progress.next.topic.id, 'junior.math.like');
      await tap(t, '开始针对练习');
      expect(find.byType(LessonPage), findsOneWidget);
      await exit(t);
    },
  );
  testWidgets('counterexample and a saved essay on a narrow screen', (t) async {
    final j = init(t, 330);
    Future<void> show(Widget child) async {
      await t.pumpWidget(
        StudyScope(
          journal: j,
          child: MaterialApp(theme: buildTheme(), home: child),
        ),
      );
      await t.pumpAndSettle();
    }

    await show(ProofLab(book.proofs.first));
    await tap(t, '没有反例，推理有效');
    expect(find.text('再检验一次'), findsOneWidget);
    await tap(t, 'P  真');
    await tap(t, '这一行是反例');
    expect(j.data.proofs, contains('garden'));
    expect(find.text('找到了反例'), findsOneWidget);
    await show(EssayPage(book.prompts.first));
    final editor = find.byType(TextField);
    await t.enterText(editor, '我认为应该平分时间，因为大家需要相同的机会。');
    await tap(t, '检查论证结构');
    expect(find.textContaining('找到“我认为”'), findsOneWidget);
    await tap(t, book.rubric.first.check);
    expect(j.data.writing['fair']!.ticks, contains('claim'));
    await t.drag(find.byType(ListView), const Offset(0, 700));
    await t.pumpAndSettle();
    await t.enterText(editor, '修改立场');
    await t.pumpAndSettle();
    expect(j.data.writing['fair']!.ticks, isEmpty);
    await exit(t);
  });
  testWidgets('typed answers, search, notes and accessible text scale', (
    t,
  ) async {
    final j = init(t, 340);
    await t.pumpWidget(
      StudyScope(
        journal: j,
        child: MaterialApp(
          theme: buildTheme(),
          builder: (context, child) => MediaQuery(
            data: MediaQuery.of(context)
                .copyWith(textScaler: TextScaler.linear(1.4)),
            child: child!,
          ),
          home: const SearchPage(),
        ),
      ),
    );
    await t.pumpAndSettle();
    await t.enterText(find.byType(TextField), '八下 数学 勾股定理');
    await t.pumpAndSettle();
    await tap(t, '勾股定理');
    expect(find.byType(LessonPage), findsOneWidget);
    await locate(t, find.byType(TextField));
    await t.enterText(find.byType(TextField).last, '检查哪条是斜边');
    await tap(t, 'variant-junior.math.geometry.1', up: true);
    await t.enterText(find.byType(TextField), '１０');
    await tap(t, '提交答案');
    expect(j.progress.good.length, 1);
    expect(j.data.notes.values.first, contains('斜边'));
    await t.pump(const Duration(seconds: 1));
    await exit(t);
  });
}
