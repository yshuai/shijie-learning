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
  String get action => row.level > 0
      ? '后来已独立答对'
      : row.wait
      ? '今天可订正，明日再测'
      : '到期可再练';
}

/// First submission of each item within seven local dates. All retries count
/// toward workload but never replace the original answer in the comparison.
class WeekSummary {
  final List<WeekDayCount> days = [];
  final units = <String, UnitCount>{};
  final focus = <StudyFocus>[];
  int total = 0,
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
    for (final e in p.data.events) {
      final offset = localDay(e.time) - p.today + 6;
      if (offset < 0 || offset > 6) continue;
      days[offset].count++;
      total++;
      if (first.containsKey(e.id)) continue;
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
      if (row.question.accepts(e.input)) {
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
      final gap = !e.hint && independent.contains(row.topic.items.first.id);
      if (gap) gaps++;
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
    focus.sort((a, b) {
      if (a.rank != b.rank) return a.rank - b.rank;
      if (a.event.at != b.event.at) return b.event.at - a.event.at;
      return a.index - b.index;
    });
  }
  String get advice {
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
                    '共 ${week.n} 道不同练习。每题只看这 7 天内首次提交。提示题单列，重做只计入提交次数。',
                    style: caption,
                  ),
                ],
              ),
            ),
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
                        '${f.row.topic.name} · ${f.row.question.id.endsWith('.1') ? '基础题' : '迁移题'}',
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
                          TextButton(
                            onPressed: () => context.open(
                              LessonPage(f.row.topic, question: f.row.question),
                            ),
                            child: const Text('再练这题'),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                gap12,
              ],
            ],
            const Section('各单元首答表现'),
            const Text(
              '独立答对题数 / 这 7 天练过的不同题数。仅反映练过的题。摸底、推理和短论单独记录。',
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
