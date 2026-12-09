// Seed content for GMS TEACH. Users can import more vocabulary (CSV/JSON) from the config screen.
// cat: noun | verb | adj | adv | phrase ; exam: true = high-frequency in A2 exams

const W = (id, level, lesson, german, persian, pronunciation, cat, grammar, example, translation, exam = false) =>
  ({ id, level, lesson, german, persian, pronunciation, cat, grammar, example, translation, exam });

export const VOCAB = [
  // ---- A2 · Lesson 1 · Alltag
  W('a2_001', 'A2', 1, 'der Alltag', 'زندگی روزمره', '/ˈʔaltaːk/', 'noun', 'm · Pl. –', 'Mein Alltag ist oft stressig.', 'زندگی روزمره‌ام اغلب پراسترس است.'),
  W('a2_002', 'A2', 1, 'aufstehen', 'از خواب بیدار شدن', '/ˈaʊ̯fˌʃteːən/', 'verb', 'trennbar · ist aufgestanden', 'Ich stehe jeden Tag um sieben Uhr auf.', 'من هر روز ساعت هفت بیدار می‌شوم.', true),
  W('a2_003', 'A2', 1, 'die Wohnung', 'آپارتمان', '/ˈvoːnʊŋ/', 'noun', 'f · Pl. Wohnungen', 'Die Wohnung hat drei Zimmer.', 'آپارتمان سه اتاق دارد.', true),
  W('a2_004', 'A2', 1, 'der Nachbar', 'همسایه', '/ˈnaxbaːɐ̯/', 'noun', 'm · Pl. Nachbarn', 'Mein Nachbar ist sehr freundlich.', 'همسایه‌ام خیلی مهربان است.'),
  W('a2_005', 'A2', 1, 'sich ausruhen', 'استراحت کردن', '/ˈaʊ̯sˌʁuːən/', 'verb', 'reflexiv · trennbar', 'Am Wochenende ruhe ich mich aus.', 'آخر هفته استراحت می‌کنم.'),
  W('a2_006', 'A2', 1, 'die Entscheidung', 'تصمیم', '/ɛntˈʃaɪ̯dʊŋ/', 'noun', 'f · Pl. Entscheidungen', 'Die Entscheidung war nicht leicht.', 'تصمیم آسان نبود.', true),
  W('a2_007', 'A2', 1, 'der Termin', 'وقت / قرار ملاقات', '/tɛʁˈmiːn/', 'noun', 'm · Pl. Termine', 'Ich habe morgen einen Termin beim Arzt.', 'فردا پیش دکتر وقت دارم.', true),
  W('a2_008', 'A2', 1, 'pünktlich', 'سر وقت', '/ˈpʏŋktlɪç/', 'adj', '', 'Der Zug ist heute pünktlich.', 'قطار امروز سر وقت است.'),
  W('a2_009', 'A2', 1, 'die Erfahrung', 'تجربه', '/ɛɐ̯ˈfaːʁʊŋ/', 'noun', 'f · Pl. Erfahrungen', 'Ich habe viel Erfahrung mit Kindern.', 'من با بچه‌ها تجربهٔ زیادی دارم.'),
  W('a2_010', 'A2', 1, 'vergessen', 'فراموش کردن', '/fɛɐ̯ˈɡɛsn̩/', 'verb', 'vergisst · hat vergessen', 'Ich habe meinen Schlüssel vergessen.', 'کلیدم را فراموش کردم.', true),
  // ---- A2 · Lesson 2 · Einkaufen
  W('a2_011', 'A2', 2, 'der Supermarkt', 'سوپرمارکت', '/ˈzuːpɐˌmaʁkt/', 'noun', 'm · Pl. Supermärkte', 'Ich gehe schnell in den Supermarkt.', 'سریع به سوپرمارکت می‌روم.'),
  W('a2_012', 'A2', 2, 'das Angebot', 'پیشنهاد ویژه / حراج', '/ˈanɡəˌboːt/', 'noun', 'n · Pl. Angebote', 'Heute gibt es ein gutes Angebot.', 'امروز یک پیشنهاد خوب هست.', true),
  W('a2_013', 'A2', 2, 'bezahlen', 'پرداخت کردن', '/bəˈtsaːlən/', 'verb', 'hat bezahlt', 'Kann ich mit Karte bezahlen?', 'می‌توانم با کارت پرداخت کنم؟', true),
  W('a2_014', 'A2', 2, 'die Kasse', 'صندوق', '/ˈkasə/', 'noun', 'f · Pl. Kassen', 'Bitte zahlen Sie an der Kasse.', 'لطفاً در صندوق پرداخت کنید.'),
  W('a2_015', 'A2', 2, 'günstig', 'ارزان / به‌صرفه', '/ˈɡʏnstɪç/', 'adj', '', 'Die Schuhe sind sehr günstig.', 'کفش‌ها خیلی ارزان هستند.', true),
  W('a2_016', 'A2', 2, 'umtauschen', 'تعویض کردن (کالا)', '/ˈʊmˌtaʊ̯ʃn̩/', 'verb', 'trennbar · hat umgetauscht', 'Kann ich die Jacke umtauschen?', 'می‌توانم کاپشن را عوض کنم؟'),
  W('a2_017', 'A2', 2, 'die Quittung', 'رسید', '/ˈkvɪtʊŋ/', 'noun', 'f · Pl. Quittungen', 'Haben Sie die Quittung noch?', 'هنوز رسید را دارید؟'),
  W('a2_018', 'A2', 2, 'die Größe', 'سایز / اندازه', '/ˈɡʁøːsə/', 'noun', 'f · Pl. Größen', 'Welche Größe brauchen Sie?', 'چه سایزی لازم دارید؟'),
  // ---- A2 · Lesson 3 · Reisen
  W('a2_019', 'A2', 3, 'der Koffer', 'چمدان', '/ˈkɔfɐ/', 'noun', 'm · Pl. Koffer', 'Mein Koffer ist sehr schwer.', 'چمدانم خیلی سنگین است.', true),
  W('a2_020', 'A2', 3, 'die Reise', 'سفر', '/ˈʁaɪ̯zə/', 'noun', 'f · Pl. Reisen', 'Die Reise nach Berlin war toll.', 'سفر به برلین عالی بود.', true),
  W('a2_021', 'A2', 3, 'der Flughafen', 'فرودگاه', '/ˈfluːkˌhaːfn̩/', 'noun', 'm · Pl. Flughäfen', 'Wir fahren mit dem Taxi zum Flughafen.', 'با تاکسی به فرودگاه می‌رویم.', true),
  W('a2_022', 'A2', 3, 'die Fahrkarte', 'بلیت', '/ˈfaːɐ̯ˌkaʁtə/', 'noun', 'f · Pl. Fahrkarten', 'Ich brauche eine Fahrkarte nach Hamburg.', 'یک بلیت به هامبورگ لازم دارم.', true),
  W('a2_023', 'A2', 3, 'umsteigen', 'وسیلهٔ نقلیه عوض کردن', '/ˈʊmˌʃtaɪ̯ɡn̩/', 'verb', 'trennbar · ist umgestiegen', 'Sie müssen in Köln umsteigen.', 'باید در کلن قطار عوض کنید.', true),
  W('a2_024', 'A2', 3, 'die Verspätung', 'تأخیر', '/fɛɐ̯ˈʃpɛːtʊŋ/', 'noun', 'f · Pl. Verspätungen', 'Der Zug hat zehn Minuten Verspätung.', 'قطار ده دقیقه تأخیر دارد.', true),
  W('a2_025', 'A2', 3, 'buchen', 'رزرو کردن', '/ˈbuːxn̩/', 'verb', 'hat gebucht', 'Ich möchte ein Zimmer buchen.', 'می‌خواهم یک اتاق رزرو کنم.'),
  W('a2_026', 'A2', 3, 'die Unterkunft', 'محل اقامت', '/ˈʊntɐˌkʊnft/', 'noun', 'f · Pl. Unterkünfte', 'Wir suchen eine günstige Unterkunft.', 'دنبال یک محل اقامت ارزان هستیم.'),
  W('a2_027', 'A2', 3, 'das Gepäck', 'بار و بنه', '/ɡəˈpɛk/', 'noun', 'n · nur Sg.', 'Wo kann ich mein Gepäck abgeben?', 'کجا می‌توانم بارم را تحویل بدهم؟'),
  W('a2_028', 'A2', 3, 'die Sehenswürdigkeit', 'جاذبهٔ دیدنی', '/ˈzeːənsˌvʏʁdɪçkaɪ̯t/', 'noun', 'f · Pl. Sehenswürdigkeiten', 'Berlin hat viele Sehenswürdigkeiten.', 'برلین جاذبه‌های دیدنی زیادی دارد.'),
  // ---- A2 · Lesson 4 · Gesundheit
  W('a2_029', 'A2', 4, 'die Gesundheit', 'سلامتی', '/ɡəˈzʊntˌhaɪ̯t/', 'noun', 'f · nur Sg.', 'Gesundheit ist sehr wichtig.', 'سلامتی خیلی مهم است.'),
  W('a2_030', 'A2', 4, 'der Schmerz', 'درد', '/ʃmɛʁts/', 'noun', 'm · Pl. Schmerzen', 'Ich habe starke Schmerzen im Rücken.', 'درد شدیدی در کمرم دارم.', true),
  W('a2_031', 'A2', 4, 'das Rezept', 'نسخهٔ پزشک', '/ʁeˈtsɛpt/', 'noun', 'n · Pl. Rezepte', 'Der Arzt schreibt mir ein Rezept.', 'دکتر برایم نسخه می‌نویسد.', true),
  W('a2_032', 'A2', 4, 'die Apotheke', 'داروخانه', '/apoˈteːkə/', 'noun', 'f · Pl. Apotheken', 'Die Apotheke ist gleich um die Ecke.', 'داروخانه همین سر کوچه است.'),
  W('a2_033', 'A2', 4, 'krank', 'بیمار', '/kʁaŋk/', 'adj', '', 'Ich bin seit gestern krank.', 'از دیروز بیمارم.', true),
  W('a2_034', 'A2', 4, 'sich erkälten', 'سرما خوردن', '/ɛɐ̯ˈkɛltn̩/', 'verb', 'reflexiv · hat sich erkältet', 'Ich habe mich im Winter erkältet.', 'زمستان سرما خوردم.'),
  W('a2_035', 'A2', 4, 'die Versicherung', 'بیمه', '/fɛɐ̯ˈzɪçəʁʊŋ/', 'noun', 'f · Pl. Versicherungen', 'Die Versicherung bezahlt die Behandlung.', 'بیمه هزینهٔ درمان را می‌پردازد.'),
  W('a2_036', 'A2', 4, 'gesund', 'سالم', '/ɡəˈzʊnt/', 'adj', '', 'Obst und Gemüse sind gesund.', 'میوه و سبزی سالم هستند.'),
  // ---- A2 · Lesson 5 · Arbeit
  W('a2_037', 'A2', 5, 'die Bewerbung', 'درخواست کار', '/bəˈvɛʁbʊŋ/', 'noun', 'f · Pl. Bewerbungen', 'Ich schreibe heute eine Bewerbung.', 'امروز یک درخواست کار می‌نویسم.', true),
  W('a2_038', 'A2', 5, 'der Arbeitgeber', 'کارفرما', '/ˈaʁbaɪ̯tˌɡeːbɐ/', 'noun', 'm · Pl. Arbeitgeber', 'Mein Arbeitgeber ist sehr fair.', 'کارفرمایم خیلی منصف است.'),
  W('a2_039', 'A2', 5, 'das Gehalt', 'حقوق', '/ɡəˈhalt/', 'noun', 'n · Pl. Gehälter', 'Das Gehalt kommt am Monatsende.', 'حقوق آخر ماه می‌آید.'),
  W('a2_040', 'A2', 5, 'der Kollege', 'همکار', '/kɔˈleːɡə/', 'noun', 'm · Pl. Kollegen', 'Mein Kollege hilft mir oft.', 'همکارم اغلب به من کمک می‌کند.', true),
  W('a2_041', 'A2', 5, 'die Besprechung', 'جلسه', '/bəˈʃpʁɛçʊŋ/', 'noun', 'f · Pl. Besprechungen', 'Die Besprechung beginnt um neun Uhr.', 'جلسه ساعت نه شروع می‌شود.'),
  W('a2_042', 'A2', 5, 'kündigen', 'استعفا دادن / فسخ کردن', '/ˈkʏndɪɡn̩/', 'verb', 'hat gekündigt', 'Er hat seine Stelle gekündigt.', 'او از کارش استعفا داد.'),
  W('a2_043', 'A2', 5, 'die Ausbildung', 'دورهٔ آموزش حرفه‌ای', '/ˈaʊ̯sˌbɪldʊŋ/', 'noun', 'f · Pl. Ausbildungen', 'Sie macht eine Ausbildung als Köchin.', 'او دورهٔ آموزش آشپزی می‌گذراند.', true),
  W('a2_044', 'A2', 5, 'verdienen', 'درآمد داشتن', '/fɛɐ̯ˈdiːnən/', 'verb', 'hat verdient', 'In diesem Job verdient man gut.', 'در این شغل درآمد خوبی دارد.'),
  // ---- A2 · Lesson 6 · Medien
  W('a2_045', 'A2', 6, 'die Nachricht', 'پیام / خبر', '/ˈnaːxˌʁɪçt/', 'noun', 'f · Pl. Nachrichten', 'Hast du meine Nachricht bekommen?', 'پیامم را گرفتی؟', true),
  W('a2_046', 'A2', 6, 'die Zeitung', 'روزنامه', '/ˈtsaɪ̯tʊŋ/', 'noun', 'f · Pl. Zeitungen', 'Mein Vater liest jeden Morgen die Zeitung.', 'پدرم هر صبح روزنامه می‌خواند.'),
  W('a2_047', 'A2', 6, 'herunterladen', 'دانلود کردن', '/hɛˈʁʊntɐˌlaːdn̩/', 'verb', 'trennbar · hat heruntergeladen', 'Ich lade die App kostenlos herunter.', 'برنامه را رایگان دانلود می‌کنم.'),
  W('a2_048', 'A2', 6, 'die Sendung', 'برنامهٔ تلویزیونی', '/ˈzɛndʊŋ/', 'noun', 'f · Pl. Sendungen', 'Die Sendung beginnt um acht Uhr.', 'برنامه ساعت هشت شروع می‌شود.'),
  W('a2_049', 'A2', 6, 'das Passwort', 'رمز عبور', '/ˈpasˌvɔʁt/', 'noun', 'n · Pl. Passwörter', 'Ich habe mein Passwort vergessen.', 'رمز عبورم را فراموش کرده‌ام.'),
  W('a2_050', 'A2', 6, 'sich anmelden', 'ثبت‌نام کردن', '/ˈanˌmɛldn̩/', 'verb', 'reflexiv · trennbar', 'Ich melde mich für den Deutschkurs an.', 'برای کلاس آلمانی ثبت‌نام می‌کنم.', true),
  // ---- A1 sample
  W('a1_001', 'A1', 1, 'das Haus', 'خانه', '/haʊ̯s/', 'noun', 'n · Pl. Häuser', 'Das Haus ist groß.', 'خانه بزرگ است.'),
  W('a1_002', 'A1', 1, 'die Familie', 'خانواده', '/faˈmiːli̯ə/', 'noun', 'f · Pl. Familien', 'Meine Familie wohnt in Teheran.', 'خانواده‌ام در تهران زندگی می‌کنند.'),
  W('a1_003', 'A1', 1, 'essen', 'خوردن', '/ˈɛsn̩/', 'verb', 'isst · hat gegessen', 'Wir essen um zwölf Uhr.', 'ما ساعت دوازده غذا می‌خوریم.'),
  W('a1_004', 'A1', 1, 'der Bahnhof', 'ایستگاه قطار', '/ˈbaːnˌhoːf/', 'noun', 'm · Pl. Bahnhöfe', 'Der Bahnhof ist nicht weit.', 'ایستگاه قطار دور نیست.'),
  W('a1_005', 'A1', 1, 'heute', 'امروز', '/ˈhɔɪ̯tə/', 'adv', '', 'Heute ist Montag.', 'امروز دوشنبه است.'),
  W('a1_006', 'A1', 1, 'das Brot', 'نان', '/bʁoːt/', 'noun', 'n · Pl. Brote', 'Ich kaufe ein Brot.', 'یک نان می‌خرم.'),
  // ---- B1 sample
  W('b1_001', 'B1', 1, 'die Umwelt', 'محیط زیست', '/ˈʊmˌvɛlt/', 'noun', 'f · nur Sg.', 'Wir müssen die Umwelt schützen.', 'باید از محیط زیست محافظت کنیم.'),
  W('b1_002', 'B1', 1, 'der Vorteil', 'مزیت', '/ˈfoːɐ̯ˌtaɪ̯l/', 'noun', 'm · Pl. Vorteile', 'Das hat viele Vorteile.', 'این مزایای زیادی دارد.'),
  W('b1_003', 'B1', 1, 'sich beschweren', 'شکایت کردن', '/bəˈʃveːʁən/', 'verb', 'reflexiv · hat sich beschwert', 'Er beschwert sich über den Lärm.', 'او از سروصدا شکایت می‌کند.'),
  W('b1_004', 'B1', 1, 'die Voraussetzung', 'پیش‌نیاز / شرط', '/foˈʁaʊ̯sˌzɛtsʊŋ/', 'noun', 'f · Pl. Voraussetzungen', 'Deutschkenntnisse sind eine Voraussetzung.', 'دانستن آلمانی یک پیش‌نیاز است.'),
];

