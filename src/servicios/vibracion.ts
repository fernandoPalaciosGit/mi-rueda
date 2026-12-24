import { Haptics } from '@capawesome/capacitor-haptics'

/** De un roce apenas perceptible en el 1 a un golpe pleno en el 10. */
export function patron(nota: number) {
  return {
    time: 0,
    duration: 10 + nota * 4,
    intensity: Number((0.1 + nota * 0.09).toFixed(2)),
    sharpness: Number((0.1 + nota * 0.03).toFixed(2)),
  }
}

export function vibrar(nota: number) {
  // Sin motor de vibración (o en iPhone desde el navegador) la llamada se rechaza: no pasa nada.
  Haptics.playPattern({ events: [patron(nota)] }).catch(() => {})
}
