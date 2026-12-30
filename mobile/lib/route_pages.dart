import 'package:material_ui/material_ui.dart';

import 'academy.dart';
import 'lessons.dart';
import 'school.dart';
import 'ui.dart';
import 'tools.dart';

class GoalButton extends StatelessWidget {
  final StudyGroup group;
  final String label;
  final bool primary;
  const GoalButton(this.group, this.label, {super.key, this.primary = false});

  @override
  Widget build(BuildContext context) {
    final j = context.watch;
    final selected = j.data.focus == group.key;
    void choose() {
      if (!selected) {
        j.data.setGoal(group);
        j.update();
      }
      context.open(const PlanPage());
    }

    final text = Text(selected ? '查看今日任务' : label, textAlign: TextAlign.center);
    return primary
        ? FilledButton(onPressed: choose, child: text)
        : OutlinedButton(onPressed: choose, child: text);
  }
}

class DailyGoal extends StatelessWidget {
  const DailyGoal({super.key});
  @override
  Widget build(BuildContext context) {
    final j = context.watch;
    return Wrap(
      spacing: 6,
      children: [
        for (final n in planOptions)
          ChoiceChip(
            label: Text('$n 题'),
            selected: j.data.goal == n,
            onSelected: (_) {
              j.data.goal = n;
              j.update();
            },
            showCheckmark: false,
          ),
      ],
    );
  }
}

class _TaskCard extends StatelessWidget {
  final StudyTask task;
  final int index;
  final bool planned;
  const _TaskCard(this.task, this.index, {this.planned = true});
  @override
  Widget build(BuildContext context) {
    final r = task.row;
    return Sheet(
      onTap: () => context.open(
        LessonPage(r.topic, question: r.question, scheduled: planned),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          CircleAvatar(
            radius: 16,
            backgroundColor: index == 0 ? pine : mist,
            foregroundColor: index == 0 ? Colors.white : pine,
            child: Text('${index + 1}'),
          ),
          horizontal,
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Wrap(
                  spacing: 6,
                  runSpacing: 4,
                  children: [
                    if (task.type == '补前置' || r.repair)
                      Tag.warm(task.type)
                    else
                      Tag(task.type),
                    if (task.conditional) const Tag('前一步通过后'),
                  ],
                ),
                gap8,
                Text(r.topic.name, style: itemStyle),
                gap4,
                Text('${r.unit.name} · ${r.question.kind}', style: caption),
                gap8,
                Text(task.reason, style: secondaryStyle),
              ],
            ),
          ),
          const SizedBox(width: 4),
          const Icon(Icons.chevron_right_rounded, color: muted),
        ],
      ),
    );
  }
}

class _Path extends StatelessWidget {
  final LearningPlan plan;
  const _Path(this.plan);
  @override
  Widget build(BuildContext context) {
    final book = context.watch.book;
    return Sheet(
      padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 6),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          for (final (i, step) in plan.path.indexed) ...[
            if (i != 0) const Divider(height: 1, color: line),
            _step(context, book, step, i),
          ],
        ],
      ),
    );
  }

  Widget _step(BuildContext context, Catalog book, RouteStep step, int index) {
    final s = step.state;
    final waiting = step.blocked || s.issue?.wait == true;
    final target = !step.base;
    final label = target
        ? '本轮目标'
        : s.risk
        ? '建议补练'
        : s.uncertain
        ? '待确认'
        : '已有依据';
    final above = book.topics[step.parent];
    return InkWell(
      onTap: () => context.open(LessonPage(s.topic)),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 14),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            CircleAvatar(
              radius: 15,
              backgroundColor: target
                  ? pine
                  : s.risk
                  ? sand
                  : mist,
              foregroundColor: target
                  ? Colors.white
                  : s.risk
                  ? ember
                  : pine,
              child: Text('${index + 1}', style: const TextStyle(fontSize: 14)),
            ),
            horizontal,
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Wrap(
                    spacing: 6,
                    runSpacing: 5,
                    children: [
                      if (s.risk) Tag.warm(label) else Tag(label),
                      if (waiting) Tag.warm(step.blocked ? '等前置复测' : '隔日再测'),
                    ],
                  ),
                  gap8,
                  Text(s.topic.name, style: itemStyle),
                  Text(book.school.locationOf(s.topic), style: caption),
                  gap4,
                  Text(
                    s.label,
                    style: secondaryStyle.copyWith(
                      color: s.risk ? ember : pine,
                    ),
                  ),
                  if (above != null) Text('用于「${above.name}」', style: caption),
                ],
              ),
            ),
            const Icon(Icons.chevron_right_rounded, color: muted),
          ],
        ),
      ),
    );
  }
}

