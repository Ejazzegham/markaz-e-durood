'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import BookSlider, { type SliderBook } from '@/components/BookSlider'
import { bookCover } from '@/lib/bookCover'

export default function HomeBooks() {
  const [books, setBooks] = useState<SliderBook[]>([])

  useEffect(() => {
    fetch('/api/content/books')
      .then((res) => res.json())
      .then((data) => setBooks((data.items || [])
        .sort((a: any, b: any) => Number(b.isFeatured) - Number(a.isFeatured))
        .slice(0, 8)
        .map((b: any) => ({
          title: b.title,
          coverUrl: b.coverUrl || bookCover(b.title),
          pdf: b.pdfUrl,
          pdfUrl: b.htmlUrl || b.pdfUrl || '',
        }))))
      .catch(() => {})
  }, [])

  if (!books.length) return null
  return (
    <section className="home-books bg-gradient-to-b from-green-950 via-green-900 to-green-950 px-4 py-12">
      <h2 className="mb-2 text-center text-2xl font-bold text-gold-500">Our Books</h2>
      <BookSlider books={books} variant="flow" />
      <p className="mt-5 text-center">
        <Link href="/resources/books" className="text-sm text-gold-300 underline">View all books</Link>
      </p>
    </section>
  )
}
