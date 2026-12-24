import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  // Provisional: no se puede cambiar una vez publicada la app en las tiendas.
  appId: 'app.mirueda',
  appName: 'Rueda de la vida',
  webDir: 'dist',
  // La app es clara siempre: iconos oscuros en la barra de estado.
  plugins: { SystemBars: { style: 'LIGHT', initialViewportFitValueHint: 'cover' } },
}

export default config
