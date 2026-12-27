import 'dart:convert';
import 'dart:io';

import 'package:webview_flutter_android/webview_flutter_android.dart';

import 'package:material_ui/material_ui.dart';
import 'package:file_picker/file_picker.dart';
import 'package:webview_flutter/webview_flutter.dart';

import 'academy.dart';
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
    const max = 6 * 1024 * 1024;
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
      '文件中有 ${d.events.length} 条作答、${d.notes.length} 篇笔记与 ${d.writing.length} 篇短论。将替换当前的 ${j.data.events.length} 条作答和其他新课程记录。不会合并，建议先单独导出当前档案。',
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
      '将清空四个学习方向的答题、笔记、收藏、短论与推理记录，目标恢复默认。工程实战及专项训练单独保留。建议先导出备份。',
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
          Text(
            '${d.events.length} 条作答 · ${d.notes.length} 篇笔记 · ${d.writing.length} 篇短论',
            style: itemStyle.copyWith(fontSize: 16),
          ),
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
/// picker for plain text or JSON, never a URL or a path chosen by the page.
class LegacyPage extends StatefulWidget {
  final String entry;
  const LegacyPage(this.entry, {super.key});
  @override
  State<LegacyPage> createState() => _LegacyPageState();
}

class _LegacyPageState extends State<LegacyPage> {
  late final WebViewController controller;
  bool loading = true, failed = false, saving = false, initial = true;
  @override
  void initState() {
    super.initState();
    controller = WebViewController();
    load();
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
                ].any((name) => uri.path.endsWith('/assets/legacy/$name'))) {
              return NavigationDecision.navigate;
            }
            if (mounted) context.toast('此工具离线运行，只能打开应用内的学习页面');
            return NavigationDecision.prevent;
          },
          onPageFinished: (url) async {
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
      await controller.addJavaScriptChannel(
        'ShijieFiles',
        onMessageReceived: (m) async {
          if (saving || !mounted || m.message.length > 6 * 1024 * 1024) return;
          saving = true;
          try {
            final req = jsonDecode(m.message) as Json;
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
      await controller.loadFlutterAsset('assets/legacy/index.html');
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
      title: Text(widget.entry == 'lab' ? '工程实战' : '专项练习'),
      actions: [
        IconButton(
          tooltip: '返回工具首页',
          onPressed: () {
            initial = true;
            controller.loadFlutterAsset('assets/legacy/index.html');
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