export const LESSONS = {
  A2: [
    { id: 1, title: 'زندگی روزمره', de: 'Alltag', icon: '🏠' },
    { id: 2, title: 'خرید و فروش', de: 'Einkaufen', icon: '🛒' },
    { id: 3, title: 'سفر و مسافرت', de: 'Reisen', icon: '🧳' },
    { id: 4, title: 'سلامت', de: 'Gesundheit', icon: '❤️' },
    { id: 5, title: 'کار و شغل', de: 'Arbeit', icon: '👷' },
    { id: 6, title: 'رسانه و سرگرمی', de: 'Medien', icon: '🖥️' },
  ],
  A1: [{ id: 1, title: 'پایه', de: 'Grundlagen', icon: '🌱' }],
  B1: [{ id: 1, title: 'جامعه', de: 'Gesellschaft', icon: '🌍' }],
};

// ---------------- Grammar (A2)
// q types: mcq {q, options, answer}, build {words, answer}, correct {wrong, answer}
// cat: error category used for repeated-error detection
export const GRAMMAR = [
  {
    id: 'g_perfekt', level: 'A2', title: 'Perfekt با haben و sein', prereq: [],
    explain: 'برای گذشته در گفتار از Perfekt استفاده می‌شود: فعل کمکی haben یا sein در جایگاه دوم + Partizip II در آخر جمله. افعال حرکتی و تغییر حالت (gehen, fahren, aufstehen) با sein می‌آیند.',
    examples: [['Ich habe Pizza gegessen.', 'من پیتزا خوردم.'], ['Wir sind nach Berlin gefahren.', 'ما به برلین رفتیم.']],
    questions: [
      { type: 'mcq', cat: 'aux', q: 'Ich ___ gestern spät aufgestanden.', options: ['habe', 'bin', 'hat', 'ist'], answer: 1 },
      { type: 'mcq', cat: 'aux', q: 'Sie ___ einen Brief geschrieben.', options: ['ist', 'sind', 'hat', 'haben'], answer: 2 },
      { type: 'mcq', cat: 'partizip', q: 'Wir haben viel ___.', options: ['gelernt', 'gelernen', 'lernt', 'gelerntet'], answer: 0 },
      { type: 'mcq', cat: 'aux', q: 'Der Zug ___ pünktlich angekommen.', options: ['hat', 'ist', 'wird', 'habe'], answer: 1 },
      { type: 'build', cat: 'position', words: ['habe', 'Ich', 'gekauft', 'ein Buch'], answer: 'Ich habe ein Buch gekauft' },
      { type: 'correct', cat: 'aux', wrong: 'Er hat nach Hause gegangen.', answer: 'Er ist nach Hause gegangen.' },
    ],
  },
  {
    id: 'g_dativ', level: 'A2', title: 'حالت Dativ', prereq: [],
    explain: 'بعد از حروف اضافهٔ mit, bei, nach, von, zu, aus, seit و افعالی مثل helfen, danken, gefallen از Dativ استفاده می‌کنیم: der→dem, die→der, das→dem، جمع→den (+n).',
    examples: [['Ich fahre mit dem Bus.', 'با اتوبوس می‌روم.'], ['Ich helfe meiner Mutter.', 'به مادرم کمک می‌کنم.']],
    questions: [
      { type: 'mcq', cat: 'dativ-article', q: 'Ich fahre mit ___ Zug.', options: ['der', 'den', 'dem', 'das'], answer: 2 },
      { type: 'mcq', cat: 'dativ-article', q: 'Er wohnt bei ___ Eltern.', options: ['seinen', 'seine', 'seiner', 'sein'], answer: 0 },
      { type: 'mcq', cat: 'dativ-verb', q: 'Kannst du ___ helfen?', options: ['mich', 'mir', 'ich', 'mein'], answer: 1 },
      { type: 'mcq', cat: 'dativ-article', q: 'Ich gehe zu ___ Ärztin.', options: ['die', 'der', 'dem', 'den'], answer: 1 },
      { type: 'correct', cat: 'dativ-article', wrong: 'Ich komme aus die Türkei.', answer: 'Ich komme aus der Türkei.' },
    ],
  },
  {
    id: 'g_modal', level: 'A2', title: 'افعال وجهی در Präteritum', prereq: [],
    explain: 'افعال وجهی در گذشته معمولاً با Präteritum می‌آیند: konnte, musste, wollte, durfte, sollte. اوملاوت حذف می‌شود و برای ich و er/sie/es شکل یکسان است.',
    examples: [['Ich musste gestern arbeiten.', 'دیروز مجبور بودم کار کنم.'], ['Wir konnten nicht kommen.', 'نتوانستیم بیاییم.']],
    questions: [
      { type: 'mcq', cat: 'modal-form', q: 'Gestern ___ ich lange arbeiten. (müssen)', options: ['muss', 'musste', 'müsste', 'mussten'], answer: 1 },
      { type: 'mcq', cat: 'modal-form', q: 'Als Kind ___ er gut schwimmen. (können)', options: ['konnte', 'kann', 'könnte', 'konntet'], answer: 0 },
      { type: 'mcq', cat: 'modal-form', q: 'Wir ___ ins Kino gehen. (wollen)', options: ['wollte', 'wollen', 'wollten', 'willst'], answer: 2 },
      { type: 'build', cat: 'position', words: ['nicht', 'Ich', 'kommen', 'konnte'], answer: 'Ich konnte nicht kommen' },
      { type: 'correct', cat: 'modal-form', wrong: 'Sie müsste gestern zum Arzt gehen.', answer: 'Sie musste gestern zum Arzt gehen.' },
    ],
  },
  {
    id: 'g_nebensatz', level: 'A2', title: 'جملات پیرو با weil و dass', prereq: [],
    explain: 'در جملهٔ پیرو بعد از weil، dass، wenn فعل صرف‌شده به آخر جمله می‌رود. قبل از این کلمات ویرگول می‌آید.',
    examples: [['Ich bleibe zu Hause, weil ich krank bin.', 'در خانه می‌مانم، چون بیمارم.'], ['Ich glaube, dass er recht hat.', 'فکر می‌کنم حق با اوست.']],
    questions: [
      { type: 'mcq', cat: 'verb-end', q: 'Ich lerne Deutsch, weil ich in Berlin ___.', options: ['arbeiten will', 'will arbeiten', 'arbeite will', 'will'], answer: 0 },
      { type: 'mcq', cat: 'conj', q: 'Ich weiß, ___ du morgen kommst.', options: ['weil', 'dass', 'denn', 'und'], answer: 1 },
      { type: 'build', cat: 'verb-end', words: ['weil', 'krank', 'ich', 'bin'], answer: 'weil ich krank bin' },
      { type: 'correct', cat: 'verb-end', wrong: 'Ich komme nicht, weil ich habe keine Zeit.', answer: 'Ich komme nicht, weil ich keine Zeit habe.' },
      { type: 'mcq', cat: 'conj', q: 'Er kommt nicht, ___ er ist müde.', options: ['weil', 'dass', 'denn', 'wenn'], answer: 2 },
    ],
  },
  {
    id: 'g_komparativ', level: 'A2', title: 'صفت تفضیلی و عالی', prereq: [],
    explain: 'تفضیلی: صفت + er (schneller als). عالی: am + صفت + sten (am schnellsten). موارد بی‌قاعده: gut–besser–am besten، viel–mehr–am meisten، gern–lieber–am liebsten.',
    examples: [['Der Zug ist schneller als der Bus.', 'قطار از اتوبوس سریع‌تر است.'], ['Ich trinke am liebsten Tee.', 'از همه بیشتر چای دوست دارم.']],
    questions: [
      { type: 'mcq', cat: 'irregular', q: 'Mein Deutsch ist jetzt ___ als früher. (gut)', options: ['guter', 'besser', 'am besten', 'gutter'], answer: 1 },
      { type: 'mcq', cat: 'als-wie', q: 'Berlin ist größer ___ München.', options: ['wie', 'als', 'dann', 'so'], answer: 1 },
      { type: 'mcq', cat: 'irregular', q: 'Ich trinke ___ Kaffee. (gern, Superlativ)', options: ['am gernsten', 'am liebsten', 'lieber', 'am meisten'], answer: 1 },
      { type: 'correct', cat: 'als-wie', wrong: 'Anna ist älter wie Tom.', answer: 'Anna ist älter als Tom.' },
    ],
  },
  {
    id: 'g_wechsel', level: 'A2', title: 'حروف اضافهٔ دوحالته', prereq: ['g_dativ'],
    explain: 'in, an, auf, über, unter, vor, hinter, neben, zwischen: برای «کجا؟ (Wo?)» با Dativ و برای «به کجا؟ (Wohin?)» با Akkusativ می‌آیند. stellen/legen/hängen → Akk ؛ stehen/liegen/hängen(بودن) → Dativ.',
    examples: [['Das Buch liegt auf dem Tisch.', 'کتاب روی میز است.'], ['Ich lege das Buch auf den Tisch.', 'کتاب را روی میز می‌گذارم.']],
    questions: [
      { type: 'mcq', cat: 'wo-wohin', q: 'Ich gehe in ___ Park.', options: ['dem', 'den', 'der', 'des'], answer: 1 },
      { type: 'mcq', cat: 'wo-wohin', q: 'Die Katze schläft auf ___ Sofa.', options: ['das', 'den', 'dem', 'der'], answer: 2 },
      { type: 'mcq', cat: 'verb-pair', q: 'Ich ___ die Flasche in den Kühlschrank.', options: ['stehe', 'stelle', 'liege', 'sitze'], answer: 1 },
      { type: 'correct', cat: 'wo-wohin', wrong: 'Das Bild hängt an die Wand.', answer: 'Das Bild hängt an der Wand.' },
    ],
  },
  {
    id: 'g_reflexiv', level: 'A2', title: 'افعال انعکاسی', prereq: ['g_dativ'],
    explain: 'افعالی مثل sich freuen, sich erkälten, sich anmelden ضمیر انعکاسی دارند: mich, dich, sich, uns, euch, sich. ضمیر با فاعل هماهنگ است.',
    examples: [['Ich freue mich auf das Wochenende.', 'منتظر آخر هفته‌ام.'], ['Wir treffen uns um acht.', 'ساعت هشت همدیگر را می‌بینیم.']],
    questions: [
      { type: 'mcq', cat: 'pronoun', q: 'Ich habe ___ erkältet.', options: ['mir', 'mich', 'sich', 'dich'], answer: 1 },
      { type: 'mcq', cat: 'pronoun', q: 'Wir treffen ___ vor dem Kino.', options: ['uns', 'euch', 'sich', 'wir'], answer: 0 },
      { type: 'mcq', cat: 'pronoun', q: 'Freust du ___ auf die Reise?', options: ['mich', 'sich', 'dich', 'dir'], answer: 2 },
      { type: 'correct', cat: 'pronoun', wrong: 'Er meldet mich für den Kurs an.', answer: 'Er meldet sich für den Kurs an.' },
    ],
  },
];

