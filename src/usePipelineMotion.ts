import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

// Reveal the two rows together. Expand a local window, bridge windows,
// spread across the full grid, then bring the amber detail cells into focus.
const cellDelay = [
  (col: number) => Math.abs(col - 1.5) / 5.5,
  (col: number) => (col % 4) / 3,
  (col: number) => Math.abs(col - 3.5) / 3.5,
  (_col: number, index: number) => index % 3 === 0 ? 1 : 0,
]

export function usePipelineMotion() {
  const ref = useRef<HTMLOListElement>(null)

  useEffect(() => {
    const list = ref.current
    if (!list) return

    // Start measuring after the first paint so ScrollTrigger does not
    // force a full document layout during the initial React commit.
    const media = gsap.matchMedia()
    const connect = () => {
      media.add({
        desktop: '(width > 760px)',
        mobile: '(max-width: 760px)',
        reduce: '(prefers-reduced-motion: reduce)',
      }, ({ conditions }) => {
        if (conditions?.reduce) return

        const row = conditions?.desktop && gsap.timeline({
          scrollTrigger: { trigger: list, start: 'top 95%', end: 'top 34%', scrub: true },
        })

        Array.from(list.children).forEach((stage, i) => {
          const timeline = row || gsap.timeline({
            scrollTrigger: { trigger: stage, start: 'top 96%', end: 'top 65%', scrub: true },
          })
          const start = row ? i * 0.8 : 0

          timeline.fromTo(stage, { opacity: 0.22, filter: 'blur(5px)' }, {
            opacity: 1, filter: 'blur(0px)', duration: 1, ease: 'none',
          }, start)
          timeline.fromTo(stage.querySelectorAll('.stage-visual i'), { opacity: 0.12 }, {
            opacity: 1, duration: 0.5, ease: 'none',
            stagger: index => cellDelay[i](index % 8, index) * 0.5,
          }, start)
        })
      })
    }

    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(connect)
    })

    return () => {
      cancelAnimationFrame(frame)
      media.revert()
    }
  }, [])

  return ref
}
