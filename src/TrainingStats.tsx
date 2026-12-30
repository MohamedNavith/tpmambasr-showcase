import { useEffect, useRef, useState } from 'react'
import { useInView } from 'framer-motion'

const updates = new Intl.NumberFormat('en-US')
const totalMinutes = 4 * 24 * 60 + 45

export default function TrainingStats() {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true })
  const [progress, setProgress] = useState(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0,
  )
  const complete = progress === 1

  useEffect(() => {
    if (complete) return

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    const finish = () => {
      cancelAnimationFrame(frame)
      setProgress(1)
    }
    motion.addEventListener('change', finish)
    if (motion.matches) finish()
    else if (inView) {
      const start = performance.now()
      const tick = (now: number) => {
        const t = Math.max(0, Math.min(1, (now - start) / 1400))
        setProgress(1 - (1 - t) ** 2)
        if (t < 1) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }
    return () => {
      cancelAnimationFrame(frame)
      motion.removeEventListener('change', finish)
    }
  }, [complete, inView])

  const minutes = Math.floor(totalMinutes * progress)
  const duration = `${Math.floor(minutes / 1440)}d ${Math.floor(minutes / 60) % 24}h ${minutes % 60}m`

  return (
    <div ref={ref} className="stats">
      <div>
        <strong><span className="sr-only">200,000</span><span aria-hidden="true">{updates.format(Math.floor(200_000 * progress))}</span></strong>
        <p>Optimizer updates, fine-tuning the authors’ released ×4 weights on RealSRv3.</p>
      </div>
      <div>
        <strong><span className="sr-only">4d 0h 45m</span><span aria-hidden="true">{duration}</span></strong>
        <p>Wall-clock training time on a single RTX 5050 laptop GPU (~8GB VRAM), FP32, effective batch 32.</p>
      </div>
      <div>
        <strong className="amber"><span className="sr-only">29.43 dB</span><span aria-hidden="true">{(29.43 * progress).toFixed(2) + " dB"}</span></strong>
        <p>PSNR on the official 100-image RealSRv3 test, matching the paper’s result of 29.43 dB / 0.8325 SSIM.</p>
      </div>
    </div>
  )
}
