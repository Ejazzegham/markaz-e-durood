/* eslint-disable @next/next/no-img-element */
import rows from '@/data/duroodAkbarRows.json'

// Each verse is cut from the printed book, so wording, harakat and stop marks are exactly as printed.
export default function AkbarChart({ urdu, scale }: { urdu: boolean; scale: number }) {
  const line = (kind: 'a' | 'u', i: number, [w, h]: number[], alt: string) => (
    <img src={`/durood/akbar/${kind}${i}.png`} width={w} height={h} alt={alt} loading={i < 8 ? 'eager' : 'lazy'} className="block h-auto w-full" />
  )
  return (
    <div className="rounded-3xl bg-gradient-to-b from-gold-300 via-gold-600 to-gold-300 p-[3px] shadow-2xl shadow-black/30">
      <div className="rounded-[21px] bg-green-900 p-2 sm:p-3">
        <div className="rounded-2xl border border-gold-500/60 bg-[#fbf8ee] px-2 py-4 sm:px-6">
          <h3 dir="rtl" lang="ur" className="mx-auto mb-4 w-fit rounded-xl border-2 border-gold-500 bg-green-900 px-10 py-2 font-urdu text-3xl !leading-[2] text-gold-300">
            درودِ اکبر
          </h3>
          <ol className="mx-auto" style={{ maxWidth: scale }}>
            {rows.map((r, i) => (
              <li key={i} className="border-b border-gold-500/40 py-2 last:border-0">
                {line('a', i, r.a, `Durood Akbar, line ${i + 1}, Arabic`)}
                {urdu && line('u', i, r.u, `Durood Akbar, line ${i + 1}, Urdu translation`)}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  )
}