// ---------------- Listening (Hören) — audio is synthesised with the browser's German TTS
export const LISTENING = [
  {
    id: 'h_01', level: 'A2', title: 'اعلان ایستگاه قطار',
    transcript: 'Achtung an Gleis drei. Der Regionalexpress nach Köln hat heute etwa fünfzehn Minuten Verspätung. Fahrgäste nach Bonn steigen bitte in Köln um.',
    questions: [
      { q: 'قطار چقدر تأخیر دارد؟', options: ['5 Minuten', '15 Minuten', '50 Minuten', 'keine Verspätung'], answer: 1 },
      { q: 'مسافران بن کجا عوض می‌کنند؟', options: ['in Bonn', 'in Köln', 'an Gleis drei', 'in Berlin'], answer: 1 },
    ],
  },
  {
    id: 'h_02', level: 'A2', title: 'پیام تلفنی مطب دکتر',
    transcript: 'Guten Tag, Frau Weber. Hier ist die Praxis Doktor Lang. Ihr Termin am Dienstag muss leider ausfallen. Können Sie am Donnerstag um zehn Uhr kommen? Bitte rufen Sie uns zurück.',
    questions: [
      { q: 'وقت جدید کِی است؟', options: ['Dienstag, 10 Uhr', 'Donnerstag, 10 Uhr', 'Donnerstag, 12 Uhr', 'Montag, 10 Uhr'], answer: 1 },
      { q: 'خانم وبر باید چه کار کند؟', options: ['eine E-Mail schreiben', 'zurückrufen', 'nichts', 'zur Apotheke gehen'], answer: 1 },
    ],
  },
  {
    id: 'h_03', level: 'A2', title: 'رزرو هتل',
    transcript: 'Hallo, ich möchte ein Doppelzimmer für zwei Nächte buchen, vom Freitag bis Sonntag. Ist das Frühstück im Preis inklusive? Wir kommen mit dem Auto. Gibt es einen Parkplatz?',
    questions: [
      { q: 'چه چیزی شنیدید؟ مکالمه دربارهٔ چیست؟', options: ['eine Reise', 'ein Hotel', 'ein Koffer', 'ein Flughafen'], answer: 1 },
      { q: 'چند شب؟', options: ['eine Nacht', 'zwei Nächte', 'drei Nächte', 'eine Woche'], answer: 1 },
      { q: 'با چه وسیله‌ای می‌آیند؟', options: ['mit dem Zug', 'mit dem Bus', 'mit dem Auto', 'mit dem Flugzeug'], answer: 2 },
    ],
  },
  {
    id: 'h_04', level: 'A2', title: 'اعلان فروشگاه',
    transcript: 'Liebe Kundinnen und Kunden, heute im Angebot: alle Winterjacken zwanzig Prozent günstiger. Unser Geschäft schließt heute schon um achtzehn Uhr.',
    questions: [
      { q: 'چه چیزی تخفیف دارد؟', options: ['Schuhe', 'Winterjacken', 'Brot', 'Handys'], answer: 1 },
      { q: 'فروشگاه کِی بسته می‌شود؟', options: ['um 8 Uhr', 'um 16 Uhr', 'um 18 Uhr', 'um 20 Uhr'], answer: 2 },
    ],
  },
  {
    id: 'h_05', level: 'A2', title: 'پیام صوتی دوست',
    transcript: 'Hi Amir, hier ist Lena. Wir treffen uns am Samstag nicht im Café, sondern im Park, weil das Wetter so schön ist. Bring bitte etwas zu trinken mit. Bis dann!',
    questions: [
      { q: 'کجا همدیگر را می‌بینند؟', options: ['im Café', 'im Park', 'im Kino', 'bei Lena'], answer: 1 },
      { q: 'امیر چه بیاورد؟', options: ['etwas zu essen', 'etwas zu trinken', 'einen Ball', 'nichts'], answer: 1 },
    ],
  },
  {
    id: 'h_06', level: 'A2', title: 'وضعیت هوا',
    transcript: 'Und jetzt das Wetter für morgen: Im Norden regnet es den ganzen Tag. Im Süden scheint die Sonne bei vierundzwanzig Grad.',
    questions: [
      { q: 'هوای شمال فردا؟', options: ['sonnig', 'Regen', 'Schnee', 'windig'], answer: 1 },
      { q: 'دمای جنوب؟', options: ['14 Grad', '20 Grad', '24 Grad', '42 Grad'], answer: 2 },
    ],
  },
];

