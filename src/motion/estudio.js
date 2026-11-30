// Estúdio: palavras do manifesto sobem em sequência; os fios da margem se desenham ligando nota e palavra.
// Tudo vem de src/sections/estudio.html: cada nota da margem (data-nota="N") ganha um fio até a palavra com
// data-ancora="N" do manifesto (toda nota precisa da palavra dela, senão fica fora do lugar). Os fios (<path>)
// são criados aqui. No celular (até 760 px) as notas viram uma lista embaixo do texto, sem fios.
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

function quebrarPalavras(el) {
  const pecas = []
  for (const no of [...el.childNodes]) {
    if (no.nodeType === Node.COMMENT_NODE) { no.remove(); continue }
    if (no.nodeType === Node.TEXT_NODE) {
      const frag = document.createDocumentFragment()
      for (const parte of no.textContent.split(/(\s+)/)) {
        if (!parte) continue
        if (/^\s+$/.test(parte)) { frag.append(' '); continue }
        const s = document.createElement('span')
        s.className = 'palavra'
        s.textContent = parte
        frag.append(s)
        pecas.push(s)
      }
      no.replaceWith(frag)
    } else {
      pecas.push(no)
    }
  }
  return pecas
}

export function estudio({ reduzido }) {
  const secao = document.querySelector('.estudio')
  if (!secao) return
  const manifesto = secao.querySelector('.estudio__manifesto')
  const margem = secao.querySelector('.estudio__margem')
  const svg = secao.querySelector('.estudio__fios')
  const desktop = matchMedia('(min-width: 761px)')
  // pares nota → palavra, na ordem das notas
  const pares = [...secao.querySelectorAll('.nota')]
    .map((nota) => ({ nota, ancora: secao.querySelector(`[data-ancora="${nota.dataset.nota}"]`) }))
    .filter((p) => p.ancora && margem && svg)
  const notas = pares.map((p) => p.nota)
  const ancoras = pares.map((p) => p.ancora)
  const fios = pares.map(() => svg.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'path')))
  if (!manifesto) return

  // as palavras viram spans (para medir o fim de cada linha e para a animação)
  const palavras = quebrarPalavras(manifesto)
  const itens = [...manifesto.children]

  // fim da linha onde está a palavra-âncora: o fio sai dali e não corta o texto
  function fimDaLinha(a) {
    const t = a.getBoundingClientRect()
    let dir = t.right
    for (const it of itens) {
      const r = it.getBoundingClientRect()
      if (Math.abs(r.top + r.height / 2 - (t.top + t.height / 2)) < t.height * 0.4) dir = Math.max(dir, r.right)
    }
    return dir
  }

  // posiciona cada nota na altura da sua palavra e desenha a curva entre elas
  function medir() {
    if (!desktop.matches || !pares.length) return
    const base = secao.getBoundingClientRect()
    const m = margem.getBoundingClientRect()
    ancoras.forEach((a, i) => {
      const r = a.getBoundingClientRect()
      const y1 = r.top - base.top + r.height * 0.55
      const x1 = fimDaLinha(a) - base.left + 18
      const y2 = y1 - r.height * 0.2
      notas[i].style.top = `${y2 - (m.top - base.top)}px`
      const x2 = m.left - base.left + m.width * 0.09 - 14
      const meio = x1 + (x2 - x1) * 0.5
      fios[i].setAttribute('d', `M${x1} ${y1}C${meio} ${y1 + 26} ${meio} ${y2} ${x2} ${y2}`)
      const len = fios[i].getTotalLength()
      fios[i].style.strokeDasharray = len
      fios[i].dataset.len = len
    })
  }
  medir()
  if (pares.length) ScrollTrigger.addEventListener('refreshInit', medir)
  document.fonts?.ready.then(() => { medir(); ScrollTrigger.refresh() })

  if (reduzido) return
  gsap.from(palavras, {
    yPercent: 45, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.022,
    scrollTrigger: { trigger: manifesto, start: 'top 78%' },
  })
  fios.forEach((f, i) => {
    gsap.fromTo(f, { strokeDashoffset: () => +f.dataset.len || 400 }, {
      strokeDashoffset: 0, ease: 'none',
      scrollTrigger: { trigger: ancoras[i], start: 'top 80%', end: 'top 45%', scrub: true, invalidateOnRefresh: true },
    })
    gsap.from(notas[i], {
      opacity: 0, x: -10, duration: 0.5, ease: 'power2.out',
      scrollTrigger: { trigger: ancoras[i], start: 'top 50%', toggleActions: 'play none none reverse' },
    })
  })
  const equipe = secao.querySelector('.estudio__equipe')
  if (equipe) gsap.from(equipe.querySelectorAll('li'), {
    scale: 0, duration: 0.5, ease: 'back.out(2)', stagger: 0.06,
    scrollTrigger: { trigger: equipe, start: 'top 90%' },
  })
}
