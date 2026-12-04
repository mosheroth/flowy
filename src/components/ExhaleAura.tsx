import type { CSSProperties } from 'react'

type Props = {
  active: boolean
  level: number
  speed: number
  progress: number
}

/** Full-screen calming color frequency that follows exhale airflow. */
export function ExhaleAura({ active, level, speed, progress }: Props) {
  const t = active ? Math.min(1, Math.max(0, level)) : 0
  const calm = 1 - Math.min(1, speed / 0.4)
  const hue = 168 - t * 90
  const sat = 26 + t * 20 + calm * 10
  const light = 22 + t * 18

  const style = {
    '--aura-a': `hsla(${hue} ${sat}% ${light + 18}% / ${active ? 0.22 + t * 0.35 : 0})`,
    '--aura-b': `hsla(${hue - 28} ${sat - 4}% ${light}% / ${active ? 0.18 + t * 0.25 : 0})`,
    '--aura-c': `hsla(${hue + 36} ${sat + 4}% ${light + 8}% / ${active ? 0.1 + calm * 0.12 : 0})`,
    '--aura-drift': `${progress * 100}%`,
    '--aura-scale': `${1 + t * 0.12}`,
  } as CSSProperties

  return (
    <div className={`exhale-aura ${active ? 'on' : ''}`} aria-hidden="true" style={style}>
      <div className="exhale-aura-blob a" />
      <div className="exhale-aura-blob b" />
      <div className="exhale-aura-blob c" />
      <div className="exhale-aura-bands" />
    </div>
  )
}
