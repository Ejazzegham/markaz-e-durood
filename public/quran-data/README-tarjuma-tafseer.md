# Adding Urdu Tafseer Jalalain

No free public API provides Urdu Tafseer Jalalain, so the Quran reader loads it
from files you place here (one file per surah, 1.json … 114.json):

- public/quran-data/jalalain-ur/<surah>.json

Each file can be either an array (first item = ayah 1):
  ["...", "..."]
or an object keyed by ayah number:
  { "1": "...", "2": "..." }

Until a file exists the reader shows "not added to the site yet" for Urdu Jalalain.
Kanz-ul-Iman (Urdu + English), Ibn Kathir (Urdu + English) and Jalalain (English)
load online automatically.
