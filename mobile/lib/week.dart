import 'package:material_ui/material_ui.dart';

import 'academy.dart';
import 'lessons.dart';
import 'ui.dart';

class WeekDayCount {
  final String label;
  int count = 0;
  WeekDayCount(DateTime day) : label = '${day.month}/${day.day}';
}

class UnitCount {
  final Track track;
  final Unit unit;
  int hits = 0, total = 0;
  UnitCount(this.track, this.unit);
}

class StudyFocus {
  final ItemProgress row;
  final Attempt event;
  final int rank, index;
  StudyFocus(this.row, this.event, this.rank, this.index);
  String get label => const ['基础答对，迁移出错', '很有把握却答错', '首答出错', '首答用过提示'][rank];
  String get why => event.hint
      ? row.topic.hint
      : row.question.diagnosis(event.input) ?? row.topic.hint;
  String get action {
    final s = row.band;
    final recovered = row.recovery;
    if (recovered != null) {
      final result = recovered.fresh ? '后来已通过隔日新题' : '已通过旧题轮换';
      return s.repair ? '$result，同层还有待复测的题' : result;
    }
    if (s.proof != null) return '后来已通过隔日新题';
    if (s.level > 0) return '已通过旧题轮换';
    if (s.another != null || (s.anchor?.own == true && s.anchor!.adjacent)) {
      return s.label;
    }
    if (s.wait) return s.corrected ? '已订正，明日换题' : '今天可订正，明日换题';
    return '到期复测 · ${s.type}';
  }
}

class TestCount {
  int n = 0, hits = 0;
  void count(Graded e) {
    n++;
    if (e.ok) hits++;
  }

  String get label => n == 0 ? '—' : '$hits/$n';
}

/// Activity includes every answer. First attempts count once in the life of
/// the notebook. Only due, unassisted switches count in the test breakdown.
class WeekSummary {
  final List<WeekDayCount> days = [];
  final units = <String, UnitCount>{};
  final focus = <StudyFocus>[];
  final tests = TestCount(), afterMiss = TestCount(), rotated = TestCount();
  final afterCorrection = TestCount(), adjacent = TestCount();
  final comparisons = <Graded>[];
  int total = 0,
      echoes = 0,
      hits = 0,
      misses = 0,
      assisted = 0,
      sure = 0,
      blind = 0,
      gaps = 0;
  int get n => hits + misses + assisted;
  int get active => days.where((d) => d.count > 0).length;
  int get peak =>
      days.fold(1, (highest, d) => d.count > highest ? d.count : highest);
  WeekSummary(Progress p) {
    for (int i = 0; i < 7; i++) {
      days.add(
        WeekDayCount(
          DateTime.fromMillisecondsSinceEpoch(
            (p.today - 6 + i) * Duration.millisecondsPerDay,
            isUtc: true,
          ),
        ),
      );
    }
    final first = <String, Attempt>{};
    final independent = <String>{};
    final foundations = <String>{}, gapTopics = <String>{};
    for (final grade in p.events) {
      final e = grade.answer;
      final offset = grade.when - p.today + 6;
      if (offset < 0 || offset > 6) continue;
      days[offset].count++;
      total++;
      if (grade.swap && !e.hint) {
        if (grade.echo) echoes++;
        (grade.fresh ? tests : rotated).count(grade);
        if (grade.fresh && (grade.afterMiss || grade.echo)) {
          comparisons.insert(0, grade);
          if (comparisons.length > 5) comparisons.removeLast();
        }
        if (grade.fresh && grade.adjacent) {
          adjacent.count(grade);
        } else if (grade.fresh && grade.afterMiss) {
          afterMiss.count(grade);
          if (grade.correctedBefore) afterCorrection.count(grade);
        }
      }
      if (!grade.fresh) continue;
      first[e.id] = e;
      final row = p.by[e.id]!;
      final group = units.putIfAbsent(
        row.unit.id,
        () => UnitCount(row.track, row.unit),
      );
      group.total++;
      if (e.hint) {
        assisted++;
        continue;
      }
      if (e.sure) sure++;
      if (grade.ok) {
        if (row.question.tier == 1) foundations.add(row.topic.id);
        hits++;
        group.hits++;
        independent.add(e.id);
      } else {
        misses++;
        if (e.sure) blind++;
      }
    }
    for (final (index, e) in first.values.indexed) {
      if (independent.contains(e.id)) continue;
      final row = p.by[e.id]!;
      final gap =
          !e.hint &&
          row.question.tier == 2 &&
          foundations.contains(row.topic.id);
      if (gap) gapTopics.add(row.topic.id);
      focus.add(
        StudyFocus(
          row,
          e,
          gap
              ? 0
              : e.hint
              ? 3
              : e.sure
              ? 1
              : 2,
          index,
        ),
      );
    }
    gaps = gapTopics.length;
    focus.sort((a, b) {
      if ((a.row.recovery == null) != (b.row.recovery == null)) {
        return a.row.recovery == null ? -1 : 1;
      }
      if (a.rank != b.rank) return a.rank - b.rank;
      if (a.event.at != b.event.at) return b.event.at - a.event.at;
      return a.index - b.index;
    });
  }
  String get advice {
    if (n == 0) return '本周只做过旧题，还没有新的首答记录。';
    if (gaps > 0) return '有 $gaps 个知识点的基础题首答正确，换到新情境后出错。试着写出两道题共用的规则，圈出条件哪里变了。';
    if (blind > 0) return '有把握却做错时，可以先写出当时相信的规则，再找一个例子检验它。';
    if (assisted > 0) return '看提示的题单独列出。下一次先尝试自己回忆方法。';
    if (misses > 0) return '先检查下方错题对应的步骤，再找一道情境不同的题。';
    return '本周已做的题均独立首答正确。试试跨单元练习，并按期复习。';
  }
}

