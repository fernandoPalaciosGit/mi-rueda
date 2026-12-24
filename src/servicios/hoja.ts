import negrita from '@expo-google-fonts/nunito/700Bold/Nunito_700Bold.ttf?url'
import normal from '@expo-google-fonts/nunito/400Regular/Nunito_400Regular.ttf?url'
import { jsPDF } from 'jspdf'
import { AREAS, TOTAL } from '../data/areas'
import { concluir, type AreaConNota } from '../domain/conclusiones'
import type { Motivos, NotasCompletas, Registro } from '../domain/valoracion'
import { punto } from '../rueda/geometria'

/** Lo que se imprime. */
export interface Hoja {
  fecha: string
  notas: NotasCompletas
  motivos?: Motivos
  paso?: string
}

/** Los dos cortes de letra en base64. Sin ellos la hoja sale en Helvetica. */
export type Fuentes = readonly [normal: string, negrita: string]

const PASO = 360 / TOTAL
const MARGEN = 15
const ANCHO = 210 - MARGEN * 2
const DERECHA = MARGEN + ANCHO
const TINTA = '#1d1b20'
const GRIS = '#6f6a75'
const LINEA = '#c4bfc8'

const fechaLarga = (iso: string) => new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })
const lista = (xs: AreaConNota[]) => (xs.length ? xs.map((x) => `${x.area.nombre}, ${x.nota}`) : ['Todas las áreas están igual'])
/** La letra de la hoja no tiene emojis: saldrían como cuadros vacíos. */
const imprimible = (s: string) => s.replace(/\p{Extended_Pictographic}|\u200d|\ufe0f/gu, '').replace(/\s+/g, ' ').trim()

export async function cargarFuentes(): Promise<Fuentes> {
  const leer = async (url: string) => {
    const r = await fetch(url)
    if (!r.ok) throw new Error(`Fuente no disponible: ${r.status}`)
    let binario = ''
    for (const b of new Uint8Array(await r.arrayBuffer())) binario += String.fromCharCode(b)
    return btoa(binario)
  }
  return Promise.all([leer(normal), leer(negrita)])
}

function lienzo(fuentes?: Fuentes) {
  const pdf = new jsPDF({ compress: true })
  let familia = 'helvetica'
  if (fuentes) {
    familia = 'nunito'
    pdf.addFileToVFS('normal.ttf', fuentes[0]).addFont('normal.ttf', familia, 'normal')
    pdf.addFileToVFS('negrita.ttf', fuentes[1]).addFont('negrita.ttf', familia, 'bold')
  }
  const letra = (tam: number, peso: 'normal' | 'bold' = 'normal', color = TINTA) =>
    pdf.setFont(familia, peso).setFontSize(tam).setTextColor(color)
  const partir = (texto: string, ancho: number): string[] => pdf.splitTextToSize(imprimible(texto), ancho)
  return { pdf, letra, partir }
}
type Lienzo = ReturnType<typeof lienzo>

/** Rellena una porción de corona. Con r1 = 0 es un quesito. */
function porcion(pdf: jsPDF, cx: number, cy: number, r1: number, r2: number, i: number, color: string) {
  const arco = (r: number) => Array.from({ length: 24 }, (_, j) => punto(r, -90 + (i + j / 23) * PASO))
  const v = [...arco(r2), ...(r1 ? arco(r1).reverse() : [{ x: 0, y: 0 }])]
  pdf.setFillColor(color).lines(
    v.slice(1).map((p, j) => [p.x - v[j].x, p.y - v[j].y]),
    cx + v[0].x,
    cy + v[0].y,
    [1, 1],
    'F',
    true,
  )
}

/**
 * El color va en un aro fino y en tonos pastel: alegra la hoja, gasta poca tinta
 * y en una fotocopia en blanco y negro los anillos y los números se siguen leyendo.
 */
function rueda({ pdf, letra }: Lienzo, cx: number, cy: number, R: number, notas?: NotasCompletas) {
  AREAS.forEach((a, i) => {
    if (!notas) return
    const r = (R * notas[a.id]) / 10
    porcion(pdf, cx, cy, 0, r, i, a.tonos[1])
    porcion(pdf, cx, cy, r - 0.9, r, i, a.tonos[3])
  })
  // Anillos punteados: guían el color sin parecer una diana.
  pdf.setDrawColor(notas ? '#cfcad2' : '#8b8691').setLineWidth(notas ? 0.3 : 0.45).setLineCap('round').setLineDashPattern([0.01, 1.3], 0)
  for (let n = 1; n < 10; n++) pdf.circle(cx, cy, (R * n) / 10)
  pdf.setLineDashPattern([], 0)
  AREAS.forEach((a, i) => porcion(pdf, cx, cy, R + 0.6, R + 3, i, a.tonos[2]))
  pdf.setDrawColor('#aaa5ae').setLineWidth(0.3)
  AREAS.forEach((a, i) => {
    const e = punto(R + 3, -90 + i * PASO)
    pdf.line(cx, cy, cx + e.x, cy + e.y)
    const t = punto(R + 6.5, -90 + (i + 0.5) * PASO)
    const align = t.x > 0 ? 'left' : 'right'
    const y = cy + t.y + (t.y > 0 ? 3 : 0)
    letra(12, 'bold').text(notas ? `${a.nombre}  ${notas[a.id]}` : a.nombre, cx + t.x, y, { align })
  })
  if (notas) return
  // La escala, de dos en dos y en burbujas sobre la línea, como cuentas de un hilo.
  for (let n = 2; n <= 10; n += 2) {
    const y = cy - (R * n) / 10
    pdf.setFillColor('#ffffff').setDrawColor(LINEA).setLineWidth(0.25).circle(cx, y, 2.7, 'FD')
    letra(8, 'normal', GRIS).text(String(n), cx, y + 1, { align: 'center' })
  }
}

