import { Preferences } from '@capacitor/preferences'
import { leerDatos, type Datos } from '../domain/valoracion'

// Conserva el nombre antiguo: cambiarlo dejaría sin sus notas a quien ya usa la aplicación.
const CLAVE = 'mi-rueda'

/** Todo se queda en el dispositivo: no hay servidor ni cuentas. */
export const almacen = {
  async leer() {
    return leerDatos((await Preferences.get({ key: CLAVE })).value)
  },
  guardar: (d: Datos) => Preferences.set({ key: CLAVE, value: JSON.stringify(d) }),
  borrar: () => Preferences.remove({ key: CLAVE }),
}
