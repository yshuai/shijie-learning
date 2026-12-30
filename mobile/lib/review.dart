import 'package:material_ui/material_ui.dart';

import 'academy.dart';
import 'exercises.dart';
import 'ui.dart';
import 'lessons.dart';
import 'tools.dart';
import 'week.dart';
import 'route_pages.dart';

const guides = {
  '概念混淆': '把混淆的两个概念各写一个例子，再找一个只符合其中之一的反例。',
  '漏看条件': '先圈出题目中的范围、否定与单位，把问题换成自己的话再回答。',
  '推理断步': '把已知、要证和连接二者的规则各写一行，先补最小的缺口。',
  '计算或拼写': '把过程分行，最后用代回、估算或逐字核对检查答案。',
  '拿不准，猜的': '先合上讲义，回忆一条能排除错误答案的依据，再做迁移题。',
};

String insight(Progress p) {
  if (p.data.events.isEmpty) return '做完第一道练习后，这里会列出复习时间、错因和下一步建议。';
  if (p.totalWrong == 0) {
    return p.repairs.isEmpty
        ? '目前没有答错的记录。换一道迁移题，或隔天再从记忆里提取一次。'
        : '有借助提示完成的题。先试另一种情境，明天再独立复习。';
  }
  final counts = <String, int>{};
  for (final e in p.data.events.where((e) => e.cause.isNotEmpty)) {
    counts.update(e.cause, (n) => n + 1, ifAbsent: () => 1);
  }
  final common = counts.entries.isEmpty
      ? null
      : counts.entries.reduce((a, b) => a.value >= b.value ? a : b);
  final weak = p.repairs.firstOrNull;
  final lead = '${p.totalWrong} 次答错中，有 ${p.confidentWrong} 次标了“很有把握”。';
  if (common != null) {
    return '$lead你标记了 ${common.value} 次“${common.key}”。${guides[common.key]}';
  }
  if (weak != null) {
    return '$lead建议先看“${weak.topic.name}”。对照当时的选择和解析，标出具体卡住的一步。';
  }
  return '$lead目前已没有待订正题。下一次到期时，先说出理由再选答案。';
}

class ReviewPage extends StatefulWidget {
  const ReviewPage({super.key});
  @override
  State<ReviewPage> createState() => _ReviewPageState();
}

