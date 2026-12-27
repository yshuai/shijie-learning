import 'package:material_ui/material_ui.dart';

import 'academy.dart';
import 'journal.dart';

const pine = Color(0xff175d4a),
    dark = Color(0xff18362e),
    muted = Color(0xff526d63),
    paper = Color(0xfff7f8f3),
    line = Color(0xffe0e7df),
    mist = Color(0xffe4f2e8),
    ember = Color(0xff97491f),
    sand = Color(0xfffff0db),
    red = Color(0xffa34132);
const tones = {
  'logic': (Color(0xffdcf0e5), Color(0xff155842)),
  'philosophy': (Color(0xfff9ecd7), Color(0xff84461b)),
  'junior': (Color(0xffe2ecfa), Color(0xff29527e)),
  'senior': (Color(0xffece8f8), Color(0xff584982)),
};
const titleStyle = TextStyle(
  fontSize: 21,
  fontWeight: FontWeight.w800,
  height: 1.4,
  color: dark,
);
const itemStyle = TextStyle(
  fontSize: 17,
  fontWeight: FontWeight.w700,
  height: 1.45,
  color: dark,
);
const textStyle = TextStyle(fontSize: 16, height: 1.7, color: dark);
const caption = TextStyle(fontSize: 13.5, color: muted, height: 1.55);
const secondaryStyle = TextStyle(fontSize: 15, color: muted, height: 1.6);
const gap4 = SizedBox(height: 4),
    gap8 = SizedBox(height: 8),
    gap12 = SizedBox(height: 12),
    gap16 = SizedBox(height: 16),
    gap24 = SizedBox(height: 24);
const horizontal = SizedBox(width: 12);

ThemeData buildTheme() {
  const radius = BorderRadius.all(Radius.circular(14));
  return ThemeData(
    useMaterial3: true,
    colorScheme:
        ColorScheme.fromSeed(
          seedColor: pine,
          brightness: Brightness.light,
        ).copyWith(
          primary: pine,
          onPrimary: Colors.white,
          surface: paper,
          onSurface: dark,
          primaryContainer: mist,
          secondaryContainer: mist,
          error: red,
        ),
    scaffoldBackgroundColor: paper,
    dividerColor: line,
    splashFactory: InkRipple.splashFactory,
    appBarTheme: const AppBarThemeData(
      centerTitle: false,
      backgroundColor: paper,
      surfaceTintColor: Colors.transparent,
      elevation: 0,
      titleTextStyle: TextStyle(
        color: dark,
        fontWeight: FontWeight.w700,
        fontSize: 19,
      ),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        backgroundColor: pine,
        foregroundColor: Colors.white,
        textStyle: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600),
        padding: const EdgeInsets.symmetric(horizontal: 19, vertical: 12),
        minimumSize: const Size(48, 49),
        shape: const RoundedRectangleBorder(borderRadius: radius),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        minimumSize: const Size(48, 48),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 11),
        side: const BorderSide(color: Color(0xffbbcec2)),
        shape: const RoundedRectangleBorder(borderRadius: radius),
      ),
    ),
    inputDecorationTheme: const InputDecorationThemeData(
      filled: true,
      fillColor: Colors.white,
      contentPadding: EdgeInsets.all(15),
      border: OutlineInputBorder(borderRadius: radius),
      enabledBorder: OutlineInputBorder(
        borderRadius: radius,
        borderSide: BorderSide(color: Color(0xffafc4b7)),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: radius,
        borderSide: BorderSide(color: pine, width: 1.8),
      ),
    ),
    navigationBarTheme: NavigationBarThemeData(
      backgroundColor: Colors.white,
      surfaceTintColor: Colors.transparent,
      indicatorColor: mist,
      elevation: 0,
      height: 71,
      labelTextStyle: WidgetStateProperty.resolveWith(
        (s) => TextStyle(
          color: s.contains(WidgetState.selected) ? pine : muted,
          fontSize: 12,
          fontWeight: s.contains(WidgetState.selected)
              ? FontWeight.w700
              : FontWeight.w500,
        ),
      ),
    ),
  );
}

