/** Geometría de una hoja cuya esquina inferior derecha se lleva a otro punto. */
export type P = readonly [number, number]
export type Pliegue = {
  /** Lo que sigue pegado de la página. */
  queda: P[]
  /** El trozo levantado, ya doblado hacia dentro. */
  solapa: P[]
  /** Lo que queda al descubierto. */
  hueco: P[]
  /** Un punto del doblez y la dirección que va de la esquina al dedo. */
  centro: P
  normal: P
  /** Distancia del doblez a la punta. */
  largo: number
  reflejar: (p: P) => P
}

/** Ruido fijo por posición: el borde gastado no tiembla al arrastrar. */
const ruido = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453
  return s - Math.floor(s)
}

/** Recorta un polígono y se queda con el lado al que apunta `n`. */
function mitad(pol: readonly P[], c: P, n: P): P[] {
  const lado = (p: P) => (p[0] - c[0]) * n[0] + (p[1] - c[1]) * n[1]
  const salida: P[] = []
  pol.forEach((a, i) => {
    const b = pol[(i + 1) % pol.length]
    const da = lado(a)
    const db = lado(b)
    if (da >= 0) salida.push(a)
    if (da >= 0 !== db >= 0) {
      const u = da / (da - db)
      salida.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u])
    }
  })
  return salida
}

/** Borde de una pegatina con años: mordido, y con la punta roma. */
function gastado(pol: readonly P[], W: number, H: number): P[] {
  const salida: P[] = []
  pol.forEach((a, i) => {
    const b = pol[(i + 1) % pol.length]
    const punta = a[0] === W && a[1] === H
    if (punta) salida.push([W - 0.5, H - 13], [W - 1.5, H - 8], [W - 4, H - 4], [W - 8, H - 1.5], [W - 13, H - 0.5])
    else salida.push(a)
    const abajo = a[1] === H && b[1] === H
    const derecha = a[0] === W && b[0] === W
    if (!abajo && !derecha) return
    const eje = abajo ? 0 : 1
    const tope = abajo ? W : H
    const signo = Math.sign(b[eje] - a[eje])
    const paso = 6
    for (let k = signo > 0 ? Math.floor(a[eje] / paso) + 1 : Math.ceil(a[eje] / paso) - 1; signo > 0 ? k * paso < b[eje] : k * paso > b[eje]; k += signo) {
      const v = k * paso
      if (tope - v < 15) continue
      const n = ruido(k + (abajo ? 0 : 500))
      const dentro = n > 0.86 ? 3.4 : n * 1.5
      salida.push(abajo ? [v, H - dentro] : [W - dentro, v])
    }
  })
  return salida
}

export function plegar(W: number, H: number, punta: P): Pliegue | null {
  const dx = punta[0] - W
  const dy = punta[1] - H
  const d = Math.hypot(dx, dy)
  if (d < 3) return null
  const normal: P = [dx / d, dy / d]
  const centro: P = [W + dx / 2, H + dy / 2]
  const pagina: P[] = [[0, 0], [W, 0], [W, H], [0, H]]
  const reflejar = (p: P): P => {
    const s = 2 * ((p[0] - centro[0]) * normal[0] + (p[1] - centro[1]) * normal[1])
    return [p[0] - s * normal[0], p[1] - s * normal[1]]
  }
  const hueco = mitad(pagina, centro, [-normal[0], -normal[1]])
  return { queda: mitad(pagina, centro, normal), hueco, solapa: gastado(hueco, W, H).map(reflejar), centro, normal, largo: d / 2, reflejar }
}

export const recorte = (pol: readonly P[]) => `polygon(${pol.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`

export const reposo = (W: number, H: number): P => [W - 42, H - 36]
export const apretada = (W: number, H: number): P => [W - 92, H - 84]
export const abierta = (W: number, H: number): P => [-W * 0.95, -H * 0.72]
const RACHA = 2.8
/** Ráfaga de viento sobre la esquina: lo que se aparta la punta a los `t` segundos. Acaba donde empezó. */
export function viento(t: number): P {
  if (t <= 0 || t >= RACHA) return [0, 0]
  const fuerza = Math.sin((Math.PI * t) / RACHA) ** 1.5
  return [-fuerza * (11 + 7 * Math.sin(t * 12)), -fuerza * (9 + 7 * Math.sin(t * 12 + 1.1))]
}

/** Cuánto se ha levantado, de 0 (reposo) a 1 (abierta). */
export function avance(W: number, H: number, p: P) {
  const a = reposo(W, H)
  const b = abierta(W, H)
  const v: P = [b[0] - a[0], b[1] - a[1]]
  return Math.min(1, Math.max(0, ((p[0] - a[0]) * v[0] + (p[1] - a[1]) * v[1]) / (v[0] ** 2 + v[1] ** 2)))
}

