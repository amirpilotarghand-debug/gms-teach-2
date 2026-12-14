import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

void main() => runApp(const GmsTeachApp());

class GmsTeachApp extends StatelessWidget {
  const GmsTeachApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
    debugShowCheckedModeBanner: false,
    title: 'GMS TEACH 2',
    theme: ThemeData(
      useMaterial3: true,
      colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF7048C8)),
      scaffoldBackgroundColor: const Color(0xFFF7F7FC),
    ),
    home: const Directionality(textDirection: TextDirection.rtl, child: TeachHome()),
  );
}

class VocabWord {
  final String id, word, lemma, article, meaning, emoji, level, pack;
  final int number, lesson;
  const VocabWord(this.id, this.number, this.lesson, this.word, this.lemma, this.article, this.meaning, this.emoji, this.level, this.pack);
  factory VocabWord.fromJson(Map<String, dynamic> j) => VocabWord(
    j['id']?.toString() ?? '', (j['n'] as num?)?.toInt() ?? 0,
    (j['lesson'] as num?)?.toInt() ?? 0, j['word']?.toString() ?? '',
    j['lemma']?.toString() ?? '', j['article']?.toString() ?? '',
    j['meaning']?.toString() ?? '', j['emoji']?.toString() ?? '📘',
    j['level']?.toString() ?? 'A2', j['pack']?.toString() ?? 'A2 TELC');
}

class TeachHome extends StatefulWidget {
  const TeachHome({super.key});
  @override
  State<TeachHome> createState() => _TeachHomeState();
}

class _TeachHomeState extends State<TeachHome> {
  List<VocabWord> words = [];
  bool loading = true;
  String error = '', query = '';
  int lesson = 0, tab = 0;

  @override
  void initState() { super.initState(); loadWords(); }

  Future<void> loadWords() async {
    try {
      final data = jsonDecode(await rootBundle.loadString('assets/data/a2-telc.json')) as List<dynamic>;
      final loaded = data.map((e) => VocabWord.fromJson(e as Map<String, dynamic>)).toList();
      if (!mounted) return;
      setState(() { words = loaded; loading = false; });
    } catch (e) {
      if (!mounted) return;
      setState(() { error = 'خطا در بارگذاری واژگان: ' + e.toString(); loading = false; });
    }
  }

  List<VocabWord> get filtered => words.where((w) {
    final q = query.trim().toLowerCase();
    return (lesson == 0 || w.lesson == lesson) &&
      (q.isEmpty || w.word.toLowerCase().contains(q) || w.lemma.toLowerCase().contains(q) || w.meaning.toLowerCase().contains(q));
  }).toList();

  @override
  Widget build(BuildContext context) => Scaffold(
    body: SafeArea(child: loading ? const Center(child: CircularProgressIndicator())
      : error.isNotEmpty ? Center(child: Padding(padding: const EdgeInsets.all(24), child: Text(error)))
      : tab == 0 ? dashboard() : vocabulary()),
    bottomNavigationBar: NavigationBar(
      selectedIndex: tab, onDestinationSelected: (v) => setState(() => tab = v),
      destinations: const [
        NavigationDestination(icon: Icon(Icons.space_dashboard_rounded), label: 'خانه'),
        NavigationDestination(icon: Icon(Icons.menu_book_rounded), label: 'واژگان'),
      ],
    ),
  );