function cabecera({ pdf, letra }: Lienzo, titulo: string, fecha: string) {
  letra(24, 'bold').text(titulo, MARGEN, 23)
  AREAS.forEach((a, i) => pdf.setFillColor(a.tonos[2]).circle(MARGEN + 1.5 + i * 5, 29, 1.5, 'F'))
  letra(11, 'normal', GRIS).text(fecha, DERECHA, 23, { align: 'right' })
}

function renglones({ pdf, letra }: Lienzo, titulo: string, y: number, n: number, color: string, paso = 10) {
  pdf.setFillColor(color).circle(MARGEN + 1.6, y - 1.4, 1.6, 'F')
  letra(12, 'bold').text(titulo, MARGEN + 5.5, y)
  pdf.setDrawColor(LINEA).setLineWidth(0.3)
  for (let i = 1; i <= n; i++) pdf.line(MARGEN, y + i * paso, DERECHA, y + i * paso)
  return y + n * paso + 10
}

/** Hoja A4 sin puntuar, pensada para fotocopiar y colorear en grupo. */
export function hojaEnBlanco(fuentes?: Fuentes) {
  const l = lienzo(fuentes)
  cabecera(l, 'La rueda de la vida', 'Fecha: ____ / ____ / ______')
  l.letra(13, 'bold').text('¿Cómo está tu rueda hoy?', MARGEN, 38)
  l.letra(11).text('Párate un momento en cada parte de tu vida y coloréala desde el centro hasta donde sientas que estás. No hay ruedas perfectas: esta es la tuya, y es un buen sitio para empezar a hablar.', MARGEN, 44, { maxWidth: ANCHO })
  rueda(l, 105, 118, 58)
  let y = renglones(l, 'Lo que me sostiene', 196, 2, AREAS[7].tonos[2])
  y = renglones(l, 'El área que pide atención, y por qué', y, 2, AREAS[1].tonos[2])
  renglones(l, 'Un paso pequeño para esta semana', y, 2, AREAS[4].tonos[2])
  return l.pdf
}

/** Hoja A4 con la rueda puntuada, los porqués y sitio para tomar notas en el grupo. */
export function hojaRellena(r: Hoja, anterior?: Registro, fuentes?: Fuentes) {
  const l = lienzo(fuentes)
  const { pdf, letra, partir } = l
  cabecera(l, 'Mi rueda de la vida', fechaLarga(r.fecha))
  rueda(l, 105, 87, 46, r.notas)

  const x = MARGEN + 56
  AREAS.forEach((a, i) => {
    const y = 148 + i * 10
    pdf.setFillColor(a.tonos[1]).setDrawColor(a.tonos[3]).setLineWidth(0.4).circle(MARGEN + 3.6, y, 3.6, 'FD')
    letra(10, 'bold').text(String(r.notas[a.id]), MARGEN + 3.6, y + 1.25, { align: 'center' })
    letra(11, 'bold').text(a.nombre, MARGEN + 10, y + (anterior ? -0.2 : 1.3))
    if (anterior) letra(8.5, 'normal', GRIS).text(`La vez anterior, ${anterior.notas[a.id]}`, MARGEN + 10, y + 3.6)
    const motivo = r.motivos?.[a.id]
    if (motivo && imprimible(motivo)) {
      letra(9.5)
      let lineas = partir(motivo, DERECHA - x)
      if (lineas.length > 2) {
        letra(8)
        lineas = partir(motivo, DERECHA - x)
      }
      pdf.text(lineas, x, y + 1.2 - (lineas.length - 1) * 2)
    } else {
      // Sin porqué, un renglón para escribirlo a mano.
      pdf.setDrawColor(LINEA).setLineWidth(0.2).line(x, y + 2.4, DERECHA, y + 2.4)
    }
  })

  const c = concluir(r.notas)
  const paso = r.paso && imprimible(r.paso)
  const tarjetas = [
    { titulo: 'Me sostiene', texto: lista(c.sostienen), color: AREAS[7].tonos[2] },
    { titulo: 'Pide atención', texto: lista(c.piden), color: AREAS[1].tonos[2] },
    { titulo: 'Mi paso esta semana', texto: paso ? [paso] : [], color: AREAS[4].tonos[2] },
  ]
  const hueco = 5
  const ancho = (ANCHO - hueco * 2) / 3
  tarjetas.forEach((t, i) => {
    const tx = MARGEN + i * (ancho + hueco)
    pdf.setDrawColor(t.color).setLineWidth(0.7).roundedRect(tx, 228, ancho, 31, 4, 4, 'S')
    letra(11, 'bold').text(t.titulo, tx + 4, 235)
    letra(10).text(t.texto.flatMap((s) => partir(s, ancho - 8)), tx + 4, 240.5)
  })
  renglones(l, 'Lo que me llevo del grupo', 268, 2, AREAS[2].tonos[2], 9)
  return pdf
}
