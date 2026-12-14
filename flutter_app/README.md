# GMS TEACH 2 — Flutter foundation

This is the gradual Flutter migration track. The existing HTML app and Vercel deployment remain unchanged.

## Included
- Persian RTL Flutter app shell and home dashboard.
- A2 TELC vocabulary JSON bundled as an asset.
- Search by German word, lemma, or Persian meaning.
- Filter across 12 lessons and view word details.

## Agreed architecture
- No admin button, admin route, or admin content inside the learner app.
- A separate private web admin dashboard manages content.
- Its three independent top-level sections: هوش مصنوعی، شنیداری و نوشتن، درک مطلب (Lesen).
- Both clients will use the same backend/content source.
- Supabase is planned. Authentication, roles, progress sync, and daily 10-message AI quota are later implementation stages.

## Run
1. Install Flutter SDK and Android Studio.
2. Run `flutter pub get` from this directory.
3. Run `flutter run` on an emulator or connected device.

## Next stages
Port the remaining legacy modules, then add Supabase auth/progress, build the separate protected admin web app, connect AI services with server-side quota enforcement, and test Android/iOS builds.
