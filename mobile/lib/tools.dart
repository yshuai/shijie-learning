import 'dart:convert';
import 'dart:io';

import 'package:webview_flutter_android/webview_flutter_android.dart';

import 'package:material_ui/material_ui.dart';
import 'package:file_picker/file_picker.dart';
import 'package:image_picker/image_picker.dart';
import 'package:webview_flutter/webview_flutter.dart';

import 'academy.dart';
import 'family.dart';
import 'ui.dart';

String dateName() => DateTime.now().toIso8601String().split('T').first;
Future<bool> saveDocument(String name, String content, String mime) async {
  final uri = await FilePicker.saveFile(
    fileName: name,
    mimeType: mime,
    bytes: utf8.encode(content),
    dialogTitle: '保存到设备',
  );
  return uri != null;
}

class BackupCard extends StatefulWidget {
  const BackupCard({super.key});
  @override
  State<BackupCard> createState() => _BackupCardState();
}

class _BackupCardState extends State<BackupCard> {
  bool busy = false;
  Future<void> run(Future<void> Function() operation) async {
    if (busy) return;
    setState(() => busy = true);
    try {
      await operation();
    } catch (_) {
      if (mounted) context.toast('未完成操作。请确认文件有效、设备可读写并有足够空间。');
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> export() async {
    final j = context.journal;
    final ok = await saveDocument(
      'shijie-study-${dateName()}.json',
      jsonEncode(j.data),
      'application/json',
    );
    if (mounted && ok) context.toast('学习档案已导出，请妥善保存');
  }

  Future<void> restore() async {
    final j = context.journal;
    final file = await FilePicker.pickFile(dialogTitle: '选择拾阶学习档案');
    if (file == null || !mounted) return;
    // A large multi-year course archive may exceed the old 6 MiB limit.
    const max = 32 * 1024 * 1024;
    if ((await file.length() ?? 0) > max) throw const FormatException('文件过大');
    final bytes = await file.readAsBytes();
    if (bytes.length > max) throw const FormatException('文件过大');
    if (!mounted) return;
    Notebook d;
    try {
      d = Notebook.read(utf8.decode(bytes), j.book);
    } catch (_) {
      context.toast('档案格式不兼容或已损坏，原有记录未改动');
      return;
    }
    if (!await confirm(
      context,
      '用档案替换本机进度？',
      '文件含 ${d.summary}。\n\n本机现有 ${j.data.summary}。\n\n系统课程记录与计划会整体替换。不会合并，建议先导出本机档案。',
      '确认替换',
    )) {
      return;
    }
    await j.replace(d);
    if (mounted) context.toast('已恢复，进度已按答案重新计算');
  }

  Future<void> clear() async {
    final j = context.journal;
    if (!await confirm(
      context,
      '清空新课程档案？',
      '将清空四个学习方向的答题、摸底、笔记、收藏、短论与推理记录，目标恢复默认。工程实战及专项训练单独保留。建议先导出备份。',
      '清空档案',
    )) {
      return;
    }
    await j.replace(Notebook());
    if (mounted) context.toast('已清空新课程档案');
  }

  @override
  Widget build(BuildContext context) {
    final d = context.watch.data;
    return Sheet(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(d.summary, style: itemStyle.copyWith(fontSize: 16)),
          gap8,
          const Text(
            '新课程档案可在网页与手机间手动迁移。文件包含答案和笔记原文，不会自动上传。卸载或换机前请导出备份。',
            style: caption,
          ),
          gap16,
          FilledButton.icon(
            onPressed: busy ? null : () => run(export),
            icon: const Icon(Icons.file_download_outlined),
            label: const Text('导出学习档案'),
          ),
          gap8,
          OutlinedButton.icon(
            onPressed: busy ? null : () => run(restore),
            icon: const Icon(Icons.file_upload_outlined),
            label: const Text('导入 JSON 档案'),
          ),
          TextButton(
            onPressed: busy ? null : () => run(clear),
            child: const Text('清空新课程记录', style: TextStyle(color: red)),
          ),
        ],
      ),
    );
  }
}

/// Only bundled pages are accepted. The bridge can open a system Save As
/// picker for text, JSON or a town worksheet, never a path chosen by the page.
class LegacyPage extends StatefulWidget {
  final String entry;
  final String focusId;
  const LegacyPage(this.entry, {this.focusId = '', super.key});
  @override
  State<LegacyPage> createState() => _LegacyPageState();
}

class _LegacyPageState extends State<LegacyPage> {
  late final WebViewController controller;
  bool loading = true, failed = false, saving = false, initial = true;
  bool picking = false;

