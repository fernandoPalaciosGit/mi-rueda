export interface Area {
  id: string
  nombre: string
  /** El nombre partido en líneas para que quepa en el quesito. */
  lineas: readonly string[]
  /** Se responde con «nada» (1) o «mucho» (10): así un número alto siempre es bueno. */
  pregunta: string
  /** Tonos Material 50, 100, 300 y 400 de la misma familia. */
  tonos: readonly [fondo: string, vacio: string, medio: string, intenso: string]
  pasos: readonly string[]
}

export const AREAS = [
  {
    id: 'familia',
    nombre: 'Familia',
    lineas: ['Familia'],
    pregunta: '¿Te sientes a gusto con tu familia?',
    tonos: ['#fff8e1', '#ffecb3', '#ffd54f', '#ffca28'],
    pasos: ['Llamar a alguien de casa sin motivo', 'Comer juntos un día sin móvil', 'Contarles una cosa de la semana'],
  },
  {
    id: 'amistad',
    nombre: 'Amistad',
    lineas: ['Amistad'],
    pregunta: '¿Tienes amigos con los que contar?',
    tonos: ['#fbe9e7', '#ffccbc', '#ff8a65', '#ff7043'],
    pasos: ['Escribir hoy a una persona', 'Quedar para un café esta semana', 'Ir a una actividad de grupo'],
  },
  {
    id: 'pareja',
    nombre: 'Pareja y afecto',
    lineas: ['Pareja', 'y afecto'],
    pregunta: '¿Das y recibes el cariño que necesitas?',
    tonos: ['#fce4ec', '#f8bbd0', '#f06292', '#ec407a'],
    pasos: ['Decir en voz alta algo que sientes', 'Anotar qué necesitas y qué ofreces', 'Llevar este tema al grupo'],
  },
  {
    id: 'trabajo',
    nombre: 'Trabajo',
    lineas: ['Trabajo'],
    pregunta: '¿Te sientes bien con lo que haces cada día?',
    tonos: ['#ede7f6', '#d1c4e9', '#b39ddb', '#9575cd'],
    pasos: ['Cerrar la jornada a una hora fija', 'Pedir ayuda con una tarea', 'Hacer una pausa de verdad al día'],
  },
  {
    id: 'salud',
    nombre: 'Deporte y salud',
    lineas: ['Deporte', 'y salud'],
    pregunta: '¿Cuidas tu cuerpo y descansas bien?',
    tonos: ['#e3f2fd', '#bbdefb', '#64b5f6', '#42a5f5'],
    pasos: ['Salir a caminar 30 minutos', 'Acostarte a la misma hora tres días', 'Reservar dos ratos de deporte'],
  },
  {
    id: 'ocio',
    nombre: 'Ocio',
    lineas: ['Ocio'],
    pregunta: '¿Sacas tiempo para lo que te gusta?',
    tonos: ['#e0f7fa', '#b2ebf2', '#4dd0e1', '#26c6da'],
    pasos: ['Reservar una hora para algo que te guste', 'Retomar una afición que dejaste', 'Proponer un plan a alguien'],
  },
  {
    id: 'movil',
    nombre: 'Móvil y redes',
    lineas: ['Móvil', 'y redes'],
    pregunta: '¿Decides tú cuándo coger el móvil y cuándo dejarlo?',
    tonos: ['#eceff1', '#cfd8dc', '#90a4ae', '#78909c'],
    pasos: ['Dejar el móvil fuera del dormitorio', 'Una comida al día sin pantallas', 'Silenciar una aplicación esta semana'],
  },
  {
    id: 'dinero',
    nombre: 'Dinero',
    lineas: ['Dinero'],
    pregunta: '¿Te da tranquilidad cómo llevas el dinero?',
    tonos: ['#f1f8e9', '#dcedc8', '#aed581', '#9ccc65'],
    pasos: ['Apuntar los gastos de tres días', 'Revisar las cuentas con alguien', 'Aplazar una compra 24 horas'],
  },
] as const satisfies readonly Area[]

export type AreaId = (typeof AREAS)[number]['id']
export const TOTAL = AREAS.length
