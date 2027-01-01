// The page is written in Persian. This file shows it in English or Turkish: each line is Persian | English | Turkish.
// {} stands for a number, {*} for any text. Lines are matched after spaces are trimmed. A line that is missing stays Persian.
// Loaded in the head, so text is changed before it is painted. Course texts come translated from Supabase (see pick).
const i18n=(()=>{
"use strict";
const LINES=String.raw`
GMS TEACH | یادگیری آلمانی|GMS TEACH | Learn German|GMS TEACH | Almanca öğren
بخش‌های اصلی|Main sections|Ana bölümler
خانه|Home|Ana sayfa
دوره‌ها|Courses|Kurslar
پیشرفت|Progress|İlerleme
پروفایل|Profile|Profil
برگشت|Back|Geri
سلام، {*}|Hello, {*}|Merhaba, {*}
کاربر مهمان|guest|misafir
امروز آماده یادگیری هستی؟|Ready to learn today?|Bugün öğrenmeye hazır mısın?
ورود|Sign in|Giriş
اعلان‌ها|Notifications|Bildirimler
فعلاً اعلانی نداری.|No notifications yet.|Henüz bildirim yok.
جستجوی درس، تمرین یا موضوع...|Search lessons, exercises or topics...|Ders, alıştırma veya konu ara...
جستجو|Search|Ara
ماراتون لغات|Word marathon|Kelime maratonu
واژه‌های زیاد، زمان کم|Many words, little time|Çok kelime, az zaman
برنامه شخصی شما|Your personal plan|Kişisel planın
هر روز یک قدم|One step every day|Her gün bir adım
مهارت‌های اصلی|Main skills|Temel beceriler
تمرین‌های بیشتر|More practice|Daha fazla alıştırma
معلم ما شو|Become our teacher|Öğretmenimiz ol
ثبت‌نام و پنل معلم‌ها|Sign-up and teacher panel|Kayıt ve öğretmen paneli
زبان رابط کاربری|Interface language|Arayüz dili
زبان آموزشی|Learning language|Öğrenilen dil
اطلاعات من|My data|Verilerim
خروجی گرفتن از اطلاعات|Export my data|Verilerimi indir
پاک‌کردن پیشرفت|Clear progress|İlerlemeyi sil
واژگان منبع اصلی، مرتب‌شده بر اساس ۱۲ درس|Words from the main source, sorted into 12 lessons|Ana kaynaktaki kelimeler, 12 derse göre sıralı
{} واژه|{} words|{} kelime
{} از {} واژه|{} of {} words|{} / {} kelime
جست‌وجو در مجموعه TELC...|Search the TELC pack...|TELC paketinde ara...
همه درس‌ها|All lessons|Tüm dersler
درس {}|Lesson {}|Ders {}
جست‌وجو، شنیدن تلفظ و علامت‌گذاری لغات|Search words, hear them and mark the ones you know|Kelimeleri ara, dinle ve bildiklerini işaretle
جست‌وجوی آلمانی یا معنی فارسی...|Search in German or by meaning...|Almanca veya anlamına göre ara...
تلفظ|Listen|Dinle
نمایش معنی|Show meaning|Anlamı göster
پنهان‌کردن معنی|Hide meaning|Anlamı gizle
قبلی|Previous|Önceki
بلدم|I know it|Biliyorum
بعدی|Next|Sonraki
سؤال {}|Question {}|Soru {}
سؤال {} از {}|Question {} of {}|Soru {} / {}
معنی کلمه چیست؟|What does the word mean?|Kelimenin anlamı ne?
معنی آن چیست؟|What does it mean?|Anlamı ne?
پخش صدا|Play sound|Sesi çal
امتیاز:|Score:|Puan:
سؤال بعدی|Next question|Sonraki soru
نکته‌های کوتاه همراه مثال|Short tips with examples|Örnekli kısa ipuçları
Perfekt – گذشته محاوره‌ای|Perfekt – the spoken past|Perfekt – konuşma dilinde geçmiş
برای بسیاری از فعل‌ها از haben یا sein و قسمت سوم فعل استفاده می‌کنیم.|Most verbs use haben or sein with the past participle.|Çoğu fiilde haben veya sein ile fiilin üçüncü hâli kullanılır.
من آلمانی یاد گرفته‌ام.|I have learned German.|Almanca öğrendim.
جمله وابسته با weil|Subordinate clauses with weil|weil ile yan cümle
بعد از weil فعل صرف‌شده به انتهای جمله می‌رود.|After weil, the conjugated verb goes to the end of the clause.|weil'den sonra çekimli fiil cümlenin sonuna gider.
آلمانی می‌خوانم چون می‌خواهم در اتریش کار کنم.|I am learning German because I want to work in Austria.|Almanca öğreniyorum çünkü Avusturya'da çalışmak istiyorum.
مقایسه با genauso ... wie|Comparing with genauso ... wie|genauso ... wie ile karşılaştırma
او به اندازه من قدبلند است.|He is as tall as I am.|O benim kadar uzun.
لغات علامت‌گذاری‌شده یا یادنگرفته را دوباره تمرین کن.|Practise the words you have not learned yet.|Henüz öğrenmediğin kelimeleri tekrar et.
شروع مرور با فلش‌کارت|Review with flashcards|Kartlarla tekrar et
فایل CSV یا TXT با هر خط به شکل «واژه آلمانی; معنی فارسی; ایموجی» انتخاب کن. برای PDF هم می‌توانی متن استخراج‌شده را در کادر وارد کنی.|Choose a CSV or TXT file with one word per line: German word; meaning; emoji. For a PDF, paste its text into the box.|Her satırda "Almanca kelime; anlam; emoji" olan bir CSV veya TXT dosyası seç. PDF için metni kutuya yapıştır.
der Apfel;سیب;🍎|der Apfel;apple;🍎|der Apfel;elma;🍎
افزودن لغات|Add words|Kelimeleri ekle
{} واژه جدید اضافه شد.|{} new words added.|{} yeni kelime eklendi.
ابتدا فایل یا متن لغات را انتخاب کن.|Choose a file or paste words first.|Önce bir dosya seç veya kelimeleri yapıştır.
برای نسخه فعلی، متن PDF را با کپی‌کردن در کادر وارد کن؛ خواندن مستقیم PDF در این نسخه هنوز فعال نشده است.|PDF files cannot be read directly yet. Copy the text and paste it into the box.|PDF dosyaları henüz doğrudan okunamıyor. Metni kopyalayıp kutuya yapıştır.
واژه‌ها|Words|Kelimeler
کل لغات|All words|Tüm kelimeler
یادگرفته‌شده|Learned|Öğrenilen
پاسخ درست|Right answers|Doğru cevap
مرورها|Reviews|Tekrarlar
پیشرفت واژه‌ها|Word progress|Kelime ilerlemesi
{}٪|{}%|%{}
تمرین آلمانی، تصحیح جمله و توضیح فارسی|German practice, corrections and explanations in English|Almanca pratik, düzeltme ve Türkçe açıklama
انتخاب سطح|Choose a level|Seviye seç
مکالمه صوتی زنده|Live voice talk|Canlı sesli konuşma
بدون تایپ و بدون ارسال جداگانه؛ صحبت کن و پاسخ معلم را بشنو.|No typing: speak, and hear the teacher answer.|Yazmak yok: konuş ve öğretmenin cevabını dinle.
شروع مکالمه زنده|Start live talk|Canlı konuşmayı başlat
پایان مکالمه|End talk|Konuşmayı bitir
برای شروع، اجازه استفاده از میکروفون را بده.|Allow the microphone to start.|Başlamak için mikrofona izin ver.
سلام! من معلم آلمانی تو هستم. می‌خواهی امروز چه چیزی تمرین کنیم؟|Hello! I am your German teacher. What would you like to practise today?|Merhaba! Ben Almanca öğretmeninim. Bugün ne çalışmak istersin?
پیامت را بنویس یا با میکروفون صحبت کن|Write a message or use the microphone|Mesajını yaz veya mikrofonla konuş
مثلاً: تفاوت weil و dass را توضیح بده...|For example: explain the difference between weil and dass...|Örneğin: weil ve dass arasındaki farkı açıkla...
زبان تشخیص صدا|Speech language|Konuşma dili
شروع ضبط|Start recording|Kaydı başlat
توقف ضبط|Stop recording|Kaydı durdur
ارسال پیام|Send|Gönder
برای صحبت، زبان را انتخاب و میکروفون را بزن.|To speak, choose a language and tap the microphone.|Konuşmak için dili seç ve mikrofona dokun.
معلم هوشمند|Smart teacher|Akıllı öğretmen
مکالمهٔ زنده و گفت‌وگو|Live talk and chat|Canlı konuşma ve sohbet
فلش‌کارت|Flashcards|Kelime kartları
ببین و به خاطر بسپار|See it and remember it|Gör ve aklında tut
آزمون|Quiz|Test
خودت را بسنج|Test yourself|Kendini dene
مرور هوشمند|Smart review|Akıllı tekrar
واژه‌هایی که مانده|Words still to learn|Kalan kelimeler
واژگان|Vocabulary|Kelimeler
جستجو و تلفظ|Search and listen|Ara ve dinle
بستهٔ TELC|TELC pack|TELC paketi
واژه‌های ۱۲ درس|Words of 12 lessons|12 dersin kelimeleri
گرامر|Grammar|Dil bilgisi
نکته‌های کوتاه|Short tips|Kısa ipuçları
ورود لغات|Add words|Kelime ekle
واژه‌های خودت|Your own words|Kendi kelimelerin
دوره‌های آموزشی|Courses|Kurslar
برای صحبت با معلم، اول وارد حسابت شو.|Sign in first to talk to the teacher.|Öğretmenle konuşmak için önce giriş yap.
سهم امروزت از معلم هوشمند تمام شد. فردا دوباره بیا.|You have used today's share of the smart teacher. Come back tomorrow.|Akıllı öğretmen için bugünkü hakkın bitti. Yarın tekrar gel.
معلم هوشمند امروز دیگر جا ندارد. فردا دوباره بیا.|The smart teacher is full for today. Come back tomorrow.|Akıllı öğretmen bugün dolu. Yarın tekrar gel.
معلم هوشمند فعلاً در دسترس نیست.|The smart teacher is not available right now.|Akıllı öğretmen şu anda kullanılamıyor.
پیامت خیلی بلند است. کوتاه‌ترش کن.|Your message is too long. Make it shorter.|Mesajın çok uzun. Kısalt.
معلم جواب نداد. چند لحظه بعد دوباره امتحان کن.|The teacher did not answer. Try again in a moment.|Öğretmen cevap vermedi. Biraz sonra tekrar dene.
تمرین با معلم هوشمند|Practise with the smart teacher|Akıllı öğretmenle çalış
تمرین Sprechen|Sprechen exercise|Sprechen alıştırması
زمان این مکالمه تمام شد.|The time for this talk is over.|Bu konuşmanın süresi bitti.
امروز {} پیام دیگر داری.|You have {} messages left today.|Bugün {} mesaj hakkın kaldı.
اتصال برقرار نشد. دوباره امتحان کن.|Could not connect. Try again.|Bağlanılamadı. Tekrar dene.
مکالمه پایان یافت.|The talk has ended.|Konuşma bitti.
در حال اتصال به معلم صوتی...|Connecting to the teacher...|Öğretmene bağlanıyor...
برای شنیدن صدای معلم، پخش صدا را در مرورگر فعال کن.|Allow sound in the browser to hear the teacher.|Öğretmeni duymak için tarayıcıda sese izin ver.
خطای مکالمه: {*}|Talk error: {*}|Konuşma hatası: {*}
خطای ناشناخته|unknown error|bilinmeyen hata
متصل شدی؛ آزادانه صحبت کن. معلم پاسخ را با صدا می‌دهد.|Connected. Speak freely, the teacher answers aloud.|Bağlandın. Rahatça konuş, öğretmen sesli cevap verir.
اتصال قطع شد. می‌توانی دوباره شروع کنی.|The connection was lost. You can start again.|Bağlantı koptu. Yeniden başlayabilirsin.
میکروفون پشتیبانی نمی‌شود|Microphone not supported|Mikrofon desteklenmiyor
تشخیص گفتار در این مرورگر پشتیبانی نمی‌شود؛ از Chrome استفاده کن.|This browser cannot turn speech into text. Use Chrome.|Bu tarayıcı konuşmayı yazıya çeviremiyor. Chrome kullan.
دارم گوش می‌دهم... صحبت کن.|Listening... speak now.|Dinliyorum... konuş.
شنیده‌شده: {*}|Heard: {*}|Duyulan: {*}
متن گفتار به کادر اضافه شد؛ برای ارسال دکمه ارسال را بزن.|Your words are in the box. Tap Send.|Söylediklerin kutuya eklendi. Gönder'e dokun.
اجازه میکروفون داده نشد؛ دسترسی Microphone را در مرورگر فعال کن.|The microphone is blocked. Allow it in the browser.|Mikrofon engelli. Tarayıcıda izin ver.
خطای میکروفون: {*}|Microphone error: {*}|Mikrofon hatası: {*}
میکروفون در حال استفاده است؛ چند لحظه بعد دوباره تلاش کن.|The microphone is busy. Try again in a moment.|Mikrofon kullanımda. Biraz sonra tekrar dene.
تو|You|Sen
معلم GMS|GMS teacher|GMS öğretmeni
معلم در حال پاسخ‌دادن است...|The teacher is answering...|Öğretmen cevaplıyor...
ارسال ناموفق بود؛ دوباره تلاش کن|Sending failed. Try again|Gönderilemedi. Tekrar dene
یادگیری|Learned|Öğrendim
واژه‌ای پیدا نشد.|No words found.|Kelime bulunamadı.
بارگذاری مجموعه TELC انجام نشد؛ اتصال اینترنت را بررسی کن.|The TELC pack did not load. Check your internet.|TELC paketi yüklenemedi. İnternetini kontrol et.
قابلیت تلفظ در این مرورگر پشتیبانی نمی‌شود.|This browser cannot speak words.|Bu tarayıcı kelimeleri seslendiremiyor.
از {} واژه، {} تا را خوانده‌ای · {} تا مانده|{} words, {} answered · {} left|{} kelime, {} cevaplandı · {} kaldı
واژه‌هایی که بلد نبودی: {}|Words you missed: {}|Bilemediğin kelimeler: {}
آفرین! پاسخ درست است.|Well done! That is right.|Aferin! Doğru cevap.
آفرین! درست است.|Well done! That is right.|Aferin! Doğru.
پاسخ درست: {*}|Right answer: {*}|Doğru cevap: {*}
آزمون تمام شد! امتیاز: {} از {}|Quiz finished! Score: {} of {}|Test bitti! Puan: {} / {}
برای تکرار آزمون دکمه زیر را بزن.|Tap the button to try again.|Tekrar denemek için düğmeye dokun.
آزمون جدید|New quiz|Yeni test
این دور تمام شد: {} از {}|Round finished: {} of {}|Tur bitti: {} / {}
این واژه‌ها را مرور کن؛ در دورهای بعد دوباره پرسیده می‌شوند.|Review these words. They come back in the next rounds.|Bu kelimeleri tekrar et. Sonraki turlarda yine sorulacak.
هر روز ده واژهٔ آلمانی|Ten German words a day|Her gün on Almanca kelime
بقیه‌اش می‌ماند برای فردا|The rest can wait until tomorrow|Gerisi yarına kalsın
{} از {} واژه را تمرین کرده‌ای|You have practised {} of {} words|{} / {} kelime çalıştın
شروع ده واژه|Start ten words|On kelimeye başla
برگرداندن کارت|Turn the card|Kartı çevir
همه را درست جواب دادی.|You got every one right.|Hepsini doğru bildin.
ده واژهٔ بعدی|Next ten words|Sonraki on kelime
همه لغات فعلی را یاد گرفته‌ای!|You have learned every word!|Bütün kelimeleri öğrendin!
مجموع واژگان:|All words:|Tüm kelimeler:
لغات یادگرفته‌شده:|Learned words:|Öğrenilen kelimeler:
درصد پیشرفت:|Progress:|İlerleme:
امتیاز کل آزمون‌ها:|Total quiz score:|Toplam test puanı:
مانده در آزمون:|Not asked yet:|Henüz sorulmayan:
باید دوباره بخوانی:|To study again:|Tekrar çalışılacak:
درست جواب داده‌ای:|Answered right:|Doğru cevaplanan:
فقط پیشرفت و لغات واردشده پاک شود و برنامه به حالت اولیه برگردد؟ اگر وارد حسابت شده‌ای، پیشرفت حسابت هم پاک می‌شود.|Clear your progress and added words? If you are signed in, the progress in your account is cleared too.|İlerlemen ve eklediğin kelimeler silinsin mi? Giriş yaptıysan hesabındaki ilerleme de silinir.
مبتدی|Beginner|Başlangıç
مقدماتی|Elementary|Temel
متوسط|Intermediate|Orta
فوق متوسط|Upper intermediate|Orta üstü
پیشرفته|Advanced|İleri
تسلط کامل|Mastery|Ustalık
خواندن|Reading|Okuma
متن و درک مطلب|Texts and understanding|Metin ve anlama
شنیدن|Listening|Dinleme
فایل صوتی و تمرین|Audio and exercises|Ses ve alıştırma
نوشتن|Writing|Yazma
تمرین نوشتاری|Writing exercises|Yazma alıştırması
صحبت کردن|Speaking|Konuşma
مکالمه و تمرین گفتاری|Conversation practice|Konuşma pratiği
درس‌ها بارگیری نشدند. اینترنت را بررسی کن و صفحه را تازه کن.|The lessons did not load. Check your internet and refresh the page.|Dersler yüklenemedi. İnternetini kontrol edip sayfayı yenile.
درس‌ها بارگیری نشدند. اینترنت را بررسی کن.|The lessons did not load. Check your internet.|Dersler yüklenemedi. İnternetini kontrol et.
ادامه یادگیری|Continue learning|Öğrenmeye devam et
به‌زودی|Soon|Yakında
در حال بارگیری درس‌ها…|Loading lessons…|Dersler yükleniyor…
همه|All|Tümü
برای این زبان هنوز دوره‌ای نیست.|No courses for this language yet.|Bu dil için henüz kurs yok.
سطح خود را انتخاب کنید|Choose your level|Seviyeni seç
{} درس|{} lessons|{} ders
درس‌های دوره|Lessons of the course|Kursun dersleri
مرور درس|Review the lesson|Dersi tekrar et
شروع درس|Start the lesson|Derse başla
ویدیوی درس|Lesson video|Ders videosu
Lektion {} · {} دقیقه|Lektion {} · {} minutes|Lektion {} · {} dakika
شروع تمرین · {} سؤال|Start · {} questions|Başla · {} soru
درس تمام شد|Lesson finished|Ders bitti
{} تمرین آماده است.|{} exercises are ready.|{} alıştırma hazır.
تمرین‌های این بخش به‌زودی اضافه می‌شوند.|Exercises for this part are coming soon.|Bu bölümün alıştırmaları yakında eklenecek.
شروع تمرین|Start practice|Alıştırmaya başla
دیدن نتیجه|See the result|Sonucu gör
تمرین تمام شد|Practice finished|Alıştırma bitti
{} از {} پاسخ درست|{} of {} right|{} / {} doğru
درس بعدی|Next lesson|Sonraki ders
پیشرفت کلی|Overall progress|Genel ilerleme
{} از {} درس|{} of {} lessons|{} / {} ders
درس کامل‌شده|Lessons finished|Biten ders
پاسخ درست آزمون|Right quiz answers|Doğru test cevabı
میانگین نمره|Average score|Ortalama puan
پیشرفت در هر سطح|Progress by level|Seviyelere göre ilerleme
آلمانی|German|Almanca
چیزی پیدا نشد.|Nothing found.|Bir şey bulunamadı.
حفظ سریع|Fast|Hızlı ezber
معنی همان لحظه دیده می‌شود و هر واژه یک بار می‌آید.|The meaning shows at once and each word comes once.|Anlam hemen görünür, her kelime bir kez gelir.
یادگیری عمیق|Deep learning|Derin öğrenme
اول خودت حدس بزن؛ واژه‌ای که خوب بلد نباشی دوباره می‌آید.|Guess first; words you do not know well come back.|Önce tahmin et; iyi bilmediğin kelimeler tekrar gelir.
واژه‌هایی که وقت مرورشان رسیده، اول می‌آیند.|Words due for review come first.|Tekrar zamanı gelen kelimeler önce gelir.
یادگیری فشردهٔ تعداد زیادی لغت در کمترین زمان|Learn many words in the shortest time|En kısa sürede çok sayıda kelime öğren
تعداد واژه‌ها|Number of words|Kelime sayısı
ده تا کمتر|Ten fewer|On eksik
ده تا بیشتر|Ten more|On fazla
همه ({})|All ({})|Tümü ({})
زمان هدف|Target time|Hedef süre
{} دقیقه|{} minutes|{} dakika
روش آموزش|Method|Yöntem
شروع ماراتون|Start marathon|Maratonu başlat
خروج|Leave|Çık
ده ثانیه کمتر|Ten seconds less|On saniye eksik
ده ثانیه بیشتر|Ten seconds more|On saniye fazla
ادامه|Continue|Devam
توقف|Pause|Duraklat
کل واژه‌ها|All words|Tüm kelimeler
واژه در دقیقه|Words a minute|Dakikada kelime
باقی‌مانده|Left|Kalan
ماراتون متوقف است.|The marathon is paused.|Maraton duraklatıldı.
بلدم|I know it|Biliyorum
نسبتاً بلدم|Partly|Kısmen
بلد نیستم|I don't know|Bilmiyorum
آفرین! همهٔ واژه‌ها تمام شد|Well done! All words are done|Aferin! Bütün kelimeler bitti
زمان تمام شد|Time is up|Süre doldu
بلد بودی|You knew|Bildiğin
تمام‌شده|Done|Biten
این بخش وقتی تیک می‌خورد که همهٔ واژه‌ها را جواب بدهی.|This part is ticked when you answer every word.|Bütün kelimeleri cevaplayınca bu bölüm işaretlenir.
پنج دقیقهٔ دیگر|Five more minutes|Beş dakika daha
برگشت به برنامه|Back to the plan|Plana dön
ماراتون تازه|New marathon|Yeni maraton
از این ماراتون خارج می‌شوی؟ واژه‌هایی که جواب داده‌ای ذخیره شده‌اند.|Leave this marathon? The words you answered are saved.|Maratondan çıkılsın mı? Cevapladığın kelimeler kayıtlı.
شنیداری|Listening|Dinleme
تمرین|Practice|Alıştırma
مرور|Review|Tekrar
مرور {} واژه|Review {} words|{} kelime tekrarı
آزمون پایانی|Final test|Son test
واژه‌ها هنوز بارگیری نشده‌اند. اینترنت را بررسی کن و صفحه را تازه کن.|The words have not loaded. Check your internet and refresh the page.|Kelimeler yüklenmedi. İnternetini kontrol edip sayfayı yenile.
هر روز چند واژهٔ تازه، با تمرین، شنیداری و مرور. روزها به تقویم وابسته نیستند؛ با سرعت خودت جلو برو.|New words every day with practice, listening and review. The days do not follow the calendar; go at your own pace.|Her gün yeni kelimeler, alıştırma, dinleme ve tekrar. Günler takvime bağlı değil; kendi hızında ilerle.
چند واژه در روز؟|How many words a day?|Günde kaç kelime?
روز {}|Day {}|{}. gün
روز {}، {*}، انجام شده|Day {}, {*}, done|{}. gün, {*}, bitti
روز {}، {*}|Day {}, {*}|{}. gün, {*}
روز {} · {*} · {} از {}|Day {} · {*} · {} of {}|{}. gün · {*} · {} / {}
روز {} · {*}|Day {} · {*}|{}. gün · {*}
شروع روز {}|Start day {}|{}. günü başlat
ادامهٔ روز {}|Continue day {}|{}. güne devam et
آفرین! برنامهٔ ۷ روزه تمام شد.|Well done! The 7-day plan is finished.|Aferin! 7 günlük plan bitti.
شروع دوبارهٔ برنامه|Restart the plan|Planı yeniden başlat
یک ماراتون نیمه‌کاره داری. رها شود؟|You have an unfinished marathon. Drop it?|Yarım kalmış bir maratonun var. Bırakılsın mı?
برنامه|Plan|Plan
صدای آلمانی روی این دستگاه نیست، پس واژه را می‌بینی.|This device has no German voice, so you see the word.|Bu cihazda Almanca ses yok, bu yüzden kelimeyi görüyorsun.
چه شنیدی؟ معنی آن را انتخاب کن.|What did you hear? Choose its meaning.|Ne duydun? Anlamını seç.
پخش دوباره|Play again|Tekrar çal
با عوض کردن تعداد، تیک روزهای برنامه پاک می‌شود. واژه‌های یادگرفته‌شده می‌مانند.|Changing the number clears the ticks of the plan. Learned words stay.|Sayıyı değiştirince planın işaretleri silinir. Öğrenilen kelimeler kalır.
تیک روزهای برنامه پاک می‌شود. واژه‌های یادگرفته‌شده می‌مانند.|The ticks of the plan are cleared. Learned words stay.|Planın işaretleri silinir. Öğrenilen kelimeler kalır.
در حال ذخیره…|Saving…|Kaydediliyor…
پیشرفتت در حسابت ذخیره است.|Your progress is saved in your account.|İlerlemen hesabında kayıtlı.
ذخیره در حساب انجام نشد. پیشرفتت روی این دستگاه مانده و دوباره امتحان می‌کنم.|Saving to your account failed. Your progress is safe on this device and will be tried again.|Hesabına kaydedilemedi. İlerlemen bu cihazda duruyor, tekrar denenecek.
ورود با Google باز نشد. اینترنتت را بررسی کن و دوباره بزن.|Google sign-in did not open. Check your internet and try again.|Google girişi açılmadı. İnternetini kontrol edip tekrar dene.
آخرین تغییرها هنوز در حسابت ذخیره نشده‌اند و با خروج از بین می‌روند. خارج می‌شوی؟|Your latest changes are not saved in your account and will be lost if you sign out. Sign out?|Son değişiklikler hesabına kaydedilmedi ve çıkarsan kaybolur. Çıkılsın mı?
حسابت برای همیشه پاک شود؟ پیشرفت ذخیره‌شده، امتیازها، خریدها و اگر معلم هستی درخواست معلمی‌ات هم پاک می‌شوند. این کار برگشت ندارد.|Delete your account for good? Your saved progress, points, purchases and any teacher application are deleted too. This cannot be undone.|Hesabın kalıcı olarak silinsin mi? Kayıtlı ilerlemen, puanların, satın aldıkların ve varsa öğretmen başvurun da silinir. Bu geri alınamaz.
حساب مدیر از اینجا پاک نمی‌شود.|A manager account cannot be deleted here.|Yönetici hesabı buradan silinemez.
پاک کردن حساب انجام نشد. دوباره امتحان کن.|The account was not deleted. Try again.|Hesap silinemedi. Tekrar dene.
حسابت پاک شد. پیشرفتت فقط روی همین دستگاه مانده است.|Your account is deleted. Your progress is only on this device now.|Hesabın silindi. İlerlemen artık yalnızca bu cihazda.
پیشرفت حسابت پاک نشد. اینترنتت را بررسی کن و دوباره امتحان کن.|The progress in your account was not cleared. Check your internet and try again.|Hesabındaki ilerleme silinemedi. İnternetini kontrol edip tekrar dene.
پیشرفتت در حسابت ذخیره می‌شود.|Your progress is saved in your account.|İlerlemen hesabına kaydedilir.
پیشرفتت روی همین دستگاه ذخیره می‌شود. با ورود، در حسابت می‌ماند.|Your progress is saved on this device. Sign in to keep it in your account.|İlerlemen bu cihaza kaydedilir. Giriş yaparsan hesabında kalır.
امتیاز حساب:|Account points:|Hesap puanı:
واژه‌های یادگرفته، درس‌ها، نتیجهٔ آزمون‌ها و واژه‌هایی که خودت وارد کرده‌ای، روی هر گوشی یا کامپیوتری که وارد شوی همراهت هستند.|Your learned words, lessons, quiz results and own words follow you to every phone or computer where you sign in.|Öğrendiğin kelimeler, dersler, test sonuçları ve kendi kelimelerin giriş yaptığın her telefon ve bilgisayarda seninle.
خروج از حساب|Sign out|Çıkış yap
پاک کردن حساب|Delete account|Hesabı sil
خوش آمدید|Welcome|Hoş geldin
با ورود، پیشرفتت در حسابت می‌ماند و روی هر گوشی یا کامپیوتری ادامه می‌دهی. بدون ورود هم می‌توانی از سایت استفاده کنی.|Sign in to keep your progress and go on from any phone or computer. You can also use the site without signing in.|İlerlemeni saklamak ve her telefon veya bilgisayardan devam etmek için giriş yap. Siteyi giriş yapmadan da kullanabilirsin.
Google داخل این برنامه باز نمی‌شود. این صفحه را در Chrome یا Safari باز کن.|Google does not open inside this app. Open this page in Chrome or Safari.|Google bu uygulamanın içinde açılmaz. Bu sayfayı Chrome veya Safari'de aç.
ورود با Google|Sign in with Google|Google ile giriş yap
از Google فقط نام، ایمیل و عکس نمایه‌ات را می‌گیریم. رمزت را نمی‌بینیم. هر وقت بخواهی می‌توانی حسابت را پاک کنی. اگر اولین بار است، حسابت خودش ساخته می‌شود.|We only get your name, email and profile picture from Google and never see your password. You can delete your account at any time. If this is your first time, your account is made for you.|Google'dan yalnızca adını, e-postanı ve profil resmini alırız; şifreni görmeyiz. Hesabını istediğin zaman silebilirsin. İlk girişinse hesabın kendiliğinden oluşur.
ورود با Google لغو شد.|Google sign-in was cancelled.|Google girişi iptal edildi.
ورود با Google انجام نشد. دوباره امتحان کن.|Google sign-in failed. Try again.|Google girişi başarısız oldu. Tekrar dene.
اتصال برقرار نشد. اینترنتت را بررسی کن و دوباره امتحان کن.|Could not connect. Check your internet and try again.|Bağlanılamadı. İnternetini kontrol edip tekrar dene.
`;
const STORE="gms-teach-lang",ALL=["fa","en","tr"],PERSIAN=/[\u0600-\u06ff]/;
let lang="fa";try{lang=ALL.find(x=>x===localStorage.getItem(STORE))||"fa"}catch(e){}
document.documentElement.lang=lang;document.documentElement.dir=lang==="fa"?"rtl":"ltr";
const exact=new Map(),patterns=[],digits=s=>s.replace(/[۰-۹]/g,d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d));
if(lang!=="fa")for(const line of LINES.trim().split("\n")){
 let p=line.split("|");if(p.length>3){const n=p.length/3;p=[0,1,2].map(i=>p.slice(i*n,i*n+n).join("|"))}
 const to=p[ALL.indexOf(lang)];if(!/\{\*?\}/.test(p[0])){exact.set(digits(p[0]),to);continue}
 patterns.push([new RegExp("^"+digits(p[0]).split(/(\{\*?\})/).map(x=>x==="{}"?"(\\d+)":x==="{*}"?"([\\s\\S]*?)":x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("")+"$"),to])}
function tr(text){
 if(lang==="fa"||!PERSIAN.test(text))return text;
 const [,a,core,b]=text.match(/^(\s*)([\s\S]*?)(\s*)$/),key=digits(core).replace(/\s+/g," ");
 let out=exact.get(key);
 if(out==null)for(const[re,to]of patterns){const m=key.match(re);if(m){let i=1;out=to.replace(/\{\*?\}/g,()=>tr(m[i++]));break}}
 return out==null?text:a+out+b}
const ATTRS=["placeholder","aria-label","title","alt"];
function visit(n){
 if(n.nodeType===3){const t=tr(n.data);if(t!==n.data)n.data=t;return}
 if(n.nodeType!==1||n.tagName==="SCRIPT"||n.tagName==="STYLE")return;
 for(const a of ATTRS)if(n.hasAttribute(a)){const v=n.getAttribute(a),t=tr(v);if(t!==v)n.setAttribute(a,t)}
 n.childNodes.forEach(visit)}
if(lang!=="fa")new MutationObserver(list=>{for(const m of list)if(m.type==="childList")m.addedNodes.forEach(visit);else visit(m.target)}).observe(document,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTRS});
return{lang,tr,
 // Text from Supabase: {fa, en, tr} or a plain string. Falls back to a language that has it.
 pick:x=>typeof x==="string"?x:x?x[lang]||x.fa||x.en||x.tr||"":"",
 chosen:()=>{try{return!!localStorage.getItem(STORE)}catch(e){return true}},
 set(next){if(!ALL.includes(next))return;localStorage.setItem(STORE,next);if(next!==lang)location.reload()}}})();
