'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  FaMapMarkerAlt,
  FaBell,
  FaBellSlash,
  FaPlay,
  FaStop,
  FaCompass,
  FaLocationArrow,
  FaSpinner,
} from 'react-icons/fa'
import { Coordinates, Qibla } from 'adhan'
import PremiumSelect from '@/components/ui/PremiumSelect'
import { WORLD_CITIES, DEFAULT_CITY_ID, findCityById } from '@/lib/prayer/cities'
import { reverseGeocode } from '@/lib/geo/reverseGeocode'
import {
  computePrayerTimes,
  formatClockTime,
  formatCountdown,
  METHOD_OPTIONS,
  AZAN_PRAYERS,
  PRAYER_LABELS,
  type MethodKey,
  type MadhabKey,
  type PrayerKey,
} from '@/lib/prayer/compute'
import RakatPanel from './RakatPanel'

const MUTE_STORAGE_KEY = 'markaz-azan-muted'
const METHOD_STORAGE_KEY = 'markaz-azan-method'
const MADHAB_STORAGE_KEY = 'markaz-azan-madhab'

const PRAYER_ICONS: Record<PrayerKey, React.ReactNode> = {
  fajr: <><path d="M13 4a6 6 0 1 0 6 8 5 5 0 0 1-6-8Z" /><path d="M6 4v3M4.5 5.5h3" /><path d="M3 18h18M6 21h12" /></>,
  sunrise: <><path d="M7 18a5 5 0 0 1 10 0M4 12l2 1.5M20 12l-2 1.5" /><path d="M12 10V3M9 6l3-3 3 3" /><path d="M3 18h18M6 21h12" /></>,
  dhuhr: <><circle cx="12" cy="12" r="4.5" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" /></>,
  asr: <><circle cx="15" cy="9" r="4" /><path d="M15 2v1M22 9h-1M20 4l-1 1M10 4l1 1" /><path d="M7 20a4 4 0 1 1 1-7.9 4.5 4.5 0 0 1 8 2.9 2.5 2.5 0 0 1-1 5Z" /></>,
  maghrib: <><path d="M7 18a5 5 0 0 1 10 0M4 12l2 1.5M20 12l-2 1.5" /><path d="M12 3v7M9 7l3 3 3-3" /><path d="M3 18h18M6 21h12" /></>,
  isha: <><path d="M12 3a9 9 0 1 0 9 11 7 7 0 0 1-9-11Z" /><path d="M17 3v4M15 5h4M21 9v2M20 10h2" /></>,
}

const PRAYER_COLORS: Record<PrayerKey, string> = {
  fajr: '#6fb7ff', sunrise: '#ffab5e', dhuhr: '#ffd966', asr: '#ffc04d', maghrib: '#ff7fa0', isha: '#b79bff',
}

type LocationSource = 'locating' | 'auto' | 'manual' | 'denied'

const CITY_OPTIONS = WORLD_CITIES.map((c) => ({ value: c.id, label: `${c.name}, ${c.country}` }))
const MADHAB_OPTIONS = [
  { value: 'Hanafi', label: 'Hanafi (later Asr)' },
  { value: 'Shafi', label: "Shafi'i / Maliki / Hanbali" },
]

