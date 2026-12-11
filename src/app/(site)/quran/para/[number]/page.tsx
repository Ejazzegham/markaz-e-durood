import { notFound } from 'next/navigation'
import MushafReader from '@/components/quran/MushafReader'

export default function Page({ params }: { params: { number: string } }) {
  const n = Number(params.number)
  if (!Number.isInteger(n) || n < 1 || n > 30) notFound()
  return <MushafReader key={n} kind="para" number={n} />
}
