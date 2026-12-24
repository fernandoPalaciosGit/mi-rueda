import { useCallback, useState } from 'react'

/** Lanza una exportación y ofrece el aviso si falla. */
export function useExportar() {
  const [error, setError] = useState(false)
  const exportar = useCallback((tarea: Promise<void>) => {
    setError(false)
    tarea.catch(() => setError(true))
  }, [])
  const aviso = error ? <p role="alert">No se ha podido crear la hoja. Vuelve a intentarlo.</p> : null
  return { exportar, aviso }
}
