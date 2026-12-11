import { notFound } from 'next/navigation'
import MushafReader from '@/components/quran/MushafReader'

export default function Page({ params }: { params: { number: string } }) {
  const n = Number(params.number)
  if (!Number.isInteger(n) || n < 1 || n > 114) notFound()
  return <MushafReader key={n} kind="surah" number={n} />
}