class _ReviewPageState extends State<ReviewPage> {
  int? tab;
  int limit = 25;
  String cause = '';
  @override
  Widget build(BuildContext context) {
    final j = context.watch, p = j.progress, d = j.data;
    final current =
        tab ??
        (p.due.isNotEmpty
            ? 0
            : p.repairs.isNotEmpty
            ? 1
            : d.events.isNotEmpty
            ? 3
            : 0);
    final saved = j.book.topics.values
        .where((t) => d.marks.contains(t.id) || d.notes.containsKey(t.id))
        .toList();
    final labels = [
      '到期 ${p.due.length}',
      '待巩固 ${p.repairs.length}',
      '收藏与笔记',
      '作答记录',
    ];
    final rows = current == 0 ? p.due : p.repairs;
    final history = p.events.reversed
        .where((e) => cause == '' || e.answer.cause == cause)
        .toList();
    final total = [
      p.due.length,
      p.repairs.length,
      saved.length,
      history.length,
    ][current];
    return PageList(
      pageKey: 'review-$current-$cause',
      children: [
        Text('复习', style: titleStyle.copyWith(fontSize: 27)),
        gap16,
        Sheet(
          child: Column(
            children: [
              Row(
                children: [
                  Metric('${p.good.length}', '今日独立答对'),
                  Metric('${p.passed}', '知识点通过'),
                  Metric('${p.retained}', '隔日巩固'),
                ],
              ),
              gap8,
              Text(
                '基础与迁移均通过新题验证 ${p.confirmed} 个 · 挑战通过 ${p.challenges} 个',
                style: caption,
              ),
              const Divider(height: 28),
              Text(insight(p), style: secondaryStyle),
              TextButton.icon(
                onPressed: () => context.open(const LegacyPage('island')),
                icon: const Icon(Icons.extension_outlined),
                label: const Text('错题变式实验室'),
              ),
              gap8,
              TextButton.icon(
                onPressed: () => context.open(const WeekPage()),
                icon: const Icon(Icons.bar_chart_rounded),
                label: const Text('近 7 天学习报告'),
              ),
            ],
          ),
        ),
        gap16,
        Wrap(
          spacing: 6,
          children: [
            for (final (i, label) in labels.indexed)
              ChoiceChip(
                label: Text(label),
                showCheckmark: false,
                selected: current == i,
                onSelected: (_) => setState(() {
                  tab = i;
                  limit = 25;
                }),
                padding: const EdgeInsets.symmetric(horizontal: 1),
                labelPadding: const EdgeInsets.symmetric(horizontal: 9),
              ),
          ],
        ),
        gap12,
        if (current == 0 || current == 1) ...[
          if (rows.isEmpty)
            EmptyState(
              current == 0 ? '今天没有到期题' : '暂时没有待巩固的题',
              current == 0
                  ? '独立答对后，第 1、3、7、14、30、60 天依次安排下一轮复习。'
                  : '答错和借助提示的题会收进这里。',
            ),
          if (current == 1 && rows.isNotEmpty) ...[
            const Text('答错或借助提示的题会留在这里。今天可订正或加练，隔日换题独立答对后移出。', style: caption),
            gap12,
          ],
          for (final r in rows.take(limit)) ...[_Revision(r.band), gap12],
        ] else if (current == 2) ...[
          if (saved.isEmpty)
            const EmptyState('还没有收藏或笔记', '打开任意一节课，点右上角的书签，或在讲解末尾记一笔。'),
          for (final t in saved.take(limit)) ...[
            LinkCard(
              t.name,
              d.notes[t.id] ?? j.book.units[parentOf(t.id)]!.name,
              () => context.open(LessonPage(t)),
              leading: BadgeIcon(
                d.marks.contains(t.id)
                    ? Icons.bookmark_rounded
                    : Icons.edit_note,
              ),
            ),
            gap12,
          ],
        ] else ...[
          if (d.events.isNotEmpty) ...[
            DropdownButtonFormField<String>(
              initialValue: cause,
              decoration: const InputDecoration(labelText: '按自记错因筛选'),
              items: [
                for (final s in ['', ...reasons])
                  DropdownMenuItem(
                    value: s,
                    child: Text(s.isEmpty ? '全部作答' : s),
                  ),
              ],
              onChanged: (s) => setState(() {
                cause = s ?? '';
                limit = 25;
              }),
            ),
            gap16,
          ],
          if (history.isEmpty)
            const EmptyState('这里还没有记录', '提交答案后可以逐条回看原题、选择和解析。'),
          for (final e in history.take(limit)) ...[HistoryItem(e), gap12],
        ],
        if (total > limit)
          OutlinedButton(
            onPressed: () => setState(() => limit += 25),
            child: Text('查看更多 · 还剩 ${total - limit} 条'),
          ),
      ],
    );
  }
}

class _Revision extends StatelessWidget {
  final PracticeBand band;
  const _Revision(this.band);
  @override
  Widget build(BuildContext context) {
    final s = band;
    final origin = s.problem ?? s.anchor!;
    final a = origin.answer;
    final wrong = !origin.ok;
    final first = context.watch.progress.by[a.id]!.question;
    final move = s.practice.question;
    final reason = a.cause.isEmpty ? '' : '\n上次错因 · ${a.cause}';
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        LinkCard(
          s.topic.name,
          '${s.track.name} · ${s.label}$reason\n${s.actionLabel}',
          () => context.open(LessonPage(s.topic, question: move)),
          key: ValueKey('review-${move.id}'),
          leading: a.sure && wrong
              ? const BadgeIcon(
                  Icons.priority_high_rounded,
                  fg: ember,
                  bg: sand,
                )
              : const BadgeIcon(Icons.history_rounded),
        ),
        if (wrong || s.used == 4)
          TextButton(
            onPressed: () => context.open(LegacyPage('island', focusId: a.id)),
            child: const Text('同类变式加练'),
          ),
        if (!s.ready && wrong && first != move)
          Align(
            alignment: Alignment.centerRight,
            child: TextButton(
              onPressed: () =>
                  context.open(LessonPage(s.topic, question: first)),
              child: Text(s.corrected ? '回看原题' : '订正原题'),
            ),
          ),
      ],
    );
  }
}