  Future<void> pickBlueprint(JavaScriptMessage request) async {
    if (!mounted ||
        picking ||
        !town ||
        !['camera', 'album'].contains(request.message)) {
      return;
    }
    picking = true;
    String payload = '';
    try {
      final file = await ImagePicker().pickImage(
        source: request.message == 'camera'
            ? ImageSource.camera
            : ImageSource.gallery,
        maxWidth: 1440,
        maxHeight: 1440,
        imageQuality: 88,
        requestFullMetadata: false,
      );
      if (file != null) {
        if (await file.length() > 8 * 1024 * 1024) {
          throw const FormatException();
        }
        final bytes = await file.readAsBytes();
        final mime = bytes.isNotEmpty && bytes[0] == 0x89
            ? 'png'
            : bytes.isNotEmpty && bytes[0] == 0x52
            ? 'webp'
            : 'jpeg';
        payload = 'data:image/$mime;base64,${base64Encode(bytes)}';
      }
    } catch (_) {
      payload = 'error';
    } finally {
      picking = false;
    }
    if (mounted) {
      await controller.runJavaScript(
        'window.creekPhotoReply?.(${jsonEncode(payload)})',
      );
    }
  }

  @override
  void initState() {
    super.initState();
    controller = WebViewController();
    load();
  }

  bool get town => widget.entry == 'town';
  bool get island => town || widget.entry == 'island';
  String get asset => 'assets/legacy/${island ? 'island' : 'index'}.html';
  // Pass only scored, anonymous events and the necessary static question
  // groups. Never expose notes, free text answers or the rest of the file.
  Future<void> openIsland() async {
    final j = context.journal;
    final events = j.progress.events.reversed.take(200).toList().reversed;
    final ids = events.map((g) => parentOf(g.answer.id)).toSet();
    if (widget.entry == 'anki') ids.clear();
    if (j.book.questions.containsKey(widget.focusId)) {
      ids.add(parentOf(widget.focusId));
    }
    final topics = {
      for (final id in ids)
        id: {
          'id': id,
          'name': j.book.topics[id]!.name,
          'items': [
            for (final q in j.book.topics[id]!.items)
              {
                'id': q.id,
                'tier': q.tier,
                'form': q.form,
                'method': q.method,
                'ask': q.ask,
                'answers': q.answers,
                'traps': q.traps,
                'options': q.options,
                'why': q.why,
              },
          ],
        },
    };
    if (widget.entry == 'anki') {
      await controller.runJavaScript(
        'Recall.course(${jsonEncode(widget.focusId)},${jsonEncode(topics)})',
      );
      return;
    }
    final log = [
      for (final e in events)
        {
          'id': e.answer.id,
          'at': e.answer.at,
          'ok': e.ok,
          'own': e.own,
          'cause': e.answer.cause,
        },
    ];
    await controller.runJavaScript(
      'enterIsland(${jsonEncode(log)},${jsonEncode(topics)},${jsonEncode(widget.focusId)})',
    );
  }

