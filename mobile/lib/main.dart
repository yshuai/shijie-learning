import 'dart:async';

import 'package:flutter/foundation.dart'
    show LicenseEntryWithLineBreaks, LicenseRegistry;
import 'package:flutter/services.dart' show rootBundle;
import 'package:material_ui/material_ui.dart';

import 'academy.dart';
import 'diagnostic.dart';
import 'journal.dart';
import 'ui.dart';
import 'lessons.dart';
import 'workshops.dart';
import 'review.dart';
import 'route_pages.dart';
import 'school.dart';
import 'tools.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  LicenseRegistry.addLicense(() async* {
    for (final name in ['LICENSE.txt', 'ThirdPartyNoticeText.txt']) {
      yield LicenseEntryWithLineBreaks([
        'TypeScript 5.9.3',
      ], await rootBundle.loadString('assets/legacy/vendor/typescript/$name'));
    }
  });
  final journal = await Journal.open();
  runApp(Shijie(journal));
  unawaited(journal.syncAnki());
}

class Shijie extends StatelessWidget {
  final Journal journal;
  const Shijie(this.journal, {super.key});
  @override
  Widget build(BuildContext context) => StudyScope(
    journal: journal,
    child: MaterialApp(
      title: '拾阶',
      debugShowCheckedModeBanner: false,
      theme: buildTheme(),
      localizationsDelegates: GlobalMaterialLocalizations.delegates,
      locale: const Locale('zh', 'CN'),
      supportedLocales: const [Locale('zh', 'CN')],
      home: const Shell(),
    ),
  );
}

class Shell extends StatefulWidget {
  const Shell({super.key});
  @override
  State<Shell> createState() => _ShellState();
}

class _ShellState extends State<Shell> with WidgetsBindingObserver {
  int index = 0;
  String scope = '';
  Timer? midnight;
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _schedule();
  }

  void _schedule() {
    midnight?.cancel();
    final now = DateTime.now();
    midnight = Timer(
      DateTime(now.year, now.month, now.day + 1).difference(now) +
          const Duration(seconds: 1),
      () {
        if (!mounted) return;
        context.journal.refreshDay();
        unawaited(context.journal.syncAnki());
        _schedule();
      },
    );
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      context.journal.refreshDay();
      unawaited(context.journal.syncAnki());
      _schedule();
    } else if (state == AppLifecycleState.paused ||
        state == AppLifecycleState.inactive) {
      unawaited(context.journal.flush());
    }
  }

  @override
  void dispose() {
    midnight?.cancel();
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  void select(int tab, [String? id]) {
    setState(() {
      index = tab;
      if (id != null) scope = id;
    });
  }

  @override
  Widget build(BuildContext context) {
    final j = context.watch;
    return PopScope(
      canPop: index == 0,
      onPopInvokedWithResult: (didPop, result) {
        if (!didPop && index != 0) select(0);
      },
      child: Scaffold(
        body: SafeArea(
          bottom: false,
          child: Column(
            children: [
              if (j.warning != null)
                Material(
                  color: sand,
                  child: Padding(
                    padding: const EdgeInsets.all(12),
                    child: Row(
                      children: [
                        Expanded(
                          child: Text(
                            j.warning!,
                            style: caption.copyWith(color: ember),
                          ),
                        ),
                        TextButton(
                          onPressed: () => select(3),
                          child: const Text('去备份'),
                        ),
                      ],
                    ),
                  ),
                ),
              Expanded(
                child: switch (index) {
                  0 => Home(select),
                  1 => CatalogPage(scope, (id) => setState(() => scope = id)),
                  2 => const ReviewPage(),
                  _ => const ProfilePage(),
                },
              ),
            ],
          ),
        ),
        bottomNavigationBar: NavigationBar(
          selectedIndex: index,
          onDestinationSelected: (i) => select(i),
          destinations: const [
            NavigationDestination(
              icon: Icon(Icons.home_outlined),
              selectedIcon: Icon(Icons.home_rounded, color: pine),
              label: '今日',
            ),
            NavigationDestination(
              icon: Icon(Icons.menu_book_outlined),
              selectedIcon: Icon(Icons.auto_stories_rounded, color: pine),
              label: '课程',
            ),
            NavigationDestination(
              icon: Icon(Icons.history_rounded),
              selectedIcon: Icon(Icons.history_rounded, color: pine),
              label: '复习',
            ),
            NavigationDestination(
              icon: Icon(Icons.person_outline),
              selectedIcon: Icon(Icons.person_rounded, color: pine),
              label: '我的',
            ),
          ],
        ),
      ),
    );
  }
}