class RoutePage extends StatelessWidget {
  final Topic topic;
  const RoutePage(this.topic, {super.key});
  @override
  Widget build(BuildContext context) {
    final j = context.watch, p = LearningPlan(j.progress, preview: topic);
    return Scaffold(
      appBar: AppBar(title: const Text('前置知识与路线')),
      body: PageList(
        children: [
          Text(j.book.school.locationOf(topic), style: caption),
          gap8,
          Text(topic.name, style: titleStyle.copyWith(fontSize: 25)),
          gap8,
          Text(
            '待确认 ${p.untested.length} 项 · 建议补练 ${p.missing.length} 项。这里只预览这一个知识点的路线。',
            style: secondaryStyle,
          ),
          gap16,
          GoalButton(p.focus!, '设为目标并安排任务', primary: true),
          const Section('从哪里开始'),
          _Path(p),
          gap12,
          if (p.path.length == 1)
            Text(
              topic.needs.isEmpty
                  ? '本节没有标注更早的前置要求，可直接学习。'
                  : '已获得支持继续学习的证据，本轮无需回溯。',
              style: caption,
            ),
          if (topic.needs.isNotEmpty) ...[
            const Section('直接用到的知识'),
            for (final id in topic.needs) ...[
              LinkCard(
                j.book.topics[id]!.name,
                j.book.school.locationOf(j.book.topics[id]!),
                () => context.open(RoutePage(j.book.topics[id]!)),
              ),
              gap8,
            ],
          ],
          const Section('可以先试一题'),
          if (p.pool.isNotEmpty)
            _TaskCard(p.pool.first, 0, planned: false)
          else
            const Text('本节今天没有待练题，等复习到期后再独立作答。', style: secondaryStyle),
        ],
      ),
    );
  }
}

class PlanPage extends StatefulWidget {
  const PlanPage({super.key});
  @override
  State<PlanPage> createState() => _PlanPageState();
}

class _PlanPageState extends State<PlanPage> {
  final scroll = ScrollController();
  @override
  void dispose() {
    scroll.dispose();
    super.dispose();
  }

  void change(StudyGroup? group) {
    final j = context.journal;
    if (group == null) {
      j.data.setScope('');
    } else {
      j.data.setGoal(group);
    }
    j.update();
    if (scroll.hasClients) scroll.jumpTo(0);
  }