class WeekPage extends StatelessWidget {
  const WeekPage({super.key});
  @override
  Widget build(BuildContext context) {
    final j = context.watch, p = j.progress;
    final week = WeekSummary(p);
    return Scaffold(
      appBar: AppBar(title: const Text('近 7 天学习报告')),
      body: PageList(
        children: [
          Text(
            '${week.days.first.label} 至 ${week.days.last.label}　·　系统课程，按设备本地日期统计',
            style: secondaryStyle,
          ),
          gap16,
          if (week.total == 0) ...[
            const EmptyState('这几天还没有练习', '从一道基础题开始，再做同一知识点的迁移题，报告会对比两题的表现。'),
            gap16,
            FilledButton(
              onPressed: () => context.open(LessonPage(p.next.topic)),
              child: Text('去练习 · ${p.next.topic.name}'),
            ),
          ] else ...[
            Sheet(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    '练了 ${week.active} 天 · 提交 ${week.total} 次',
                    style: itemStyle,
                  ),
                  gap16,
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      for (final day in week.days)
                        Expanded(
                          child: Semantics(
                            label: '${day.label} 提交 ${day.count} 次',
                            excludeSemantics: true,
                            child: Column(
                              children: [
                                FittedBox(
                                  child: Text(
                                    '${day.count}',
                                    style: secondaryStyle.copyWith(
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ),
                                gap4,
                                Container(
                                  height: 3 + day.count / week.peak * 70,
                                  width: 20,
                                  decoration: BoxDecoration(
                                    color: day.count > 0 ? pine : line,
                                    borderRadius: BorderRadius.circular(6),
                                  ),
                                ),
                                gap4,
                                FittedBox(
                                  child: Text(
                                    day.label,
                                    style: caption.copyWith(fontSize: 12),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                    ],
                  ),
                  const Divider(height: 28),
                  Row(
                    children: [
                      Metric('${week.hits}', '独立答对'),
                      Metric('${week.misses}', '独立答错'),
                      Metric('${week.assisted}', '用过提示'),
                    ],
                  ),
                  gap12,
                  Text(
                    '本周第一次遇到 ${week.n} 道题。首答只算每题有记录以来的第一次，重做计入提交次数。',
                    style: caption,
                  ),
                ],
              ),
            ),
            gap12,
            Sheet(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Text('换一道题，还会做吗？', style: itemStyle),
                  gap12,
                  Row(
                    children: [
                      Metric(week.tests.label, '隔日新题'),
                      Metric(week.afterMiss.label, '错后新题'),
                      Metric(week.rotated.label, '旧题轮换'),
                    ],
                  ),
                  gap12,
                  const Text(
                    '答对数 / 复测数。只计到期换题且未用提示的记录。错后新题只统计与错题解题步骤和作答形式相同的新题。',
                    style: caption,
                  ),
                  gap8,
                  if (week.adjacent.n > 0)
                    Text(
                      '另有 ${week.adjacent.n} 道同层新题换了做法或题型，答对 ${week.adjacent.hits} 道，单独统计。',
                      style: secondaryStyle,
                    ),
                  if (week.afterCorrection.n > 0)
                    Text(
                      '原题订正后，独立复测了 ${week.afterCorrection.n} 道新题，答对 ${week.afterCorrection.hits} 道。',
                      style: itemStyle,
                    ),
                  if (week.echoes > 0)
                    Text(
                      '有 ${week.echoes} 次新题错答与原题的正确答案相同。留意变动的条件。',
                      style: itemStyle,
                    ),
                  Text(
                    week.afterMiss.n == 0
                        ? '还没有错后新题记录。原题订正后，等到期再独立试试。'
                        : week.afterMiss.hits < week.afterMiss.n
                        ? '有些题换了条件仍会出错。对照两道题，试着说出共同规则和改变的条件。'
                        : '你在错后复测中独立解出了新题。下次到期再试，看看能否保持。',
                    style: secondaryStyle,
                  ),
                ],
              ),
            ),
            if (week.comparisons.isNotEmpty) ...[
              gap12,
              Sheet(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Text('错题对照', style: itemStyle),
                    gap8,
                    const Text(
                      '错后换了新题，或答成了旧答案。展开查看最近的记录，最多 5 组。',
                      style: caption,
                    ),
                    for (final e in week.comparisons)
                      _ReviewPair(e, key: ValueKey(e.answer)),
                  ],
                ),
              ),
            ],
            gap12,
            Callout(
              '把握与结果',
              (week.sure == 0
                      ? '本周尚未记录有把握的独立首答。'
                      : '未用提示且标记“很有把握”的 ${week.sure} 题中，答错 ${week.blind} 题。') +
                  week.advice,
              warm: week.blind + week.gaps > 0,
            ),
            if (week.focus.isNotEmpty) ...[
              const Section('优先回看 · 最多 5 题'),
              for (final f in week.focus.take(5)) ...[
                Sheet(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Tag.warm(f.label),
                      gap12,
                      Text(
                        '${f.row.topic.name} · ${f.row.question.kind}',
                        style: itemStyle,
                      ),
                      gap8,
                      Text(f.why, style: textStyle),
                      gap8,
                      Text(f.action, style: caption),
                      gap8,
                      Wrap(
                        spacing: 8,
                        children: [
                          OutlinedButton(
                            onPressed: () =>
                                context.open(LessonPage(f.row.topic)),
                            child: const Text('看讲解'),
                          ),
                          if (f.row.question != f.row.band.practice.question)
                            FilledButton(
                              onPressed: () => context.open(
                                LessonPage(
                                  f.row.topic,
                                  question: f.row.band.practice.question,
                                ),
                              ),
                              child: Text(f.row.band.actionLabel),
                            ),
                          TextButton(
                            onPressed: () => context.open(
                              LessonPage(f.row.topic, question: f.row.question),
                            ),
                            child: const Text('回看原题'),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                gap12,
              ],
            ],
            if (week.units.isNotEmpty) const Section('各单元首答表现'),
            if (week.units.isNotEmpty)
              const Text(
                '独立答对题数 / 本周第一次遇到的题数。仅反映练过的题。摸底、推理和短论单独记录。',
                style: caption,
              ),
            gap12,
            for (final u in week.units.values) ...[
              LinkCard(
                '${u.track.name} · ${u.unit.name}',
                '${u.hits} / ${u.total} 独立答对',
                () => context.open(UnitPage(u.unit)),
              ),
              gap12,
            ],
          ],
        ],
      ),
    );
  }
}

/// Look up the original two events, even if the same item was retried later.
class _ReviewPair extends StatelessWidget {
  final Graded result;
  const _ReviewPair(this.result, {super.key});

  @override
  Widget build(BuildContext context) {
    final p = context.watch.progress;
    final topic = p.by[result.id]!.topic;
    final status = result.adjacent
        ? (result.ok ? '同层新题答对' : '同层新题答错')
        : result.correctedBefore
        ? (result.ok ? '订正后答对' : '订正后仍出错')
        : (result.ok ? '换题答对' : '换题出错');
    Widget side(Graded grade, String label) {
      final q = p.by[grade.id]!.question, a = grade.answer;
      final d = a.time;
      return Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Divider(height: 24),
          Text(
            '${d.year}/${d.month}/${d.day} · $label · ${q.kind}',
            style: caption,
          ),
          gap4,
          Text(q.ask, style: itemStyle),
          gap8,
          Text(
            '当时答了　${a.input}${a.cause.isEmpty ? '' : ' · ${a.cause}'}',
            style: secondaryStyle,
          ),
          Text(
            '参考答案　${q.answers.first}',
            style: secondaryStyle.copyWith(color: pine),
          ),
          gap8,
          Text(q.why, style: textStyle),
        ],
      );
    }

    return ExpansionTile(
      key: ValueKey('week-pair-${result.index}'),
      tilePadding: EdgeInsets.zero,
      expandedCrossAxisAlignment: CrossAxisAlignment.stretch,
      title: Text(topic.name, style: itemStyle),
      subtitle: Text(status, style: secondaryStyle),
      children: [
        Text(result.contrast, style: secondaryStyle),
        side(p.events[result.baseline], '原题'),
        side(result, '复测'),
        gap12,
        TextButton(
          onPressed: () => context.open(LessonPage(topic)),
          child: const Text('回到讲解与变式题'),
        ),
      ],
    );
  }
}
