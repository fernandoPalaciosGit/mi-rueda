import { Preferences } from '@capacitor/preferences'
import { leerDatos, type Datos } from '../domain/valoracion'

const CLAVE = 'mi-rueda'

/** Todo se queda en el dispositivo: no hay servidor ni cuentas. */
export const almacen = {
  async leer() {
    return leerDatos((await Preferences.get({ key: CLAVE })).value)
  },
  guardar: (d: Datos) => Preferences.set({ key: CLAVE, value: JSON.stringify(d) }),
  borrar: () => Preferences.remove({ key: CLAVE }),
}
