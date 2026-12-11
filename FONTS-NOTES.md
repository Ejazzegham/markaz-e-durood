# Fonts update + brand name

Durood page (resources/durood) now lists all 5 duroods from the app (src/data/duroods.ts) with Arabic in Bombay Black and Urdu in Jameel Noori.

Brand display name is now "Markaz e Duroods" (URLs, package id and Play Store id unchanged).


- Arabic text (Qur'an ayahs, durood banner, surah/para names, Hijri month names) -> **Bombay Black** (`.font-arabic`, `lang="ar"`)
- Urdu text and all translations -> **Jameel Noori Nastaleeq** (`.font-urdu`, `lang="ur"`)
- Any untagged Arabic-script text falls back to Jameel Noori via the Tailwind `sans`/`display` stacks.
- Fonts live in `public/fonts/` (WOFF2, subset to Arabic script + Latin). Declared in `src/app/globals.css`.
- Removed the Google Amiri / Noto Nastaliq imports.
- For new Arabic text add `className="font-arabic" lang="ar"`; for Urdu add `className="font-urdu" lang="ur"`.
