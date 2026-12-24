import { Capacitor } from '@capacitor/core'
import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import type { Registro } from '../domain/valoracion'
import type { Hoja } from './hoja'

async function entregar(nombre: string, pdf: import('jspdf').jsPDF) {
  if (Capacitor.isNativePlatform()) {
    // El menú del sistema permite imprimir, guardar o enviar la hoja.
    const data = pdf.output('datauristring').split(',')[1]
    const { uri } = await Filesystem.writeFile({ path: nombre, data, directory: Directory.Cache })
    try {
      await Share.share({ title: 'Mi rueda de la vida', files: [uri] })
    } catch (e) {
      // Cerrar el menú sin elegir nada no es un fallo.
      if (!/cancel/i.test(e instanceof Error ? e.message : '')) throw e
    }
    return
  }
  const blob = pdf.output('blob')
  // En el móvil, el menú de compartir es más útil que una descarga escondida en Archivos.
  const datos = { files: [new File([blob], nombre, { type: 'application/pdf' })] }
  if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare?.(datos)) {
    try {
      return await navigator.share(datos)
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return
      // Si el navegador no deja compartir, se descarga.
    }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

/** El generador de PDF y sus letras pesan: solo se cargan al exportar. */
async function preparar() {
  const hoja = await import('./hoja')
  // Si las letras no cargan, mejor una hoja más sosa que ninguna.
  return { ...hoja, fuentes: await hoja.cargarFuentes().catch(() => undefined) }
}

export async function exportarRueda(r: Hoja, anterior?: Registro) {
  const { hojaRellena, fuentes } = await preparar()
  return entregar(`mi-rueda-de-la-vida-${r.fecha.slice(0, 10)}.pdf`, hojaRellena(r, anterior, fuentes))
}

export async function exportarEnBlanco() {
  const { hojaEnBlanco, fuentes } = await preparar()
  return entregar('la-rueda-de-la-vida.pdf', hojaEnBlanco(fuentes))
}
