// Túnel de trabalhos em Three.js: planos simples com textura, espalhados num túnel ao longo de -z.
// A câmera anda pelo túnel (estado.z, controlado pelo scroll) e se desloca um pouco com o cursor.
// Os projetos em destaque ficam na parede e são puxados para o centro (estado.puxar[i]) até cobrir a tela.
//
// Tudo vem do HTML (src/sections/tunel.html): as fotos das paredes são os <img> de .tunel__paredes (qualquer
// quantidade; a proporção de cada plano é a do arquivo) e os destaques são os <img class="caso__foto"> dos cases, na
// ordem. O túnel cresce com o número de cases: um a cada 19 unidades de profundidade, e as paredes acompanham.
// A cor do fundo e da neblina é a --cor-fundo de tokens.css.
import {
  WebGLRenderer, Scene, PerspectiveCamera, PlaneGeometry, MeshBasicMaterial, Mesh,
  Texture, SRGBColorSpace, Color, Fog, LinearMipmapLinearFilter,
} from 'three'

export const Z_INICIO = 6
export const DESTAQUE = { w: 6, h: 4 }
// profundidade do case i: o primeiro em -14, um a cada 19; o túnel termina 25 depois do último
const profundidade = (i) => -14 - 19 * i
// planos de parede por unidade de profundidade (78 na demo, com 4 cases)
const DENSIDADE = 78 / 105.5
// onde cada destaque espera na parede antes de ser puxado: [ângulo (rad), raio], alternando os lados
const PAREDE = [[0.35, 3.6], [2.75, 3.7], [-0.55, 3.6], [3.75, 3.7]]

// quando o arquivo de uma <img> chega (sempre depois de a cena terminar de montar; arquivo que falta é pulado)
function aoCarregar(img, fn) {
  if (img.complete && img.naturalWidth) queueMicrotask(fn)
  else img.addEventListener('load', fn, { once: true })
}

// a --cor-fundo dos tokens, como o navegador a entende
function corDoFundo() {
  const sonda = document.createElement('i')
  sonda.hidden = true
  sonda.style.color = 'var(--cor-fundo)'
  document.body.append(sonda)
  const cor = getComputedStyle(sonda).color
  sonda.remove()
  return cor
}

// passo pela lista de fotos sem cair num ciclo curto (11, ou o próximo número sem divisor comum com o tamanho)
function passoDaLista(n) {
  const mdc = (a, b) => (b ? mdc(b, a % b) : a)
  let p = 11
  while (n > 1 && mdc(p, n) !== 1) p++
  return p
}

// pseudoaleatório com semente, para o túnel ser sempre o mesmo
function sorteio(semente) {
  let s = semente
  return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x6d2b79f5 | 0) >>> 0) / 4294967296
}

const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const mix = (a, b, t) => a + (b - a) * t

// desfoque barato: viés de mipmap por plano (longe e muito perto ficam macios, como profundidade de campo)
function comDesfoque(mat, ativo = true) {
  if (!ativo) { mat.userData.vies = { value: 0 }; return mat }
  mat.userData.vies = { value: 0 }
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uVies = mat.userData.vies
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uVies;')
      .replace('#include <map_fragment>', 'vec4 sampledDiffuseColor = texture2D( map, vMapUv, uVies );\ndiffuseColor *= sampledDiffuseColor;')
  }
  return mat
}

// celular e tablet pequeno: cena mais leve (sem antialias, sem o viés de mipmap, texturas reduzidas, menos pixels)
const leve = () => matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600

// o navegador pode recusar WebGL, perder o contexto (iOS faz isso com pouca memória) ou falhar num shader:
// em qualquer caso o túnel sai de cena e o site continua em versão estática (ver .tunel--estatico em tunel.css)
export function criarCena(secao, opcoes) {
  try {
    return montar(secao, opcoes)
  } catch (erro) {
    console.warn('[creative] WebGL indisponível, usando a versão estática', erro)
    return null
  }
}

// reduz a foto antes de virar textura (memória de vídeo do iPhone é curta)
function reduzida(img, max) {
  const maior = Math.max(img.naturalWidth, img.naturalHeight)
  if (maior <= max) return img
  const k = max / maior
  const c = document.createElement('canvas')
  c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k)
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  return c
}