class Home extends StatelessWidget {
  final void Function(int, [String?]) select;
  const Home(this.select, {super.key});
  @override
  Widget build(BuildContext context) {
    final j = context.watch, p = j.progress, d = j.data;
    final plan = p.plan, task = p.plan.tasks.firstOrNull;
    final completed = plan.finishedToday;
    final lessons = j.book.tracks
        .map((track) => _Subject(track, () => select(1, track.id)))
        .toList();
    void resume() {
      if (task == null) {
        context.open(const PlanPage());
        return;
      }
      final r = task.row;
      final quiz = r.ready || p.touched(r.topic) || task.type == '确认前置';
      context.open(LessonPage(r.topic, question: quiz ? r.question : null));
    }

    return PageList(
      pageKey: 'home',
      top: 13,
      children: [
        Row(
          children: [
            Image.asset(
              'assets/logo.png',
              width: 37,
              height: 37,
              excludeFromSemantics: true,
            ),
            const SizedBox(width: 9),
            const Text(
              '拾阶',
              style: TextStyle(
                fontSize: 25,
                letterSpacing: 1.2,
                fontWeight: FontWeight.w800,
                color: pine,
              ),
            ),
            Expanded(
              child: Text(
                dateText(j.clock()),
                style: caption,
                textAlign: TextAlign.end,
              ),
            ),
            IconButton(
              tooltip: '搜索课程',
              icon: const Icon(Icons.search_rounded, color: pine),
              onPressed: () => context.open(const SearchPage()),
            ),
          ],
        ),
        gap16,
        Sheet(
          padding: EdgeInsets.zero,
          border: null,
          color: mist,
          radius: 23,
          child: Stack(
            children: [
              Positioned.fill(
                child: Image.asset(
                  'assets/hills.png',
                  fit: BoxFit.cover,
                  alignment: const Alignment(-.23, 0),
                  excludeFromSemantics: true,
                ),
              ),
              const Positioned.fill(
                child: DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      colors: [
                        Color(0xffe2f0e4),
                        Color(0xede2f0e4),
                        Color(0x75e2f0e4),
                        Colors.transparent,
                      ],
                      stops: [0, .31, .54, .77],
                    ),
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 20, 16, 20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      completed ? '今日目标已完成' : '今日学习计划',
                      style: titleStyle.copyWith(
                        fontSize: 25,
                        letterSpacing: -.6,
                      ),
                    ),
                    gap8,
                    Wrap(
                      spacing: 8,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        Text(
                          '${p.seen.length} / ${d.goal} 题',
                          style: itemStyle.copyWith(color: pine, fontSize: 15),
                        ),
                        SizedBox(width: 68, child: Bar(p.seen.length, d.goal)),
                      ],
                    ),
                    gap24,
                    FilledButton.icon(
                      onPressed: resume,
                      iconAlignment: IconAlignment.end,
                      icon: const Icon(Icons.arrow_forward_rounded, size: 18),
                      label: Text(
                        task == null
                            ? '查看学习路线'
                            : '${d.events.isEmpty ? '开始' : '继续'}学习',
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        gap12,
        LinkCard(
          '我的路线与今日任务',
          task == null
              ? '${plan.title} · ${plan.message}'
              : '${plan.title} · 还有 ${plan.tasks.length} 题\n${task.type} · ${task.row.topic.name}',
          () => context.open(const PlanPage()),
          leading: const BadgeIcon(Icons.route_outlined),
        ),
        gap12,
        LinkCard(
          '数独推理',
          '计时练习、错手复盘和 Anki 变式卡',
          () => context.open(const LegacyPage('sudoku')),
          leading: const BadgeIcon(Icons.grid_on_rounded),
        ),
        gap12,
        LinkCard(
          '溪湾镇 · 双人经营',
          '互出工程图纸、积木还原 · 双手机协作',
          () => context.open(const LegacyPage('town')),
          leading: const BadgeIcon(Icons.holiday_village_outlined),
        ),
        gap12,
        LinkCard(
          '积木岛 · 变式练习',
          '我的错题自动换题 · 四年级和小升初独立建造',
          () => context.open(const LegacyPage('island')),
          leading: const BadgeIcon(Icons.extension_outlined),
        ),
        gap12,
        LinkCard(
          '按教材选课',
          '初高中 · 选学期、按章摸底、查前置知识',
          () => context.open(const SchoolPage()),
          leading: const BadgeIcon(
            Icons.auto_stories_outlined,
            fg: Color(0xff29527e),
            bg: Color(0xffe2ecfa),
          ),
        ),
        if (p.due.isNotEmpty) ...[
          gap12,
          LinkCard(
            '今天有 ${p.due.length} 道题到期',
            '先回忆，再看解析',
            () => select(2),
            leading: const BadgeIcon(
              Icons.history_rounded,
              fg: ember,
              bg: sand,
            ),
          ),
        ],
        Section('学习方向', action: '全部课程', onTap: () => select(1, '')),
        LayoutBuilder(
          builder: (context, c) {
            final n = c.maxWidth > 680
                ? 4
                : c.maxWidth >= 275 &&
                      MediaQuery.textScalerOf(context).scale(1) < 1.6
                ? 2
                : 1;
            return Wrap(
              runSpacing: 12,
              spacing: 12,
              children: [
                for (final card in lessons)
                  SizedBox(width: (c.maxWidth - (n - 1) * 12) / n, child: card),
              ],
            );
          },
        ),
        gap12,
        LinkCard(
          '入门摸底',
          '每个单元一题，找到适合自己的起点',
          () => context.open(const DiagnosticIndex()),
          leading: const BadgeIcon(Icons.explore_outlined),
        ),
        Section('思考练习', action: '我的进度', onTap: () => select(3)),
        LinkCard(
          '真值表实验室',
          '给推理找反例  ·  已完成 ${d.proofs.length}/${j.book.proofs.length}',
          () => context.open(const ProofIndex()),
          leading: const BadgeIcon(Icons.account_tree_outlined),
        ),
        gap12,
        LinkCard(
          '哲学短论',
          '比较两种立场，写下你的论证',
          () => context.open(const EssayIndex()),
          leading: const BadgeIcon(
            Icons.edit_note_rounded,
            fg: ember,
            bg: sand,
          ),
        ),
        const Section('更多训练'),
        LinkCard(
          '工程实战',
          'AI 验收、TypeScript、架构与代码评审',
          () => context.open(const LegacyPage('lab')),
          leading: const BadgeIcon(
            Icons.code_rounded,
            fg: Color(0xff30598c),
            bg: Color(0xffe2ecfa),
          ),
        ),
        gap12,
        LinkCard(
          '数独、英语与写作',
          '专项训练、自建练习和逐步复盘',
          () => context.open(const LegacyPage('home')),
          leading: const BadgeIcon(Icons.dashboard_outlined),
        ),
      ],
    );
  }
}

class _Subject extends StatelessWidget {
  final Track track;
  final VoidCallback tap;
  const _Subject(this.track, this.tap);
  @override
  Widget build(BuildContext context) {
    final (bg, fg) = tones[track.id]!;
    final done = track.units.where(context.watch.progress.done).length;
    return Sheet(
      onTap: tap,
      border: null,
      color: bg,
      padding: EdgeInsets.zero,
      child: LayoutBuilder(
        builder: (context, c) {
          final artSize = c.maxWidth < 165 ? 52.0 : 71.0;
          final textScale = MediaQuery.textScalerOf(context).scale(1);
          return Stack(
            children: [
              Positioned(
                right: 2,
                bottom: 5,
                child: Opacity(
                  opacity: textScale > 1.18 ? 0.36 : 1.0,
                  child: Image.asset(
                    'assets/${track.id}.png',
                    width: artSize,
                    height: artSize,
                    excludeFromSemantics: true,
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(15, 14, 8, 16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      track.name,
                      style: itemStyle.copyWith(fontSize: 18, color: fg),
                    ),
                    gap8,
                    Text(
                      '${track.units.length} 单元',
                      style: caption.copyWith(fontSize: 13, color: fg),
                    ),
                    gap4,
                    Text(
                      done == 0 ? '${track.topics.length} 知识点' : '$done 已达标',
                      style: caption.copyWith(color: fg, fontSize: 12),
                    ),
                  ],
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}
