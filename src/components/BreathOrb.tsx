type Props = {
  phase: 'ready' | 'inhale' | 'exhale' | 'done'
  progress: number
  level: number
  speed: number
}

export function BreathOrb({ phase, progress, level, speed }: Props) {
  const inhaleScale = 0.78 + progress * 0.28
  const exhaleScale = 1.06 - progress * 0.28
  const scale =
    phase === 'inhale'
      ? inhaleScale
      : phase === 'exhale'
        ? exhaleScale
        : phase === 'done'
          ? 0.9
          : 0.8

  const active = phase === 'exhale'
  const energy = active ? Math.min(1, Math.max(0, level)) : 0
  const calm = 1 - Math.min(1, speed / 0.45)

  // Quiet aquatic droplet — barely shifts hue, stays soft.
  const bright = 58 + energy * 10 * calm
  const inner = `hsl(174 32% ${bright + 14}%)`
  const mid = `hsl(176 34% ${bright - 8}%)`
  const outer = `hsl(178 28% ${bright - 28}%)`

  return (
    <div className={`orb-stage ${active ? 'exhaling' : ''}`} aria-hidden="true">
      <div
        className={`orb ${phase}`}
        style={{
          transform: `scale(${scale})`,
          background: active
            ? `radial-gradient(circle at 38% 30%, ${inner} 0%, ${mid} 52%, ${outer} 100%)`
            : undefined,
          boxShadow: active
            ? `0 0 ${28 + energy * 36}px ${10 + energy * 14}px rgba(140, 210, 200, ${0.12 + energy * 0.18 * calm})`
            : '0 0 40px 16px rgba(127, 212, 197, 0.2)',
        }}
      >
        <div
          className="orb-core"
          style={{ opacity: active ? 0.35 + energy * 0.35 : 0.65 }}
        />
      </div>
    </div>
  )
}
