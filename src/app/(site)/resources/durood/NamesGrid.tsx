type Props = { names: string[][]; bismillah: string; urdu: boolean; size: number; font: string }

export default function NamesGrid({ names, bismillah, urdu, size, font }: Props) {
  return (
    <div dir="rtl" className="rounded-3xl border-2 border-gold-500/50 bg-[#fbf8ee] px-3 py-6 text-center sm:px-6">
      <p lang="ar" className="mx-auto mb-6 w-fit rounded-2xl border border-gold-500 bg-green-900 px-8 py-2 text-gold-300" style={{ fontFamily: font, fontSize: size * 0.9, lineHeight: 2 }}>
        {bismillah}
      </p>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {names.map(([name, honorific, meaning], i) => (
          <li key={i} className="flex flex-col justify-between rounded-2xl border border-gold-500/40 bg-white px-2 py-3 transition-colors hover:border-gold-600 hover:bg-gold-50">
            <p lang="ar" className="text-green-950" style={{ fontFamily: font, fontSize: size * 0.85, lineHeight: 2 }}>{name}</p>
            <p lang="ar" className="text-sm leading-loose text-gold-700" style={{ fontFamily: font }}>{honorific}</p>
            {urdu && <p lang="ur" className="mt-1 border-t border-gold-500/30 font-urdu text-lg !leading-[2.2] text-green-800">{meaning}</p>}
          </li>
        ))}
      </ul>
    </div>
  )
}
