import 'dart:async';

import 'package:material_ui/material_ui.dart';

import 'academy.dart';
import 'diagnostic.dart';
import 'exercises.dart';
import 'route_pages.dart';
import 'school.dart';
import 'ui.dart';
import 'tools.dart';
import 'workshops.dart';

class CatalogPage extends StatelessWidget {
  final String scope;
  final ValueChanged<String> change;
  const CatalogPage(this.scope, this.change, {super.key});
  @override
  Widget build(BuildContext context) {
    final j = context.watch, book = j.book;
    final selected = book.track[scope];
    final pinned = j.data.scope == scope && j.data.focus.isEmpty;
    return PageList(
      pageKey: 'catalog-$scope',
      children: [
        Row(
          children: [
            Expanded(
              child: Text('课程', style: titleStyle.copyWith(fontSize: 27)),
            ),
            IconButton(
              tooltip: '搜索知识点',
              onPressed: () => context.open(const SearchPage()),
              icon: const Icon(Icons.search_rounded),
            ),
          ],
        ),
        gap4,
        Text(
          '${book.units.length} 个单元  ·  ${book.topics.length} 个知识点  ·  ${book.questions.length} 道题',
          style: secondaryStyle,
        ),
        gap12,
        Wrap(
          spacing: 7,
          children: [
            for (final id in ['', ...book.track.keys])
              ChoiceChip(
                label: Text(book.track[id]?.name ?? '全部'),
                selected: scope == id,
                onSelected: (_) => change(id),
                showCheckmark: false,
                padding: const EdgeInsets.symmetric(horizontal: 1),
                labelPadding: const EdgeInsets.symmetric(horizontal: 8),
              ),
          ],
        ),
        gap8,
        if (selected == null || scope == 'junior' || scope == 'senior') ...[
          LinkCard(
            '按教材选课',
            '全科抽测 · 按年级、学期和章节练习',
            () => context.open(const SchoolPage()),
            leading: const BadgeIcon(Icons.auto_stories_outlined),
          ),
          gap12,
        ],
        if (selected == null) ...[
          for (final track in book.tracks) ...[
            Sheet(
              color: tones[track.id]!.$1,
              border: null,
              onTap: () => change(track.id),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(track.name, style: titleStyle),
                        gap4,
                        Text(
                          track.intro,
                          style: secondaryStyle.copyWith(color: dark),
                        ),
                        gap12,
                        Text(
                          '${track.units.where(j.progress.done).length} / ${track.units.length} 单元达标',
                          style: caption.copyWith(color: tones[track.id]!.$2),
                        ),
                      ],
                    ),
                  ),
                  horizontal,
                  Image.asset(
                    'assets/${track.id}.png',
                    width: 82,
                    excludeFromSemantics: true,
                  ),
                ],
              ),
            ),
            gap12,
          ],
          const Text('中学课程按学段精选考点，未覆盖所有教材章节。', style: caption),
        ] else ...[
          Sheet(
            color: tones[selected.id]!.$1,
            border: null,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(selected.tag, style: itemStyle),
                gap4,
                Text(
                  selected.intro,
                  style: secondaryStyle.copyWith(color: dark),
                ),
                gap8,
                TextButton.icon(
                  icon: Icon(
                    pinned
                        ? Icons.check_circle_rounded
                        : Icons.push_pin_outlined,
                    size: 17,
                  ),
                  onPressed: () {
                    j.data.setScope(pinned ? '' : scope);
                    j.update();
                    context.toast(
                      j.data.scope.isEmpty
                          ? '已恢复全部方向推荐'
                          : '首页优先推荐${selected.name}',
                    );
                  },
                  label: Text(pinned ? '已设为学习方向 · 取消' : '设为首页学习方向'),
                ),
              ],
            ),
          ),
          gap12,
          CheckEntry(selected),
          gap12,
          for (final (i, u) in selected.units.indexed) ...[
            LinkCard(
              u.name,
              '${u.goal}\n${j.progress.unitPass(u)} / ${u.topics.length} 个知识点通过',
              () => context.open(UnitPage(u)),
              leading: Container(
                width: 38,
                height: 38,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: tones[scope]!.$1,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(
                  (i + 1).toString().padLeft(2, '0'),
                  style: itemStyle.copyWith(
                    color: tones[scope]!.$2,
                    fontSize: 15,
                  ),
                ),
              ),
              trailing: j.progress.done(u)
                  ? const Icon(Icons.check_circle, color: pine)
                  : null,
            ),
            gap12,
          ],
        ],
      ],
    );
  }
}