  @override
  Widget build(BuildContext context) {
    final j = context.watch, p = j.progress.plan, d = j.data;
    final book = j.book, now = j.clock(), next = p.nextGroup;
    final selected = p.focus;
    final task = p.tasks.firstOrNull;
    final school = book.school;
    final surveyKey = selected?.key.split('-').last;
    final survey = school.terms[surveyKey] ?? school.grades[surveyKey];
    final dueDates = p.future.keys.toList()..sort();
    return Scaffold(
      appBar: AppBar(
        title: const Text('我的学习路线'),
        actions: [
          TextButton(
            onPressed: () => context.open(const AnkiPanel()),
            child: const Text('Anki'),
          ),
          IconButton(
            onPressed: () => context.open(const SchoolPage()),
            icon: const Icon(Icons.menu_book_rounded),
            tooltip: '按教材选课',
          ),
        ],
      ),
      body: PageList(
        controller: scroll,
        children: [
          if (j.paired)
            ListTile(
              title: Text('Anki 到期 ${j.ankiDue} 张 · 不占课程题数'),
              subtitle: Text('${j.syncMessage} · 待发送 ${j.waiting} 组'),
              onTap: () => context.open(const AnkiPanel()),
            ),
          Sheet(
            color: mist,
            border: null,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(dateText(now), style: caption.copyWith(color: pine)),
                gap8,
                Text(p.title, style: titleStyle),
                gap4,
                Text(
                  '范围内已通过 ${p.passed} / ${p.total} 个知识点',
                  style: secondaryStyle,
                ),
                gap16,
                Text('今天已练 ${p.done.length} / ${d.goal} 题', style: itemStyle),
                gap8,
                Bar(p.done.length, d.goal),
                gap12,
                Text(p.message, style: secondaryStyle.copyWith(color: dark)),
                if (task != null) ...[
                  gap12,
                  FilledButton.icon(
                    onPressed: () => context.open(
                      LessonPage(
                        task.row.topic,
                        question: task.row.question,
                        scheduled: true,
                      ),
                    ),
                    icon: const Icon(Icons.play_arrow_rounded),
                    label: const Text('开始今日任务'),
                  ),
                ],
              ],
            ),
          ),
          gap8,
          Wrap(
            spacing: 8,
            runSpacing: 5,
            children: [
              TextButton.icon(
                onPressed: () => context.open(const OutlookPage()),
                icon: const Icon(Icons.calendar_month_outlined, size: 18),
                label: const Text('未来 7 天安排'),
              ),
              if (j.progress.totalWrong > 0)
                TextButton(
                  onPressed: () => context.open(const LegacyPage('island')),
                  child: const Text('按错题自动换题'),
                ),
              if (survey != null)
                TextButton(
                  onPressed: () => context.open(ScanPage(survey)),
                  child: Text(
                    survey.next(d) == null
                        ? '摸底报告'
                        : survey.answers(d).isEmpty
                        ? '开始摸底'
                        : '继续摸底',
                  ),
                ),
              if (selected != null || d.scope.isNotEmpty)
                TextButton(
                  onPressed: () => change(null),
                  child: const Text('恢复全部方向'),
                ),
            ],
          ),
          if (task != null) ...[
            Section('今日任务 · ${p.tasks.length} 题'),
            const Text('每次作答后都会重新排。建议从第一题依次练起。', style: caption),
            gap12,
            for (final (i, x) in p.tasks.indexed) ...[_TaskCard(x, i), gap8],
          ] else ...[
            Section(p.finishedToday ? '今日目标已完成' : '本轮暂时没有待办'),
            if (next != null)
              OutlinedButton(
                onPressed: () => change(next),
                child: Text('切换到${next.label}', textAlign: TextAlign.center),
              ),
          ],
          const Section('这条路线从哪里开始'),
          Text(
            '当前起点 · ${p.leader.topic.name}。先确认有疑问的前置知识，再回到本轮目标。',
            style: secondaryStyle,
          ),
          gap12,
          _Path(p),
          if (p.trouble.isNotEmpty) ...[
            Section('目标范围内待复查 · ${p.trouble.length}'),
            for (final s in p.trouble.take(6)) ...[
              LinkCard(
                s.topic.name,
                '${school.locationOf(s.topic)}\n${s.label}',
                () => context.open(RoutePage(s.topic)),
              ),
              gap8,
            ],
            if (p.trouble.length > 6)
              const Text('先列出最优先的六项，完成后自动补上后面的内容。', style: caption),
          ],
          if (p.done.isNotEmpty) ...[
            Section('今天已练 · ${p.done.length} 题'),
            for (final r in p.done) ...[
              LinkCard(
                r.topic.name,
                '${r.question.kind} · ${r.label}',
                () => context.open(LessonPage(r.topic)),
                leading: BadgeIcon(
                  r.repair ? Icons.refresh_rounded : Icons.check_rounded,
                  fg: r.repair ? ember : pine,
                  bg: r.repair ? sand : mist,
                  size: 34,
                ),
              ),
              gap8,
            ],
          ],
          const Section('未来 7 天到期复习'),
          if (dueDates.isEmpty)
            const Text('当前范围未来一周暂无到期复习。做完任务后会在这里列出复测日期。', style: secondaryStyle)
          else
            for (final n in dueDates) ...[
              LinkCard(
                '${dateText(DateTime(now.year, now.month, now.day + n))} · ${p.future[n]!.length} 题',
                p.future[n]!.map((r) => r.topic.name).toSet().take(4).join('、'),
                () => context.open(
                  _DuePage(
                    p.future[n]!,
                    DateTime(now.year, now.month, now.day + n),
                  ),
                ),
              ),
              gap8,
            ],
          if (p.later.isNotEmpty) ...[
            const Section('接下来可能会练'),
            Sheet(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  for (final x in p.later)
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: 4),
                      child: Text(
                        '${x.type} · ${x.row.topic.name} · ${x.row.question.kind}',
                        style: secondaryStyle,
                      ),
                    ),
                  gap8,
                  const Text('这是候选顺序，会随新答案和到期复习调整。', style: caption),
                ],
              ),
            ),
          ],
          if (p.outside > 0) ...[
            gap12,
            Text('另外有 ${p.outside} 道范围外的题已到期，可到首页的「复习」查看。', style: caption),
          ],
          const Section('每天练多少'),
          const DailyGoal(),
          const Text('按本机日期统计所有方向练过的不同题目。摸底和当天重复作答不增加题数。', style: caption),
          if (next != null && task != null) ...[
            gap16,
            OutlinedButton(
              onPressed: () => change(next),
              child: Text('切换到${next.label}', textAlign: TextAlign.center),
            ),
          ],
          gap16,
          const Callout(
            '任务怎样安排？',
            '优先处理错题、提示后答对的题和到期复习，再补齐未完成的练习。没做过的前置知识先试一题。独立答对可以继续，基础与迁移各独立答对一题才记为通过。挑战选做，复习时优先换同层新题。',
          ),
        ],
      ),
    );
  }
}

