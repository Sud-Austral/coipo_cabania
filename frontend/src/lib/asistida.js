/**
 * Reserva asistida (rediseño del 02-12-2026, Álvaro Zegers, UIA).
 *
 * El encargado regional o el encargado nacional de Bienestar registra la reserva que una
 * persona le pidió. Es la única vía para los afiliados/as jubilados/as y los funcionarios/as de
 * otros servicios públicos, que no tienen ingreso propio.
 *
 * - Toda reserva asistida registra por qué vía la pidió la persona (decisión 02-12-2026).
 * - Jubilados/as y otros servicios: además, el respaldo de la solicitud (tipo y referencia;
 *   el archivo es opcional mientras Bienestar no decida). Como no ingresan al sistema, no
 *   reciben enlace para aceptar el reglamento: la reserva pasa directo a «por confirmar» hasta
 *   que Oficina Central registre la transferencia.
 * - Personal de CONAF: sigue recibiendo el enlace para aceptar el reglamento (y autorizar el
 *   descuento, si paga por planilla).
 *
 * La maqueta guarda del adjunto solo el nombre y el tipo, nunca su contenido.
 */

import { PARAMETROS } from './reglas.js'

/** Calidades sin ingreso propio: existen solo como beneficiarias de una reserva asistida. */
export const CALIDADES_SIN_INGRESO = ['jubilado', 'otro_servicio']

export const VIAS = {
  telefono: 'Por teléfono',
  correo: 'Por correo',
  presencial: 'En persona',
  otra: 'Otra',
}

export const TIPOS_RESPALDO = {
  correo: 'Correo de la persona',
  formulario: 'Formulario de solicitud firmado',
}

/** Pide respaldo de la solicitud: jubilados/as y otros servicios. */
export const pideRespaldo = (calidad) => CALIDADES_SIN_INGRESO.includes(calidad)

/** Recibe el enlace para aceptar el reglamento: solo quien puede ingresar al sistema. */
export const pideAceptacion = (calidad) => !pideRespaldo(calidad)

export const FORMALIZACION_VACIA = { via: '', via_detalle: '', respaldo_tipo: '', respaldo_referencia: '', adjunto: null }

/**
 * Errores de la formalización, campo por campo (null si está bien).
 * @param {typeof FORMALIZACION_VACIA} f
 * @param {string} calidad  calidad de la persona beneficiaria
 */
export function erroresFormalizacion(f, calidad, parametros = PARAMETROS) {
  return {
    via: VIAS[f.via] ? null : 'Indique por qué vía se lo pidió la persona.',
    via_detalle: f.via === 'otra' && !f.via_detalle.trim() ? 'Indique cuál fue la vía.' : null,
    ...(pideRespaldo(calidad) ? erroresRespaldo(f, parametros) : { respaldo_tipo: null, respaldo_referencia: null, adjunto: null }),
  }
}

function erroresRespaldo(f, parametros) {
  return {
    respaldo_tipo: parametros.respaldo_tipos_aceptados.includes(f.respaldo_tipo) ? null : 'Indique el tipo de respaldo.',
    respaldo_referencia: f.respaldo_referencia.trim().length < 5 ? 'Escriba una referencia que permita encontrar el respaldo (por ejemplo, fecha y asunto del correo).' : null,
    adjunto: parametros.respaldo_adjunto_obligatorio && !f.adjunto ? 'Adjunte el respaldo.' : null,
  }
}

export const formalizacionValida = (f, calidad, parametros = PARAMETROS) => !Object.values(erroresFormalizacion(f, calidad, parametros)).some(Boolean)

/**
 * Registro del ingreso que queda en la reserva: quién la ingresó, cuándo, por qué vía y con qué respaldo.
 * @param {{ nombre: string, perfil: string, region?: string | null }} gestor
 */
export function registroIngreso(gestor, f, calidad, en = new Date().toISOString().slice(0, 19)) {
  return {
    por: quien(gestor),
    en,
    via: f.via,
    ...(f.via === 'otra' && { via_detalle: f.via_detalle.trim() }),
    ...(pideRespaldo(calidad) && {
      respaldo: {
        tipo: f.respaldo_tipo,
        referencia: f.respaldo_referencia.trim(),
        adjunto: f.adjunto ? { nombre: f.adjunto.nombre, tipo: f.adjunto.tipo } : null,
      },
    }),
  }
}