// ---------------- Reading (Lesen)
export const READING = [
  {
    id: 'l_01', level: 'A2', title: 'آگهی آپارتمان',
    text: 'Schöne 2-Zimmer-Wohnung in der Stadtmitte, 55 m², Balkon, 3. Stock ohne Aufzug. Miete: 650 € warm. Haustiere nicht erlaubt. Frei ab 1. März. Besichtigung nur am Wochenende. Tel. 0176 554433.',
    questions: [
      { q: 'Die Wohnung hat einen Aufzug.', options: ['richtig', 'falsch'], answer: 1 },
      { q: 'Wann kann man die Wohnung ansehen?', options: ['jeden Tag', 'nur am Wochenende', 'ab März', 'abends'], answer: 1 },
      { q: 'Darf man einen Hund mitbringen?', options: ['ja', 'nein'], answer: 1 },
    ],
  },
  {
    id: 'l_02', level: 'A2', title: 'ایمیل همکار',
    text: 'Liebe Sara, die Besprechung morgen beginnt nicht um neun, sondern erst um elf Uhr, weil der Chef krank ist. Bitte bring die Unterlagen mit. Danach essen wir zusammen in der Kantine. Viele Grüße, Jonas',
    questions: [
      { q: 'Wann beginnt die Besprechung?', options: ['um 9 Uhr', 'um 10 Uhr', 'um 11 Uhr', 'nach dem Essen'], answer: 2 },
      { q: 'Warum ändert sich die Zeit?', options: ['Der Chef ist krank.', 'Sara hat keine Zeit.', 'Die Kantine ist zu.', 'Jonas hat Urlaub.'], answer: 0 },
    ],
  },
  {
    id: 'l_03', level: 'A2', title: 'تابلوی کتابخانه',
    text: 'Stadtbibliothek – Öffnungszeiten: Mo–Fr 10–19 Uhr, Sa 10–14 Uhr, So geschlossen. Bücher kann man vier Wochen ausleihen. Für eine Verlängerung brauchen Sie Ihren Ausweis. Im Lesesaal ist Essen verboten.',
    questions: [
      { q: 'Am Sonntag ist die Bibliothek geöffnet.', options: ['richtig', 'falsch'], answer: 1 },
      { q: 'Wie lange kann man Bücher ausleihen?', options: ['eine Woche', 'zwei Wochen', 'vier Wochen', 'einen Monat und mehr'], answer: 2 },
    ],
  },
];

