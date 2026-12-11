// Checks Kanz-ul-Iman and Ibn Kathir for all 6236 ayat. Run: node scripts/verify-quran.mjs
import fs from 'node:fs'
const get = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(r.status + ' ' + u); return r.json() }
let bad = 0
for (let s = 1; s <= 114; s++) {
  const ar = JSON.parse(fs.readFileSync(`public/quran-data/${s}.json`, 'utf8'))
  const tr = (await get(`https://api.alquran.cloud/v1/surah/${s}/ur.kanzuliman`)).data.ayahs
  if (tr.length !== ar.length || tr.some((a, i) => !a.text.trim() || a.number !== ar[i].g)) { bad++; console.log('Translation problem: surah', s) }
  await Promise.all(ar.map((a) => get(`https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/ur-tafseer-ibn-e-kaseer/${s}/${a.n}.json`)
    .then((j) => { if (!j.text?.trim()) throw new Error('empty') })
    .catch(() => { bad++; console.log(`Tafsir problem: ${s}:${a.n}`) })))
  process.stdout.write(`checked ${s}/114\r`)
}
console.log(bad ? `\n${bad} problems` : '\nAll OK')