class StudyScope extends InheritedNotifier<Journal> {
  const StudyScope({super.key, required Journal journal, required super.child})
    : super(notifier: journal);
}

extension StudyContext on BuildContext {
  Journal get watch =>
      dependOnInheritedWidgetOfExactType<StudyScope>()!.notifier!;
  Journal get journal => getInheritedWidgetOfExactType<StudyScope>()!.notifier!;
  Future<void> open(Widget page) =>
      Navigator.of(this).push<void>(MaterialPageRoute(builder: (_) => page));
  void replaceWith(Widget page) =>
      Navigator.of(this)
          .pushReplacement<void, void>(MaterialPageRoute(builder: (_) => page));
  void toast(String message) {
    ScaffoldMessenger.of(this)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(content: Text(message), behavior: SnackBarBehavior.floating),
      );
  }
}

String dateText(DateTime d) =>
    '${d.month} 月 ${d.day} 日  ·  星期${'一二三四五六日'[d.weekday - 1]}';
String shortTime(DateTime d) =>
    '${d.month}/${d.day}  ${d.hour.toString().padLeft(2, '0')}:${d.minute.toString().padLeft(2, '0')}';
String kind(Topic t, Question q) => t.items.first.id == q.id ? '基础题' : '迁移题';

class PageList extends StatelessWidget {
  final List<Widget> children;
  final String? pageKey;
  final ScrollController? controller;
  final double width;
  final double top;
  const PageList({
    super.key,
    required this.children,
    this.pageKey,
    this.controller,
    this.width = 760,
    this.top = 12,
  });
  @override
  Widget build(BuildContext context) => SafeArea(
    top: false,
    child: Align(
      alignment: Alignment.topCenter,
      child: ConstrainedBox(
        constraints: BoxConstraints(maxWidth: width),
        child: ListView(
          key: pageKey == null ? null : PageStorageKey(pageKey),
          controller: controller,
          keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
          padding: EdgeInsets.fromLTRB(
            MediaQuery.sizeOf(context).width < 360 ? 14 : 20,
            top,
            MediaQuery.sizeOf(context).width < 360 ? 14 : 20,
            32,
          ),
          children: children,
        ),
      ),
    ),
  );
}

class Sheet extends StatelessWidget {
  final Widget child;
  final VoidCallback? onTap;
  final EdgeInsets padding;
  final Color color;
  final Color? border;
  final double radius;
  const Sheet({
    super.key,
    required this.child,
    this.onTap,
    this.padding = const EdgeInsets.all(17),
    this.color = Colors.white,
    this.border = line,
    this.radius = 19,
  });
  @override
  Widget build(BuildContext context) {
    final inside = Padding(padding: padding, child: child);
    return Material(
      color: color,
      clipBehavior: Clip.antiAlias,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(radius),
        side: border == null ? BorderSide.none : BorderSide(color: border!),
      ),
      child: onTap == null
          ? inside
          : Semantics(
              button: true,
              child: InkWell(onTap: onTap, child: inside),
            ),
    );
  }
}

class Section extends StatelessWidget {
  final String name;
  final String? action;
  final VoidCallback? onTap;
  const Section(this.name, {super.key, this.action, this.onTap});
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(top: 18, bottom: 10),
    child: Row(
      children: [
        Expanded(
          child: Semantics(header: true, child: Text(name, style: titleStyle)),
        ),
        if (action != null)
          InkWell(
            onTap: onTap,
            borderRadius: BorderRadius.circular(8),
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 3),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    action!,
                    style: caption.copyWith(
                      color: pine,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const Icon(
                    Icons.chevron_right_rounded,
                    size: 18,
                    color: pine,
                  ),
                ],
              ),
            ),
          ),
      ],
    ),
  );
}

class Tag extends StatelessWidget {
  final String text;
  final Color color, bg;
  const Tag(this.text, {super.key, this.color = pine, this.bg = mist});
  const Tag.warm(this.text, {super.key}) : color = ember, bg = sand;
  @override
  Widget build(BuildContext context) => Container(
    decoration: BoxDecoration(
      color: bg,
      borderRadius: BorderRadius.circular(8),
    ),
    padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
    child: Text(
      text,
      style: TextStyle(
        color: color,
        fontSize: 12.5,
        fontWeight: FontWeight.w600,
        height: 1.4,
      ),
    ),
  );
}

