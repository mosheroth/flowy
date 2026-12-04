import type { CSSProperties } from 'react'

type Props = {
  phase: 'ready' | 'inhale' | 'exhale' | 'done'
  progress: number
  level: number
  speed: number
}

/** Calm spectrum: deep teal → soft aqua → warm sand as airflow rises. */
function exhalePalette(level: number, speed: number) {
  const t = Math.min(1, Math.max(0, level))
  const calm = 1 - Math.min(1, speed / 0.4)
  const hue = 168 - t * 95
  const sat = 28 + t * 22 + calm * 12
  const light = 38 + t * 22
  const inner = `hsl(${hue} ${sat + 8}% ${Math.min(78, light + 28)}%)`
  const mid = `hsl(${hue - 6} ${sat}% ${light}%)`
  const outer = `hsl(${hue + 12} ${sat - 6}% ${Math.max(18, light - 16)}%)`
  const wash = `hsla(${hue} ${sat}% ${light + 10}% / ${0.12 + t * 0.28})`
  const ring = `hsla(${hue} ${sat + 10}% ${light + 20}% / ${0.2 + t * 0.45})`
  return { inner, mid, outer, wash, ring, hue, t, calm }
}

export function BreathOrb({ phase, progress, level, speed }: Props) {
  const inhaleScale = 0.72 + progress * 0.38
  const exhaleScale = 1.1 - progress * 0.38
  const scale =
    phase === 'inhale'
      ? inhaleScale
      : phase === 'exhale'
        ? exhaleScale
        : phase === 'done'
          ? 0.9
          : 0.78

  const palette = exhalePalette(level, speed)
  const active = phase === 'exhale'
  const glow = active ? 0.28 + level * 0.5 : 0.2
  const ripple = active ? Math.min(1, level * 1.6 + speed * 0.2) : 0

  const rings = active
    ? [0, 1, 2, 3].map((i) => {
        const pulse = Math.max(0, ripple - i * 0.14)
        return {
          key: i,
          opacity: pulse * (0.5 - i * 0.08),
          scale: 1.05 + pulse * (0.28 + i * 0.12) + i * 0.08,
          delay: i * 40,
        }
      })
    : []

  const stageStyle = active
    ? ({
        '--exhale-wash': palette.wash,
        '--exhale-ring': palette.ring,
      } as CSSProperties)
    : undefined

  return (
    <div
      className={`orb-stage ${active ? 'exhaling' : ''}`}
      aria-hidden="true"
      style={stageStyle}
    >
      {active && <div className="orb-wash" />}

      {rings.map((r) => (
        <div
          key={r.key}
          className="orb-freq"
          style={{
            opacity: r.opacity,
            transform: `scale(${r.scale})`,
            borderColor: palette.ring,
            transitionDelay: `${r.delay}ms`,
          }}
        />
      ))}

      <div
        className="orb-ripple"
        style={{
          opacity: ripple * 0.45,
          transform: `scale(${1.05 + ripple * 0.32})`,
          borderColor: active ? palette.ring : undefined,
        }}
      />

      <div
        className={`orb ${phase}`}
        style={{
          transform: `scale(${scale})`,
          background: active
            ? `radial-gradient(circle at 35% 28%, ${palette.inner} 0%, ${palette.mid} 48%, ${palette.outer} 100%)`
            : undefined,
          boxShadow: active
            ? `0 0 ${36 + glow * 70}px ${14 + glow * 26}px hsla(${palette.hue} 40% 55% / ${0.16 + glow * 0.28})`
            : `0 0 ${40 + glow * 80}px ${18 + glow * 30}px rgba(127, 212, 197, ${0.18 + glow * 0.35})`,
        }}
      >
        <div
          className="orb-core"
          style={{
            opacity: active ? 0.45 + level * 0.5 : 0.7,
          }}
        />
        {active && (
          <div
            className="orb-shimmer"
            style={{
              opacity: 0.25 + level * 0.45 * palette.calm,
              transform: `rotate(${level * 28}deg) scale(${0.9 + level * 0.2})`,
            }}
          />
        )}
      </div>
    </div>
  )
}
