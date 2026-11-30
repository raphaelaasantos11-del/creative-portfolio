// O percurso do túnel preso ao scroll: a câmera entra, cada destaque sai da parede,
// cobre a tela e vira a abertura do case; a câmera atravessa a foto e segue.
// Uma linha do tempo só (scrub), em unidades relativas; a seção fica presa por TELAS_POR_UNIDADE × a duração dela,
// então cada case a mais (ou a menos) alonga (ou encurta) a rolagem na mesma medida: 11 telas com os 4 da demo.
// O "01 / 04" de cada case é escrito aqui, a partir da ordem e da quantidade de cases no HTML.
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Z_INICIO } from './cena.js'

gsap.registerPlugin(ScrollTrigger)

// a linha do tempo da demo (4 cases) dura DURACAO_DEMO e fica presa por 11 telas
const DURACAO_DEMO = 21.7533332
const TELAS_POR_UNIDADE = 11 / DURACAO_DEMO

export function criarPercurso(secao, cena) {
  const { estado, pedir, distanciaDestaque, profundidades, zFim: Z_FIM } = cena
  const casos = [...secao.querySelectorAll('.caso')]
  const hero = secao.querySelector('.tunel__hero')
  const fundo = secao.querySelector('.tunel__fundo')
  const progresso = secao.querySelector('.tunel__progresso')
  const barra = progresso?.querySelector('i')
  const pad = (n) => String(n).padStart(2, '0')
  casos.forEach((c, i) => {
    const num = c.querySelector('.caso__num')
    if (num) num.textContent = `${pad(i + 1)} / ${pad(casos.length)}`
  })
  // o que entra e sai em sequência em cada case: tudo menos a foto (ela é a textura do túnel)
  const partes = casos.map((c) => [...c.children].filter((el) => !el.classList.contains('caso__foto')))

  // a linha do tempo é montada primeiro e presa à rolagem no fim, quando a duração dela já é conhecida
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' }, onUpdate: pedir })

  // saída do hero: frase e wordmark somem enquanto a câmera entra
  if (hero) tl.to(hero, { autoAlpha: 0, y: -30, duration: 0.9, ease: 'power1.in' }, 0)
  if (progresso) tl.to(progresso, { opacity: 1, duration: 0.5 }, 0.4)

  let zAtual = Z_INICIO
  profundidades.forEach((zf, i) => {
    const puxar = { get v() { return estado.puxar[i] }, set v(x) { estado.puxar[i] = x } }
    const parada = () => zf + distanciaDestaque()
    // viaja até perto do destaque
    tl.to(estado, { z: zf + 10, duration: (zAtual - (zf + 10)) / 9 })
    // o destaque sai da parede e a câmera encosta
    tl.addLabel(`puxa${i}`)
    tl.to(puxar, { v: 1, duration: 1.3, ease: 'power2.inOut' })
    tl.to(estado, { z: parada, duration: 1.3, ease: 'power2.inOut' }, '<')
    tl.fromTo(partes[i], { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.06, ease: 'power2.out' }, '-=0.35')
    tl.fromTo(casos[i], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45 }, '<')
    // segura a abertura do case
    tl.addLabel(`caso${i}`)
    tl.to({}, { duration: 1 })
    tl.to(partes[i], { autoAlpha: 0, y: -16, duration: 0.3, stagger: 0.03, ease: 'power1.in' })
    tl.to(casos[i], { autoAlpha: 0, duration: 0.35 }, '<')
    // atravessa a foto
    tl.to(estado, { z: zf - 0.6, duration: 0.9, ease: 'power2.in' }, '-=0.15')
    tl.set(puxar, { v: 0 })
    zAtual = zf - 0.6
  })

  // fim do túnel. O centro do fundo vai em xPercent/yPercent: lido do CSS (translate -50%), o GSAP o guardaria em px,
  // medido antes de a fonte chegar, e a frase podia ficar alguns px fora do centro
  if (fundo) gsap.set(fundo, { xPercent: -50, yPercent: -50, x: 0, y: 0 })
  tl.to(estado, { z: Z_FIM + 8, duration: (zAtual - (Z_FIM + 8)) / 9 })
  if (fundo) tl.fromTo(fundo, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power2.out' }, '-=0.6')
  else tl.to({}, { duration: 0.6 }, '-=0.6')
  tl.addLabel('fim')
  tl.to({}, { duration: 0.6 })

  ScrollTrigger.create({
    animation: tl,
    trigger: secao,
    pin: true,
    start: 'top top',
    end: () => '+=' + Math.round(window.innerHeight * TELAS_POR_UNIDADE * tl.duration()),
    scrub: true,
    invalidateOnRefresh: true,
    onUpdate: (st) => barra && gsap.set(barra, { scaleX: st.progress }),
  })
  return tl
}
