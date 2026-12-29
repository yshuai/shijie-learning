import 'package:material_ui/material_ui.dart';

import 'academy.dart';
import 'lessons.dart';
import 'route_pages.dart';
import 'ui.dart';

class SchoolPage extends StatelessWidget {
  const SchoolPage({super.key});
  @override
  Widget build(BuildContext context) {
    final j = context.watch, school = j.book.school;
    final focus = j.data.focus.split('-').last;
    final recent = j.data.scans.values.toList()
      ..sort((a, b) => b.at.compareTo(a.at));
    final Survey? survey =
        school.grades[focus] ??
        school.terms[focus] ??
        recent.firstOrNull?.chapter.term;
    return Scaffold(
      appBar: AppBar(
        title: const Text('按教材选课'),
        actions: [
          IconButton(
            onPressed: () => context.open(const SearchPage()),
            tooltip: '搜索知识点',
            icon: const Icon(Icons.search_rounded),
          ),
        ],
      ),
      body: PageList(
        children: [
          Text('选一个学期', style: titleStyle.copyWith(fontSize: 25)),
          gap8,
          const Text('可以先做全科抽测，也可以打开某一科，按章节摸底和练习。', style: secondaryStyle),
          if (survey != null) ...[
            gap12,
            LinkCard(
              survey.target.label,
              '${survey.answers(j.data).length} / ${survey.chapters.length} 道摸底 · ${survey.next(j.data) == null ? '查看报告' : '继续摸底'}',
              () => context.open(ScanPage(survey)),
              leading: const BadgeIcon(Icons.history_rounded),
            ),
          ],
          for (final stage in ['junior', 'senior']) ...[
            Section(j.book.track[stage]!.name),
            LayoutBuilder(
              builder: (context, c) {
                final n = c.maxWidth > 610
                    ? 3
                    : c.maxWidth >= 276 &&
                          MediaQuery.textScalerOf(context).scale(1) < 1.4
                    ? 2
                    : 1;
                final (bg, fg) = tones[stage]!;
                return Wrap(
                  spacing: 10,
                  runSpacing: 10,
                  children: [
                    for (final g in school.grades.values.where(
                      (g) => g.stage == stage,
                    ))
                      SizedBox(
                        width: (c.maxWidth - 10 * (n - 1)) / n,
                        child: Sheet(
                          onTap: () => context.open(GradePage(g)),
                          color: bg,
                          border: null,
                          padding: const EdgeInsets.symmetric(
                            horizontal: 13,
                            vertical: 14,
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              Text(
                                g.label,
                                style: itemStyle.copyWith(
                                  color: fg,
                                  fontSize: 16,
                                ),
                              ),
                              gap8,
                              Text(
                                '${g.terms.length} 科 · ${g.answers(j.data).isEmpty ? '可抽测' : '已测 ${g.answers(j.data).length}'}',
                                style: caption.copyWith(color: fg),
                              ),
                            ],
                          ),
                        ),
                      ),
                  ],
                );
              },
            ),
          ],
          gap24,
          const Text(
            '初中物理从八年级开始，化学从九年级开始。部分学科按单元或专题选练。高中必修、选择性必修和总复习的学期为建议进度，各地教材及选科安排可能不同。',
            style: caption,
          ),
        ],
      ),
    );
  }
}

class _SurveyHeader extends StatelessWidget {
  final Survey survey;
  const _SurveyHeader(this.survey);
  @override
  Widget build(BuildContext context) {
    final j = context.watch, d = j.data, g = survey is Grade;
    final n = survey.chapters.length, done = survey.answers(d).length;
    final title = g ? '全科抽测' : '逐章摸底';
    final Term? term = survey is Term ? survey as Term : null;
    return Sheet(
      color: tones[survey.stage]!.$1,
      border: null,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(term?.book ?? '每科抽查一道题', style: titleStyle),
          gap8,
          Text(
            '${g ? '$n 门学科' : '$n 个章节'} · ${survey.topics.length} 个知识点 · 通过 ${survey.topics.where(j.progress.pass).length} 个',
            style: secondaryStyle,
          ),
          gap16,
          FilledButton.icon(
            onPressed: () => context.open(ScanPage(survey)),
            icon: const Icon(Icons.explore_outlined, size: 19),
            label: Text(
              done == n
                  ? '查看摸底报告'
                  : done == 0
                  ? '$title · $n 题'
                  : '继续$title · $done/$n',
            ),
          ),
          gap8,
          GoalButton(survey.target, g ? '按这个学期排课' : '按这本书排课'),
          gap8,
          Text(
            '全科与分册共用已答的题。每次提交都会更新学习路线。${survey.stage == 'senior' ? '学期为建议进度。' : ''}',
            style: caption,
          ),
        ],
      ),
    );
  }
}

