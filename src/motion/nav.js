// Nav: some ao rolar para baixo (não cobre títulos nem filtros) e volta ao rolar para cima,
// com um véu na cor do fundo atrás quando reaparece no meio da página.
export function nav() {
  const el = document.querySelector('.nav')
  if (!el) return
  let ultimo = window.scrollY
  const limite = () => window.innerHeight * 0.5
  function aoRolar() {
    const y = window.scrollY
    const d = y - ultimo
    if (Math.abs(d) < 4) return
    el.classList.toggle('nav--escondida', d > 0 && y > limite())
    el.classList.toggle('nav--solta', y > limite())
    ultimo = y
  }
  window.addEventListener('scroll', aoRolar, { passive: true })
  // foco pelo teclado traz a nav de volta
  el.addEventListener('focusin', () => el.classList.remove('nav--escondida'))
}
