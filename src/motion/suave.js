// Lenis ligado ao ticker do GSAP. Criar depois dos pins (ou chamar lenis.resize()),
// senão o Lenis guarda o limite de rolagem antigo e a página trava no meio.
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

export function criarSuave() {
  const lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.9, anchors: true })
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((t) => lenis.raf(t * 1000))
  gsap.ticker.lagSmoothing(0)
  ScrollTrigger.addEventListener('refresh', () => lenis.resize())
  return lenis
}