class HistoryItem extends StatelessWidget {
  final Graded graded;
  const HistoryItem(this.graded, {super.key});
  @override
  Widget build(BuildContext context) {
    final e = graded.answer;
    final j = context.watch, r = j.progress.by[e.id]!, q = r.question;
    final ok = graded.ok;
    final helped = e.hint ? '用过提示' : '未看提示';
    return Sheet(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Wrap(
            spacing: 9,
            runSpacing: 6,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              ok ? const Tag('答案正确') : const Tag.warm('答错'),
              Text('${shortTime(e.time)} · $helped', style: caption),
              if (e.sure) const Tag.warm('很有把握'),
            ],
          ),
          gap12,
          Text('${q.kind} · ${graded.evidence}', style: caption),
          gap4,
          Text(q.ask, style: itemStyle),
          gap8,
          Text('你的答案　${e.input}', style: secondaryStyle),
          if (!ok)
            Text(
              '参考答案　${q.answers.first}',
              style: secondaryStyle.copyWith(color: pine),
            ),
          gap8,
          if (!ok)
            Text(
              q.diagnosis(e.input) ?? r.topic.hint,
              style: secondaryStyle.copyWith(color: pine),
            ),
          Text(q.why, style: secondaryStyle),
          if (graded.contrast.isNotEmpty) ...[gap12, AnswerComparison(graded)],
          if (!ok)
            Wrap(
              spacing: 6,
              children: [
                for (final reason in reasons)
                  ChoiceChip(
                    label: Text(reason),
                    selected: e.cause == reason,
                    onSelected: (on) {
                      e.cause = on ? reason : '';
                      j.update();
                    },
                  ),
              ],
            ),
          gap8,
          TextButton(
            onPressed: () => context.open(LegacyPage('anki', focusId: q.id)),
            child: const Text('5 道变式 · Anki'),
          ),
          TextButton(
            onPressed: () => context.open(LessonPage(r.topic, question: q)),
            child: Text('重做 · ${r.topic.name}'),
          ),
        ],
      ),
    );
  }
}

class ProfilePage extends StatelessWidget {
  const ProfilePage({super.key});
  @override
  Widget build(BuildContext context) {
    final j = context.watch, p = j.progress, d = j.data, b = j.book;
    return PageList(
      pageKey: 'profile',
      children: [
        Text('我的学习', style: titleStyle.copyWith(fontSize: 27)),
        gap16,
        Sheet(
          child: Column(
            children: [
              Row(
                children: [
                  Metric('${p.completed}/${b.units.length}', '单元达标'),
                  Metric('${d.proofs.length}', '推理完成'),
                  Metric(
                    '${d.writing.values.where((v) => v.ticks.length == 4).length}',
                    '短论自评',
                  ),
                ],
              ),
              const Divider(height: 26),
              for (final tr in b.tracks) ...[
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        tr.name,
                        style: itemStyle.copyWith(fontSize: 15),
                      ),
                    ),
                    Text(
                      '${tr.topics.where(p.pass).length} / ${tr.topics.length} 知识点',
                      style: caption,
                    ),
                  ],
                ),
                gap8,
                Bar(
                  tr.topics.where(p.pass).length,
                  tr.topics.length,
                  color: tones[tr.id]!.$2,
                ),
                gap12,
              ],
              TextButton.icon(
                onPressed: () => context.open(const MethodPage()),
                icon: const Icon(Icons.info_outline, size: 18),
                label: const Text('判题、达标规则与资料来源'),
              ),
            ],
          ),
        ),
        const Section('学习计划'),
        Sheet(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text('每日目标 · 不同题目数', style: itemStyle),
              const DailyGoal(),
              gap12,
              DropdownButtonFormField<String>(
                key: ValueKey(d.scope),
                initialValue: d.scope,
                decoration: const InputDecoration(labelText: '今日推荐方向'),
                items: [
                  for (final id in ['', ...b.track.keys])
                    DropdownMenuItem(
                      value: id,
                      child: Text(b.track[id]?.name ?? '全部课程'),
                    ),
                ],
                onChanged: (s) {
                  d.setScope(s ?? '');
                  j.update();
                },
              ),
              gap8,
              Text('当前目标 · ${p.plan.title}', style: itemStyle),
              gap4,
              const Text('切换方向会取消具体目标，保留摸底和答题进度。复习页始终显示全部方向。', style: caption),
              TextButton(
                onPressed: () => context.open(const PlanPage()),
                child: const Text('查看学习路线'),
              ),
            ],
          ),
        ),
        const Section('本机档案'),
        const BackupCard(),
        const Section('离线工具'),
        LinkCard(
          '工程训练与专项练习',
          '独立记录，可在工具内的设置中导出',
          () => context.open(const LegacyPage('home')),
          leading: const BadgeIcon(Icons.widgets_outlined),
        ),
        gap12,
        LinkCard(
          '关于拾阶',
          '版本 1.4.0 · 本地判题，无需账号',
          () => context.open(const MethodPage()),
          leading: ClipRRect(
            borderRadius: BorderRadius.circular(12),
            child: Image.asset('assets/logo.png', width: 42),
          ),
        ),
        TextButton(
          onPressed: () => showLicensePage(
            context: context,
            applicationName: '拾阶',
            applicationVersion: '1.4.0',
          ),
          child: const Text('第三方许可'),
        ),
      ],
    );
  }
}

