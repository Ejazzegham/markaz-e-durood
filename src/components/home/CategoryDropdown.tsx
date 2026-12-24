'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { FaCheck, FaChevronDown, FaStarAndCrescent } from 'react-icons/fa'

interface Props {
  value: string
  options: string[]
  onChange: (value: string) => void
}

export default function CategoryDropdown({ value, options, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const items = useRef<(HTMLButtonElement | null)[]>([])

  useEffect(() => {
    if (!open) return
    items.current[Math.max(options.indexOf(value), 0)]?.focus({ preventScroll: true })
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
    // focus only when the menu opens, not on every data refresh
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const close = () => {
    setOpen(false)
    button.current?.focus()
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (!open) return
    if (e.key === 'Escape') return close()
    if (e.key === 'Tab') return setOpen(false)
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const now = items.current.indexOf(document.activeElement as HTMLButtonElement)
    const step = e.key === 'ArrowDown' ? 1 : -1
    items.current[(now + step + options.length) % options.length]?.focus()
  }

  return (
    <div ref={root} onKeyDown={onKey} className="relative w-full max-w-sm">
      {/* gold gradient frame */}
      <div className="rounded-2xl bg-gradient-to-r from-[#8a6d1d] via-[#ffe27a] to-[#8a6d1d] p-px shadow-[0_10px_35px_rgba(212,175,55,0.22)]">
        <button
          ref={button}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="flex w-full items-center gap-3 rounded-2xl bg-[#0a2c1f] px-3 py-1.5 text-left"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#ffe27a] to-[#d4af37] text-[#06281c]">
            <FaStarAndCrescent />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[9px] leading-3 uppercase tracking-[0.2em] text-gray-400">Category</span>
            <span className="block truncate text-sm font-semibold text-[#ffe27a]">{value}</span>
          </span>
          <motion.span animate={{ rotate: open ? 180 : 0 }} className="text-[#d4af37]">
            <FaChevronDown />
          </motion.span>
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="absolute left-0 right-0 top-full z-50 mt-2 rounded-2xl bg-gradient-to-b from-[#ffe27a] via-[#d4af37]/40 to-[#8a6d1d] p-px shadow-[0_24px_60px_rgba(0,0,0,0.55),0_0_30px_rgba(212,175,55,0.18)]"
          >
          <ul
            role="listbox"
            aria-label="Category"
            className="max-h-72 overflow-y-auto overscroll-contain rounded-2xl bg-gradient-to-b from-[#0e3626] to-[#061b12] p-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {options.map((option, i) => {
              const selected = option === value
              return (
                <motion.li
                  key={option}
                  role="presentation"
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: Math.min(i, 10) * 0.025 }}
                >
                  <button
                    ref={(el) => {
                      items.current[i] = el
                    }}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onChange(option)
                      close()
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left text-sm outline-none transition-all hover:border-[#d4af37]/40 hover:bg-[#d4af37]/10 hover:pl-5 focus-visible:border-[#d4af37]/60 focus-visible:bg-[#d4af37]/10 ${
                      selected
                        ? 'border-[#d4af37]/60 bg-gradient-to-r from-[#d4af37]/30 to-[#d4af37]/5 font-semibold text-[#ffe27a]'
                        : 'border-transparent text-gray-200'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span aria-hidden className="h-1.5 w-1.5 shrink-0 rotate-45 bg-[#d4af37]" />
                      <span className="truncate">{option}</span>
                    </span>
                    {selected && <FaCheck className="shrink-0 text-xs" />}
                  </button>
                </motion.li>
              )
            })}
          </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
