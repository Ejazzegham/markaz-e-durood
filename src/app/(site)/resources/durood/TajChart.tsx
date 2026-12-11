import { motion } from 'framer-motion'
import type { TAJ_ROWS } from '@/data/duroodTaj'

type Props = { rows: typeof TAJ_ROWS; bismillah: string; font: string; size: number; urdu: boolean }

export default function TajChart({ rows, bismillah, font, size, urdu }: Props) {
  const half = Math.ceil(rows.length / 2)
  return (
    <div dir="rtl" className="rounded-3xl border-2 border-gold-500/50 bg-white p-3 sm:p-5">
      <h3 lang="ur" className="text-center font-urdu text-4xl text-green-950 sm:text-5xl">درودِ تاج</h3>
      <p lang="ar" className="mb-4 text-center text-green-900" style={{ fontFamily: font, fontSize: size + 4 }}>{bismillah}</p>

      {/* Right column is read first, then the left one */}
      <div className="grid items-start gap-x-6 xl:grid-cols-2">
        {[rows.slice(0, half), rows.slice(half)].map((column, c) => (
          <div key={c}>
            {column.map((row, r) => (
              <motion.div key={r} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="flex flex-wrap">
                {row.map((cell, i) => (
                  <div key={i} className="flex flex-auto flex-col border border-green-100 text-center">
                    <span lang="ar" className="bg-[#e3f0da] px-1 text-green-950" style={{ fontFamily: font, fontSize: size, lineHeight: 2.2 }}>{cell.ar}</span>
                    {urdu && <span lang="ur" className="px-1 font-urdu text-sm text-gray-700">{cell.ur}</span>}
                  </div>
                ))}
              </motion.div>
            ))}
          </div>
        ))}
      </div>

    </div>
  )
}
