// Ordem de inicialização. O HTML já está na página (src/sections/*.html, montado pelo vite.config.js) e o CSS não
// entra por aqui: ele vem por <link> no index.html (src/styles/site.css), senão no dev do Vite a página aparece crua
// por um instante a cada recarregamento.
//   1. as seções presas, na ordem da página: o túnel (cena em Three.js + percurso) e o método
//   2. as animações das outras seções e a nav
//   3. o Lenis por último: nascido antes dos pins, ele guarda a altura antiga e a página trava no meio
// Cada módulo confere se a seção dele existe: tirar uma seção é apagar a linha dela no index.html.
// window.__margem guarda o percurso, a cena e o Lenis, para conferir uma posição do túnel pelo console.
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { criarCena } from './motion/cena.js'
import { criarPercurso } from './motion/percurso.js'
import { estudio } from './motion/estudio.js'
import { servicos } from './motion/servicos.js'
import { metodo } from './motion/metodo.js'
import { carrosseis } from './motion/carrosseis.js'
import { indice } from './motion/indice.js'
import { contato } from './motion/contato.js'
import { criarSuave } from './motion/suave.js'
import { nav } from './motion/nav.js'

gsap.registerPlugin(ScrollTrigger)
const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches

// pins primeiro (túnel e método), na ordem da página; Lenis por último
const tunel = document.querySelector('.tunel')
// Versão estática (sem WebGL): celular pequeno por padrão (?3d=1 força o túnel, para testar) e qualquer aparelho
// que recuse o WebGL ou perca o contexto. Os cases viram uma lista de fotos inteiras, sem a rolagem presa.
const params = new URLSearchParams(location.search)
const celular = matchMedia('(max-width: 700px) and (pointer: coarse)').matches
const estatico = !!tunel && (params.get('3d') === '0' || (celular && params.get('3d') !== '1'))
function irParaEstatico() {
  if (!tunel) return
  ScrollTrigger.getAll().filter((st) => st.trigger === tunel).forEach((st) => st.kill(true))
  tunel.classList.add('tunel--estatico')
  tunel.querySelectorAll('.caso__foto').forEach((img) => { img.hidden = false })
  tunel.querySelectorAll('.caso, .caso *, .tunel__hero, .tunel__fundo').forEach((el) => el.removeAttribute('style'))
  tunel.querySelectorAll('.caso__num').forEach((el, i, todos) => { el.textContent = `0${i + 1} / 0${todos.length}` })
  ScrollTrigger.refresh()
}
const cena = tunel && !estatico ? criarCena(tunel, { reduzido, aoFalhar: irParaEstatico }) : null
const percurso = cena ? criarPercurso(tunel, cena) : null
if (tunel && !cena) irParaEstatico()
estudio({ reduzido })
servicos()
metodo()
carrosseis()
indice({ reduzido })
if (!reduzido) contato()
nav()

window.__margem = { percurso, cena, lenis: reduzido ? null : criarSuave() }

document.fonts?.ready.then(() => ScrollTrigger.refresh())
