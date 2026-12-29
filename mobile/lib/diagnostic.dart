import 'package:material_ui/material_ui.dart';

import 'academy.dart';
import 'lessons.dart';
import 'route_pages.dart';
import 'ui.dart';

class DiagnosticIndex extends StatelessWidget {
  const DiagnosticIndex({super.key});
  @override
  Widget build(BuildContext context) {
    final j = context.watch;
    return Scaffold(
      appBar: AppBar(title: const Text('入门摸底')),
      body: PageList(
        children: [
          const Callout(
            '找到适合你的起点',
            '每个单元抽查一个知识点。没有把握可以跳过。完成后优先推荐有把握却答错的内容，再看错题、跳过的题和拿不准的正确答案。',
          ),
          gap12,
          const Text(
            '摸底使用独立题目，提交后可随时离开并继续。每个方向保留最近一轮，成绩不计入每日题数或练习达标。',
            style: secondaryStyle,
          ),
          const Section('选一个方向'),
          for (final tr in j.book.tracks) ...[CheckEntry(tr), gap12],
        ],
      ),
    );
  }
}

class CheckEntry extends StatelessWidget {
  final Track track;
  const CheckEntry(this.track, {super.key});
  @override
  Widget build(BuildContext context) {
    final answers = context.watch.progress.diagnostic(track);
    final n = track.units.length;
    return LinkCard(
      '${track.name} · 入门摸底',
      answers.isEmpty
          ? '$n 题，先找值得复习的地方'
          : answers.length == n
          ? '查看报告 · 答对 ${answers.where((a) => a.correct).length} / $n'
          : '继续完成 · 已答 ${answers.length} / $n',
      () => context.open(DiagnosticPage(track)),
      leading: const BadgeIcon(Icons.explore_outlined),
    );
  }
}

class DiagnosticPage extends StatefulWidget {
  final Track track;
  const DiagnosticPage(this.track, {super.key});
  @override
  State<DiagnosticPage> createState() => _DiagnosticPageState();
}

class _DiagnosticPageState extends State<DiagnosticPage> {
  Track get track => widget.track;
  final scroll = ScrollController();
  bool sure = false;
  String? value;
  List<String> options = [];
  @override
  void initState() {
    super.initState();
    prepare();
  }

  @override
  void dispose() {
    scroll.dispose();
    super.dispose();
  }

  void prepare() {
    final log = context.journal.progress.diagnostic(track);
    value = null;
    sure = false;
    if (log.length < track.units.length) {
      options = List.of(track.units[log.length].check.options)..shuffle();
    }
  }

  void submit(String? choice) {
    final j = context.journal;
    if (choice == null) {
      context.toast('请先选择答案，也可以点“暂时不会”');
      return;
    }
    final rows = j.data.checks.putIfAbsent(track.id, () => []);
    if (rows.length >= track.units.length) return;
    rows.add(
      ProbeAnswer(track.units[rows.length], choice, choice.isNotEmpty && sure),
    );
    j.update();
    setState(prepare);
    scroll.jumpTo(0);
  }

  Future<void> restart() async {
    if (!await confirm(
          context,
          '重新摸底？',
          '会用相同的题目替换这个方向上一次的报告，正式练习和笔记不变。',
          '重新开始',
        ) ||
        !mounted) {
      return;
    }
    final j = context.journal;
    j.data.checks.remove(track.id);
    j.update();
    setState(prepare);
    scroll.jumpTo(0);
  }