  Future<void> load() async {
    try {
      await controller.setJavaScriptMode(JavaScriptMode.unrestricted);
      await controller.setNavigationDelegate(
        NavigationDelegate(
          onNavigationRequest: (r) {
            final uri = Uri.tryParse(r.url);
            if (uri != null &&
                uri.scheme == 'file' &&
                [
                  'index.html',
                  'review.html',
                  'island.html',
                ].any((name) => uri.path.endsWith('/assets/legacy/$name'))) {
              return NavigationDecision.navigate;
            }
            if (mounted) context.toast('此工具离线运行，只能打开应用内的学习页面');
            return NavigationDecision.prevent;
          },
          onPageFinished: (url) async {
            if (mounted && island && url.endsWith('/island.html')) {
              try {
                if (town) {
                  await controller.runJavaScript('enterTown()');
                } else {
                  await openIsland();
                }
              } catch (_) {
                if (mounted) setState(() => failed = true);
              }
            }
            if (mounted &&
                url.contains('index.html') &&
                !island &&
                context.journal.paired) {
              final signals = Map.fromEntries(
                context.journal.data.anki.entries.where(
                  (e) => RegExp(r'^s[0-9]+$').hasMatch(e.key),
                ),
              );
              await controller.runJavaScript(
                'window.ShijieSignals=${jsonEncode(signals)}',
              );
            }
            if (initial &&
                url.contains('index.html') &&
                (widget.entry == 'sudoku' || widget.entry == 'anki')) {
              initial = false;
              try {
                if (widget.entry == 'anki') {
                  await openIsland();
                } else {
                  await controller.runJavaScript("start('logic')");
                }
              } catch (_) {
                if (mounted) setState(() => failed = true);
              }
            }
            if (initial &&
                widget.entry == 'lab' &&
                url.contains('index.html')) {
              initial = false;
              await controller.runJavaScript(
                "if (typeof go === 'function') go('lab')",
              );
            }
            if (mounted) setState(() => loading = false);
          },
          onWebResourceError: (error) {
            if (mounted && error.isForMainFrame == true) {
              setState(() {
                failed = true;
                loading = false;
              });
            }
          },
        ),
      );
      if (mounted && !island && context.journal.paired) {
        await controller.addJavaScriptChannel(
          'ShijieAnki',
          onMessageReceived: (m) {
            if (!mounted) return;
            try {
              context.journal.submitBatch(jsonDecode(m.message) as Json);
            } catch (_) {
              context.toast('同步未提交，请先处理待发队列或保存卡包。');
            }
          },
        );
      }
      if (town) {
        await controller.addJavaScriptChannel(
          'CreekPhotoPicker',
          onMessageReceived: pickBlueprint,
        );
        await controller.addJavaScriptChannel(
          'CreekHost',
          onMessageReceived: (m) async {
            if (!mounted || m.message.length > 4096) return;
            var result = '';
            try {
              result = await familyRequest(m.message);
            } catch (_) {}
            if (mounted) {
              await controller.runJavaScript(
                'window.creekReply?.(${jsonEncode(result)})',
              );
            }
          },
        );
      }
      await controller.addJavaScriptChannel(
        'ShijieFiles',
        onMessageReceived: (m) async {
          if (saving || !mounted || m.message.length > 6 * 1024 * 1024) return;
          saving = true;
          try {
            final req = jsonDecode(m.message) as Json;
            if (!island && req['type'] == 'anki') {
              final bytes = base64Decode(req['body'] as String);
              if (bytes.length < 4 || bytes[0] != 80 || bytes[1] != 75) {
                throw const FormatException('卡包无效');
              }
              final file = await FilePicker.saveFile(
                fileName:
                    'shijie-${DateTime.now().millisecondsSinceEpoch}.apkg',
                mimeType: 'application/octet-stream',
                bytes: bytes,
                dialogTitle: '保存 Anki 变式卡',
              );
              if (file != null && mounted) {
                context.toast('已保存，用 AnkiDroid 打开文件导入');
              }
              return;
            }
            if (town && req['type'] == 'townSheet') {
              final encoded = req['body'] as String;
              if (!encoded.startsWith('iVBORw0KGgo')) {
                throw const FormatException('图纸格式无效');
              }
              final file = await FilePicker.saveFile(
                fileName: 'creek-${dateName()}.png',
                mimeType: 'image/png',
                bytes: base64Decode(encoded),
                dialogTitle: '保存可打印的工程单',
              );
              if (file != null && mounted) context.toast('工程单已保存');
              return;
            }
            final json = req['type'] == 'json';
            final saved = await saveDocument(
              'shijie-${json ? 'tools' : 'report'}-${dateName()}.${json ? 'json' : 'md'}',
              req['body'] as String,
              json ? 'application/json' : 'text/markdown',
            );
            if (saved && mounted) context.toast('已导出文件');
          } catch (_) {
            if (mounted) context.toast('未能导出，请稍后重试');
          } finally {
            saving = false;
          }
        },
      );
      await controller.loadFlutterAsset(asset);
    } catch (_) {
      if (mounted) {
        setState(() {
          failed = true;
          loading = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: Text(
        town
            ? '溪湾镇 · 双人经营'
            : island
            ? '积木岛 · 变式练习'
            : widget.entry == 'lab'
            ? '工程实战'
            : widget.entry == 'anki'
            ? 'Anki 变式卡'
            : widget.entry == 'sudoku'
            ? '数独推理'
            : '专项练习',
      ),
      actions: [
        if (!island)
          IconButton(
            tooltip: '返回工具首页',
            onPressed: () {
              initial = true;
              controller.loadFlutterAsset(asset);
            },
            icon: const Icon(Icons.home_outlined),
          ),
      ],
    ),
    body: SafeArea(
      child: failed
          ? const Center(
              child: Padding(
                padding: EdgeInsets.all(22),
                child: EmptyState(
                  '无法打开离线工具',
                  '请确认设备的系统 WebView 可用。原生学习课程仍可使用。',
                ),
              ),
            )
          : Stack(
              children: [
                if (Platform.isAndroid)
                  WebViewWidget.fromPlatformCreationParams(
                    params: AndroidWebViewWidgetCreationParams(
                      controller: controller.platform,
                      displayWithHybridComposition: true,
                    ),
                  )
                else
                  WebViewWidget(controller: controller),
                if (loading) const LinearProgressIndicator(),
              ],
            ),
    ),
  );
}
