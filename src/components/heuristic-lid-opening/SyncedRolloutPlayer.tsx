'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

export interface RolloutMarker {
  time: number
  label: string
  detail?: string
  tone?: 'blue' | 'amber' | 'green' | 'red'
}

export interface SyncedRolloutSpec {
  id: string
  cardHeader: string
  cardSummary: string
  defaultRate?: 1 | 2 | 4
  markers?: RolloutMarker[]
}

const SPEEDS: Array<1 | 2 | 4> = [1, 2, 4]

function fmtTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00.0'
  const m = Math.floor(sec / 60)
  const s = sec - m * 60
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`
}

function markerColor(tone?: RolloutMarker['tone']): string {
  switch (tone) {
    case 'amber':
      return 'bg-amber-500'
    case 'green':
      return 'bg-emerald-500'
    case 'red':
      return 'bg-rose-500'
    default:
      return 'bg-sky-500'
  }
}

export function SyncedRolloutPlayer({
  spec,
  autoPlay = false,
}: {
  spec: SyncedRolloutSpec
  autoPlay?: boolean
}) {
  const base = `/writing/heuristic-lid-opening/rollouts/${spec.id}`
  const overviewRef = useRef<HTMLVideoElement | null>(null)
  const metalRef = useRef<HTMLVideoElement | null>(null)
  const piperRef = useRef<HTMLVideoElement | null>(null)

  const [playing, setPlaying] = useState(autoPlay)
  const [rate, setRate] = useState<1 | 2 | 4>(spec.defaultRate ?? 2)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [hasStarted, setHasStarted] = useState(autoPlay)

  const syncSlaves = useCallback(
    (targetTime: number, targetRate: number, shouldPlay: boolean) => {
      for (const ref of [metalRef, piperRef]) {
        const v = ref.current
        if (!v) continue
        if (v.playbackRate !== targetRate) v.playbackRate = targetRate
        if (Math.abs(v.currentTime - targetTime) > 0.08) {
          try {
            v.currentTime = targetTime
          } catch {
            // ignore before metadata loaded
          }
        }
        if (shouldPlay && v.paused && v.readyState >= 2) {
          v.play().catch(() => {})
        } else if (!shouldPlay && !v.paused) {
          v.pause()
        }
      }
    },
    []
  )

  const togglePlay = useCallback(() => {
    const ov = overviewRef.current
    if (!ov) return
    if (ov.paused) {
      ov.playbackRate = rate
      ov.play()
        .then(() => {
          setPlaying(true)
          setHasStarted(true)
          syncSlaves(ov.currentTime, rate, true)
        })
        .catch(() => {})
    } else {
      ov.pause()
      setPlaying(false)
      syncSlaves(ov.currentTime, rate, false)
    }
  }, [rate, syncSlaves])

  const seekTo = useCallback(
    (nextTime: number) => {
      const ov = overviewRef.current
      if (!ov) return
      const clamped = Math.max(0, Math.min(duration || nextTime, nextTime))
      ov.currentTime = clamped
      setTime(clamped)
      for (const ref of [metalRef, piperRef]) {
        const v = ref.current
        if (!v) continue
        try {
          v.currentTime = clamped
        } catch {
          // ignore before metadata loaded
        }
      }
    },
    [duration]
  )

  const changeRate = useCallback(
    (nextRate: 1 | 2 | 4) => {
      setRate(nextRate)
      const ov = overviewRef.current
      if (ov) {
        ov.playbackRate = nextRate
        syncSlaves(ov.currentTime, nextRate, !ov.paused)
      }
    },
    [syncSlaves]
  )

  useEffect(() => {
    const ov = overviewRef.current
    if (!ov) return
    ov.playbackRate = rate
    if (autoPlay) {
      ov.play()
        .then(() => {
          setPlaying(true)
          setHasStarted(true)
          syncSlaves(ov.currentTime, rate, true)
        })
        .catch(() => setPlaying(false))
    }
  }, [autoPlay, rate, syncSlaves])

  useEffect(() => {
    let raf = 0
    const tick = () => {
      const ov = overviewRef.current
      if (ov) {
        setTime(ov.currentTime)
        if (ov.duration && Number.isFinite(ov.duration)) {
          setDuration(ov.duration)
        }
        if (!ov.paused) {
          syncSlaves(ov.currentTime, rate, true)
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [rate, syncSlaves])

  // Determine active phase marker for the top-right status card
  const markers = spec.markers ?? []
  let activeMarker: RolloutMarker | null = null
  for (const m of markers) {
    if (time >= m.time - 0.15) activeMarker = m
  }

  const pct = duration > 0 ? Math.min(100, (time / duration) * 100) : 0

  return (
    <div className="space-y-2.5">
      {/* Main 16:9 synchronized stage (overview + overlaid wrist PiPs & status card) */}
      <div
        className="group relative aspect-[16/9] w-full cursor-pointer overflow-hidden rounded-xl border border-border/70 bg-[#0d0d0c]"
        onClick={togglePlay}
      >
        <video
          ref={overviewRef}
          src={`${base}/overview.mp4`}
          poster={`${base}/overview.webp`}
          muted
          playsInline
          loop
          preload="metadata"
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration
            if (d && Number.isFinite(d)) setDuration(d)
            e.currentTarget.playbackRate = rate
          }}
          className="block h-full w-full object-cover"
        />

        {/* Desktop pi1-style top 3-tile PiP strip (left wrist | right wrist | rollout card) */}
        <div className="pointer-events-none absolute inset-x-[2.5%] top-[3%] z-10 hidden grid-cols-3 gap-[2.2%] sm:grid">
          <div className="relative aspect-[16/9] overflow-hidden rounded-lg border-[1.5px] border-white/90 bg-black shadow-[0_2px_10px_rgba(0,0,0,0.35)]">
            <video
              ref={metalRef}
              src={`${base}/metal.mp4`}
              poster={`${base}/metal.webp`}
              muted
              playsInline
              loop
              preload="metadata"
              className="block h-full w-full object-cover"
            />
            <span className="absolute bottom-1 left-1.5 rounded bg-black/60 px-1.5 py-0.5 font-mono text-[9px] tracking-wider text-white/95 uppercase backdrop-blur-xs">
              Left wrist
            </span>
          </div>

          <div className="relative aspect-[16/9] overflow-hidden rounded-lg border-[1.5px] border-white/90 bg-black shadow-[0_2px_10px_rgba(0,0,0,0.35)]">
            <video
              ref={piperRef}
              src={`${base}/piper.mp4`}
              poster={`${base}/piper.webp`}
              muted
              playsInline
              loop
              preload="metadata"
              className="block h-full w-full object-cover"
            />
            <span className="absolute bottom-1 left-1.5 rounded bg-black/60 px-1.5 py-0.5 font-mono text-[9px] tracking-wider text-white/95 uppercase backdrop-blur-xs">
              Right wrist
            </span>
          </div>

          <div className="flex aspect-[16/9] flex-col justify-between overflow-hidden rounded-lg border-[1.5px] border-white/90 bg-white/95 px-2.5 py-2 text-[#171717] shadow-[0_2px_10px_rgba(0,0,0,0.32)] backdrop-blur-xs dark:border-white/25 dark:bg-[#141416]/95 dark:text-[#f4f2ed]">
            <div className="flex items-center justify-between gap-1 font-mono text-[9px] tracking-wider text-[#71717a] uppercase dark:text-[#a1a1aa]">
              <span className="truncate">{spec.cardHeader}</span>
              <span className="shrink-0 tabular-nums">{rate}×</span>
            </div>
            <div className="my-auto text-[11px] leading-snug font-normal">
              {activeMarker ? (
                <>
                  <div className="font-mono text-[10px] font-medium text-[#171717] dark:text-[#f4f2ed]">
                    {activeMarker.label}
                  </div>
                  {activeMarker.detail && (
                    <div className="mt-0.5 line-clamp-2 text-[10px] text-[#52525b] dark:text-[#a1a1aa]">
                      {activeMarker.detail}
                    </div>
                  )}
                </>
              ) : (
                <div className="line-clamp-3 text-[10.5px] text-[#27272a] dark:text-[#e4e4e7]">
                  {spec.cardSummary}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Subtle bottom-left main camera badge */}
        <span className="pointer-events-none absolute bottom-2.5 left-3 rounded bg-black/55 px-2 py-0.5 font-mono text-[10px] tracking-wider text-white/90 uppercase backdrop-blur-xs">
          Overview
        </span>

        {/* Center play button when paused before first start */}
        {!playing && !hasStarted && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/15 transition-opacity group-hover:bg-black/20">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/40 bg-black/60 text-white shadow-lg backdrop-blur-xs">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" className="ml-0.5">
                <path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11.25-6.86a1 1 0 0 0 0-1.72L9.5 4.28A1 1 0 0 0 8 5.14z" />
              </svg>
            </div>
          </div>
        )}
      </div>

      {/* Mobile-only wrist camera strip below main overview so small screens stay legible */}
      <div className="grid grid-cols-2 gap-2 sm:hidden">
        <div className="relative aspect-[16/9] overflow-hidden rounded-lg border border-border/70 bg-black">
          <img
            src={`${base}/metal.webp`}
            alt="Left wrist camera"
            className="h-full w-full object-cover"
          />
          <span className="absolute bottom-1 left-1.5 rounded bg-black/65 px-1.5 py-0.5 font-mono text-[9px] text-white uppercase">
            Left wrist
          </span>
        </div>
        <div className="relative aspect-[16/9] overflow-hidden rounded-lg border border-border/70 bg-black">
          <img
            src={`${base}/piper.webp`}
            alt="Right wrist camera"
            className="h-full w-full object-cover"
          />
          <span className="absolute bottom-1 left-1.5 rounded bg-black/65 px-1.5 py-0.5 font-mono text-[9px] text-white uppercase">
            Right wrist
          </span>
        </div>
      </div>

      {/* pi1-style minimalist playback bar: Play/Pause | 1x 2x 4x | Scrubber with ticks | Timestamp */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-border/60 bg-foreground/[0.03] px-2.5 py-1.5">
        <button
          type="button"
          onClick={togglePlay}
          className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border/80 bg-background px-2.5 font-mono text-[11px] text-heading transition-colors hover:bg-foreground/[0.05]"
        >
          {playing ? (
            <>
              <svg viewBox="0 0 16 16" width="10" height="10" fill="currentColor">
                <rect x="3" y="2.5" width="3.5" height="11" rx="0.8" />
                <rect x="9.5" y="2.5" width="3.5" height="11" rx="0.8" />
              </svg>
              Pause
            </>
          ) : (
            <>
              <svg viewBox="0 0 16 16" width="10" height="10" fill="currentColor">
                <path d="M4 2.8v10.4a.6.6 0 0 0 .92.51l8.4-5.2a.6.6 0 0 0 0-1.02l-8.4-5.2A.6.6 0 0 0 4 2.8z" />
              </svg>
              Play
            </>
          )}
        </button>

        <div className="inline-flex items-center rounded-md border border-border/70 bg-background/70 p-0.5">
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => changeRate(s)}
              className={`rounded px-1.5 py-0.5 font-mono text-[11px] transition-colors ${
                rate === s
                  ? 'bg-foreground text-background font-medium'
                  : 'text-muted-foreground hover:text-heading'
              }`}
            >
              {s}×
            </button>
          ))}
        </div>

        {/* Timeline scrubber with event tick marks */}
        <div className="relative flex h-6 min-w-[140px] flex-1 items-center">
          <div className="relative h-1 w-full rounded-full bg-foreground/[0.12]">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-foreground/75"
              style={{ width: `${pct}%` }}
            />
            {duration > 0 &&
              markers.map((m) => (
                <button
                  key={`${m.time}-${m.label}`}
                  type="button"
                  title={`${m.label} (${fmtTime(m.time)})`}
                  onClick={(e) => {
                    e.stopPropagation()
                    seekTo(m.time)
                  }}
                  style={{ left: `${Math.min(100, (m.time / duration) * 100)}%` }}
                  className={`absolute top-1/2 z-10 h-2.5 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full ${markerColor(m.tone)} opacity-85 hover:scale-y-125`}
                />
              ))}
          </div>
          <input
            type="range"
            min={0}
            max={duration || 100}
            step={0.1}
            value={time}
            onChange={(e) => seekTo(Number(e.target.value))}
            aria-label={`Scrub ${spec.cardHeader}`}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </div>

        <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
          {fmtTime(time)} / {fmtTime(duration)}
        </span>
      </div>
    </div>
  )
}

export function SyncedRolloutFigure({
  spec,
  caption,
  autoPlay = false,
}: {
  spec: SyncedRolloutSpec
  caption: string
  autoPlay?: boolean
}) {
  return (
    <figure className="not-prose my-10 space-y-2.5">
      <SyncedRolloutPlayer spec={spec} autoPlay={autoPlay} />
      <figcaption className="text-sm text-muted-foreground">{caption}</figcaption>
    </figure>
  )
}
