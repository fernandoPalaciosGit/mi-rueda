import { Haptics } from '@capawesome/capacitor-haptics'

/** De un roce apenas perceptible en el 1 a un golpe pleno en el 10. */
export function patron(nota: number) {
  return {
    time: 0,
    // En la web de Android solo cuenta la duración: por eso crece tanto como la fuerza.
    duration: 4 + nota * 6,
    intensity: Number((0.1 + nota * 0.09).toFixed(2)),
    sharpness: Number((0.1 + nota * 0.03).toFixed(2)),
  }
}

// Sin motor de vibración (o en iPhone desde el navegador) la llamada se rechaza: no pasa nada.
const emitir = (evento: ReturnType<typeof patron>) => void Haptics.playPattern({ events: [evento] }).catch(() => {})

export const vibrar = (nota: number) => emitir(patron(nota))

/** El golpe seco de la lengüeta de una ruleta. Más corto y agudo que el de puntuar, para no confundirlos. */
export const vibrarCasilla = () => emitir({ time: 0, duration: 8, intensity: 0.55, sharpness: 1 })
