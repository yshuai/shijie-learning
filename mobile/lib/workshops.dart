import 'dart:async';

import 'package:material_ui/material_ui.dart';

import 'academy.dart';
import 'ui.dart';

String truth(bool b) => b ? '真' : '假';

class ProofIndex extends StatelessWidget {
  const ProofIndex({super.key});
  @override
  Widget build(BuildContext context) {
    final j = context.watch;
    return Scaffold(
      appBar: AppBar(title: const Text('真值表实验室')),
      body: PageList(
        children: [
          const Callout(
            '找出一个反例',
            '把所有前提变为真，同时让结论为假，就能推翻论证的有效性。试遍所有组合都找不到反例，才可判定有效。',
          ),
          gap12,
          const Text(
            '¬ 表示非，∧ 表示且，∨ 表示或。P → Q 表示若 P 则 Q，P ↔ Q 表示 P 与 Q 真假一致。',
            style: secondaryStyle,
          ),
          Section('已完成 ${j.data.proofs.length} / ${j.book.proofs.length}'),
          for (final (i, proof) in j.book.proofs.indexed) ...[
            LinkCard(
              proof.name,
              proof.ask,
              () => context.open(ProofLab(proof)),
              leading: j.data.proofs.contains(proof.id)
                  ? const BadgeIcon(Icons.check_rounded)
                  : CircleAvatar(
                      backgroundColor: mist,
                      foregroundColor: pine,
                      child: Text('${i + 1}'),
                    ),
            ),
            gap12,
          ],
        ],
      ),
    );
  }
}

class ProofLab extends StatefulWidget {
  final Proof proof;
  const ProofLab(this.proof, {super.key});
  @override
  State<ProofLab> createState() => _ProofLabState();
}

class _ProofLabState extends State<ProofLab> {
  int current = 0;
  bool? verdict;
  bool show = false;
  String hint = '';
  Proof get proof => widget.proof;
  void test(bool valid) {
    final r = proof.rows[current];
    final success = valid ? proof.valid : r.counter;
    setState(() {
      verdict = success;
      if (success) {
        show = true;
        hint = proof.why;
      } else if (valid) {
        hint = '还有至少一行能让前提全真、结论为假。先把结论调为假，再逐条看前提。';
      } else if (!r.results.every((v) => v)) {
        hint = '前提 ${r.results.indexOf(false) + 1} 为假。反例要求所有前提都为真。';
      } else {
        hint = '这行的结论也为真。再试一组取值，或检查论证是否有效。';
      }
    });
    if (success) {
      final j = context.journal;
      if (j.data.proofs.add(proof.id)) j.update();
    }
  }