function montar(secao, { reduzido, aoFalhar }) {
  const movel = leve()
  const canvas = secao.querySelector('.tunel__cena')
  const pecas = [...secao.querySelectorAll('.tunel__paredes img')]
  const fotos = [...secao.querySelectorAll('.caso')].map((c) => c.querySelector('.caso__foto'))
  // em tela vertical (celular) cada case usa a versão -m da foto: os slides em grade, que ficam bem maiores
  if (innerWidth / innerHeight < 0.8) fotos.forEach((img) => { if (img?.dataset.movel) img.src = img.dataset.movel })
  const PROF_DESTAQUES = fotos.map((_, i) => profundidade(i))
  const Z_FIM = profundidade(fotos.length - 1) - 25
  const FUNDO = corDoFundo()

  const renderer = new WebGLRenderer(movel ? { canvas, antialias: false } : { canvas, antialias: true, powerPreference: 'high-performance' })
  let caiu = false
  function falhar() {
    if (caiu) return
    caiu = true
    secao.classList.add('tunel--estatico')
    canvas.remove()
    aoFalhar?.()
  }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); falhar() })
  renderer.debug.onShaderError = falhar
  renderer.setClearColor(FUNDO)
  renderer.outputColorSpace = SRGBColorSpace

  const scene = new Scene()
  scene.background = new Color(FUNDO)
  scene.fog = new Fog(FUNDO, 9, 44)

  const camera = new PerspectiveCamera(50, 1, 0.1, 120)
  const maxAniso = renderer.capabilities.getMaxAnisotropy()

  // uma textura por <img>, compartilhada entre os planos que a usam; quando ela chega, cada plano ganha a proporção
  // da foto (aoMedir) e aparece
  function textura(img, mats, aoMedir) {
    aoCarregar(img, () => {
      const t = new Texture(movel ? reduzida(img, mats.length > 1 || mats[0]?.userData.parede ? 640 : 1280) : img)
      t.colorSpace = SRGBColorSpace
      t.anisotropy = Math.min(4, maxAniso)
      t.minFilter = LinearMipmapLinearFilter
      t.needsUpdate = true
      aoMedir?.(t, img.naturalWidth / img.naturalHeight)
      for (const mat of mats) {
        mat.map = t
        mat.needsUpdate = true
        mat.userData.carregado = true
      }
      pedir()
    })
  }
  const cacheMat = new Map()
  function material(img) {
    const m = comDesfoque(new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, fog: true, depthWrite: false }), !movel)
    m.userData.parede = true
    if (!cacheMat.has(img)) cacheMat.set(img, [])
    cacheMat.get(img).push(m)
    return m
  }

  // planos do túnel: cada peça entra 2 a 3 vezes ao longo do caminho, em ângulos diferentes
  const rnd = sorteio(41)
  const geo = new PlaneGeometry(1, 1)
  const planos = []
  const N = pecas.length ? Math.round((3.5 - Z_FIM + 6) * DENSIDADE) : 0
  const passo = passoDaLista(pecas.length)
  for (let i = 0; i < N; i++) {
    const p = pecas[(i * passo) % pecas.length]
    let ang = i * 2.39996 + (rnd() - 0.5) * 0.5
    // as primeiras peças fogem do canto inferior esquerdo, onde fica o wordmark
    const a = ((ang % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)
    if (i < 10 && a > 2.9 && a < 5.0) ang += 2.1
    const raio = 3.5 + rnd() * 2.1
    const z = 3.5 - i * ((3.5 - Z_FIM + 6) / N) + (rnd() - 0.5) * 0.8
    const alt = 1.05 + rnd() * 1.15
    const mat = material(p)
    const m = new Mesh(geo, mat)
    m.scale.set(alt, alt, 1)
    m.userData = { ang, raio, z, alt }
    m.renderOrder = 1
    scene.add(m)
    planos.push(m)
  }
  // a largura de cada plano sai da proporção da foto
  for (const [img, mats] of cacheMat) {
    textura(img, mats, (t, prop) => {
      for (const m of planos) if (mats.includes(m.material)) m.scale.x = m.userData.alt * prop
    })
  }

  // destaques: começam na parede, como os outros, e são puxados para o centro. O plano é sempre 3:2; uma foto de
  // outra proporção é cortada no meio, como object-fit: cover
  const destaques = fotos.map((img, i) => {
    const mat = comDesfoque(new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, fog: true, depthWrite: false }), !movel)
    if (img) {
      textura(img, [mat], (t, prop) => {
        const alvo = DESTAQUE.w / DESTAQUE.h
        if (prop > alvo) t.repeat.set(alvo / prop, 1)
        else t.repeat.set(1, prop / alvo)
        t.offset.set((1 - t.repeat.x) / 2, (1 - t.repeat.y) / 2)
      })
    }
    const m = new Mesh(new PlaneGeometry(DESTAQUE.w, DESTAQUE.h), mat)
    const [ang, raio] = PAREDE[i % PAREDE.length]
    m.userData = { z: PROF_DESTAQUES[i], ang, raio }
    m.renderOrder = 2
    scene.add(m)
    return m
  })

  const estado = {
    z: Z_INICIO,
    puxar: fotos.map(() => 0),
  }
  const cam = { z: Z_INICIO, x: 0, y: 0 }
  const cursor = { x: 0, y: 0, alvoX: 0, alvoY: 0 }
  let esticar = { x: 1.45, y: 1 }
  let largura = 1, altura = 1

  // distância em que o destaque cobre a tela (desktop) ou ocupa a largura (celular)
  function distanciaDestaque() {
    const t = Math.tan((camera.fov * Math.PI) / 360)
    const asp = camera.aspect
    if (asp < 0.8) return DESTAQUE.w / (0.9 * 2 * t * asp)
    return 0.94 * Math.min(DESTAQUE.h / (2 * t), DESTAQUE.w / (2 * t * asp))
  }

  function tamanho() {
    largura = canvas.clientWidth; altura = canvas.clientHeight
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, movel ? 1.5 : 2))
    renderer.setSize(largura, altura, false)
    camera.aspect = largura / altura
    const retrato = camera.aspect < 0.8
    camera.fov = retrato ? 62 : 50
    esticar = retrato ? { x: 0.72, y: 1.55 } : { x: 1.45, y: 1 }
    camera.updateProjectionMatrix()
    pedir()
  }

  function posicionar() {
    // enquanto um case está aberto, o resto do túnel recua
    const recuo = 1 - Math.max(0, ...estado.puxar) * 0.88
    for (const m of planos) {
      const { ang, raio, z } = m.userData
      const x = Math.cos(ang) * raio * esticar.x
      const y = Math.sin(ang) * raio * esticar.y
      m.position.set(x, y, z)
      // inclina para o eixo, como parede de túnel
      m.rotation.set(Math.sin(ang) * 0.28, -Math.cos(ang) * 0.32, 0)
      const d = cam.z - z
      const vis = suave(0.4, 2.2, d) * recuo * (m.material.userData.carregado ? 1 : 0)
      m.material.opacity = vis
      m.visible = d > 0.2 && vis > 0.01
      m.material.userData.vies.value = d < 6 ? (6 - d) * 0.45 : d > 22 ? Math.min(3, (d - 22) * 0.12) : 0
    }
    destaques.forEach((m, i) => {
      const p = estado.puxar[i]
      const e = p * p * (3 - 2 * p)
      const { ang, raio, z } = m.userData
      m.position.set(
        mix(Math.cos(ang) * raio * esticar.x, 0, e),
        mix(Math.sin(ang) * raio * esticar.y, 0, e),
        z,
      )
      const s = mix(0.36, 1, e)
      m.scale.set(s, s, 1)
      m.rotation.set(mix(Math.sin(ang) * 0.28, 0, e), mix(-Math.cos(ang) * 0.32, 0, e), 0)
      const d = cam.z - z
      const vis = suave(0.35, 1.6, d) * (m.material.userData.carregado ? 1 : 0)
      m.material.opacity = vis
      m.visible = d > 0.2 && vis > 0.01
      m.material.userData.vies.value = e > 0.5 ? 0 : d > 22 ? Math.min(3, (d - 22) * 0.12) : 0
      m.renderOrder = e > 0.01 ? 3 : 2
    })
  }

  // render só quando algo muda
  let pedido = false
  let verificados = 0
  function pedir() { if (!pedido) { pedido = true; requestAnimationFrame(quadro) } }

  function quadro() {
    pedido = false
    const k = reduzido ? 1 : 0.14
    cam.z += (estado.z - cam.z) * k
    // perto de um destaque o cursor quase não mexe, para a foto não descobrir a borda
    const preso = Math.max(0, ...estado.puxar)
    const forca = reduzido ? 0 : 1 - preso * 0.92
    cursor.x += (cursor.alvoX - cursor.x) * 0.06
    cursor.y += (cursor.alvoY - cursor.y) * 0.06
    cam.x = cursor.x * 0.55 * forca
    cam.y = cursor.y * 0.35 * forca
    camera.position.set(cam.x, cam.y, cam.z)
    camera.lookAt(cam.x * 0.3, cam.y * 0.3, cam.z - 12)
    if (caiu) return
    posicionar()
    try { renderer.render(scene, camera) } catch (e) { falhar(); return }
    // rede de segurança contra a "tela preta" do iOS: no começo do túnel o fundo é o papel claro; se o canvas
    // sai preto sem dar erro, o túnel sai de cena e entra a versão estática
    if (verificados < 3 && estado.z > Z_INICIO - 0.5) {
      verificados++
      try {
        const gl = renderer.getContext(), px = new Uint8Array(4)
        gl.readPixels(gl.drawingBufferWidth >> 1, 4, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
        if (px[0] + px[1] + px[2] < 24) { falhar(); return }
      } catch (e) { /* sem leitura: segue */ }
    }
    const parado = Math.abs(estado.z - cam.z) < 0.001 &&
      Math.abs(cursor.alvoX - cursor.x) < 0.001 && Math.abs(cursor.alvoY - cursor.y) < 0.001
    if (!parado) pedir()
  }

  if (!reduzido && matchMedia('(pointer: fine)').matches) {
    window.addEventListener('pointermove', (e) => {
      cursor.alvoX = (e.clientX / window.innerWidth) * 2 - 1
      cursor.alvoY = -((e.clientY / window.innerHeight) * 2 - 1)
      pedir()
    }, { passive: true })
  }
  window.addEventListener('resize', tamanho)
  tamanho()

  return { estado, pedir, distanciaDestaque, profundidades: PROF_DESTAQUES, zFim: Z_FIM, camera, destaques }
}