/** Quién actuó, como queda en la reserva. */
export const quien = (gestor) => ({ id: gestor.id ?? null, nombre: gestor.nombre, perfil: gestor.perfil, region: gestor.region ?? null })

/** «Por teléfono», o el detalle si fue otra vía. */
export const textoVia = (ingreso) => (ingreso?.via === 'otra' ? ingreso.via_detalle : VIAS[ingreso?.via]) ?? '—'

/** «Correo de la persona: 28-11, Reserva Pucón» */
export const textoRespaldo = (respaldo) =>
  respaldo ? `${TIPOS_RESPALDO[respaldo.tipo] ?? respaldo.tipo}: ${respaldo.referencia}${respaldo.adjunto ? ` (adjunto: ${respaldo.adjunto.nombre})` : ''}` : null

/* ---------- Gestión posterior (rediseño 02-12-2026) ---------- */

/**
 * Quién gestiona una reserva a nombre de la persona: Oficina Central, todas; la encargada
 * regional, las de las casas de su región y las que ella ingresó en cualquier región.
 */
export function puedeGestionar(gestor, reserva, regionCasa) {
  if (gestor?.perfil === 'central') return true
  if (gestor?.perfil !== 'encargada') return false
  const ingresoId = reserva.registrada_por?.id ?? null
  return regionCasa === gestor.region || (ingresoId !== null && ingresoId === gestor.id)
}

/** La recepción del acta firmada la registra la encargada de la región de la casa u Oficina Central. */
export const puedeRegistrarActa = (gestor, regionCasa) => gestor?.perfil === 'central' || (gestor?.perfil === 'encargada' && regionCasa === gestor.region)

/** Se desiste antes de llegar: reservas por confirmar o confirmadas. */
export const puedeDesistirse = (estadoVisible) => ['por_confirmar', 'confirmada'].includes(estadoVisible)

export const REENVIOS = {
  comprobante: 'Comprobante de reserva',
  acta: 'Acta de entrega',
  transferencia: 'Datos para la transferencia',
}

/** Qué se puede reenviar según el estado: el comprobante siempre que siga vigente; el acta si ya se generó; los datos de transferencia mientras no se registre el pago. */
export function reenviosPosibles(reserva, estadoVisible) {
  if (['desistida', 'anulada'].includes(estadoVisible)) return []
  const lista = ['comprobante']
  if (reserva.actas?.length) lista.push('acta')
  if (reserva.forma_pago?.tipo === 'transferencia' && !reserva.pago && estadoVisible !== 'finalizada') lista.push('transferencia')
  return lista
}

/** Lo que el encargado puede hacer hoy con la reserva, o null si no la gestiona. */
export function accionesDisponibles(gestor, reserva, estadoVisible) {
  if (!puedeGestionar(gestor, reserva, reserva.casa.region)) return null
  const a = {
    reenvios: reenviosPosibles(reserva, estadoVisible),
    desistir: puedeDesistirse(estadoVisible),
    acta: !reserva.acta_firmada && puedeRegistrarActa(gestor, reserva.casa.region) && ['en_curso', 'finalizada'].includes(estadoVisible) && reserva.actas?.length > 0,
  }
  return { ...a, alguna: a.reenvios.length > 0 || a.desistir || a.acta || Boolean(reserva.acta_firmada) }
}

/** El acta firmada se recibe desde la llegada; la fecha no puede ser futura ni anterior a la llegada. */
export function errorActaFirmada(reserva, estadoVisible, recibidaEn, hoy) {
  if (!['en_curso', 'finalizada'].includes(estadoVisible)) return 'El acta firmada se registra desde el día de llegada.'
  if (!reserva.actas?.length) return 'Esta reserva no tiene acta de entrega.'
  if (!recibidaEn) return 'Indique la fecha en que la recibió.'
  if (recibidaEn > hoy) return 'La fecha no puede ser futura.'
  if (recibidaEn < reserva.entrada) return 'La fecha no puede ser anterior a la llegada.'
  return null
}
