/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig, runnerImport, type Plugin } from 'vite'

/** Lista de archivos que el service worker guarda para funcionar sin conexión. */
const precarga = (): Plugin => ({
  name: 'precarga',
  apply: 'build',
  generateBundle(_, bundle) {
    // jsPDF arrastra módulos que la app no usa y las fuentes de otros alfabetos no hacen falta.
    const fuera = /html2canvas|purify|index\.es|cyrillic|greek|vietnamese/
    const archivos = Object.keys(bundle).filter((f) => f.startsWith('assets/') && !fuera.test(f))
    this.emitFile({ type: 'asset', fileName: 'precarga.json', source: JSON.stringify(archivos) })
  },
})

/** Escribe texto real en el HTML al compilar: muchos robots no ejecutan JavaScript. */
const entrada = (): Plugin => ({
  name: 'entrada',
  apply: 'build',
  async transformIndexHtml(html) {
    const { module } = await runnerImport<{ html: string }>('./src/prerender.tsx', { configFile: false, logLevel: 'error' })
    return html.replace('<!--entrada-->', () => module.html)
  },
})

export default defineConfig({
  base: './',
  plugins: [react(), precarga(), entrada()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
})