  void choose(int i) => setState(() {
    current = i;
    verdict = null;
    hint = '';
  });
  @override
  Widget build(BuildContext context) {
    final j = context.watch, row = proof.rows[current];
    final idx = j.book.proofs.indexOf(proof);
    return Scaffold(
      appBar: AppBar(title: Text(proof.name)),
      body: PageList(
        children: [
          Text(proof.ask, style: titleStyle),
          gap12,
          Text(proof.legend, style: secondaryStyle),
          gap16,
          Sheet(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text('切换真假，观察结果', style: itemStyle),
                gap12,
                Wrap(
                  spacing: 9,
                  runSpacing: 8,
                  children: [
                    for (final (i, name) in proof.vars.indexed)
                      Semantics(
                        toggled: row.inputs[i],
                        child: OutlinedButton(
                          onPressed: () => choose(
                            current ^ (1 << (proof.vars.length - 1 - i)),
                          ),
                          child: Text('$name  ${truth(row.inputs[i])}'),
                        ),
                      ),
                  ],
                ),
                const Divider(height: 28),
                for (final (i, formula) in proof.premises.indexed) ...[
                  formulaLine('前提 ${i + 1}', formula, row.results[i]),
                  gap8,
                ],
                formulaLine('结论', proof.conclusion, row.result),
              ],
            ),
          ),
          gap12,
          const Text('反例要求前提全真、结论为假。若认为每一行都不满足，选择“没有反例”。', style: caption),
          gap12,
          if (verdict != null) ...[
            Semantics(
              liveRegion: true,
              child: Callout(
                verdict!
                    ? proof.valid
                          ? '判断正确 · 推理有效'
                          : '找到了反例'
                    : '再检验一次',
                hint,
                warm: verdict == false,
              ),
            ),
            gap12,
          ],
          if (verdict == true)
            FilledButton(
              onPressed: () {
                if (idx + 1 < j.book.proofs.length) {
                  context.replaceWith(ProofLab(j.book.proofs[idx + 1]));
                } else {
                  Navigator.pop(context);
                }
              },
              child: Text(idx + 1 < j.book.proofs.length ? '下一组推理' : '返回实验室'),
            )
          else ...[
            FilledButton(
              onPressed: () => test(false),
              child: const Text('这一行是反例'),
            ),
            gap8,
            OutlinedButton(
              onPressed: () => test(true),
              child: const Text('没有反例，推理有效'),
            ),
          ],
          gap12,
          TextButton.icon(
            icon: const Icon(Icons.table_rows_outlined),
            label: Text(show ? '收起真值表' : '展开完整真值表'),
            onPressed: () => setState(() => show = !show),
          ),
          if (show) ...[
            const Text('依次列出各变量、每个前提和结论。点一行即可代入。', style: caption),
            gap8,
            Sheet(
              padding: const EdgeInsets.all(10),
              child: SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Table(
                  defaultColumnWidth: const IntrinsicColumnWidth(),
                  defaultVerticalAlignment: TableCellVerticalAlignment.middle,
                  children: [
                    TableRow(
                      children: [
                        for (final v in [
                          ...proof.vars,
                          for (int i = 1; i <= proof.premises.length; i++)
                            '前$i',
                          '结论',
                        ])
                          Padding(
                            padding: const EdgeInsets.all(7),
                            child: Text(
                              v,
                              textAlign: TextAlign.center,
                              style: caption,
                            ),
                          ),
                      ],
                    ),
                    for (final (i, r) in proof.rows.indexed)
                      TableRow(
                        decoration: BoxDecoration(
                          color: current == i
                              ? mist
                              : r.counter
                              ? sand
                              : Colors.white,
                        ),
                        children: [
                          for (final b in [...r.inputs, ...r.results, r.result])
                            InkWell(
                              onTap: () => choose(i),
                              child: Padding(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 8,
                                  vertical: 11,
                                ),
                                child: Text(
                                  truth(b),
                                  textAlign: TextAlign.center,
                                  style: TextStyle(
                                    color: b ? pine : ember,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                            ),
                        ],
                      ),
                  ],
                ),
              ),
            ),
            if (proof.vars.length == 3) ...[
              gap8,
              const Text('窄屏可左右滑动表格。', style: caption),
            ],
          ],
        ],
      ),
    );
  }

  Widget formulaLine(String label, String formula, bool value) => Row(
    children: [
      Text(label, style: caption),
      horizontal,
      Expanded(child: Text(formula, style: itemStyle)),
      value ? const Tag('真') : const Tag.warm('假'),
    ],
  );
}

class EssayIndex extends StatelessWidget {
  const EssayIndex({super.key});
  @override
  Widget build(BuildContext context) {
    final j = context.watch;
    return Scaffold(
      appBar: AppBar(title: const Text('哲学短论')),
      body: PageList(
        children: [
          const Callout(
            '先给理由，再替对方想一想',
            '每题都给出两种可辩护的立场。你可以赞同、反对或提出第三种解释。最终按论证质量自评。',
            warm: true,
          ),
          const Section('选择一个困境'),
          for (final p in j.book.prompts) ...[
            LinkCard(
              p.name,
              j.data.writing[p.id]?.text.trim().isNotEmpty == true
                  ? '已保存 · 自评 ${j.data.writing[p.id]!.ticks.length} / 4'
                  : p.ask,
              () => context.open(EssayPage(p)),
              leading: BadgeIcon(
                j.data.writing[p.id]?.text.trim().isNotEmpty == true
                    ? Icons.edit_note
                    : Icons.chat_bubble_outline_rounded,
                fg: ember,
                bg: sand,
              ),
            ),
            gap12,
          ],
        ],
      ),
    );
  }
}