class SearchPage extends StatefulWidget {
  const SearchPage({super.key});
  @override
  State<SearchPage> createState() => _SearchPageState();
}

class _SearchPageState extends State<SearchPage> {
  String query = '';
  final input = TextEditingController();
  @override
  void dispose() {
    input.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final j = context.watch;
    final kw = query.trim().toLowerCase();
    final keywords = kw.split(RegExp(r'\s+'));
    final rows = j.book.topics.values
        .map((t) => j.progress.by[t.items.first.id]!)
        .where((r) {
          final c = j.book.school.chapters[r.topic.chapter];
          final text = [
            r.track.name,
            r.unit.name,
            if (c != null) ...[
              c.term.grade.shortName,
              c.term.label,
              c.term.book,
              c.name,
            ],
            r.topic.name,
            r.topic.lesson,
            r.topic.example,
            ...r.topic.items.map((q) => q.ask),
          ].join(' ').toLowerCase();
          return keywords.every(text.contains);
        })
        .toList();
    return Scaffold(
      appBar: AppBar(title: const Text('搜索知识点')),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 740),
            child: Column(
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(18, 8, 18, 6),
                  child: TextField(
                    controller: input,
                    autofocus: true,
                    onChanged: (s) => setState(() => query = s),
                    decoration: InputDecoration(
                      hintText: '例如 七上 数学、贝叶斯、孔子',
                      prefixIcon: const Icon(Icons.search),
                      suffixIcon: query.isEmpty
                          ? null
                          : IconButton(
                              tooltip: '清空',
                              icon: const Icon(Icons.close),
                              onPressed: () {
                                input.clear();
                                setState(() => query = '');
                              },
                            ),
                    ),
                  ),
                ),
                if (kw.isEmpty)
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 18),
                    child: Wrap(
                      spacing: 8,
                      children: [
                        for (final w in [
                          '反例',
                          '康德',
                          '一次函数',
                          '史料',
                          'Python',
                          '召回率',
                        ])
                          ActionChip(
                            label: Text(w),
                            onPressed: () {
                              input.text = w;
                              setState(() => query = w);
                            },
                          ),
                      ],
                    ),
                  ),
                Expanded(
                  child: rows.isEmpty
                      ? const Center(child: Text('没有匹配的内容，换一个关键词试试。'))
                      : ListView.builder(
                          key: ValueKey(kw),
                          padding: const EdgeInsets.all(18),
                          keyboardDismissBehavior:
                              ScrollViewKeyboardDismissBehavior.onDrag,
                          itemCount: rows.length,
                          itemBuilder: (context, i) {
                            final r = rows[i];
                            return Padding(
                              padding: const EdgeInsets.only(bottom: 12),
                              child: LinkCard(
                                r.topic.name,
                                r.topic.chapter == null
                                    ? '${r.track.name} / ${r.unit.name}'
                                    : j.book.school.locationOf(r.topic),
                                () => context.open(LessonPage(r.topic)),
                              ),
                            );
                          },
                        ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class UnitPage extends StatelessWidget {
  final Unit unit;
  const UnitPage(this.unit, {super.key});
  @override
  Widget build(BuildContext context) {
    final j = context.watch,
        p = j.progress,
        tr = j.book.track[parentOf(unit.id)]!;
    final passed = p.unitPass(unit);
    final terms = j.book.school.termsOf[unit.id];
    return Scaffold(
      appBar: AppBar(title: Text(tr.name)),
      body: PageList(
        children: [
          Text(unit.name, style: titleStyle.copyWith(fontSize: 27)),
          gap8,
          Text(unit.goal, style: secondaryStyle),
          gap16,
          Sheet(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Wrap(
                  spacing: 12,
                  runSpacing: 6,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    Text(
                      '$passed / ${unit.topics.length} 个知识点通过',
                      style: itemStyle,
                    ),
                    if (p.done(unit)) const Tag('单元达标'),
                  ],
                ),
                gap12,
                Bar(passed, unit.topics.length),
                gap12,
                Text(
                  '每个知识点要独立答对基础题和迁移题。通过 ${unit.target} 个知识点，达到本单元 80% 的练习目标。',
                  style: caption,
                ),
              ],
            ),
          ),
          if (terms != null) ...[
            gap12,
            GoalButton(j.book.school.groups['unit-${unit.id}']!, '按整科学习'),
            const Section('按学期选册'),
            for (final term in terms) ...[TermLink(term), gap12],
          ] else ...[
            const Section('知识点'),
            for (final (i, t) in unit.topics.indexed) ...[
              LinkCard(
                t.name,
                '必练层通过 ${p.score(t)} / 2${p.verified(t)
                    ? ' · 新题已验证'
                    : p.stable(t)
                    ? ' · 已巩固'
                    : p.bands(t).any((v) => v.ready)
                    ? ' · 到期复习'
                    : ''}',
                () => context.open(LessonPage(t)),
                leading: p.pass(t)
                    ? const BadgeIcon(Icons.check_rounded)
                    : CircleAvatar(
                        backgroundColor: tones[tr.id]!.$1,
                        foregroundColor: tones[tr.id]!.$2,
                        child: Text('${i + 1}'),
                      ),
              ),
              gap12,
            ],
          ],
          if (tr.id == 'logic')
            LinkCard(
              '到真值表找反例',
              '尝试让所有前提为真、结论为假',
              () => context.open(const ProofIndex()),
              leading: const BadgeIcon(Icons.account_tree_outlined),
            ),
          if (tr.id == 'philosophy')
            LinkCard(
              '写一段哲学短论',
              '用一个真实处境检验你刚学的观点',
              () => context.open(const EssayIndex()),
              leading: const BadgeIcon(
                Icons.edit_note_rounded,
                fg: ember,
                bg: sand,
              ),
            ),
        ],
      ),
    );
  }
}

