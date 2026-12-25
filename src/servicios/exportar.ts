import { Capacitor } from '@capacitor/core'
import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import type { Registro } from '../domain/valoracion'
import type { Hoja } from './hoja'

export interface Pdf {
  nombre: string
  pdf: import('jspdf').jsPDF
}

const fichero = ({ nombre, pdf }: Pdf) => new File([pdf.output('blob')], nombre, { type: 'application/pdf' })

const compartible = (f: File) => Capacitor.isNativePlatform() || !!navigator.canShare?.({ files: [f] })

/** Qué se puede hacer con una hoja en este dispositivo. Siempre hay al menos una opción. */
export function opcionesHoja() {
  const compartir = compartible(new File([''], 'hoja.pdf', { type: 'application/pdf' }))
  // En una web abierta desde la pantalla de inicio del iPhone, una descarga deja una vista previa sin
  // botón de volver (WebKit 236943 y 290847). Ahí, como en la app nativa, se guarda desde el menú del sistema.
  const sinDescarga = Capacitor.isNativePlatform() || (navigator as { standalone?: boolean }).standalone === true
  return { compartir, descargar: !compartir || !sinDescarga }
}

export async function compartir(hoja: Pdf) {
  try {
    if (Capacitor.isNativePlatform()) {
      const data = hoja.pdf.output('datauristring').split(',')[1]
      const { uri } = await Filesystem.writeFile({ path: hoja.nombre, data, directory: Directory.Cache })
      await Share.share({ title: 'La rueda de la vida', files: [uri] })
    } else await navigator.share({ files: [fichero(hoja)] })
  } catch (e) {
    // Cerrar el menú sin elegir nada no es un fallo.
    if (e instanceof DOMException && e.name === 'AbortError') return
    if (Capacitor.isNativePlatform() && /cancel/i.test(e instanceof Error ? e.message : '')) return
    throw e
  }
}

export function descargar(hoja: Pdf) {
  const url = URL.createObjectURL(fichero(hoja))
  const a = document.createElement('a')
  a.href = url
  a.download = hoja.nombre
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

/** «Exportar» elige por la persona: en el móvil, el menú de compartir; en el ordenador, la descarga. */
async function entregar(hoja: Pdf) {
  if (Capacitor.isNativePlatform()) return compartir(hoja)
  if (window.matchMedia('(pointer: coarse)').matches && compartible(fichero(hoja))) {
    try {
      return await compartir(hoja)
    } catch {
      // Si el navegador no deja compartir, se descarga.
    }
  }
  descargar(hoja)
}

/** El generador de PDF y sus letras pesan: solo se cargan cuando hace falta una hoja. */
async function preparar() {
  const hoja = await import('./hoja')
  // Si las letras no cargan, mejor una hoja más sosa que ninguna.
  return { ...hoja, fuentes: await hoja.cargarFuentes().catch(() => undefined) }
}

export async function exportarRueda(r: Hoja, anterior?: Registro) {
  const { hojaRellena, fuentes } = await preparar()
  return entregar({ nombre: `mi-rueda-de-la-vida-${r.fecha.slice(0, 10)}.pdf`, pdf: hojaRellena(r, anterior, fuentes) })
}

export async function crearEnBlanco(): Promise<Pdf> {
  const { hojaEnBlanco, fuentes } = await preparar()
  return { nombre: 'la-rueda-de-la-vida.pdf', pdf: hojaEnBlanco(fuentes) }
}
