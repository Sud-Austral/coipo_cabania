/**
 * Nómina de demostración — PERSONAS Y RUT FICTICIOS.
 *
 * Representa el cruce de la nómina de afiliados de Bienestar con la nómina de
 * Personal. En la versión real se carga desde esas fuentes: el RUT determina
 * la calidad de la persona (Anexo A), su tipo de contrato (Art. 21), su región
 * y su perfil en el sistema. El usuario nunca elige su categoría.
 *
 * calidad: afiliado | jubilado | no_afiliado   (otro_servicio no está en nómina)
 * grado:   grado del trabajador/a activo/a (04 a 19); define el
 *          tramo de tarifa (Memo 6188/2026). Jubilados/as no tienen grado.
 * perfil:  solicitante | encargada | central | uia
 */

export const NOMINA = [
  {
    id: 1,
    nombre: 'María Fuentes Rojas',
    rut: '11.111.111-1',
    correo: 'maria.fuentes@conaf.invalid',
    telefono: '+56 9 0000 4587',
    region: '05',
    rol: 'Técnica administrativa',
    unidad: 'Dirección Regional Valparaíso',
    calidad: 'afiliado',
    plazo_fijo: false,
    grado: 16,
    perfil: 'solicitante',
    grupo_familiar: [
      { nombre: 'Rodrigo Salinas Pérez', edad: 44, parentesco: 'conyuge' },
      { nombre: 'Emilia Salinas Fuentes', edad: 12, parentesco: 'hijo' },
      { nombre: 'Tomás Salinas Fuentes', edad: 9, parentesco: 'hijo' },
    ],
  },
  {
    id: 2,
    nombre: 'Paula Ortiz Cárcamo',
    rut: '22.222.222-2',
    correo: 'paula.ortiz@conaf.invalid',
    telefono: '+56 9 0000 7714',
    region: '09',
    rol: 'Guardaparque',
    unidad: 'P.N. Conguillío, Dirección Regional Araucanía',
    calidad: 'afiliado',
    plazo_fijo: true,
    grado: 18,
    perfil: 'solicitante',
    grupo_familiar: [{ nombre: 'Matías Ortiz Ortiz', edad: 6, parentesco: 'hijo' }],
  },
  {
    id: 3,
    nombre: 'Hernán Soto Valenzuela',
    rut: '33.333.333-3',
    correo: 'hsoto.valenzuela@correo.invalid',
    telefono: '+56 9 0000 1290',
    region: '08',
    rol: 'Afiliado jubilado',
    unidad: '—',
    calidad: 'jubilado',
    plazo_fijo: false,
    perfil: 'solicitante',
    grupo_familiar: [{ nombre: 'Gloria Muñoz Araya', edad: 68, parentesco: 'conyuge' }],
  },
  {
    id: 4,
    nombre: 'Jorge Pavez Contreras',
    rut: '44.444.444-4',
    correo: 'jorge.pavez@conaf.invalid',
    telefono: '+56 9 0000 0028',
    region: '13',
    rol: 'Analista de presupuesto',
    unidad: 'Gerencia de Finanzas, Oficina Central',
    calidad: 'no_afiliado',
    plazo_fijo: false,
    grado: 12,
    perfil: 'solicitante',
    grupo_familiar: [],
  },
  {
    id: 5,
    nombre: 'Carolina Núñez Vidal',
    rut: '55.555.555-5',
    correo: 'carolina.nunez@conaf.invalid',
    telefono: '+56 9 0000 4432',
    region: '05',
    rol: 'Encargada regional de Bienestar',
    unidad: 'Bienestar, Región de Valparaíso',
    calidad: 'afiliado',
    plazo_fijo: false,
    grado: 11,
    perfil: 'encargada',
    grupo_familiar: [],
  },
  {
    id: 6,
    nombre: 'Patricia Herrera Muñoz',
    rut: '66.666.666-6',
    correo: 'patricia.herrera@conaf.invalid',
    telefono: '+56 9 0000 1203',
    region: '13',
    rol: 'Administradora de casas de veraneo',
    unidad: 'Servicio de Bienestar, Oficina Central',
    calidad: 'afiliado',
    plazo_fijo: false,
    grado: 7,
    perfil: 'central',
    grupo_familiar: [],
  },
  {
    id: 7,
    nombre: 'Diego Lagos Mena',
    rut: '77.777.777-7',
    correo: 'diego.lagos@conaf.invalid',
    telefono: '+56 9 0000 9932',
    region: '13',
    rol: 'Desarrollador',
    unidad: 'Unidad de Información y Análisis',
    calidad: 'no_afiliado',
    plazo_fijo: false,
    grado: 9,
    perfil: 'uia',
    grupo_familiar: [],
  },
]

/** Persona de otro servicio público para los botones de demostración (no está en nómina). */
export const EXTERNO_DEMO = {
  nombre: 'Andrea Molina Pizarro',
  rut: '88.888.888-8',
  institucion: 'Servicio Agrícola y Ganadero',
  correo: 'andrea.molina@sag.invalid',
  telefono: '+56 9 0000 1187',
}

/** Accesos rápidos de la maqueta, en el orden en que se muestran. */
export const ACCESOS_DEMO = [
  { etiqueta: 'Afiliada', id: 1 },
  { etiqueta: 'Afiliada a plazo fijo', id: 2 },
  { etiqueta: 'No afiliado', id: 4 },
  { etiqueta: 'Encargada regional', id: 5 },
  { etiqueta: 'Oficina Central', id: 6 },
  { etiqueta: 'Mantenimiento UIA', id: 7 },
]

const normalizarRut = (r) => String(r).replace(/[^0-9kK]/g, '').toUpperCase()

export const buscarEnNomina = (rut) => NOMINA.find((p) => normalizarRut(p.rut) === normalizarRut(rut)) ?? null

export const porId = (id) => NOMINA.find((p) => p.id === id) ?? null

const palabras = (t) =>
  String(t)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .split(/\s+/)
    .filter((x) => x.length > 1)

/**
 * El nombre escrito coincide con la nómina si tiene al menos nombre y un
 * apellido, y todas sus palabras están en el nombre registrado
 * (sin distinguir tildes ni mayúsculas).
 */
export function nombreCoincide(escrito, registrado) {
  const e = palabras(escrito)
  const r = new Set(palabras(registrado))
  return e.length >= 2 && e.every((x) => r.has(x))
}

/**
 * Correo de la encargada regional, al que el usuario envía las observaciones
 * de ingreso (12 horas) y el acta de salida firmada (Art. 13, Art. 26).
 * Solo la Región de Valparaíso tiene encargada en la nómina de demostración;
 * el resto usa una casilla genérica ficticia.
 */
export function correoEncargada(region) {
  const enNomina = NOMINA.find((p) => p.perfil === 'encargada' && p.region === region)
  return enNomina?.correo ?? `bienestar.region${region}@conaf.invalid`
}