export default function PrayerTimesSection() {
  const [now, setNow] = useState<Date | null>(null)
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null)
  const [timeZone, setTimeZone] = useState<string | undefined>(undefined)
  const [locationLabel, setLocationLabel] = useState('Locating your position...')
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null)
  const [locationSource, setLocationSource] = useState<LocationSource>('locating')

  const [method, setMethod] = useState<MethodKey>('Karachi')
  const [madhab, setMadhab] = useState<MadhabKey>('Hanafi')
  const [muted, setMuted] = useState(false)
  const [hydrated, setHydrated] = useState(false)

  const [nowPlaying, setNowPlaying] = useState<PrayerKey | null>(null)
  const [previewing, setPreviewing] = useState<PrayerKey | null>(null)
  const [picked, setPicked] = useState<PrayerKey | null>(null)
  const [needsUnlock, setNeedsUnlock] = useState<PrayerKey | null>(null)

  const fajrAudioRef = useRef<HTMLAudioElement | null>(null)
  const regularAudioRef = useRef<HTMLAudioElement | null>(null)
  const playedTodayRef = useRef<Set<string>>(new Set())
  const geoRequestId = useRef(0)

  // ---- Load persisted preferences (mute / method / madhab) ----------------
  useEffect(() => {
    try {
      const storedMute = localStorage.getItem(MUTE_STORAGE_KEY)
      if (storedMute) setMuted(storedMute === 'true')
      const storedMethod = localStorage.getItem(METHOD_STORAGE_KEY)
      if (storedMethod && METHOD_OPTIONS.some((m) => m.key === storedMethod)) {
        setMethod(storedMethod as MethodKey)
      }
      const storedMadhab = localStorage.getItem(MADHAB_STORAGE_KEY)
      if (storedMadhab === 'Hanafi' || storedMadhab === 'Shafi') setMadhab(storedMadhab)
    } catch {
      // localStorage unavailable — defaults are fine
    }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, String(muted))
    } catch {}
  }, [muted, hydrated])
  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(METHOD_STORAGE_KEY, method)
    } catch {}
  }, [method, hydrated])
  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(MADHAB_STORAGE_KEY, madhab)
    } catch {}
  }, [madhab, hydrated])

  // ---- Ticking clock (drives the live countdown) ---------------------------
  useEffect(() => {
    setNow(new Date())
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  function applyCity(cityId: string) {
    const city = findCityById(cityId)
    if (!city) return
    setCoords({ latitude: city.latitude, longitude: city.longitude })
    setTimeZone(city.timezone)
    setLocationLabel(`${city.name}, ${city.country}`)
    setSelectedCityId(cityId)
  }

  function detectLocation() {
    setLocationSource('locating')
    setLocationLabel('Locating your position...')
    if (typeof window === 'undefined' || !navigator.geolocation) {
      applyCity(DEFAULT_CITY_ID)
      setLocationSource('denied')
      return
    }
    const requestId = ++geoRequestId.current
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords
        setCoords({ latitude, longitude })
        setTimeZone(undefined) // browser's own local timezone matches its own location
        setLocationLabel('Your Location')
        setSelectedCityId(null)
        setLocationSource('auto')

        // Upgrade the generic "Your Location" label to a real place name
        // once it resolves — but only if this is still the latest request
        // (the visitor hasn't since picked a different city or re-detected).
        reverseGeocode(latitude, longitude).then((label) => {
          if (label && geoRequestId.current === requestId) {
            setLocationLabel(label)
          }
        })
      },
      () => {
        applyCity(DEFAULT_CITY_ID)
        setLocationSource('denied')
      },
      { timeout: 8000, maximumAge: 10 * 60 * 1000 }
    )
  }

  // Detect once on mount
  useEffect(() => {
    detectLocation()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function handleCityChange(cityId: string) {
    setLocationSource('manual')
    applyCity(cityId)
  }

  // ---- Compute today's (and tomorrow's Fajr) prayer times -----------------
  const dateKey = now ? `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}` : ''
  const computed = useMemo(() => {
    if (!coords || !now) return null
    return computePrayerTimes(coords.latitude, coords.longitude, method, madhab, now, timeZone)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coords?.latitude, coords?.longitude, method, madhab, timeZone, dateKey])

  const qiblaDegrees = useMemo(() => {
    if (!coords) return null
    return Math.round(Qibla(new Coordinates(coords.latitude, coords.longitude)))
    // Depending on the primitive lat/lng instead of the coords object
    // avoids recomputing when a new coords object is set with the same
    // values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coords?.latitude, coords?.longitude])

  const { rows, currentPrayer, nextKey, nextTime } = useMemo(() => {
    if (!computed || !now) {
      return { rows: [], currentPrayer: 'none' as const, nextKey: null as PrayerKey | null, nextTime: null as Date | null }
    }
    const rows = (Object.keys(PRAYER_LABELS) as PrayerKey[]).map((key) => ({
      key,
      label: PRAYER_LABELS[key],
      time: computed.today.timeForPrayer(key) as Date,
    }))
    const current = computed.today.currentPrayer(now)
    const nextRaw = computed.today.nextPrayer(now)
    const nextKey: PrayerKey = nextRaw === 'none' ? 'fajr' : nextRaw
    const nextTime: Date = nextRaw === 'none' ? computed.tomorrowFajr : (computed.today.timeForPrayer(nextRaw) as Date)
    return { rows, currentPrayer: current, nextKey, nextTime }
  }, [computed, now])

  // ---- Schedule automatic Azan playback for today's remaining prayers -----
  useEffect(() => {
    if (!computed) return
    const timeouts: ReturnType<typeof setTimeout>[] = []
    const nowMs = Date.now()

    AZAN_PRAYERS.forEach((key) => {
      const time = computed.today.timeForPrayer(key) as Date | null
      if (!time) return
      const fireKey = `${dateKey}-${key}`
      const delay = time.getTime() - nowMs
      if (delay < 0 || delay > 24 * 60 * 60 * 1000) return
      if (playedTodayRef.current.has(fireKey)) return

      const timeout = setTimeout(() => {
        playedTodayRef.current.add(fireKey)
        triggerAzan(key)
      }, delay)
      timeouts.push(timeout)
    })

    return () => timeouts.forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [computed, dateKey, muted])

  function triggerAzan(key: PrayerKey) {
    if (muted) return
    const audio = key === 'fajr' ? fajrAudioRef.current : regularAudioRef.current
    if (!audio) return
    stopAudio()
    audio.currentTime = 0
    setNowPlaying(key)
    audio.play().catch(() => {
      setNowPlaying(null)
      setNeedsUnlock(key)
    })
  }

  function stopAudio() {
    fajrAudioRef.current?.pause()
    regularAudioRef.current?.pause()
    if (fajrAudioRef.current) fajrAudioRef.current.currentTime = 0
    if (regularAudioRef.current) regularAudioRef.current.currentTime = 0
    setNowPlaying(null)
    setPreviewing(null)
  }

  function previewAzan(key: PrayerKey) {
    if (previewing === key || nowPlaying === key) {
      stopAudio()
      return
    }
    stopAudio()
    const audio = key === 'fajr' ? fajrAudioRef.current : regularAudioRef.current
    if (!audio) return
    audio.currentTime = 0
    setNeedsUnlock(null)
    setPreviewing(key)
    audio.play().catch(() => setPreviewing(null))
  }

  function confirmUnlock() {
    if (!needsUnlock) return
    const key = needsUnlock
    setNeedsUnlock(null)
    const audio = key === 'fajr' ? fajrAudioRef.current : regularAudioRef.current
    if (!audio) return
    audio.currentTime = 0
    setNowPlaying(key)
    audio.play().catch(() => setNowPlaying(null))
  }

  // Clear the "now playing" / "previewing" flags once a clip finishes
  useEffect(() => {
    const a = fajrAudioRef.current
    const b = regularAudioRef.current
    const onEnd = () => {
      setNowPlaying(null)
      setPreviewing(null)
    }
    a?.addEventListener('ended', onEnd)
    b?.addEventListener('ended', onEnd)
    return () => {
      a?.removeEventListener('ended', onEnd)
      b?.removeEventListener('ended', onEnd)
    }
  }, [])

  const isLoading = !now || !coords

  // Before Fajr the prayer still running is last night's Isha
  const activePrayer = (currentPrayer === 'none' ? 'isha' : currentPrayer) as PrayerKey
  const shownPrayer = picked ?? activePrayer
  // Friday, as it is at the chosen location
  const isFriday = !!now && new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone }).format(now) === 'Friday'

  // How far we are from the previous prayer to the next one
  let progress = 0
  if (now && nextTime) {
    const past = rows.filter((r) => r.time <= now)
    const from = past.length ? past[past.length - 1].time : rows.length ? new Date(rows[rows.length - 1].time.getTime() - 86400000) : now
    progress = Math.min(100, Math.max(0, ((now.getTime() - from.getTime()) / (nextTime.getTime() - from.getTime())) * 100))
  }

  return (
    <div className="pt-panel relative min-w-0 border border-gold-500/40 rounded p-4 sm:p-6 shadow-lg shadow-black/20">
      {/* Hidden audio elements — Fajr gets its own (longer) Azan */}
      <audio ref={fajrAudioRef} src="/audio/azan-fajr.mp3" preload="auto" />
      <audio ref={regularAudioRef} src="/audio/azan.mp3" preload="auto" />

      {/* Header: title + mute toggle */}
      <div className="flex items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-gold-500/10 border border-gold-500/20 text-gold-500">
            <FaBell className="text-sm" />
          </div>
          <div>
            <h3 className="text-white font-bold text-lg leading-tight">Prayer Times</h3>
            <p className="text-gray-200 text-[11px]">Worldwide, with Azan</p>
          </div>
        </div>

        <button
          onClick={() => setMuted((m) => !m)}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors ${
            muted
              ? 'bg-white/5 border-white/15 text-gray-200 hover:border-white/30'
              : 'bg-gold-500/10 border-gold-500/30 text-gold-400 hover:bg-gold-500/15'
          }`}
          aria-pressed={muted}
        >
          {muted ? <FaBellSlash /> : <FaBell />}
          {muted ? 'Azan Muted' : 'Azan Alerts On'}
        </button>
      </div>

      {/* Location + city picker */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="flex items-center gap-2 text-white text-sm font-medium">
          {locationSource === 'locating' ? (
            <FaSpinner className="text-gold-500 animate-spin text-xs" />
          ) : (
            <FaMapMarkerAlt className="text-gold-500 text-xs" />
          )}
          <span className="truncate max-w-[200px]">{locationLabel}</span>
          {locationSource === 'auto' && (
            <span className="text-[10px] text-green-400 bg-green-400/10 px-2 py-0.5 rounded shrink-0">Auto-detected</span>
          )}
        </div>

        <PremiumSelect
          className="w-full sm:w-64"
          value={selectedCityId ?? ''}
          onChange={handleCityChange}
          options={CITY_OPTIONS}
          placeholder={locationSource === 'auto' ? locationLabel : 'Choose a city...'}
          icon={<FaMapMarkerAlt className="text-xs" />}
        />

        {locationSource !== 'auto' && (
          <button
            onClick={detectLocation}
            className="flex items-center gap-1.5 text-gold-400 hover:text-gold-300 text-xs font-medium"
          >
            <FaLocationArrow className="text-[10px]" />
            Use my location
          </button>
        )}
      </div>

      {/* Method + Madhab */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
        <div>
          <label className="text-gray-200 text-[11px] mb-1 block">Calculation Method</label>
          <PremiumSelect
            value={method}
            onChange={(v) => setMethod(v as MethodKey)}
            options={METHOD_OPTIONS.map((m) => ({ value: m.key, label: m.label }))}
          />
        </div>
        <div>
          <label className="text-gray-200 text-[11px] mb-1 block">Madhab (Asr Time)</label>
          <PremiumSelect value={madhab} onChange={(v) => setMadhab(v as MadhabKey)} options={MADHAB_OPTIONS} />
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-14 text-gray-200 text-sm gap-2">
          <FaSpinner className="animate-spin" /> Calculating prayer times...
        </div>
      ) : (
        <>
          {/* Next prayer banner */}
          {nextKey && nextTime && now && (
            <div className="flex items-center justify-between gap-3 mb-4 px-4 py-3 rounded-xl bg-gradient-to-r from-gold-500/15 to-transparent border border-gold-500/25">
              <div>
                <p className="text-[11px] text-gold-500/80 font-semibold">Next Prayer</p>
                <p className="text-white text-base font-bold">{PRAYER_LABELS[nextKey]}</p>
              </div>
              <div className="text-right">
                <p className="text-gold-400 text-xl font-bold tabular-nums">{formatClockTime(nextTime, timeZone)}</p>
                <p className="text-gray-200 text-xs">in {formatCountdown(nextTime, now)}</p>
              </div>
            </div>
          )}

          <div className="h-1.5 rounded-sm bg-white/15 overflow-hidden mb-3" aria-hidden>
            <div className="pt-progress h-full" style={{ width: `${progress}%` }} />
          </div>

          {/* Prayer times: tap one to see its rakat */}
          <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
            {rows.map((row, i) => {
              const canAzan = AZAN_PRAYERS.includes(row.key)
              const isActiveAudio = previewing === row.key || nowPlaying === row.key
              const color = PRAYER_COLORS[row.key]

              return (
                <div
                  key={row.key}
                  style={{ '--c': color, animationDelay: `${i * 0.08}s` } as React.CSSProperties}
                  className={`pt-tile relative flex flex-col rounded ${shownPrayer === row.key ? 'pt-on' : ''}`}
                >
                  <button type="button" onClick={() => setPicked(row.key)} aria-pressed={shownPrayer === row.key} className="flex flex-col items-center px-1 py-1.5 leading-tight">
                    <svg viewBox="0 0 24 24" aria-hidden className="h-5 w-5 fill-none stroke-[1.6]" style={{ stroke: color }} strokeLinecap="round" strokeLinejoin="round">
                      {PRAYER_ICONS[row.key]}
                    </svg>
                    <span className="text-[11px] text-gray-100">{row.key === 'dhuhr' && isFriday ? "Jumu'ah" : row.label}</span>
                    <span className="text-white text-sm font-bold tabular-nums">{formatClockTime(row.time, timeZone)}</span>
                    <span className="h-3.5 text-[10px] font-semibold text-green-300">{row.key === activePrayer ? 'Now' : ''}</span>
                  </button>
                  {canAzan && (
                    <button
                      onClick={() => previewAzan(row.key)}
                      className={`absolute right-1 top-1 w-5 h-5 flex items-center justify-center rounded-sm ${isActiveAudio ? 'bg-gold-500 text-green-950' : 'bg-white/10 text-gray-200'}`}
                      aria-label={`${isActiveAudio ? 'Stop' : 'Preview'} ${row.label} Azan`}
                      title={`${isActiveAudio ? 'Stop' : 'Preview'} Azan`}
                    >
                      {isActiveAudio ? <FaStop className="text-[8px]" /> : <FaPlay className="text-[7px]" />}
                    </button>
                  )}
                </div>
              )
            })}
          </div>

          <RakatPanel prayer={shownPrayer === 'dhuhr' && isFriday ? 'jumuah' : shownPrayer} />

          {/* Now playing banner */}
          {nowPlaying && (
            <div className="flex items-center justify-between gap-3 mt-4 px-4 py-3 rounded-xl bg-green-500/10 border border-green-500/30">
              <p className="text-white text-sm flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-60"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-400"></span>
                </span>
                Playing Azan — {PRAYER_LABELS[nowPlaying]}
              </p>
              <button
                onClick={stopAudio}
                className="text-xs font-semibold text-white bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg"
              >
                Stop
              </button>
            </div>
          )}

          {/* Autoplay-blocked banner */}
          {needsUnlock && (
            <div className="flex items-center justify-between gap-3 mt-4 px-4 py-3 rounded-xl bg-gold-500/15 border border-gold-500/40">
              <p className="text-white text-sm">
                It&apos;s time for <b>{PRAYER_LABELS[needsUnlock]}</b> — tap to play the Azan.
              </p>
              <button
                onClick={confirmUnlock}
                className="text-xs font-semibold text-green-950 bg-gold-500 hover:bg-gold-600 px-3 py-1.5 rounded-lg shrink-0"
              >
                Play Azan
              </button>
            </div>
          )}

          {/* Qibla + footnote */}
          <div className="flex flex-wrap items-center justify-between gap-3 mt-5 pt-4 border-t border-gold-500/10">
            {qiblaDegrees !== null && (
              <div className="flex items-center gap-2 text-gray-200 text-xs">
                <FaCompass className="text-gold-500" style={{ transform: `rotate(${qiblaDegrees}deg)` }} />
                Qibla: {qiblaDegrees}&deg; from North
              </div>
            )}
            <p className="text-gray-100 text-xs bg-black/25 border-l-2 border-gold-500 rounded-sm px-3 py-2">
              Azan plays automatically while this tab stays open. Some browsers need one tap on the page first.
            </p>
          </div>
        </>
      )}
    </div>
  )
}
