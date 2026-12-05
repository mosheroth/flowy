import type { CSSProperties } from 'react'

type Props = {
  active: boolean
  level: number
  speed: number
  progress: number
}

/**
 * Soft water presence for exhale — slow mist + blurred rings.
 * Never jagged: harsh airflow only softens / slows the calm, it does not break the visual.
 */
export function WaterWaves({ active, level, speed, progress }: Props) {
  const energy = active ? Math.min(1, Math.max(0, level)) : 0
  const calm = active ? 1 - Math.min(1, speed / 0.45) : 1
  // How far the soft rings sit — grows gently with airflow.
  const reach = 0.72 + energy * 0.38 * (0.55 + calm * 0.45)

  const style = {
    '--water-energy': energy,
    '--water-calm': calm,
    '--water-reach': reach,
    '--water-progress': progress,
  } as CSSProperties

  return (
    <div
      className={`water-field ${active ? 'on' : ''}`}
      aria-hidden="true"
      style={style}
    >
      <div className="water-mist" />
      <div className="water-glow" />
      <div className="water-ring ring-a" />
      <div className="water-ring ring-b" />
      <div className="water-ring ring-c" />
    </div>
  )
}
