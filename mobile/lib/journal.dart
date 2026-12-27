import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:path_provider/path_provider.dart';

import 'academy.dart';

/// Two-phase writes keep an interrupted save from destroying the last read.
/// Never silently replace unreadable user data with a blank file.
class LocalFile {
  final File file;
  LocalFile(Directory dir) : file = File('${dir.path}/shijie-study-v1.json');
  File get backup => File('${file.path}.previous');
  Future<void> write(String body, {bool replacing = false}) async {
    await file.parent.create(recursive: true);
    final next = File('${file.path}.new');
    await next.writeAsString(body, flush: true);
    if (replacing) {
      // A deliberate reset must never resurrect pre-reset data on recovery.
      final temp = await next.copy('${backup.path}.new');
      await temp.rename(backup.path);
    } else if (await file.exists()) {
      final temp = await file.copy('${backup.path}.new');
      await temp.rename(backup.path);
    }
    await next.rename(file.path);
  }

  Future<void> isolateBroken() async {
    if (await file.exists()) {
      await file.rename(
        '${file.path}.broken-${DateTime.now().millisecondsSinceEpoch}',
      );
    }
  }
}

class Journal extends ChangeNotifier {
  final Catalog book;
  Notebook data;
  late Progress progress;
  final LocalFile? local;
  final DateTime Function() clock;
  String? warning;
  Future<void> _queue = Future.value();
  Timer? _debounce;
  bool _closed = false;
  bool _replacing = false;
  String? _lastSaved;
  Journal(this.book, this.data, {this.local, DateTime Function()? now})
    : clock = now ?? DateTime.now {
    progress = Progress(book, data, clock());
  }
  static Future<Journal> open() async {
    final book = Catalog.parse(
      await rootBundle.loadString('assets/course.json'),
    );
    try {
      return await fromLocal(
        book,
        LocalFile(await getApplicationSupportDirectory()),
      );
    } catch (_) {
      return Journal(book, Notebook())..warning = '设备存储暂不可用。当前为临时模式，请及时导出学习档案。';
    }
  }

  static Future<Journal> fromLocal(Catalog book, LocalFile local) async {
    Notebook? d;
    String? warning;
    if (await local.file.exists()) {
      try {
        d = Notebook.read(utf8.decode(await local.file.readAsBytes()), book);
      } on FileSystemException {
        rethrow;
      } catch (_) {
        await local.isolateBroken();
        warning = '原档案无法读取，已单独保留。可以从已导出的文件恢复。';
      }
    }
    if (d == null && await local.backup.exists()) {
      try {
        d = Notebook.read(await local.backup.readAsString(), book);
        warning = '已从上一次有效存档恢复，请核对最近记录。';
      } catch (_) {
        warning = '本机存档无法读取。请从已导出的文件恢复。';
      }
    }
    return Journal(book, d ?? Notebook(), local: local)
      ..warning = warning
      .._lastSaved = warning == null && d != null ? jsonEncode(d) : null;
  }

  void refreshDay() {
    if (localDay(clock()) != progress.today) {
      update(save: false);
    }
  }

  void update({bool save = true}) {
    progress = Progress(book, data, clock());
    if (save) unawaited(flush());
    notifyListeners();
  }

  void editText() {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 350), flush);
  }

  Future<void> flush() {
    _debounce?.cancel();
    if (local == null) return Future.value();
    if (_replacing) return _queue;
    final body = jsonEncode(data);
    _queue = _queue
        .then((_) async {
          if (_lastSaved == body) return;
          await local!.write(body);
          _lastSaved = body;
        })
        .catchError((Object _) {
          warning = '保存失败，当前进度仅在内存中。请导出备份并检查存储空间。';
          if (!_closed) notifyListeners();
        });
    return _queue;
  }

  Future<void> replace(Notebook incoming) async {
    _debounce?.cancel();
    if (local == null) throw const FileSystemException('无法写入本机');
    if (_replacing) throw const FileSystemException('正在替换学习档案');
    _replacing = true;
    try {
      await _queue;
      final text = jsonEncode(incoming);
      await local!.write(text, replacing: true);
      _lastSaved = text;
      data = incoming;
      warning = null;
      update(save: false);
    } finally {
      _replacing = false;
    }
  }

  void pin(String id) {
    if (!data.marks.remove(id)) data.marks.add(id);
    update();
  }

  @override
  void dispose() {
    _closed = true;
    _debounce?.cancel();
    super.dispose();
  }
}
