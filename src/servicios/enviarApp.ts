import { Capacitor } from '@capacitor/core'
import { Share } from '@capacitor/share'
import { enviar, type Enlace, type Envio } from '../compartir/enviar'

/** Pasa la dirección de la app a otra persona. En las apps nativas el navegador no trae menú de compartir. */
export async function enviarApp(datos: Enlace): Promise<Envio> {
  if (!Capacitor.isNativePlatform()) return enviar(datos)
  try {
    await Share.share(datos)
    return 'enviada'
  } catch (e) {
    return /cancel/i.test(e instanceof Error ? e.message : '') ? 'cancelada' : 'fallo'
  }
}