class _DuePage extends StatelessWidget {
  final List<ItemProgress> rows;
  final DateTime date;
  const _DuePage(this.rows, this.date);
  @override
  Widget build(BuildContext context) {
    final j = context.watch;
    final current = rows
        .map((r) => j.progress.by[r.question.id]!)
        .where((r) => r.due == localDay(date));
    return Scaffold(
      appBar: AppBar(title: const Text('复习预告')),
      body: PageList(
        children: [
          Text(dateText(date), style: titleStyle),
          gap8,
          const Text('可以提前回看知识点，间隔到期后再独立检验。', style: secondaryStyle),
          gap16,
          if (current.isEmpty) const Text('复习安排已更新。', style: caption),
          for (final r in current) ...[
            LinkCard(
              r.topic.name,
              '${j.book.school.locationOf(r.topic)} · ${r.question.kind}',
              () => context.open(LessonPage(r.topic)),
            ),
            gap8,
          ],
        ],
      ),
    );
  }
}

class OutlookPage extends StatelessWidget {
  const OutlookPage({super.key});
  @override
  Widget build(BuildContext context) {
    final j = context.watch;
    final days = outlook(j.book, j.data, j.clock());
    final count = days.expand((d) => d.tasks).length;
    final reviews = days.fold(0, (sum, d) => sum + d.reviews);
    return Scaffold(
      appBar: AppBar(title: const Text('未来 7 天学习安排')),
      body: PageList(
        children: [
          Text(j.progress.plan.title, style: titleStyle),
          gap4,
          Text('每天最多 ${j.data.goal} 题 · 从明天起算', style: caption),
          gap12,
          Callout(
            '预计练习 $count 题次，其中复习 $reviews 题次',
            '假设从今天起每天按首轮安排完成，未用提示的题都独立答对。点日期查看题目。预览不写入进度，实际安排会随作答调整。',
          ),
          gap16,
          for (final (i, day) in days.indexed) ...[
            Sheet(
              padding: EdgeInsets.zero,
              child: ExpansionTile(
                key: PageStorageKey('outlook-${localDay(day.date)}'),
                shape: const Border(),
                initiallyExpanded: i == 0,
                title: Text(
                  '${i == 0 ? '明天 · ' : ''}${dateText(day.date)}',
                  style: itemStyle,
                ),
                subtitle: Text(
                  day.tasks.isEmpty
                      ? '暂无任务'
                      : '${day.tasks.length} 题 · 复习 ${day.reviews} 题',
                  style: caption,
                ),
                children: [
                  if (day.tasks.isEmpty)
                    const Padding(
                      padding: EdgeInsets.all(16),
                      child: Text(
                        '当前目标当天没有待办。可以休息，或选择其他章节。',
                        style: secondaryStyle,
                      ),
                    ),
                  for (final x in day.tasks) ...[
                    const Divider(color: line, height: 1),
                    ListTile(
                      onTap: () => context.open(LessonPage(x.topic)),
                      title: Text(
                        '${x.topic.name} · ${x.question.kind}',
                        style: textStyle,
                      ),
                      subtitle: Text(
                        '${x.type}${x.review && x.type == '补前置' ? ' · 到期复习' : ''} · ${j.book.units[parentOf(x.topic.id)]!.name}',
                        style: caption,
                      ),
                      trailing: const Icon(
                        Icons.chevron_right_rounded,
                        color: muted,
                      ),
                    ),
                  ],
                ],
              ),
            ),
            gap12,
          ],
        ],
      ),
    );
  }
}