// ---------------- Writing (Schreiben) — points are checked by keyword groups (approximate!)
export const WRITING = [
  {
    id: 'w_01', level: 'A2', title: 'ایمیل به دوست: دعوت به تولد',
    task: 'Ihre Freundin Julia hat Geburtstag und lädt Sie ein. Sie können nicht kommen. Schreiben Sie eine E-Mail (ca. 40 Wörter): Danken Sie, sagen Sie, warum Sie nicht kommen können, und machen Sie einen Vorschlag für ein Treffen.',
    minWords: 30,
    points: [
      { label: 'تشکر کنید', keys: ['danke', 'dank'] },
      { label: 'دلیل نیامدن', keys: ['weil', 'leider', 'denn', 'kann nicht', 'krank', 'arbeiten'] },
      { label: 'پیشنهاد دیدار', keys: ['treffen', 'vielleicht', 'nächste', 'wollen wir', 'hast du zeit', 'am samstag', 'am sonntag'] },
    ],
    form: { greeting: ['liebe', 'lieber', 'hallo', 'hi'], closing: ['grüße', 'gruß', 'bis bald', 'tschüss'] },
  },
  {
    id: 'w_02', level: 'A2', title: 'لغو وقت دکتر',
    task: 'Sie haben morgen einen Termin beim Arzt, aber Sie können nicht kommen. Schreiben Sie an die Praxis (ca. 40 Wörter): Entschuldigen Sie sich, nennen Sie den Grund und bitten Sie um einen neuen Termin.',
    minWords: 30,
    points: [
      { label: 'عذرخواهی', keys: ['entschuldig', 'leider', 'tut mir leid'] },
      { label: 'دلیل', keys: ['weil', 'denn', 'arbeiten', 'kind', 'krank', 'zug'] },
      { label: 'درخواست وقت جدید', keys: ['neuen termin', 'anderen termin', 'termin', 'nächste woche', 'wann'] },
    ],
    form: { greeting: ['sehr geehrte', 'guten tag', 'hallo'], closing: ['grüßen', 'grüße', 'freundlichen'] },
  },
];

