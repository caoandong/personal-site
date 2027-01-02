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
  hasSim?: boolean
}

type ViewMode = 'real' | 'sim' | 'compare'

const SPEEDS: Array<1 | 2 | 4> = [1, 2, 4]
const VIEW_MODES: Array<{ id: ViewMode; label: string }> = [
  { id: 'real', label: 'Real' },
  { id: 'sim', label: 'Sim' },
  { id: 'compare', label: 'Real vs Sim' },
]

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
  const hasSim = spec.hasSim !== false

  const [viewMode, setViewMode] = useState<ViewMode>('real')
  const [playing, setPlaying] = useState(autoPlay)
  const [rate, setRate] = useState<1 | 2 | 4>(spec.defaultRate ?? 2)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [hasStarted, setHasStarted] = useState(autoPlay)

  const realOvRef = useRef<HTMLVideoElement | null>(null)
  const realMwRef = useRef<HTMLVideoElement | null>(null)
  const realPwRef = useRef<HTMLVideoElement | null>(null)
  const simOvRef = useRef<HTMLVideoElement | null>(null)
  const simMwRef = useRef<HTMLVideoElement | null>(null)
  const simPwRef = useRef<HTMLVideoElement | null>(null)

  const getMaster = useCallback(() => {
    if (viewMode === 'sim') return simOvRef.current
    return realOvRef.current
  }, [viewMode])

  const getSlaves = useCallback(() => {
    const all = [realOvRef.current, realMwRef.current, realPwRef.current, simOvRef.current, simMwRef.current, simPwRef.current]
    const master = getMaster()
    return all.filter((v): v is HTMLVideoElement => Boolean(v) && v !== master)
  }, [getMaster])

  const syncSlaves = useCallback(
    (targetTime: number, targetRate: number, shouldPlay: boolean) => {
      for (const v of getSlaves()) {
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
    [getSlaves]
  )

  const togglePlay = useCallback(() => {
    const master = getMaster()
    if (!master) return
    if (master.paused) {
      master.playbackRate = rate
      master
        .play()
        .then(() => {
          setPlaying(true)
          setHasStarted(true)
          syncSlaves(master.currentTime, rate, true)
        })
        .catch(() => {})
    } else {
      master.pause()
      setPlaying(false)
      syncSlaves(master.currentTime, rate, false)
    }
  }, [getMaster, rate, syncSlaves])

  const seekTo = useCallback(
    (nextTime: number) => {
      const clamped = Math.max(0, Math.min(duration || nextTime, nextTime))
      setTime(clamped)
      const all = [realOvRef.current, realMwRef.current, realPwRef.current, simOvRef.current, simMwRef.current, simPwRef.current]
      for (const v of all) {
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
      const master = getMaster()
      if (master) {
        master.playbackRate = nextRate
        syncSlaves(master.currentTime, nextRate, !master.paused)
      }
    },
    [getMaster, syncSlaves]
  )

  const switchView = useCallback(
    (next: ViewMode) => {
      const curMaster = getMaster()
      const savedTime = curMaster ? curMaster.currentTime : time
      const wasPlaying = curMaster ? !curMaster.paused : playing
      setViewMode(next)
      requestAnimationFrame(() => {
        const nextMaster = next === 'sim' ? simOvRef.current : realOvRef.current
        const all = [realOvRef.current, realMwRef.current, realPwRef.current, simOvRef.current, simMwRef.current, simPwRef.current]
        for (const v of all) {
          if (!v) continue
          v.playbackRate = rate
          try {
            v.currentTime = savedTime
          } catch {
            // ignore before metadata loaded
          }
          if (wasPlaying) {
            v.play().catch(() => {})
          } else {
            v.pause()
          }
        }
        if (nextMaster && wasPlaying) {
          setPlaying(true)
          setHasStarted(true)
        }
      })
    },
    [getMaster, playing, rate, time]
  )

  useEffect(() => {
    const master = getMaster()
    if (!master) return
    master.playbackRate = rate
    if (autoPlay) {
      master
        .play()
        .then(() => {
          setPlaying(true)
          setHasStarted(true)
          syncSlaves(master.currentTime, rate, true)
        })
        .catch(() => setPlaying(false))
    }
  }, [autoPlay, getMaster, rate, syncSlaves])

  useEffect(() => {
    let raf = 0
    const tick = () => {
      const master = getMaster()
      if (master) {
        setTime(master.currentTime)
        if (master.duration && Number.isFinite(master.duration)) {
          setDuration(master.duration)
        }
        if (!master.paused) {
          syncSlaves(master.currentTime, rate, true)
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [getMaster, rate, syncSlaves])

  const markers = spec.markers ?? []
  let activeMarker: RolloutMarker | null = null
  for (const m of markers) {
    if (time >= m.time - 0.15) activeMarker = m
  }
  const pct = duration > 0 ? Math.min(100, (time / duration) * 100) : 0

  const renderStage = (kind: 'real' | 'sim', compact: boolean) => {
    const prefix = kind === 'sim' ? 'sim-' : ''
    const ovRef = kind === 'sim' ? simOvRef : realOvRef
    const mwRef = kind === 'sim' ? simMwRef : realMwRef
    const pwRef = kind === 'sim' ? simPwRef : realPwRef
    const stageBadge = kind === 'sim' ? 'MuJoCo 3.6 twin' : 'Real robot'

    return (
      <div
        className="group relative aspect-[16/9] w-full cursor-pointer overflow-hidden rounded-xl border border-border/70 bg-[#0d0d0c]"
        onClick={togglePlay}
      >
        <video
          ref={ovRef}
          src={`${base}/${prefix}overview.mp4`}
          poster={`${base}/${prefix}overview.webp`}
          muted
          playsInline
          loop
          preload="metadata"
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration
            if (d && Number.isFinite(d) && !duration) setDuration(d)
            e.currentTarget.playbackRate = rate
          }}
          className="block h-full w-full object-cover"
        />

        {/* pi1-style top PiP strip */}
        <div
          className={`pointer-events-none absolute inset-x-[2.5%] top-[3%] z-10 hidden gap-[2.2%] sm:grid ${
            compact ? 'grid-cols-2' : 'grid-cols-3'
          }`}
        >
          <div className="relative aspect-[16/9] overflow-hidden rounded-lg border-[1.5px] border-white/90 bg-black shadow-[0_2px_10px_rgba(0,0,0,0.35)]">
            <video
              ref={mwRef}
              src={`${base}/${prefix}metal.mp4`}
              poster={`${base}/${prefix}metal.webp`}
              muted
              playsInline
              loop
              preload="metadata"
              className="block h-full w-full object-cover"
            />
            <span className="absolute bottom-1 left-1.5 rounded bg-black/60 px-1.5 py-0.5 font-mono text-[8.5px] tracking-wider text-white/95 uppercase backdrop-blur-xs">
              Left wrist
            </span>
          </div>

          <div className="relative aspect-[16/9] overflow-hidden rounded-lg border-[1.5px] border-white/90 bg-black shadow-[0_2px_10px_rgba(0,0,0,0.35)]">
            <video
              ref={pwRef}
              src={`${base}/${prefix}piper.mp4`}
              poster={`${base}/${prefix}piper.webp`}
              muted
              playsInline
              loop
              preload="metadata"
              className="block h-full w-full object-cover"
            />
            <span className="absolute bottom-1 left-1.5 rounded bg-black/60 px-1.5 py-0.5 font-mono text-[8.5px] tracking-wider text-white/95 uppercase backdrop-blur-xs">
              Right wrist
            </span>
          </div>

          {!compact && (
            <div className="flex aspect-[16/9] flex-col justify-between overflow-hidden rounded-lg border-[1.5px] border-white/90 bg-white/95 px-2.5 py-2 text-[#171717] shadow-[0_2px_10px_rgba(0,0,0,0.32)] backdrop-blur-xs dark:border-white/25 dark:bg-[#141416]/95 dark:text-[#f4f2ed]">
              <div className="flex items-center justify-between gap-1 font-mono text-[9px] tracking-wider text-[#71717a] uppercase dark:text-[#a1a1aa]">
                <span className="truncate">
                  {spec.cardHeader} · {kind === 'sim' ? 'SIM' : 'REAL'}
                </span>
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
          )}
        </div>

        <span className="pointer-events-none absolute bottom-2.5 left-3 rounded bg-black/55 px-2 py-0.5 font-mono text-[10px] tracking-wider text-white/90 uppercase backdrop-blur-xs">
          {stageBadge}
        </span>

        {!playing && !hasStarted && (!compact || kind === 'real') && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/15 transition-opacity group-hover:bg-black/20">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/40 bg-black/60 text-white shadow-lg backdrop-blur-xs">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" className="ml-0.5">
                <path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11.25-6.86a1 1 0 0 0 0-1.72L9.5 4.28A1 1 0 0 0 8 5.14z" />
              </svg>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-2.5">
      {viewMode === 'compare' && hasSim ? (
        <div className="grid gap-2.5 md:grid-cols-2">
          {renderStage('real', true)}
          {renderStage('sim', true)}
        </div>
      ) : (
        renderStage(viewMode === 'sim' && hasSim ? 'sim' : 'real', false)
      )}

      {/* Mobile-only wrist camera strip */}
      <div className="grid grid-cols-2 gap-2 sm:hidden">
        <div className="relative aspect-[16/9] overflow-hidden rounded-lg border border-border/70 bg-black">
          <img
            src={`${base}/${viewMode === 'sim' && hasSim ? 'sim-' : ''}metal.webp`}
            alt="Left wrist camera"
            className="h-full w-full object-cover"
          />
          <span className="absolute bottom-1 left-1.5 rounded bg-black/65 px-1.5 py-0.5 font-mono text-[9px] text-white uppercase">
            Left wrist
          </span>
        </div>
        <div className="relative aspect-[16/9] overflow-hidden rounded-lg border border-border/70 bg-black">
          <img
            src={`${base}/${viewMode === 'sim' && hasSim ? 'sim-' : ''}piper.webp`}
            alt="Right wrist camera"
            className="h-full w-full object-cover"
          />
          <span className="absolute bottom-1 left-1.5 rounded bg-black/65 px-1.5 py-0.5 font-mono text-[9px] text-white uppercase">
            Right wrist
          </span>
        </div>
      </div>

      {/* pi1-style playback bar: Play/Pause | Real/Sim/Compare | 1x 2x 4x | Scrubber | Time */}
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border/60 bg-foreground/[0.03] px-2.5 py-1.5">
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

        {hasSim && (
          <div className="inline-flex items-center rounded-md border border-border/70 bg-background/70 p-0.5">
            {VIEW_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => switchView(m.id)}
                className={`rounded px-2 py-0.5 font-mono text-[11px] transition-colors ${
                  viewMode === m.id
                    ? 'bg-foreground text-background font-medium'
                    : 'text-muted-foreground hover:text-heading'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        )}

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

        <div className="relative flex h-6 min-w-[120px] flex-1 items-center">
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
