import 'package:material_ui/material_ui.dart';

import 'academy.dart';
import 'ui.dart';

/// Each level has its own review date. Show the format and status without
/// exposing the wording of questions saved for a later retest.
class PracticeLayer extends StatelessWidget {
  final PracticeBand band;
  final bool suggested;
  final ValueChanged<Question> begin;

  const PracticeLayer(
    this.band, {
    super.key,
    required this.suggested,
    required this.begin,
  });

  @override
  Widget build(BuildContext context) {
    final s = band;
    final detail = const ['辨认规则', '换情境应用', '综合推理 · 选做'][s.tier - 1];
    return Sheet(
      padding: const EdgeInsets.all(14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Wrap(
            spacing: 9,
            runSpacing: 4,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              Text('${s.name}题', style: itemStyle),
              Text(detail, style: caption),
            ],
          ),
          if (s.anchor != null) ...[
            gap4,
            Text(
              s.label,
              style: secondaryStyle.copyWith(color: s.repair ? ember : pine),
            ),
          ],
          gap12,
          LayoutBuilder(
            builder: (context, constraints) {
              const gap = 7.0;
              final minWidth =
                  MediaQuery.textScalerOf(context).scale(12.5) * 5 + 6;
              final columns = constraints.maxWidth >= minWidth * 4 + gap * 3
                  ? 4
                  : 2;
              final width =
                  (constraints.maxWidth - (columns - 1) * gap) / columns;
              return Wrap(
                spacing: gap,
                runSpacing: gap,
                children: [
                  for (final r in s.forms)
                    SizedBox(width: width, child: slot(r)),
                ],
              );
            },
          ),
          if (s.wait)
            Align(
              alignment: Alignment.centerLeft,
              child: TextButton.icon(
                onPressed: () => begin(s.practice.question),
                icon: const Icon(Icons.swap_horiz_rounded, size: 18),
                label: Text(s.actionLabel),
              ),
            ),
        ],
      ),
    );
  }

  Widget slot(ItemProgress r) {
    final q = r.question;
    final pick = suggested && band.next == r;
    final fg = pick
        ? Colors.white
        : r.reserved
        ? ember
        : dark;
    return Semantics(
      button: true,
      excludeSemantics: true,
      onTap: () => begin(q),
      label:
          '${band.name}题，变式 ${q.form}，${q.format}，${r.status}${pick ? '，推荐' : ''}',
      child: Sheet(
        key: ValueKey('variant-${q.id}'),
        onTap: () => begin(q),
        color: pick
            ? pine
            : r.reserved
            ? sand
            : paper,
        border: pick || r.reserved ? null : line,
        radius: 12,
        padding: const EdgeInsets.symmetric(horizontal: 2, vertical: 11),
        child: Column(
          children: [
            Text(
              '${q.form} · ${q.format}',
              style: caption.copyWith(color: fg, fontWeight: FontWeight.w700),
            ),
            gap4,
            Text(
              pick && !band.ready ? '从这里开始' : r.status,
              style: caption.copyWith(
                fontSize: 12.5,
                color: pick || r.reserved ? fg : muted,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Only render the previous solution after the new answer is submitted.
class AnswerComparison extends StatelessWidget {
  final Graded result;
  const AnswerComparison(this.result, {super.key});
  @override
  Widget build(BuildContext context) {
    final p = context.watch.progress;
    final before = p.events[result.baseline].answer;
    final old = p.by[before.id]!.question;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Callout(
          result.afterMiss ? '对照上次错题' : '对照上道题',
          result.contrast,
          warm: !result.ok,
        ),
        ExpansionTile(
          key: ValueKey(result.answer),
          tilePadding: const EdgeInsets.symmetric(horizontal: 8),
          childrenPadding: const EdgeInsets.fromLTRB(8, 0, 8, 15),
          expandedCrossAxisAlignment: CrossAxisAlignment.stretch,
          title: Text(
            '上次的${old.kind}${before.cause.isEmpty ? '' : ' · ${before.cause}'}',
            style: secondaryStyle.copyWith(color: pine),
          ),
          children: [
            Text(old.ask, style: itemStyle),
            gap8,
            Text('当时答了　${before.input}', style: secondaryStyle),
            Text(
              '参考答案　${old.answers.first}',
              style: secondaryStyle.copyWith(color: pine),
            ),
            gap8,
            Text(old.why, style: textStyle),
          ],
        ),
      ],
    );
  }
}
