import { jsPDF } from 'jspdf'
import { AREAS, TOTAL } from '../data/areas'
import { concluir, type AreaConNota } from '../domain/conclusiones'
import { estaCompleta, type Notas, type Registro } from '../domain/valoracion'
import { punto } from '../rueda/geometria'

/** Lo que se imprime. La rueda puede estar a medias. */
export interface Hoja {
  fecha: string
  notas: Notas
  paso?: string
}

const PASO = 360 / TOTAL
const MARGEN = 15
const ANCHO = 210 - MARGEN * 2

export const fechaLarga = (iso: string) => new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })

const lista = (xs: AreaConNota[]) => xs.map((x) => `${x.area.nombre} (${x.nota})`).join(', ') || 'Todas las áreas están igual'

function rueda(pdf: jsPDF, cx: number, cy: number, R: number, notas?: Notas) {
  if (notas) {
    pdf.setFillColor(205, 205, 205)
    AREAS.forEach((a, i) => {
      const r = (R * (notas[a.id] ?? 0)) / 10
      if (!r) return
      const borde = Array.from({ length: 24 }, (_, j) => punto(r, -90 + (i + j / 23) * PASO))
      const vertices = [{ x: 0, y: 0 }, ...borde]
      pdf.lines(
        vertices.slice(1).map((v, j) => [v.x - vertices[j].x, v.y - vertices[j].y]),
        cx,
        cy,
        [1, 1],
        'F',
        true,
      )
    })
  }
  pdf.setDrawColor(130).setLineWidth(0.2)
  for (let n = 1; n < 10; n++) pdf.circle(cx, cy, (R * n) / 10)
  pdf.setDrawColor(0).setLineWidth(0.6).circle(cx, cy, R)
  pdf.setFont('helvetica', 'bold').setFontSize(13).setTextColor(0)
  AREAS.forEach((a, i) => {
    const e = punto(R, -90 + i * PASO)
    pdf.line(cx, cy, cx + e.x, cy + e.y)
    const t = punto(R + 3, -90 + (i + 0.5) * PASO)
    pdf.text(a.nombre, cx + t.x, cy + t.y + (t.y > 0 ? 3 : 0), { align: t.x > 0 ? 'left' : 'right' })
  })
  pdf.setFontSize(8)
  for (let n = 2; n <= 10; n++) pdf.text(String(n), cx + 1, cy - (R * n) / 10 + R / 20 + 1)
}

function renglones(pdf: jsPDF, titulo: string, y: number, n: number) {
  pdf.setFont('helvetica', 'bold').setFontSize(12).text(titulo, MARGEN, y)
  pdf.setDrawColor(90).setLineWidth(0.3)
  for (let i = 1; i <= n; i++) pdf.line(MARGEN, y + i * 10, MARGEN + ANCHO, y + i * 10)
  return y + n * 10 + 10
}

function apartado(pdf: jsPDF, titulo: string, texto: string, x: number, y: number, ancho: number) {
  pdf.setFont('helvetica', 'bold').setFontSize(12).text(titulo, x, y)
  const lineas: string[] = pdf.setFont('helvetica', 'normal').setFontSize(11).splitTextToSize(texto, ancho)
  pdf.text(lineas, x, y + 6)
  return y + 6 + lineas.length * 5 + 5
}

const cabecera = (pdf: jsPDF) => pdf.setFont('helvetica', 'bold').setFontSize(24).text('Mi rueda', MARGEN, 23)

/** Hoja A4 sin puntuar, pensada para fotocopiar y colorear en grupo. */
export function hojaEnBlanco() {
  const pdf = new jsPDF()
  cabecera(pdf)
  pdf.setFont('helvetica', 'normal').setFontSize(11)
  pdf.text('Fecha: ____ / ____ / ______', MARGEN + ANCHO, 23, { align: 'right' })
  pdf.text('Colorea cada quesito desde el centro según lo satisfecho que te sientes hoy: 1 es nada y 10 es del todo.', MARGEN, 32, { maxWidth: ANCHO })
  rueda(pdf, 105, 112, 60)
  let y = renglones(pdf, 'Lo que me sostiene', 194, 2)
  y = renglones(pdf, 'El área que pide atención, y por qué', y, 2)
  renglones(pdf, 'Un paso pequeño para esta semana', y, 1)
  return pdf
}

/** Hoja A4 con la rueda puntuada, la comparación y sitio para tomar notas en el grupo. */
export function hojaRellena(r: Hoja, anterior?: Registro) {
  const pdf = new jsPDF()
  cabecera(pdf)
  pdf.setFont('helvetica', 'normal').setFontSize(11).text(fechaLarga(r.fecha), MARGEN, 31)
  rueda(pdf, 105, 99, 54, r.notas)
  const y0 = 172
  const col = 82
  pdf.setFont('helvetica', 'bold').setFontSize(12).text(anterior ? 'Hoy y la vez anterior' : 'Puntuación', MARGEN, y0)
  pdf.setFontSize(11).setDrawColor(170).setLineWidth(0.2)
  AREAS.forEach((a, i) => {
    const y = y0 + 8 + i * 7
    pdf.setFont('helvetica', 'normal').text(a.nombre, MARGEN, y)
    pdf.setFont('helvetica', 'bold').text(String(r.notas[a.id] ?? '–'), MARGEN + col - (anterior ? 14 : 0), y, { align: 'right' })
    if (anterior) pdf.setFont('helvetica', 'normal').text(String(anterior.notas[a.id]), MARGEN + col, y, { align: 'right' })
    pdf.line(MARGEN, y + 2, MARGEN + col, y + 2)
  })
  const x = MARGEN + col + 14
  const ancho = ANCHO - col - 14
  let y = y0
  if (estaCompleta(r.notas)) {
    const c = concluir(r.notas)
    y = apartado(pdf, 'Me sostiene', lista(c.sostienen), x, y, ancho)
    y = apartado(pdf, 'Pide atención', lista(c.piden), x, y, ancho)
  } else {
    y = apartado(pdf, 'Rueda sin terminar', 'Las áreas con un guion todavía no tienen puntuación.', x, y, ancho)
  }
  if (r.paso) apartado(pdf, 'Mi paso para esta semana', r.paso, x, y, ancho)
  renglones(pdf, 'Lo que me llevo del grupo', 243, 3)
  return pdf
}
