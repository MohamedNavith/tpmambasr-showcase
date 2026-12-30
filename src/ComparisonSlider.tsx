import { useEffect, useRef, useState } from 'react'
import type { PointerEvent, KeyboardEvent } from 'react'

export default function ComparisonSlider({ scene, name, hero = false }: { scene: number; name: string; hero?: boolean }) {
  const viewport = useRef<HTMLDivElement>(null)
  const handle = useRef<HTMLDivElement>(null)
  const value = useRef(50)
  const pointer = useRef<number | null>(null)
  const geometry = useRef({ left: 0, width: 1 })
  const pending = useRef(0)
  const frame = useRef(0)
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(media.matches)
    media.addEventListener('change', update)
    return () => { media.removeEventListener('change', update); cancelAnimationFrame(frame.current) }
  }, [])
  const draw = (next: number) => {
    const position = Math.max(0, Math.min(100, next))
    value.current = position
    viewport.current?.style.setProperty('--split', `${position}%`)
    handle.current?.setAttribute('aria-valuenow', String(Math.round(position)))
    handle.current?.setAttribute('aria-valuetext', `${Math.round(position)}% LR, ${100 - Math.round(position)}% SR`)
  }
  const positionAt = (clientX: number) => (clientX - geometry.current.left) / geometry.current.width * 100
  const down = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0) return
    const rect = event.currentTarget.getBoundingClientRect()
    geometry.current = { left: rect.left, width: Math.max(1, rect.width) }
    handle.current?.focus({ preventScroll: true })
    draw(positionAt(event.clientX))
    if (reduced) return // Click/tap to position, without continuous drag motion.
    pointer.current = event.pointerId
    event.currentTarget.setPointerCapture(event.pointerId)
    event.preventDefault()
  }
  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (pointer.current !== event.pointerId || reduced) return
    pending.current = positionAt(event.clientX)
    if (!frame.current) frame.current = requestAnimationFrame(() => { frame.current = 0; draw(pending.current) })
  }
  const end = (event: PointerEvent<HTMLDivElement>) => {
    if (pointer.current !== event.pointerId) return
    cancelAnimationFrame(frame.current); frame.current = 0
    if (event.type === 'pointerup') draw(positionAt(event.clientX))
    pointer.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
  }
  const key = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 10 : 2
    const next = event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? value.current - step : event.key === 'ArrowRight' || event.key === 'ArrowUp' ? value.current + step : event.key === 'Home' ? 0 : event.key === 'End' ? 100 : null
    if (next === null) return
    event.preventDefault(); draw(next)
  }
  const asset = (variant: 'lr' | 'sr') => `${import.meta.env.BASE_URL}assets/compare/scene${scene}-${variant}.webp`
  return <figure className={`comparison-slider${hero ? ' hero-slider' : ''}`}>
    <div className="slider-labels"><span className="cyan"><i/>LR input</span><span className="amber"><i/>SR output</span></div>
    <div className={`slider-viewport${reduced ? ' slider-reduced' : ''}`} ref={viewport} onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
      <img src={asset('sr')} alt={`${name} — SR output, aligned image crop`} loading={hero ? 'eager' : 'lazy'} draggable={false}/>
      <img className="slider-lr" src={asset('lr')} alt={`${name} — LR input, aligned image crop`} loading={hero ? 'eager' : 'lazy'} draggable={false}/>
      <div className="slider-handle" ref={handle} role="slider" tabIndex={0} aria-label={`${name} LR and SR comparison split`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={50} aria-valuetext="50% LR, 50% SR" onKeyDown={key}><span aria-hidden="true">‹ ›</span></div>
    </div>
  </figure>
}
