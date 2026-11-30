// Índice: filtros de verdade, foto do projeto seguindo o cursor sobre a linha, linhas entrando em sequência.
// Tudo vem de src/sections/indice.html: as linhas (data-cat), os botões (data-filtro; "todos" mostra tudo) e a foto
// de cada linha (a <img class="linha__mini">, a mesma que aparece pequena no celular). A contagem é feita aqui.
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

export function indice({ reduzido }) {
  const secao = document.querySelector('.indice')
  if (!secao) return
  const linhas = [...secao.querySelectorAll('.linha')]
  const botoes = [...secao.querySelectorAll('[data-filtro]')]
  const conta = secao.querySelector('[data-conta]')
  const foto = secao.querySelector('.indice__foto')
  const img = foto?.querySelector('img')
  if (conta) conta.textContent = linhas.length

  botoes.forEach((b) => b.addEventListener('click', () => {
    const f = b.dataset.filtro
    botoes.forEach((o) => { const on = o === b; o.classList.toggle('pilula--tinta', on); o.setAttribute('aria-pressed', on) })
    const visiveis = []
    linhas.forEach((l) => {
      const mostra = f === 'todos' || l.dataset.cat === f
      l.classList.toggle('escondida', !mostra)
      if (mostra) visiveis.push(l)
    })
    if (conta) conta.textContent = visiveis.length
    if (!reduzido) gsap.fromTo(visiveis, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.45, stagger: 0.03, ease: 'power2.out' })
    ScrollTrigger.refresh()
  }))

  const lista = secao.querySelector('.indice__lista')
  if (!reduzido && lista && linhas.length) {
    gsap.from(linhas, {
      opacity: 0, y: 24, duration: 0.6, ease: 'power2.out', stagger: 0.04,
      scrollTrigger: { trigger: lista, start: 'top 82%' },
    })
  }

  if (!matchMedia('(pointer: fine)').matches || !lista || !img) return
  const vaiX = gsap.quickTo(foto, 'x', { duration: reduzido ? 0 : 0.55, ease: 'power3.out' })
  const vaiY = gsap.quickTo(foto, 'y', { duration: reduzido ? 0 : 0.55, ease: 'power3.out' })
  let primeira = true
  lista.addEventListener('pointermove', (e) => {
    if (primeira) { gsap.set(foto, { x: e.clientX + 140, y: e.clientY }); primeira = false }
    vaiX(e.clientX + 140); vaiY(e.clientY)
  })
  linhas.forEach((l) => l.addEventListener('pointerenter', () => {
    // a foto da linha: a miniatura dela (o src já vem resolvido para o endereço certo, no dev e no dist/)
    const src = l.querySelector('.linha__mini')?.src
    if (!src) return
    if (img.src !== src) img.src = src
    gsap.to(foto, { opacity: 1, scale: 1, rotation: gsap.utils.random(-5, 5), duration: 0.4, ease: 'power3.out', overwrite: 'auto' })
  }))
  lista.addEventListener('pointerleave', () => {
    gsap.to(foto, { opacity: 0, scale: 0.9, duration: 0.3, ease: 'power2.in', overwrite: 'auto' })
    primeira = true
  })
}
