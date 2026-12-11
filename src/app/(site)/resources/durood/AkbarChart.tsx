import rows from '@/data/duroodAkbarRows.json'

type Props = { urdu: boolean; font: string; size: number }

// Each row in duroodAkbarRows.json is [arabic, stop mark, urdu translation].
export default function AkbarChart({ urdu, font, size }: Props) {
  return (
    <div className="rounded-3xl bg-gradient-to-b from-gold-300 via-gold-600 to-gold-300 p-[3px] shadow-2xl shadow-black/30">
      <div className="rounded-[21px] bg-green-900 p-2 sm:p-3">
        <div className="rounded-2xl border border-gold-500/60 bg-[#fbf8ee] px-2 py-4 sm:px-6">
          <h3 dir="rtl" lang="ur" className="mx-auto mb-4 w-fit rounded-xl border-2 border-gold-500 bg-green-900 px-10 py-2 font-urdu text-3xl !leading-[2] text-gold-300">
            درودِ اکبر
          </h3>
          <ol className="mx-auto max-w-3xl">
            {rows.map(([ar, stop, ur], i) => (
              <li key={i} className="border-b border-gold-500/40 py-2 text-center last:border-0">
                <p dir="rtl" lang="ar" className="text-green-950" style={{ fontFamily: font, fontSize: size, lineHeight: 2.2 }}>
                  {ar} {stop}
                </p>
                {urdu && (
                  <p dir="rtl" lang="ur" className="font-urdu text-sm text-gray-700">
                    {ur}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  )
}