  @override
  Widget build(BuildContext context) {
    final j = context.watch;
    final log = j.progress.diagnostic(track);
    final n = track.units.length;
    if (log.length == n) {
      final ranked = byPriority(log);
      final focus = ranked.where((a) => a.rank < 4).firstOrNull;
      return Scaffold(
        appBar: AppBar(title: Text('${track.name} · 摸底报告')),
        body: PageList(
          controller: scroll,
          children: [
            Sheet(
              child: Row(
                children: [
                  Metric('${log.where((a) => a.correct).length}/$n', '答对'),
                  Metric('${log.where((a) => a.rank == 0).length}', '有把握却错'),
                  Metric('${log.where((a) => a.input.isEmpty).length}', '暂时不会'),
                ],
              ),
            ),
            gap12,
            if (focus != null) ...[
              Callout(
                '优先看 · ${j.book.topics[focus.unit.check.topic]!.name}',
                '${focus.unit.name} 的这道题属于“${focus.label}”。每个单元只抽查一题，建议再用基础题和迁移题检验。',
                warm: true,
              ),
              gap12,
              FilledButton(
                onPressed: () => context.open(
                  LessonPage(j.book.topics[focus.unit.check.topic]!),
                ),
                child: const Text('开始针对练习'),
              ),
            ] else
              const Callout('抽查表现良好', '这次每个单元只考了一处。到课程里做不同情境的题，验证能否把方法迁移到新问题。'),
            gap8,
            OutlinedButton(
              onPressed: () {
                j.data.setScope(track.id);
                j.update();
                context.open(const PlanPage());
              },
              child: const Text('按本轮结果排课'),
            ),
            const Section('逐题回看'),
            for (final answer in ranked) ...[
              Sheet(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Wrap(
                      spacing: 10,
                      runSpacing: 5,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        Text(answer.unit.name, style: itemStyle),
                        answer.correct
                            ? Tag(answer.label)
                            : Tag.warm(answer.label),
                      ],
                    ),
                    gap12,
                    Text(answer.unit.check.ask, style: textStyle),
                    gap8,
                    Text(
                      '你的答案　${answer.input.isEmpty ? '跳过' : answer.input}',
                      style: secondaryStyle,
                    ),
                    if (!answer.correct)
                      Text(
                        '参考答案　${answer.unit.check.options.first}',
                        style: itemStyle.copyWith(fontSize: 15, color: pine),
                      ),
                    gap8,
                    Text(answer.unit.check.why, style: secondaryStyle),
                    TextButton(
                      onPressed: () => context.open(
                        LessonPage(j.book.topics[answer.unit.check.topic]!),
                      ),
                      child: Text(
                        '练习 · ${j.book.topics[answer.unit.check.topic]!.name}',
                      ),
                    ),
                  ],
                ),
              ),
              gap12,
            ],
            OutlinedButton(onPressed: restart, child: const Text('重新摸底')),
          ],
        ),
      );
    }
    final u = track.units[log.length];
    return Scaffold(
      appBar: AppBar(title: Text('${track.name} · 入门摸底')),
      body: PageList(
        controller: scroll,
        children: [
          Text('第 ${log.length + 1} / $n 题　·　${u.name}', style: secondaryStyle),
          gap8,
          Bar(log.length, n),
          gap24,
          Text(u.check.ask, style: titleStyle.copyWith(height: 1.5)),
          gap16,
          for (final (i, option) in options.indexed) ...[
            Semantics(
              selected: value == option,
              child: Sheet(
                onTap: () => setState(() => value = option),
                color: value == option ? mist : Colors.white,
                border: value == option ? pine : line,
                child: Row(
                  children: [
                    CircleAvatar(
                      radius: 16,
                      foregroundColor: value == option ? Colors.white : pine,
                      backgroundColor: value == option ? pine : mist,
                      child: Text('ABC'[i]),
                    ),
                    horizontal,
                    Expanded(child: Text(option, style: textStyle)),
                  ],
                ),
              ),
            ),
            gap12,
          ],
          CheckboxListTile(
            contentPadding: EdgeInsets.zero,
            controlAffinity: ListTileControlAffinity.leading,
            value: sure,
            onChanged: (s) => setState(() => sure = s ?? false),
            title: const Text('我很有把握', style: secondaryStyle),
          ),
          FilledButton(
            onPressed: () => submit(value),
            child: Text(log.length + 1 == n ? '提交并查看报告' : '提交并继续'),
          ),
          gap8,
          TextButton(onPressed: () => submit(''), child: const Text('暂时不会，跳过')),
          gap12,
          const Text('提交后自动保存，全部完成再看解析。跳过会列入复习建议。摸底不计入正式练习。', style: caption),
        ],
      ),
    );
  }
}
