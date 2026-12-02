/**
 * Quién puede ingresar al sistema (rediseño del 02-12-2026, Álvaro Zegers, UIA).
 *
 * Ingresan solo el personal de CONAF que está en la nómina —afiliado/a activo/a, afiliado/a a
 * plazo fijo y trabajador/a no afiliado/a— y los perfiles de Bienestar y la UIA. Los
 * afiliados/as jubilados/as y los funcionarios/as de otros servicios públicos ya no tienen
 * ingreso propio: sus reservas las registra el encargado regional o el encargado nacional.
 *
 * Un RUT fuera de la nómina, un RUT de jubilado/a y un nombre que no coincide reciben el MISMO
 * mensaje, en el mismo paso: el ingreso no puede servir para averiguar quién está registrado.
 */

/** Calidades de la nómina que ingresan como solicitante (plazo fijo es un afiliado con `plazo_fijo`). */
export const CALIDADES_CON_INGRESO = ['afiliado', 'no_afiliado']

export const MENSAJE_SIN_INGRESO =
  'No encontramos a una persona con ese RUT y ese nombre en la nómina de CONAF. Revise los datos. ' +
  'Si es afiliado/a jubilado/a o funcionario/a de otro servicio público, o necesita ayuda, pida su ' +
  'reserva al encargado regional de Bienestar.'

/**
 * Resuelve un intento de ingreso con RUT y nombre.
 * @param {{ rut: string, nombre: string }} datos
 * @param {(rut: string) => object | null} buscar  busca en la nómina por RUT
 * @param {(escrito: string, registrado: string) => boolean} coincide  compara el nombre
 * @returns {{ persona: object } | { error: string }}
 */
export function resolverIngreso(datos, buscar, coincide) {
  const persona = buscar(datos.rut)
  if (!persona || !coincide(datos.nombre, persona.nombre)) return { error: MENSAJE_SIN_INGRESO }
  if (persona.perfil === 'solicitante' && !CALIDADES_CON_INGRESO.includes(persona.calidad)) return { error: MENSAJE_SIN_INGRESO }
  return { persona }
}
