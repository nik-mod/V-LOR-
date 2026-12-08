import type { RefObject } from 'react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(useGSAP, ScrollTrigger)

function hasSeenHero() {
  try {
    return sessionStorage.getItem('velor-hero-seen') === 'true'
  } catch {
    return false
  }
}

export function useHeroMotion(scope: RefObject<HTMLElement | null>) {
  useGSAP(() => {
    const root = scope.current
    const stage = root?.querySelector<HTMLElement>('.hero')
    if (!root || !stage) return

    const media = gsap.matchMedia()
    media.add(
      {
        motion: '(prefers-reduced-motion: no-preference)',
        desktop: '(min-width: 831px) and (pointer: fine) and (hover: hover)',
      },
      ({ conditions }) => {
        if (!conditions?.motion) return

        const entrance = gsap.timeline({
          defaults: { ease: 'power3.out' },
          onComplete: () => {
            try {
              sessionStorage.setItem('velor-hero-seen', 'true')
            } catch {
              // The entrance still works when browser storage is unavailable.
            }
          },
        })

        entrance
          .from('.entry-nav', { y: -9, opacity: 0.6, duration: 0.62, stagger: 0.035, clearProps: 'opacity,transform' }, 0)
          .from('.hero-backdrop', { opacity: 0.4, duration: 0.82 }, 0)
          .from('.portrait-reveal', { clipPath: 'inset(0 0 100% 0)', duration: 1.12, ease: 'power4.inOut' }, 0.06)
          .from('.portrait-image', { scale: 1.06, duration: 1.4 }, 0.13)
          .from('.floating-entry', { y: 18, opacity: 0, duration: 0.77, stagger: 0.115 }, 0.41)
          .from('.text-reveal', { yPercent: 112, duration: 0.88, stagger: 0.12 }, 0.57)
          .from(['.campaign-season', '.campaign-note'], { opacity: 0, y: 8, duration: 0.6, stagger: 0.08 }, 0.66)
          .from('.editorial-link', { x: 8, opacity: 0.55, duration: 0.54, stagger: 0.07 }, 0.73)
          .from('.hero-cta', { y: 8, opacity: 0.62, duration: 0.7 }, 0.92)

        if (hasSeenHero()) entrance.timeScale(2.8)

        const exit = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: '.hero-stage',
            start: 'top top',
            end: 'bottom 24%',
            scrub: true,
          },
        })
        exit
          .to('.portrait-scroll', { yPercent: 6, scale: 1.04 }, 0)
          .to('.hero-copy', { yPercent: -17 }, 0)

        if (!conditions.desktop) return

        const lenis = new Lenis({ duration: 0.95, smoothWheel: true, anchors: true })
        const tick = (time: number) => lenis.raf(time * 1000)
        lenis.on('scroll', ScrollTrigger.update)
        gsap.ticker.add(tick)

        const shift = [
          { selector: '.portrait-pointer', amount: 8 },
          { selector: '.print-study-inner', amount: -5 },
          { selector: '.print-detail-inner', amount: 11 },
        ].map(({ selector, amount }) => ({
          amount,
          x: gsap.quickTo(selector, 'x', { duration: 0.7, ease: 'power3.out' }),
          y: gsap.quickTo(selector, 'y', { duration: 0.7, ease: 'power3.out' }),
        }))

        const move = (event: PointerEvent) => {
          if (event.pointerType !== 'mouse') return
          const rect = stage.getBoundingClientRect()
          const x = (event.clientX - rect.left) / rect.width - 0.5
          const y = (event.clientY - rect.top) / rect.height - 0.5
          for (const layer of shift) {
            layer.x(x * layer.amount)
            layer.y(y * layer.amount)
          }
        }

        const reset = () => {
          for (const layer of shift) {
            layer.x(0)
            layer.y(0)
          }
        }

        stage.addEventListener('pointermove', move)
        stage.addEventListener('pointerleave', reset)
        return () => {
          stage.removeEventListener('pointermove', move)
          stage.removeEventListener('pointerleave', reset)
          gsap.ticker.remove(tick)
          lenis.destroy()
        }
      },
      root,
    )

    return () => media.revert()
  }, { scope })
}