class GradePage extends StatelessWidget {
  final Grade grade;
  const GradePage(this.grade, {super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: Text(grade.label)),
    body: PageList(
      children: [
        _SurveyHeader(grade),
        const Section('分科选课'),
        for (final t in grade.terms) ...[TermLink(t, showSubject: true), gap12],
      ],
    ),
  );
}

class TermLink extends StatelessWidget {
  final Term term;
  final bool showSubject;
  const TermLink(this.term, {super.key, this.showSubject = false});
  @override
  Widget build(BuildContext context) {
    final j = context.watch;
    return LinkCard(
      showSubject ? term.unit.name : term.label,
      '${term.book}\n摸底 ${term.answers(j.data).length}/${term.chapters.length} · 通过 ${term.topics.where(j.progress.pass).length}/${term.topics.length} 个知识点',
      () => context.open(TermPage(term)),
    );
  }
}

class TermPage extends StatelessWidget {
  final Term term;
  const TermPage(this.term, {super.key});
  @override
  Widget build(BuildContext context) {
    final j = context.watch;
    return Scaffold(
      appBar: AppBar(title: Text(term.target.label)),
      body: PageList(
        children: [
          _SurveyHeader(term),
          const Section('章节目录'),
          for (final c in term.chapters) ...[
            Sheet(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(c.name, style: itemStyle),
                  if (j.data.scans[c.id] case final answer?) ...[
                    gap8,
                    Align(
                      alignment: Alignment.centerLeft,
                      child: answer.rank < 2
                          ? Tag.warm(answer.label)
                          : Tag(answer.label),
                    ),
                  ],
                  gap8,
                  for (final topic in c.topics) ...[
                    const Divider(height: 1, color: line),
                    ListTile(
                      onTap: () => context.open(LessonPage(topic)),
                      contentPadding: EdgeInsets.zero,
                      title: Text(topic.name, style: textStyle),
                      subtitle: Text(
                        '必练层通过 ${j.progress.score(topic)} / 2${j.progress.verified(topic) ? ' · 新题已验证' : ''}',
                        style: caption,
                      ),
                      trailing: Icon(
                        j.progress.pass(topic)
                            ? Icons.check_circle_outline
                            : Icons.chevron_right_rounded,
                        color: pine,
                      ),
                    ),
                  ],
                  gap8,
                  GoalButton(c.target, '按本章排课'),
                ],
              ),
            ),
            gap12,
          ],
          TextButton(
            onPressed: () => context.open(GradePage(term.grade)),
            child: Text('查看${term.label}其他科目'),
          ),
        ],
      ),
    );
  }
}

class ScanPage extends StatefulWidget {
  final Survey survey;
  const ScanPage(this.survey, {super.key});
  @override
  State<ScanPage> createState() => _ScanPageState();
}

class _ScanPageState extends State<ScanPage> {
  Survey get survey => widget.survey;
  final scroll = ScrollController();
  @override
  void dispose() {
    scroll.dispose();
    super.dispose();
  }

  void submit(Chapter c, String answer, bool sure) {
    final j = context.journal;
    if (survey.next(j.data) != c) return;
    j.data.scans[c.id] = ScanAnswer(
      c,
      answer,
      answer.isNotEmpty && sure,
      j.clock().millisecondsSinceEpoch,
    );
    j.data.setGoal(survey.target);
    j.update();
    if (scroll.hasClients) scroll.jumpTo(0);
  }

  Future<void> restart() async {
    if (!await confirm(
          context,
          '重新摸底？',
          '会清除本轮 ${survey.chapters.length} 道题的摸底记录。全科和分册中共用的题目会同步重置。正式练习、复习日期与笔记不变。',
          '重新开始',
        ) ||
        !mounted) {
      return;
    }
    final j = context.journal;
    for (final c in survey.chapters) {
      j.data.scans.remove(c.id);
    }
    j.update();
    if (scroll.hasClients) scroll.jumpTo(0);
  }