class EssayPage extends StatefulWidget {
  final Prompt prompt;
  const EssayPage(this.prompt, {super.key});
  @override
  State<EssayPage> createState() => _EssayPageState();
}

class _EssayPageState extends State<EssayPage> {
  late final TextEditingController input;
  late Draft draft;
  bool feedback = false;
  final GlobalKey analysis = GlobalKey();
  @override
  void initState() {
    super.initState();
    draft = context.journal.data.writing[widget.prompt.id] ?? Draft();
    input = TextEditingController(text: draft.text);
    feedback = draft.ticks.isNotEmpty;
  }

  @override
  void dispose() {
    input.dispose();
    super.dispose();
  }

  void change(String s) {
    final j = context.journal;
    setState(() {
      draft.text = s;
      if (feedback || draft.ticks.isNotEmpty) {
        draft.ticks.clear();
        feedback = false;
      }
    });
    if (s.isEmpty) {
      j.data.writing.remove(widget.prompt.id);
    } else {
      j.data.writing[widget.prompt.id] = draft;
    }
    j.editText();
  }

  void analyze() {
    if (input.text.trim().isEmpty) {
      context.toast('先写下自己的看法');
      return;
    }
    FocusScope.of(context).unfocus();
    setState(() => feedback = true);
    unawaited(context.journal.flush());
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (analysis.currentContext != null) {
        Scrollable.ensureVisible(
          analysis.currentContext!,
          duration: const Duration(milliseconds: 240),
        );
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final j = context.watch, p = widget.prompt;
    return Scaffold(
      appBar: AppBar(title: const Text('哲学短论')),
      body: PageList(
        children: [
          Text(p.name, style: titleStyle.copyWith(fontSize: 24)),
          gap12,
          Text(p.ask, style: textStyle),
          gap16,
          Callout('思路一', p.a),
          gap8,
          Callout('思路二', p.b, warm: true),
          gap16,
          Text(p.probe, style: itemStyle),
          gap12,
          TextField(
            controller: input,
            onChanged: change,
            minLines: 6,
            maxLines: 15,
            maxLength: 2500,
            decoration: const InputDecoration(
              labelText: '我的论证',
              alignLabelWithHint: true,
              hintText: '我主张……因为……有人会说……如果……',
            ),
          ),
          FilledButton.icon(
            onPressed: analyze,
            icon: const Icon(Icons.fact_check_outlined),
            label: const Text('检查论证结构'),
          ),
          gap8,
          const Text('草稿自动保存在本机。改写后请重新自评。', style: caption),
          if (feedback) ...[
            Section('自评 ${draft.ticks.length} / 4', key: analysis),
            Text(
              '根据 ${j.book.examples} 条短句学到的表达线索，可能漏判或误判。只标记可能的结构，不评立场、事实或论证质量。逐项确认后再勾选。',
              style: secondaryStyle,
            ),
            gap12,
            for (final r in j.book.rubric) ...[criterion(r), gap12],
            if (draft.ticks.length == 4)
              const Callout('完成了四项自评', '请再试着站在另一方的立场，指出你这段话中仍然最脆弱的一步。'),
          ],
        ],
      ),
    );
  }

  Widget criterion(Criterion r) {
    final match = r.signal(draft.text);
    return Sheet(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(r.name, style: itemStyle),
          gap4,
          Text(
            match == null ? '未定位到明确措辞。${r.cue}' : '找到“$match”这样的线索。${r.cue}',
            style: secondaryStyle,
          ),
          CheckboxListTile(
            controlAffinity: ListTileControlAffinity.leading,
            contentPadding: EdgeInsets.zero,
            title: Text(r.check, style: textStyle.copyWith(fontSize: 15)),
            value: draft.ticks.contains(r.id),
            onChanged: (on) {
              if (on == true) {
                draft.ticks.add(r.id);
              } else {
                draft.ticks.remove(r.id);
              }
              context.journal.update();
            },
          ),
        ],
      ),
    );
  }
}
