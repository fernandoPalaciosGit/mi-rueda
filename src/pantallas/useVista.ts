import { useCallback, useEffect, useState } from 'react'

export type Vista = 'puntuar' | 'completa' | 'resultado'

const dentro = () => (history.state as { dentro?: boolean } | null)?.dentro === true

const entrar = () => {
  if (!dentro()) history.pushState({ dentro: true }, '')
}

/**
 * La selección es la pantalla base; las demás ocupan una entrada del historial.
 * Así el gesto de volver de Safari y el botón Atrás del navegador regresan a la rueda en vez de salir.
 */
export function useVista() {
  const [vista, setVista] = useState<Vista>('puntuar')
  useEffect(() => {
    const alNavegar = () => setVista(dentro() ? 'completa' : 'puntuar')
    window.addEventListener('popstate', alNavegar)
    return () => window.removeEventListener('popstate', alNavegar)
  }, [])
  useEffect(() => {
    // Una entrada añadida mientras carga la página puede perderse, y volver sacaría de la app.
    // Por eso la vista inicial espera al primer toque.
    if (vista === 'puntuar') return
    window.addEventListener('pointerup', entrar, { capture: true, once: true })
    return () => window.removeEventListener('pointerup', entrar, { capture: true })
  }, [vista])
  const abrir = useCallback((v: Exclude<Vista, 'puntuar'>) => {
    entrar()
    setVista(v)
  }, [])
  const volver = useCallback(() => {
    setVista('puntuar')
    if (dentro()) history.back()
  }, [])
  return { vista, abrir, volver, restaurar: setVista }
}
