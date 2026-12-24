import { useCallback, useEffect, useState } from 'react'

export type Vista = 'puntuar' | 'completa' | 'resultado' | 'evolucion' | 'recorrido'

/** A dónde se vuelve si no consta desde dónde se abrió. */
const MADRE: Record<Vista, Vista> = {
  puntuar: 'puntuar',
  completa: 'puntuar',
  resultado: 'puntuar',
  evolucion: 'resultado',
  recorrido: 'evolucion',
}

const leer = (campo: 'vista' | 'desde') => {
  const v = (history.state as Record<string, string> | null)?.[campo]
  return v && v in MADRE ? (v as Vista) : undefined
}
const guardada = () => leer('vista')

/**
 * La selección es la pantalla base; cada una de las demás ocupa una entrada del historial.
 * Así el gesto de volver de Safari y el botón Atrás del navegador retroceden una pantalla en vez de salir.
 */
export function useVista() {
  const [vista, setVista] = useState<Vista>('puntuar')
  useEffect(() => {
    const alNavegar = () => setVista(guardada() ?? 'puntuar')
    window.addEventListener('popstate', alNavegar)
    return () => window.removeEventListener('popstate', alNavegar)
  }, [])
  useEffect(() => {
    // Una entrada añadida mientras carga la página puede perderse, y volver sacaría de la app.
    // Por eso la vista inicial espera al primer toque.
    if (vista === 'puntuar') return
    const entrar = () => {
      if (!guardada()) history.pushState({ vista }, '')
    }
    window.addEventListener('pointerup', entrar, { capture: true, once: true })
    return () => window.removeEventListener('pointerup', entrar, { capture: true })
  }, [vista])
  const abrir = useCallback((v: Exclude<Vista, 'puntuar'>) => {
    history.pushState({ vista: v, desde: vista }, '')
    setVista(v)
  }, [vista])
  const volver = useCallback(() => {
    setVista((v) => leer('desde') ?? MADRE[v])
    if (guardada()) history.back()
  }, [])
  /** Al cargar: la pantalla en la que se estaba o, si no se sabe y hay una rueda terminada, su resumen. */
  const restaurar = useCallback((terminada: boolean) => setVista(guardada() ?? (terminada ? 'resultado' : 'puntuar')), [])
  return { vista, abrir, volver, restaurar }
}