// ---------------- Speaking (Sprechen)
export const SPEAKING = [
  { id: 'sp_01', level: 'A2', title: 'معرفی خود', task: 'Stellen Sie sich vor: Name, Alter, Land, Wohnort, Sprachen, Beruf, Hobby.', keys: ['ich heiße', 'jahre', 'komme aus', 'wohne', 'spreche', 'arbeite', 'hobby'], model: 'Ich heiße Amir. Ich bin 30 Jahre alt und komme aus dem Iran. Ich wohne in Istanbul. Ich spreche Persisch, Englisch und ein bisschen Deutsch. Ich arbeite als Unternehmer. Mein Hobby ist Reisen.' },
  { id: 'sp_02', level: 'A2', title: 'برنامه‌ریزی مشترک', task: 'Sie wollen mit einem Freund am Wochenende etwas unternehmen. Machen Sie Vorschläge und reagieren Sie.', keys: ['wollen wir', 'hast du zeit', 'wie wäre es', 'treffen', 'um', 'uhr', 'samstag', 'sonntag'], model: 'Hast du am Samstag Zeit? Wollen wir ins Kino gehen? Wie wäre es um acht Uhr? Wir treffen uns vor dem Kino.' },
  { id: 'sp_03', level: 'A2', title: 'از تجربه‌ات بگو', task: 'Erzählen Sie über Ihre letzte Reise: Wohin? Mit wem? Was haben Sie gemacht?', keys: ['bin', 'gefahren', 'habe', 'gemacht', 'gesehen', 'war', 'mit'], model: 'Letzten Sommer bin ich nach Berlin gefahren. Ich war mit meiner Familie dort. Wir haben viele Sehenswürdigkeiten gesehen.' },
];