  Widget dashboard() {
    final lessonCount = words.map((w) => w.lesson).toSet().length;
    return CustomScrollView(slivers: [
      SliverToBoxAdapter(child: Padding(padding: const EdgeInsets.all(20), child: Row(children: [
        Container(width: 52, height: 52, decoration: BoxDecoration(
          gradient: const LinearGradient(colors: [Color(0xFFFFE7A6), Color(0xFFE9B83F)]),
          borderRadius: BorderRadius.circular(17)), child: const Icon(Icons.school_rounded, color: Color(0xFF74500A), size: 29)),
        const SizedBox(width: 12),
        const Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('GMS TEACH 2', style: TextStyle(fontSize: 21, fontWeight: FontWeight.w900, color: Color(0xFF172B55))),
          Text('مسیر هوشمند یادگیری زبان آلمانی', style: TextStyle(fontSize: 12, color: Color(0xFF7B8195))),
        ])),
      ]))),
      SliverToBoxAdapter(child: Padding(padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 4), child: Container(
        padding: const EdgeInsets.all(22),
        decoration: BoxDecoration(borderRadius: BorderRadius.circular(28),
          gradient: const LinearGradient(begin: Alignment.topRight, end: Alignment.bottomLeft, colors: [Color(0xFF243D78), Color(0xFF7048C8)])),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Text('GUTEN TAG!', style: TextStyle(color: Color(0xFFD9D0FF), fontSize: 11, letterSpacing: 2, fontWeight: FontWeight.bold)),
          const SizedBox(height: 8),
          const Text('آماده‌ای ادامه بدی؟', style: TextStyle(color: Colors.white, fontSize: 23, fontWeight: FontWeight.w900)),
          const SizedBox(height: 7),
          const Text('یادگیری آلمانی را قدم‌به‌قدم پیش ببر.', style: TextStyle(color: Color(0xFFE6E2F8), fontSize: 13)),
          const SizedBox(height: 18),
          Align(alignment: Alignment.centerLeft, child: FilledButton.icon(
            onPressed: () => setState(() => tab = 1),
            style: FilledButton.styleFrom(backgroundColor: Colors.white, foregroundColor: const Color(0xFF49358E)),
            icon: const Icon(Icons.arrow_back_rounded), label: const Text('رفتن به واژگان'))),
        ]),
      ))),
      SliverPadding(padding: const EdgeInsets.all(18), sliver: SliverGrid.count(
        crossAxisCount: 2, mainAxisSpacing: 12, crossAxisSpacing: 12, childAspectRatio: 1.5,
        children: [
          stat('بانک واژگان', words.length.toString(), 'A2 TELC', Icons.translate_rounded),
          stat('درس‌های آماده', lessonCount.toString(), 'درس آموزشی', Icons.auto_stories_rounded),
        ],
      )),
      SliverToBoxAdapter(child: Padding(padding: const EdgeInsets.fromLTRB(20, 8, 20, 12),
        child: const Text('مسیرهای یادگیری', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w900, color: Color(0xFF24345C))))),
      SliverPadding(padding: const EdgeInsets.fromLTRB(18, 0, 18, 22), sliver: SliverList.list(children: [
        feature('واژگان و فلش‌کارت', 'یادگیری لغات همراه معنی و آرتیکل', Icons.style_rounded, () => setState(() => tab = 1)),
        feature('شنیداری و نوشتن', 'تمرین مهارت‌های Hörverstehen و Schreiben', Icons.headphones_rounded, null),
        feature('درک مطلب (Lesen)', 'تمرین خواندن و فهم متن', Icons.chrome_reader_mode_rounded, null),
        feature('هوش مصنوعی', 'بخش آموزشی هوشمند؛ اتصال در مرحله بعد', Icons.auto_awesome_rounded, null),
      ])),
    ]);
  }

  Widget stat(String title, String value, String subtitle, IconData icon) => Card(
    color: Colors.white, child: Padding(padding: const EdgeInsets.all(15), child: Column(
      crossAxisAlignment: CrossAxisAlignment.start, mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
        Row(children: [Icon(icon, color: const Color(0xFF6E50C8)), const Spacer(), Text(subtitle, style: const TextStyle(fontSize: 10, color: Color(0xFF8A8FA1)))]),
        Text(value, style: const TextStyle(fontSize: 25, fontWeight: FontWeight.w900, color: Color(0xFF24345C))),
        Text(title, style: const TextStyle(fontSize: 12, color: Color(0xFF69728A), fontWeight: FontWeight.w600)),
      ],
    )),
  );

  Widget feature(String title, String subtitle, IconData icon, VoidCallback? action) => Card(
    color: Colors.white, margin: const EdgeInsets.only(bottom: 10),
    child: ListTile(
      contentPadding: const EdgeInsets.symmetric(horizontal: 15, vertical: 7),
      leading: Container(width: 46, height: 46, decoration: BoxDecoration(color: const Color(0xFFF0EDFA), borderRadius: BorderRadius.circular(15)), child: Icon(icon, color: const Color(0xFF684BC1))),
      title: Text(title, style: const TextStyle(fontWeight: FontWeight.w800, color: Color(0xFF26365B))),
      subtitle: Text(subtitle, style: const TextStyle(fontSize: 11, color: Color(0xFF82889A))),
      trailing: const Icon(Icons.chevron_left_rounded), onTap: action,
    ),
  );

  Widget vocabulary() => Column(children: [
    Padding(padding: const EdgeInsets.fromLTRB(18, 18, 18, 10), child: Row(children: [
      const Expanded(child: Text('بانک واژگان A2 TELC', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: Color(0xFF24345C)))),
      Text(filtered.length.toString() + ' واژه', style: const TextStyle(color: Color(0xFF6247B4), fontWeight: FontWeight.bold, fontSize: 12)),
    ])),
    Padding(padding: const EdgeInsets.symmetric(horizontal: 18), child: TextField(
      onChanged: (v) => setState(() => query = v),
      decoration: InputDecoration(hintText: 'جست‌وجوی واژه یا معنی فارسی...', prefixIcon: const Icon(Icons.search_rounded), filled: true, fillColor: Colors.white,
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(18))),
    )),
    Padding(padding: const EdgeInsets.fromLTRB(18, 10, 18, 8), child: DropdownButtonFormField<int>(
      value: lesson,
      decoration: InputDecoration(labelText: 'فیلتر درس', filled: true, fillColor: Colors.white, border: OutlineInputBorder(borderRadius: BorderRadius.circular(16))),
      items: [const DropdownMenuItem(value: 0, child: Text('همه درس‌ها')), ...List.generate(12, (i) => DropdownMenuItem(value: i + 1, child: Text('درس ' + (i + 1).toString())))],
      onChanged: (v) => setState(() => lesson = v ?? 0),
    )),
    Expanded(child: filtered.isEmpty ? const Center(child: Text('واژه‌ای پیدا نشد.')) : ListView.builder(
      padding: const EdgeInsets.fromLTRB(18, 4, 18, 18), itemCount: filtered.length,
      itemBuilder: (context, index) {
        final w = filtered[index];
        return Card(color: Colors.white, margin: const EdgeInsets.only(bottom: 9), child: ListTile(
          onTap: () => showModalBottomSheet(context: context, showDragHandle: true, backgroundColor: Colors.white,
            builder: (_) => Directionality(textDirection: TextDirection.rtl, child: Padding(
              padding: const EdgeInsets.fromLTRB(22, 12, 22, 30),
              child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(w.emoji, style: const TextStyle(fontSize: 34)),
                const SizedBox(height: 12),
                Text(w.word, textDirection: TextDirection.ltr, style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w900, color: Color(0xFF26365B))),
                const SizedBox(height: 10), Text(w.meaning, style: const TextStyle(fontSize: 17)),
                const SizedBox(height: 14), Text('درس ' + w.lesson.toString() + ' • شماره ' + w.number.toString() + ' • ' + w.pack, style: const TextStyle(color: Color(0xFF858A9A), fontSize: 12)),
              ]),
            ))),
          leading: CircleAvatar(backgroundColor: const Color(0xFFF0EDFA), child: Text(w.emoji)),
          title: Text(w.word, textDirection: TextDirection.ltr, textAlign: TextAlign.right, style: const TextStyle(fontWeight: FontWeight.w800, color: Color(0xFF26365B))),
          subtitle: Text(w.meaning, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12)),
          trailing: Text('L' + w.lesson.toString(), style: const TextStyle(color: Color(0xFF765BC2), fontWeight: FontWeight.bold, fontSize: 11)),
        ));
      },
    )),
  ]);
}