class BadgeIcon extends StatelessWidget {
  final IconData icon;
  final Color fg, bg;
  final double size;
  const BadgeIcon(
    this.icon, {
    super.key,
    this.fg = pine,
    this.bg = mist,
    this.size = 42,
  });
  @override
  Widget build(BuildContext context) => Container(
    height: size,
    width: size,
    decoration: BoxDecoration(
      color: bg,
      borderRadius: BorderRadius.circular(14),
    ),
    alignment: Alignment.center,
    child: Icon(icon, color: fg, size: size * .55),
  );
}

class LinkCard extends StatelessWidget {
  final String name, description;
  final Widget? leading, trailing;
  final VoidCallback onTap;
  const LinkCard(
    this.name,
    this.description,
    this.onTap, {
    super.key,
    this.leading,
    this.trailing,
  });
  @override
  Widget build(BuildContext context) => Sheet(
    onTap: onTap,
    padding: const EdgeInsets.symmetric(vertical: 15, horizontal: 15),
    child: Row(
      children: [
        if (leading != null) ...[leading!, horizontal],
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(name, style: itemStyle),
              if (description.isNotEmpty) ...[
                gap4,
                Text(description, style: caption),
              ],
            ],
          ),
        ),
        const SizedBox(width: 7),
        trailing ?? const Icon(Icons.chevron_right_rounded, color: muted),
      ],
    ),
  );
}

class Bar extends StatelessWidget {
  final int value, total;
  final Color color;
  const Bar(this.value, this.total, {super.key, this.color = pine});
  @override
  Widget build(BuildContext context) => ClipRRect(
    borderRadius: BorderRadius.circular(6),
    child: LinearProgressIndicator(
      value: total == 0 ? 0 : minRatio(value, total),
      minHeight: 6,
      color: color,
      backgroundColor: const Color(0x18204b39),
      semanticsLabel: '已完成 $value 项，共 $total 项',
    ),
  );
  double minRatio(int i, int n) => (i / n).clamp(0.0, 1.0);
}

class Callout extends StatelessWidget {
  final String heading, body;
  final bool warm;
  const Callout(this.heading, this.body, {super.key, this.warm = false});
  @override
  Widget build(BuildContext context) => Sheet(
    color: warm ? sand : mist,
    border: null,
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          heading,
          style: itemStyle.copyWith(color: warm ? ember : pine, fontSize: 15),
        ),
        gap4,
        Text(body, style: textStyle.copyWith(fontSize: 15)),
      ],
    ),
  );
}

class Metric extends StatelessWidget {
  final String number, label;
  const Metric(this.number, this.label, {super.key});
  @override
  Widget build(BuildContext context) => Expanded(
    child: Column(
      children: [
        Text(number, style: titleStyle.copyWith(fontSize: 24, color: pine)),
        Text(label, textAlign: TextAlign.center, style: caption),
      ],
    ),
  );
}

class EmptyState extends StatelessWidget {
  final String title, body;
  const EmptyState(this.title, this.body, {super.key});
  @override
  Widget build(BuildContext context) => Sheet(
    child: Column(
      children: [
        gap8,
        const BadgeIcon(Icons.eco_outlined),
        gap12,
        Text(title, style: itemStyle),
        gap4,
        Text(body, style: secondaryStyle, textAlign: TextAlign.center),
        gap8,
      ],
    ),
  );
}

Future<bool> confirm(
  BuildContext context,
  String title,
  String detail,
  String action,
) async {
  return await showDialog<bool>(
        context: context,
        builder: (c) => AlertDialog(
          title: Text(title),
          content: SingleChildScrollView(child: Text(detail, style: textStyle)),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(c, false),
              child: const Text('取消'),
            ),
            FilledButton(
              onPressed: () => Navigator.pop(c, true),
              child: Text(action),
            ),
          ],
        ),
      ) ??
      false;
}
