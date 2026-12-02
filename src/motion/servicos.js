// Cards de serviço: o clique abre a janela com a descrição e o link do WhatsApp já com o serviço na mensagem.
const NUMEROS = ['5562993140658', '556292335852']
const mensagem = (servico) => `Oi! Vim pelo site da Creative e quero pedir um orçamento de: ${servico}.`
const link = (numero, servico) => `https://wa.me/${numero}?text=${encodeURIComponent(mensagem(servico))}`

export function servicos() {
  const janela = document.querySelector('.servico-janela')
  if (!janela) return
  const nome = janela.querySelector('.servico-janela__nome')
  const desc = janela.querySelector('.servico-janela__desc')
  const a1 = janela.querySelector('[data-orcamento]')
  const a2 = janela.querySelector('[data-orcamento-2]')
  let origem = null
  document.querySelectorAll('.cartao__btn').forEach((b) => {
    b.addEventListener('click', () => {
      origem = b
      const s = b.dataset.servico
      nome.textContent = s
      desc.textContent = b.dataset.desc
      a1.href = link(NUMEROS[0], s)
      a2.href = link(NUMEROS[1], s)
      if (typeof janela.showModal === 'function') janela.showModal()
      else janela.setAttribute('open', '')
      document.documentElement.style.overflow = 'hidden'
    })
  })
  // clique fora da janela fecha
  janela.addEventListener('click', (e) => { if (e.target === janela) janela.close() })
  janela.addEventListener('close', () => { document.documentElement.style.overflow = ''; origem?.focus() })
}
