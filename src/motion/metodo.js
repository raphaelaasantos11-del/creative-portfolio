// Método: a tira de quadros desliza presa ao scroll; o quadro do meio é a etapa ativa da régua.
// Qualquer número de quadros (src/sections/metodo.html), um por etapa da régua, na mesma ordem.
import { gsap } from 'gsap'

export function metodo() {
  const secao = document.querySelector('.metodo')
  if (!secao) return
  const janela = secao.querySelector('.metodo__janela')
  const tira = secao.querySelector('.metodo__tira')
  const quadros = tira ? [...tira.children] : []
  if (!janela || !quadros.length) return
  const etapas = [...secao.querySelectorAll('.etapa')]
  // no celular a frase de cada etapa volta para a borda da régua: --i é a posição da etapa
  etapas.forEach((e, i) => e.style.setProperty('--i', i))
  const fio = secao.querySelector('.regua__fio i')
  let ativa = -1

  // x da tira para o quadro k (contínuo) ficar no centro da janela
  const xPara = (k) => {
    const w = quadros[0].offsetWidth
    const jw = janela.offsetWidth
    const min = jw - w * quadros.length
    // a tira inteira cabe na janela (poucos quadros): fica parada, alinhada à esquerda como o título
    if (min >= 0) return 0
    return Math.max(min, Math.min(0, jw / 2 - (k + 0.5) * w))
  }

  function aplicar(p) {
    const k = p * (quadros.length - 1)
    gsap.set(tira, { x: xPara(k) })
    if (fio) gsap.set(fio, { scaleX: p })
    quadros.forEach((q, i) => {
      const d = Math.min(1, Math.abs(i - k))
      q.style.opacity = 1 - d * 0.28
    })
    const a = Math.round(k)
    if (a !== ativa) {
      ativa = a
      etapas.forEach((e, i) => e.classList.toggle('ativa', i === a))
    }
  }
  aplicar(0)

  gsap.timeline({
    scrollTrigger: {
      trigger: secao, pin: true, start: 'top top',
      end: () => '+=' + Math.round(window.innerHeight * 2.6),
      scrub: true, invalidateOnRefresh: true,
      onUpdate: (st) => aplicar(st.progress),
      onRefresh: (st) => aplicar(st.progress),
    },
  })
}
