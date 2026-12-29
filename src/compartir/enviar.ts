export type Enlace = { title: string; text: string; url: string }
export type Envio = 'enviada' | 'copiada' | 'cancelada' | 'fallo'

/** Abre el menú de compartir del móvil. Hay que llamarla dentro del toque: si no, el navegador la rechaza. */
export async function enviar(datos: Enlace): Promise<Envio> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share(datos)
      return 'enviada'
    } catch (e) {
      return e instanceof Error && e.name === 'AbortError' ? 'cancelada' : 'fallo'
    }
  }
  try {
    await navigator.clipboard.writeText(`${datos.text} ${datos.url}`)
    return 'copiada'
  } catch {
    return 'fallo'
  }
}

