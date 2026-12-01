// Carrosséis completos: faixa horizontal com rolagem nativa (toque e trackpad), setas e arrastar com o mouse.
export function carrosseis() {
  document.querySelectorAll('.carrossel').forEach((car) => {
    const faixa = car.querySelector('.carrossel__faixa')
    if (!faixa) return
    car.querySelectorAll('[data-dir]').forEach((b) => {
      b.addEventListener('click', () => {
        faixa.scrollBy({ left: +b.dataset.dir * faixa.clientWidth * 0.8, behavior: 'smooth' })
      })
    })
    let x0 = 0, s0 = 0, ativo = false, moveu = false
    faixa.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') return
      ativo = true; moveu = false; x0 = e.clientX; s0 = faixa.scrollLeft
    })
    window.addEventListener('pointermove', (e) => {
      if (!ativo) return
      const dx = e.clientX - x0
      if (Math.abs(dx) > 4) { moveu = true; faixa.classList.add('arrastando') }
      if (moveu) faixa.scrollLeft = s0 - dx
    })
    window.addEventListener('pointerup', () => { ativo = false; faixa.classList.remove('arrastando') })
    faixa.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        faixa.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * faixa.clientWidth * 0.5, behavior: 'smooth' })
      }
    })
  })
}
