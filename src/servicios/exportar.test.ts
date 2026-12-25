import { afterEach, expect, it, vi } from 'vitest'
import { compartir, opcionesHoja, type Pdf } from './exportar'

afterEach(() => vi.unstubAllGlobals())
const hoja = { nombre: 'hoja.pdf', pdf: { output: () => new Blob(['%PDF']) } } as unknown as Pdf

it('ofrece descargar siempre, y compartir solo si el navegador puede', () => {
  vi.stubGlobal('navigator', {})
  expect(opcionesHoja()).toEqual({ descargar: true, compartir: false })
  vi.stubGlobal('navigator', { canShare: () => true })
  expect(opcionesHoja()).toEqual({ descargar: true, compartir: true })
})

it('desde la pantalla de inicio del iPhone no descarga, salvo que no haya otra forma', () => {
  vi.stubGlobal('navigator', { standalone: true, canShare: () => true })
  expect(opcionesHoja()).toEqual({ descargar: false, compartir: true })
  vi.stubGlobal('navigator', { standalone: true })
  expect(opcionesHoja()).toEqual({ descargar: true, compartir: false })
})

it('cerrar el menú de compartir no es un fallo; que no se abra, sí', async () => {
  const share = vi.fn().mockRejectedValueOnce(new DOMException('', 'AbortError')).mockRejectedValueOnce(new DOMException('', 'NotAllowedError'))
  vi.stubGlobal('navigator', { share })
  await expect(compartir(hoja)).resolves.toBeUndefined()
  await expect(compartir(hoja)).rejects.toThrow()
})