  @override
  Widget build(BuildContext context) {
    final j = context.watch, c = survey.next(j.data);
    final answers = survey.answers(j.data);
    final n = survey.chapters.length, done = answers.length;
    return Scaffold(
      appBar: AppBar(
        title: Text(
          c == null
              ? '摸底报告'
              : survey is Grade
              ? '全科抽测'
              : '逐章摸底',
        ),
      ),
      body: PageList(
        controller: scroll,
        children: [
          Text(survey.target.label, style: caption),
          gap8,
          if (c != null) ...[
            Text(
              '第 ${done + 1} / $n 题 · ${c.term.unit.name}',
              style: itemStyle,
            ),
            gap4,
            Text(c.name, style: secondaryStyle),
            gap12,
            Bar(done, n),
            gap16,
            _ScanQuestion(c, done + 1 == n, submit, key: ValueKey(c.id)),
            gap8,
            Text(
              '每次提交或跳过都会保存，并设「${survey.target.label}」为目标。全部完成后可看解析。摸底不计入每日题数。',
              style: caption,
            ),
            if (done > 0)
              TextButton(
                onPressed: () => context.open(const PlanPage()),
                child: const Text('查看当前路线'),
              ),
          ] else ...[
            Sheet(
              child: Row(
                children: [
                  Metric(
                    '${answers.where((e) => e.rank >= 3).length}/$n',
                    '答对',
                  ),
                  Metric('${answers.where((e) => e.rank <= 1).length}', '答错'),
                  Metric('${answers.where((e) => e.rank == 2).length}', '跳过'),
                ],
              ),
            ),
            gap16,
            GoalButton(survey.target, '按本轮结果排课', primary: true),
            gap12,
            const Text(
              '每题只抽查一个知识点。答错先复查，跳过先确认，独立练习后再判断。',
              style: secondaryStyle,
            ),
            const Section('逐题回看'),
            for (int rank = 0; rank < 5; rank++)
              for (final e in answers.where((e) => e.rank == rank)) ...[
                _ScanResult(e),
                gap12,
              ],
            OutlinedButton(onPressed: restart, child: const Text('重新摸底')),
          ],
        ],
      ),
    );
  }
}

class _ScanQuestion extends StatefulWidget {
  final Chapter chapter;
  final bool last;
  final void Function(Chapter, String, bool) onSubmit;
  const _ScanQuestion(this.chapter, this.last, this.onSubmit, {super.key});
  @override
  State<_ScanQuestion> createState() => _ScanQuestionState();
}

class _ScanQuestionState extends State<_ScanQuestion> {
  bool sure = false;
  String? input;
  late final options = List.of(widget.chapter.options)..shuffle();
  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      Text(widget.chapter.ask, style: titleStyle.copyWith(height: 1.5)),
      gap16,
      for (final (i, answer) in options.indexed) ...[
        Semantics(
          selected: input == answer,
          child: Sheet(
            color: input == answer ? mist : Colors.white,
            border: input == answer ? pine : line,
            onTap: () => setState(() => input = answer),
            child: Row(
              children: [
                CircleAvatar(
                  radius: 15,
                  foregroundColor: input == answer ? Colors.white : pine,
                  backgroundColor: input == answer ? pine : mist,
                  child: Text('ABC'[i]),
                ),
                horizontal,
                Expanded(child: Text(answer, style: textStyle)),
              ],
            ),
          ),
        ),
        gap8,
      ],
      CheckboxListTile(
        contentPadding: EdgeInsets.zero,
        controlAffinity: ListTileControlAffinity.leading,
        title: const Text('我很有把握', style: secondaryStyle),
        value: sure,
        onChanged: (s) => setState(() => sure = s ?? false),
      ),
      gap8,
      FilledButton(
        onPressed: input == null
            ? null
            : () => widget.onSubmit(widget.chapter, input!, sure),
        child: Text(widget.last ? '提交并查看报告' : '提交并继续'),
      ),
      gap8,
      TextButton(
        onPressed: () => widget.onSubmit(widget.chapter, '', false),
        child: const Text('暂时不会，跳过'),
      ),
    ],
  );
}

class _ScanResult extends StatelessWidget {
  final ScanAnswer answer;
  const _ScanResult(this.answer);
  @override
  Widget build(BuildContext context) {
    final c = answer.chapter;
    final topic = context.watch.book.topics[c.id]!;
    return Sheet(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text('${c.term.unit.name} · ${c.name}', style: caption),
          gap8,
          Text(c.ask, style: itemStyle),
          gap12,
          Text(
            '${answer.label} · ${answer.input.isEmpty ? '未作答' : answer.input}',
            style: secondaryStyle.copyWith(
              color: answer.rank <= 1 ? ember : pine,
            ),
          ),
          gap8,
          Text('参考答案　${c.options.first}', style: textStyle),
          Text(c.why, style: secondaryStyle),
          gap8,
          Wrap(
            spacing: 10,
            children: [
              TextButton(
                onPressed: () => context.open(RoutePage(topic)),
                child: const Text('查前置知识'),
              ),
              TextButton(
                onPressed: () => context.open(LessonPage(topic)),
                child: const Text('看讲解'),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
