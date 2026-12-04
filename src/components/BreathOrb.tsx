type Props = {
  phase: 'ready' | 'inhale' | 'exhale' | 'done'
  progress: number
  level: number
  speed: number
}

export function BreathOrb({ phase, progress, level, speed }: Props) {
  const inhaleScale = 0.72 + progress * 0.38
  const exhaleScale = 1.08 - progress * 0.34
  const scale =
    phase === 'inhale'
      ? inhaleScale
      : phase === 'exhale'
        ? exhaleScale
        : phase === 'done'
          ? 0.9
          : 0.78

  const active = phase === 'exhale'
  const calm = 1 - Math.min(1, speed / 0.4)
  const energy = active ? Math.min(1, Math.max(0, level)) : 0

  // Droplet colors stay aquatic; soft sand only when calm and present.
  const hue = 172 - energy * 35 * calm
  const inner = `hsl(${hue} ${35 + energy * 20}% ${62 + energy * 12}%)`
  const mid = `hsl(${hue - 4} ${40 + energy * 15}% ${42 + energy * 8}%)`
  const outer = `hsl(${hue + 8} ${32}% ${22 + energy * 6}%)`

  return (
    <div className={`orb-stage ${active ? 'exhaling' : ''}`} aria-hidden="true">
      <div
        className={`orb ${phase}`}
        style={{
          transform: `scale(${scale})`,
          background: active
            ? `radial-gradient(circle at 35% 28%, ${inner} 0%, ${mid} 50%, ${outer} 100%)`
            : undefined,
          boxShadow: active
            ? `0 0 ${30 + energy * 50}px ${12 + energy * 18}px hsla(${hue} 45% 55% / ${0.14 + energy * 0.22})`
            : `0 0 48px 18px rgba(127, 212, 197, 0.22)`,
        }}
      >
        <div
          className="orb-core"
          style={{ opacity: active ? 0.4 + energy * 0.45 : 0.7 }}
        />
        {active && (
          <div
            className="orb-surface"
            style={{
              opacity: 0.2 + energy * 0.35 * calm,
              transform: `translateY(${(1 - energy) * 6}%) scale(${0.95 + energy * 0.08})`,
            }}
          />
        )}
      </div>
    </div>
  )
}