class AnkiPanel extends StatefulWidget {
  const AnkiPanel({super.key});
  @override
  State<AnkiPanel> createState() => _AnkiPanelState();
}

class _AnkiPanelState extends State<AnkiPanel> {
  final input = TextEditingController();
  @override
  void dispose() {
    input.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final j = context.watch;
    final entries = j.data.anki.entries.toList()
      ..sort((a, b) => (b.value['at'] as int).compareTo(a.value['at']));
    return Scaffold(
      appBar: AppBar(title: const Text('Anki 双向复习')),
      body: PageList(
        children: [
          const Text(
            '在电脑 Anki 安装拾阶插件并重启。更新 Mac 家庭主机，两端连同一网络。在工具菜单复制安卓配对码。请勿分享。',
          ),
          gap12,
          if (!j.paired) ...[
            TextField(
              controller: input,
              obscureText: true,
              autocorrect: false,
              enableSuggestions: false,
              decoration: const InputDecoration(labelText: '安卓配对码'),
            ),
            FilledButton(
              onPressed: () async {
                final code = input.text.trim();
                input.clear();
                await j.connect(code);
              },
              child: const Text('连接 Anki'),
            ),
          ] else ...[
            Text(
              '待发送 ${j.waiting} 组 · ${j.synced == 0 ? "尚未同步" : shortTime(DateTime.fromMillisecondsSinceEpoch(j.synced))}',
            ),
            FilledButton(
              onPressed: j.syncing ? null : j.syncAnki,
              child: const Text('立即同步'),
            ),
            TextButton(
              onPressed: () async {
                if (await showDialog<bool>(
                      context: context,
                      builder: (c) => AlertDialog(
                        title: const Text('断开并清除待发队列和统计？'),
                        content: const Text('保留 Anki 卡片和课程成绩。'),
                        actions: [
                          TextButton(
                            onPressed: () => Navigator.pop(c, false),
                            child: const Text('取消'),
                          ),
                          TextButton(
                            onPressed: () => Navigator.pop(c, true),
                            child: const Text('断开'),
                          ),
                        ],
                      ),
                    ) ==
                    true) {
                  j.disconnect();
                }
              },
              child: const Text('断开配对'),
            ),
          ],
          Text(j.syncMessage, style: caption),
          gap12,
          const Text(
            '核对全部五张 AI 卡后自动发送。每日每卡只统计首次回想，评分不计入成绩。跨日答好不同卡后，还要在拾阶独立完成未见过的题。',
          ),
          for (final e in entries) ...[
            gap12,
            Text(
              j.book.topics[e.key]?.name ?? '数独 · ${e.key}',
              style: titleStyle,
            ),
            Text(
              '${const {"risk": "回想不稳，先检查基础", "slow": "回想费力", "recall": "跨日回想成功，检查迁移", "thin": "还需跨日证据", "new": "尚未复习"}[e.value["status"]]} · 到期 ${e.value["due"] ?? 0} 张 · 成功 ${e.value["days"]} 天 · 最近五次重来 ${e.value["misses"]} 次',
            ),
            if (j.book.topics[e.key] != null)
              TextButton(
                onPressed: () =>
                    context.open(LessonPage(j.book.topics[e.key]!)),
                child: const Text('查看知识点'),
              ),
          ],
        ],
      ),
    );
  }
}