const MOTAS = Array.from({ length: 150 }, (_, i) => ({ x: ruido(i + 1) ** 1.6, y: ruido(i + 301) ** 1.6, r: 0.4 + ruido(i + 601) * 1.1, o: 0.1 + ruido(i + 901) * 0.22 }))

const trazar = (x: CanvasRenderingContext2D, pol: readonly P[]) => {
  x.beginPath()
  pol.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)))
  x.closePath()
}

/** Papel de debajo. Debe coincidir con .cp-debajo en pegatina.css. */
const PAPEL = '#f9eed8'

/** Dibuja el reverso de la pegatina. `flecha` (0 a 1) enseña hacia dónde tirar; `tapar` pinta también el papel de debajo. */
export function pintarSolapa(x: CanvasRenderingContext2D, W: number, H: number, f: Pliegue, flecha: number, tapar: boolean) {
  const giro = Math.atan2(f.normal[1], f.normal[0])
  const banda = (a: number, b: number, colores: readonly (readonly [number, string])[]) => {
    const g = x.createLinearGradient(f.centro[0] + f.normal[0] * a, f.centro[1] + f.normal[1] * a, f.centro[0] + f.normal[0] * b, f.centro[1] + f.normal[1] * b)
    for (const [t, c] of colores) g.addColorStop(t, c)
    return g
  }
  // Sombra en lo que queda al descubierto.
  x.save()
  trazar(x, f.hueco)
  x.clip()
  if (tapar) {
    x.fillStyle = PAPEL
    x.fillRect(0, 0, W, H)
  }
  const s = Math.min(70, f.largo * 0.9)
  x.fillStyle = banda(-s, 0, [[0, 'rgb(60 30 10 / 0)'], [1, 'rgb(60 30 10 / .42)']])
  x.fillRect(0, 0, W, H)
  x.restore()

  x.save()
  trazar(x, f.solapa)
  x.shadowColor = 'rgb(20 5 30 / .45)'
  x.shadowBlur = Math.min(26, 8 + f.largo * 0.12)
  x.shadowOffsetY = 2
  x.fillStyle = '#f6eedd'
  x.fill()
  x.shadowColor = 'transparent'
  x.clip()
  // El papel se comba junto al doblez y vuelve a quedar plano.
  const curva = Math.min(150, f.largo)
  x.fillStyle = banda(0, curva, [[0, '#fffaf0'], [0.1, '#e9dcc3'], [0.24, '#cbb996'], [0.5, '#e6dac1'], [0.8, '#f7f0e0'], [1, '#f6eedd']])
  x.fillRect(-W, -H, W * 3, H * 3)
  // Restos de pegamento y polvo, más juntos cerca de la punta.
  for (const m of MOTAS) {
    const [a, b] = f.reflejar([W - m.x * W, H - m.y * H * 0.6])
    x.fillStyle = `rgb(120 92 58 / ${m.o})`
    x.beginPath()
    x.arc(a, b, m.r, 0, 7)
    x.fill()
  }
  // Arrugas de haberla levantado antes.
  for (const [lejos, largo, o] of [[11, 26, 0.3], [17, 40, 0.22], [58, 110, 0.13]] as const) {
    x.save()
    x.translate(f.centro[0] + f.normal[0] * (f.largo - lejos), f.centro[1] + f.normal[1] * (f.largo - lejos))
    x.rotate(giro)
    for (const [dx, c] of [[0, `rgb(110 82 48 / ${o})`], [-1.2, `rgb(255 255 255 / ${o * 2})`]] as const) {
      x.strokeStyle = c
      x.lineWidth = 1
      x.beginPath()
      x.moveTo(dx, -largo / 2)
      x.quadraticCurveTo(dx + 4, 0, dx - 1, largo / 2)
      x.stroke()
    }
    x.restore()
  }
  if (flecha > 0) {
    const medio = f.largo * 0.5
    x.translate(f.centro[0] + f.normal[0] * medio, f.centro[1] + f.normal[1] * medio)
    x.rotate(giro)
    x.lineWidth = 3.5
    x.lineCap = x.lineJoin = 'round'
    for (const [dx, o] of [[-6, 0.45], [6, 0.9]] as const) {
      x.strokeStyle = `rgb(74 34 92 / ${o * flecha})`
      x.beginPath()
      x.moveTo(dx - 4, -8)
      x.lineTo(dx + 4, 0)
      x.lineTo(dx - 4, 8)
      x.stroke()
    }
  }
  x.restore()
  // Canto del papel.
  trazar(x, f.solapa)
  x.strokeStyle = 'rgb(255 255 255 / .55)'
  x.lineWidth = 0.8
  x.stroke()
}