class MethodPage extends StatelessWidget {
  const MethodPage({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('关于学习与判题')),
    body: PageList(
      children: [
        const Callout(
          '练习通过 ≠ 掌握整门学科',
          '每个知识点分为基础、迁移、挑战三层，每层四题。基础和迁移各独立答对一题即通过，挑战选做。单元通过至少 80% 的知识点算练习达标。',
        ),
        const Section('哪些记录会更新进度？'),
        const Text(
          '答错或借助提示后，原题改对只记订正。错后优先换一道同层、同做法、同题型的新题。配对题都做过时，可能先换个角度练习，再轮换同做法的旧题。换做法不会消除原来的错处。提前加练不增加复习进度。',
          style: textStyle,
        ),
        const Section('怎样判断能否举一反三？'),
        const Text(
          '基础和迁移两层都在到期时独立做对过新题，才会显示“新题已验证”。旧题轮换只算间隔复习。两层的复习等级都达到二级才算隔日巩固。再答错或依赖提示会重置该层。题量有限，结果只能用作判断线索。',
          style: textStyle,
        ),
        gap12,
        const Text(
          '两次到期复习的间隔依次为 1、3、7、14、30、60 天，之后保持 60 天。按设备本地日期计算。超过 6000 条后定期精简历史。优先保留首答、末答及决定复习进度的记录，较早的加练可能不再显示。',
          style: textStyle,
        ),
        const Section('路线如何找出前置知识？'),
        const Text(
          '优先看近期错题、提示和复习记录。每章抽测一个知识点，答错会建议补练。缺少练习证据的前置知识先试一道，独立答对可继续。当天错题或借助提示的题隔日再测，依赖它的任务也会调整。路线只是建议，随时可以自己选课。',
          style: textStyle,
        ),
        const Section('本地判题能做什么？'),
        const Text(
          '选择题核对选项。填空按预设答案及常见写法匹配，不能理解任意等价表达。逻辑实验室枚举真值。短论仅标出用语线索，四项量表由本人自评，不计入客观题通过率。无需联网或付费模型。',
          style: textStyle,
        ),
        const Section('内容与延伸阅读'),
        const Text(
          '中学部分按学段精选十科知识点，参考教育部课程标准与常见教材目录。分册和高中选修进度供参考。逻辑和哲学参考 forall x、OpenStax 及 Stanford Encyclopedia of Philosophy。练习内容为独立编写，适合作为复习和讨论起点。',
          style: textStyle,
        ),
        gap12,
        const SelectableText(
          '课本与教学资源\nhttps://basic.smartedu.cn/\n\n逻辑读本\nhttps://forallx.openlogicproject.org/\n\n哲学百科\nhttps://plato.stanford.edu/\n\n完整来源与练习规则\nhttps://github.com/yshuai/shijie-learning/blob/main/CURRICULUM.md',
          style: secondaryStyle,
        ),
        gap12,
        const Text(
          '应用内资料地址可长按复制。新课程的备份包含私人笔记和答案，请妥善保管。工程实战和专项训练在独立的本地网页内运行。',
          style: caption,
        ),
      ],
    ),
  );
}
