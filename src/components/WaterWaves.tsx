import { useEffect, useRef } from 'react'

type Props = {
  active: boolean
  level: number
  speed: number
  progress: number
}

type Ripple = {
  born: number
  strength: number
  choppy: number
}

const MAX_RIPPLES = 7
const LIFE_MS = 2300

/**
 * Water-ripple biofeedback for exhale.
 * Steady airflow → smooth round rings. Harsh airflow → uneven broken rings.
 */
export function WaterWaves({ active, level, speed }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const activeRef = useRef(active)
  const levelRef = useRef(level)
  const speedRef = useRef(speed)

  useEffect(() => {
    activeRef.current = active
    levelRef.current = level
    speedRef.current = speed
  }, [active, level, speed])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const ripples: Ripple[] = []
    let lastSpawn = 0
    let raf = 0
    let running = true

    const resize = () => {
      const parent = canvas.parentElement
      const size = Math.min(parent?.clientWidth ?? 320, 340)
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = size * dpr
      canvas.height = size * dpr
      canvas.style.width = `${size}px`
      canvas.style.height = `${size}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const draw = (t: number) => {
      if (!running) return
      const size = canvas.clientWidth || 320
      const cx = size / 2
      const cy = size / 2
      const on = activeRef.current
      const energy = on ? Math.min(1, Math.max(0, levelRef.current)) : 0
      const choppy = on ? Math.min(1, speedRef.current / 0.35) : 0

      ctx.clearRect(0, 0, size, size)

      if (on) {
        // Soft pool glow
        const g = ctx.createRadialGradient(cx, cy * 0.92, 8, cx, cy, size * 0.42)
        g.addColorStop(0, `rgba(190, 235, 225, ${0.2 + energy * 0.25})`)
        g.addColorStop(0.55, `rgba(70, 150, 140, ${0.08 + energy * 0.08})`)
        g.addColorStop(1, 'rgba(10, 40, 38, 0)')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(cx, cy, size * 0.42, 0, Math.PI * 2)
        ctx.fill()

        // Spawn ripples while exhaling with sound
        if (energy > 0.04 && t - lastSpawn > 400 / (0.65 + energy * 0.7)) {
          lastSpawn = t
          ripples.push({
            born: t,
            strength: 0.35 + energy * 0.65,
            choppy,
          })
          if (ripples.length > MAX_RIPPLES) ripples.shift()
        }

        // Standing rings
        for (let i = 0; i < 3; i++) {
          const base = size * (0.12 + i * 0.07 + energy * 0.05)
          const rx = base * (1 + choppy * 0.12)
          const ry = base * (1 - choppy * 0.1)
          ctx.beginPath()
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
          ctx.strokeStyle = `rgba(160, 220, 210, ${0.08 + energy * 0.16 - i * 0.02})`
          ctx.lineWidth = 1
          if (choppy > 0.4) ctx.setLineDash([5, 7])
          else ctx.setLineDash([])
          ctx.stroke()
        }

        // Expanding ripples
        for (let i = ripples.length - 1; i >= 0; i--) {
          const r = ripples[i]!
          const age = (t - r.born) / LIFE_MS
          if (age >= 1) {
            ripples.splice(i, 1)
            continue
          }
          const grow = 0.55 + age * 1.6
          const fade = (1 - age) * r.strength
          const stretch = 1 + r.choppy * 0.22
          const squash = 1 - r.choppy * 0.16
          const wobble = r.choppy * Math.sin(age * 10 + r.born * 0.001) * (size * 0.015)
          const rx = size * 0.09 * grow * stretch
          const ry = size * 0.09 * grow * squash

          ctx.beginPath()
          ctx.ellipse(cx + wobble, cy - wobble * 0.4, rx, ry, 0, 0, Math.PI * 2)
          ctx.strokeStyle = `rgba(210, 240, 232, ${0.12 + fade * 0.55})`
          ctx.lineWidth = 1.1 + (1 - age) * 1.5
          ctx.lineCap = 'round'
          if (r.choppy > 0.35) {
            ctx.setLineDash([6 + r.choppy * 10, 4 + r.choppy * 8])
          } else {
            ctx.setLineDash([])
          }
          ctx.stroke()
        }
        ctx.setLineDash([])
      }

      raf = requestAnimationFrame(draw)
    }

    raf = requestAnimationFrame(draw)
    return () => {
      running = false
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <div className={`water-field ${active ? 'on' : ''}`} aria-hidden="true">
      <div className="water-surface" />
      <div className="water-caustic" />
      <canvas ref={canvasRef} className="water-canvas" />
    </div>
  )
}