class LessonPage extends StatefulWidget {
  final Topic topic;
  final Question? question;
  final bool scheduled;
  const LessonPage(
    this.topic, {
    super.key,
    this.question,
    this.scheduled = false,
  });
  @override
  State<LessonPage> createState() => _LessonPageState();
}

class _LessonPageState extends State<LessonPage> {
  Topic get t => widget.topic;
  final scroll = ScrollController(),
      input = TextEditingController(),
      note = TextEditingController();
  Question? question;
  List<String> options = [];
  String selected = '';
  bool hint = false, sure = false, invalid = false;
  int? earlyStart;
  bool opened = false;
  Attempt? result;
  @override
  void initState() {
    super.initState();
    final j = context.journal;
    note.text = j.data.notes[t.id] ?? '';
    if (widget.question != null) _prepare(widget.question!);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      if (j.data.current != t.id) {
        j.data.current = t.id;
        j.update();
      }
    });
  }

  @override
  void dispose() {
    scroll.dispose();
    input.dispose();
    note.dispose();
    super.dispose();
  }

  void top() {
    if (scroll.hasClients) scroll.jumpTo(0);
  }

  void _prepare(Question q) {
    final j = context.journal, row = j.progress.by[q.id]!;
    question = q;
    options = List.of(q.options)..shuffle();
    hint = row.assisted;
    opened = !row.reserved;
    earlyStart = opened && row.band.anchor != null && !row.ready
        ? localDay(j.clock())
        : null;
    selected = '';
    sure = false;
    invalid = false;
    result = null;
    input.clear();
  }

  void begin(Question q) {
    FocusScope.of(context).unfocus();
    setState(() => _prepare(q));
    top();
  }

  void read() {
    setState(() {
      result = null;
      question = null;
    });
    top();
  }

  void reveal() {
    final j = context.journal;
    setState(() => hint = true);
    j.data.hints[question!.id] = localDay(j.clock());
    j.update();
  }

  void submit() {
    if (result != null) return;
    final j = context.journal, q = question!;
    final value = q.options.isEmpty ? input.text.trim() : selected;
    if (value.isEmpty) {
      setState(() => invalid = true);
      return;
    }
    FocusScope.of(context).unfocus();
    final now = j.clock();
    final e = j.data.record(
      j.book,
      q,
      value,
      hint: hint,
      sure: sure,
      now: now,
      drill: earlyStart != null && earlyStart != localDay(now),
    );
    j.update();
    setState(() => result = e);
    top();
  }

  @override
  Widget build(BuildContext context) {
    final j = context.watch, p = j.progress;
    final u = j.book.units[parentOf(t.id)]!;
    final marked = j.data.marks.contains(t.id);
    final q = question;
    return Scaffold(
      appBar: AppBar(
        title: Text(
          q == null
              ? u.name
              : result == null
              ? q.kind
              : '本题复盘',
        ),
        actions: [
          IconButton(
            tooltip: '前置知识与路线',
            icon: const Icon(Icons.route_outlined, color: pine),
            onPressed: () => context.open(RoutePage(t)),
          ),
          IconButton(
            tooltip: marked ? '取消收藏' : '收藏知识点',
            icon: Icon(
              marked ? Icons.bookmark_rounded : Icons.bookmark_border_rounded,
              color: pine,
            ),
            onPressed: () => j.pin(t.id),
          ),
          const SizedBox(width: 5),
        ],
      ),
      body: PageList(
        controller: scroll,
        children: [
          if (q == null)
            ...lesson(u, p)
          else if (result == null)
            ...quiz(q, p.by[q.id]!)
          else
            ...feedback(u, q, p.by[q.id]!, p),
        ],
      ),
    );
  }

  List<Widget> lesson(Unit u, Progress p) {
    final j = context.journal;
    return [
      Wrap(
        spacing: 8,
        runSpacing: 8,
        children: [
          Tag('第 ${u.topics.indexOf(t) + 1} / ${u.topics.length} 节'),
          if (p.pass(t))
            Tag(
              p.verified(t)
                  ? '新题已验证'
                  : p.stable(t)
                  ? '已巩固'
                  : '已通过',
            ),
        ],
      ),
      gap12,
      Text(t.name, style: titleStyle.copyWith(fontSize: 27)),
      if (t.chapter != null) ...[
        gap4,
        Text(j.book.school.locationOf(t), style: caption),
        Align(
          alignment: Alignment.centerLeft,
          child: TextButton.icon(
            onPressed: () => context.open(RoutePage(t)),
            icon: const Icon(Icons.route_outlined, size: 18),
            label: const Text('查前置知识与学习路线'),
          ),
        ),
      ],
      gap12,
      SelectableText(t.lesson, style: textStyle),
      gap16,
      Callout('看个例子', t.example),
      Section('分层练习 · 已练 ${p.used(t)} / ${t.items.length}'),
      Text(p.mastery(t), style: secondaryStyle),
      gap12,
      for (final s in p.bands(t)) ...[
        PracticeLayer(
          s,
          suggested: s.ready || (s.anchor == null && p.nextFor(t).band == s),
          begin: begin,
        ),
        gap12,
      ],
      const Text('每层优先留同类新题给到期复测。同类题都练过时会轮换旧题，另计复习成绩。', style: caption),
      const Section('我的笔记'),
      TextField(
        controller: note,
        minLines: 3,
        maxLines: 8,
        maxLength: 800,
        decoration: const InputDecoration(hintText: '用自己的话写下最容易混淆的一步…'),
        onChanged: (s) {
          if (s.trim().isEmpty) {
            j.data.notes.remove(t.id);
          } else {
            j.data.notes[t.id] = s;
          }
          j.editText();
        },
      ),
      Row(
        children: [
          const Expanded(child: Text('自动保存在本机', style: caption)),
          TextButton(
            onPressed: () {
              FocusScope.of(context).unfocus();
              unawaited(j.flush());
              context.toast('已更新笔记');
            },
            child: const Text('完成记录'),
          ),
        ],
      ),
      const Section('换个情境想一想'),
      for (final link in t.related) ...[
        LinkCard(
          '${j.book.track[link.id.split('.').first]!.name} · ${j.book.topics[link.id]!.name}',
          link.ask,
          () => context.open(LessonPage(j.book.topics[link.id]!)),
          leading: const BadgeIcon(Icons.swap_horiz_rounded),
        ),
        gap12,
      ],
    ];
  }

  List<Widget> quiz(Question q, ItemProgress row) {
    final s = row.band;
    void practice() => begin(s.practice.question);
    if (!opened && row.reserved) {
      return [
        Text(t.name, style: caption),
        gap12,
        Callout('留一道新题给复测', row.guide, warm: true),
        gap16,
        FilledButton(onPressed: practice, child: Text(s.actionLabel)),
        gap8,
        OutlinedButton(
          onPressed: () => setState(() {
            opened = true;
            earlyStart = localDay(context.journal.clock());
          }),
          child: const Text('现在做这道'),
        ),
        gap8,
        TextButton(onPressed: read, child: const Text('返回讲解')),
      ];
    }
    final overnight = earlyStart != null && earlyStart != s.today;
    return [
      Wrap(
        spacing: 8,
        runSpacing: 6,
        crossAxisAlignment: WrapCrossAlignment.center,
        children: [
          if (overnight)
            const Tag.warm('跨日加练')
          else if (!row.eligible)
            Tag.warm(row.preview)
          else
            Tag(row.preview),
          Text('${row.track.name} / ${t.name}', style: caption),
        ],
      ),
      gap8,
      Text(
        overnight ? '这道题在到期前已打开，仍记为加练。请提交后换题复测。' : row.guide,
        style: caption,
      ),
      if (!row.eligible &&
          !row.assisted &&
          row != s.practice &&
          (row.ready || row.reserved))
        TextButton(onPressed: practice, child: Text(s.actionLabel)),
      gap12,
      Text(q.ask, style: titleStyle.copyWith(height: 1.55)),
      gap16,
      if (q.options.isEmpty)
        TextField(
          controller: input,
          maxLength: 160,
          autocorrect: false,
          enableSuggestions: false,
          onSubmitted: (_) => submit(),
          decoration: InputDecoration(
            labelText: '你的答案',
            hintText: '输入后核对',
            errorText: invalid ? '先写下答案' : null,
          ),
          onChanged: (_) {
            if (invalid) setState(() => invalid = false);
          },
        )
      else ...[
        for (final (i, value) in options.indexed) ...[
          Semantics(
            selected: selected == value,
            child: Sheet(
              onTap: () => setState(() {
                selected = value;
                invalid = false;
              }),
              color: selected == value ? mist : Colors.white,
              border: selected == value ? pine : line,
              radius: 15,
              child: Row(
                children: [
                  CircleAvatar(
                    radius: 15,
                    backgroundColor: selected == value ? pine : paper,
                    foregroundColor: selected == value ? Colors.white : muted,
                    child: Text(
                      'ABC'[i],
                      style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  horizontal,
                  Expanded(
                    child: Text(value, style: textStyle.copyWith(height: 1.48)),
                  ),
                  if (selected == value)
                    const Icon(Icons.check_rounded, color: pine, size: 20),
                ],
              ),
            ),
          ),
          gap12,
        ],
        if (invalid)
          Semantics(
            liveRegion: true,
            child: const Text('请先选出一个答案', style: TextStyle(color: red)),
          ),
      ],
      Row(
        children: [
          Expanded(
            child: CheckboxListTile(
              contentPadding: EdgeInsets.zero,
              controlAffinity: ListTileControlAffinity.leading,
              value: sure,
              title: const Text('我很有把握', style: secondaryStyle),
              onChanged: (v) => setState(() => sure = v ?? false),
            ),
          ),
          if (!hint)
            TextButton.icon(
              onPressed: reveal,
              icon: const Icon(Icons.lightbulb_outline_rounded, size: 19),
              label: const Text('看提示'),
            ),
        ],
      ),
      if (hint) ...[Callout('提示 · 本题将记为辅助练习', t.hint, warm: true), gap12],
      FilledButton(onPressed: submit, child: const Text('提交答案')),
      gap8,
      TextButton(onPressed: read, child: const Text('返回讲解')),
    ];
  }

  List<Widget> feedback(Unit u, Question q, ItemProgress r, Progress p) {
    final e = result!, j = context.journal;
    final s = r.band;
    final alternatives = p.bands(t).where((x) => x != s);
    final alt =
        alternatives.where((x) => x.ready).firstOrNull ??
        alternatives
            .where((x) => x.anchor == null && (x.tier < 3 || p.pass(t)))
            .firstOrNull;
    final task = p.plan.tasks.where((x) => x.row.band != s).firstOrNull;
    final guided =
        widget.scheduled || t.chapter != null || j.data.focus.isNotEmpty;
    final next =
        u.topics
            .skip(u.topics.indexOf(t) + 1)
            .where((t) => !p.pass(t))
            .firstOrNull ??
        u.topics.where((x) => x != t && !p.pass(x)).firstOrNull;
    return [
      Semantics(
        liveRegion: true,
        child: Callout(r.title, r.feedback, warm: !r.own),
      ),
      gap16,
      Text(q.ask, style: itemStyle),
      gap12,
      Sheet(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              '你的答案　${e.input}',
              style: textStyle.copyWith(color: r.ok ? pine : red),
            ),
            if (!r.ok)
              Text(
                '参考答案　${q.answers.first}',
                style: itemStyle.copyWith(color: pine),
              ),
            const Divider(height: 26),
            Text(q.why, style: textStyle),
          ],
        ),
      ),
      if (!r.ok) ...[
        const Section('哪一步卡住了？'),
        const Text('可选。记录自己的判断，之后在复习里查看。', style: caption),
        Wrap(
          spacing: 7,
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
      ],
      gap12,
      if (r.result!.contrast.isNotEmpty) ...[
        AnswerComparison(r.result!),
        gap12,
      ],
      if (!r.ok) ...[
        FilledButton.icon(
          onPressed: () => begin(q),
          icon: const Icon(Icons.refresh_rounded, size: 18),
          label: const Text('立即订正'),
        ),
        gap8,
      ],
      OutlinedButton.icon(
        onPressed: () => context.open(LegacyPage('anki', focusId: q.id)),
        icon: const Icon(Icons.style_outlined),
        label: Text(
          p.events.where((x) => x.answer.id == q.id).length > 1
              ? '再次遇到 · 5 道变式存入 Anki 卡包'
              : '5 道变式 · Anki',
        ),
      ),
      TextButton.icon(
        onPressed: () => context.open(LegacyPage('island', focusId: q.id)),
        icon: const Icon(Icons.extension_outlined),
        label: const Text('同类变式加练'),
      ),
      if (s.practice.question != q)
        OutlinedButton(
          onPressed: () => begin(s.practice.question),
          child: Text(s.actionLabel),
        ),
      gap16,
      Text(
        '必练层通过 ${p.score(t)} / 2  ·  ${p.done(u) ? '单元已达标' : '单元通过 ${p.unitPass(u)} / ${u.topics.length} 个知识点'}',
        style: caption,
      ),
      gap8,
      Bar(p.score(t), 2),
      gap8,
      Text(p.mastery(t), style: caption),
      gap16,
      if (guided) ...[
        if (task != null) ...[
          Text('下一步 · ${task.type}', style: caption),
          gap4,
          Text(task.row.topic.name, style: itemStyle),
          gap4,
          Text(task.reason, style: secondaryStyle),
          gap12,
          FilledButton(
            onPressed: () => context.replaceWith(
              LessonPage(
                task.row.topic,
                question: task.row.question,
                scheduled: widget.scheduled,
              ),
            ),
            child: const Text('继续今日任务'),
          ),
          gap8,
        ] else ...[
          Text(p.plan.message, style: secondaryStyle),
          gap12,
        ],
        OutlinedButton(
          onPressed: () => widget.scheduled
              ? Navigator.pop(context)
              : context.replaceWith(const PlanPage()),
          child: const Text('查看更新后的路线'),
        ),
      ] else if (alt != null)
        FilledButton(
          onPressed: () => begin(alt.next.question),
          child: Text('继续做${alt.name}题'),
        )
      else if (next != null)
        FilledButton(
          onPressed: () => context.replaceWith(LessonPage(next)),
          child: Text('下一节 · ${next.name}'),
        )
      else
        FilledButton(
          onPressed: () => Navigator.pop(context),
          child: const Text('结束本节'),
        ),
      gap8,
      Wrap(
        alignment: WrapAlignment.spaceBetween,
        children: [
          TextButton.icon(
            onPressed: read,
            icon: const Icon(Icons.menu_book_rounded, size: 18),
            label: const Text('回看讲解'),
          ),
          if (r.ok)
            TextButton.icon(
              onPressed: () => begin(q),
              icon: const Icon(Icons.refresh_rounded, size: 18),
              label: const Text('重做原题'),
            ),
        ],
      ),
    ];
  }
}
