/**
 * Gestión posterior de una reserva a cargo del encargado (rediseño del 02-12-2026).
 *
 * Los afiliados/as jubilados/as y los funcionarios/as de otros servicios no tienen «Mis
 * reservas»: el encargado regional o el encargado nacional actúa a su nombre. Endpoints futuros:
 *
 *   desistirAPedido(codigo, via, gestor)        POST /api/reservas/{codigo}/desistimiento (con quién y vía)
 *   reenviar(codigo, que, gestor)               POST /api/reservas/{codigo}/reenvios
 *   registrarActaFirmada(codigo, fecha, gestor) POST /api/reservas/{codigo}/acta-firmada
 *   reservasIngresadasPor(gestor)               GET  /api/reservas?ingresada_por=me
 *   postularAPedido(datos, formal, gestor)      POST /api/sorteos/{id}/postulaciones (con quién, vía y respaldo)
 *   retirarAPedido(codigo, via, gestor)         DELETE /api/sorteos/{id}/postulaciones/{codigo}
 *   responderOfertaAPedido(codigo, acepta, ...) POST /api/sorteos/{id}/postulaciones/{codigo}/oferta
 *
 * En la maqueta «reenviar» solo deja una notificación nueva en el historial: el envío es simulado.
 */

import { cargoDesistimiento, estadoReserva } from '../lib/reglas.js'
import { hoyISO } from '../lib/fechas.js'
import { pesos } from '../lib/formato.js'
import { REENVIOS, errorActaFirmada, formalizacionValida, quien, reenviosPosibles, registroIngreso, textoVia } from '../lib/asistida.js'
import { HORAS_OFERTA } from '../lib/sorteo.js'
import { desistirReserva, guardarCambios, marcaDeTiempo, obtenerReserva, postulacionGuardada, postulaciones, postular, reservaGuardada, reservasGuardadas, responderOferta, retirarPostulacion } from './servicio.js'

/** Desiste a nombre de la persona: el mismo cálculo de costo, más quién lo registró y por qué vía lo pidió. */
export function desistirAPedido(codigo, { via, via_detalle = '' }, gestor) {
  const r = reservaGuardada(codigo)
  if (!r) return null
  const cargo = cargoDesistimiento(r)
  desistirReserva(codigo)
  r.desistida_por = { ...quien(gestor), en: marcaDeTiempo(), via, ...(via === 'otra' && { via_detalle: via_detalle.trim() }) }
  r.notificaciones ??= []
  r.notificaciones.push({
    tipo: 'desistimiento',
    en: marcaDeTiempo(),
    detalle: `Aviso de desistimiento ${cargo ? `con cargo de ${pesos(cargo)}` : 'sin costo'} (lo pidió ${textoVia(r.desistida_por).toLowerCase()}; registró ${gestor.nombre})`,
  })
  guardarCambios()
  return cargo
}

/** Reenvía al correo de contacto de la reserva. Devuelve false si eso no se puede reenviar ahora. */
export function reenviar(codigo, que, gestor) {
  const r = reservaGuardada(codigo)
  if (!r || !reenviosPosibles(r, estadoReserva(r)).includes(que)) return false
  r.notificaciones ??= []
  r.notificaciones.push({
    tipo: 'reenvio',
    que,
    en: marcaDeTiempo(),
    por: gestor.nombre,
    detalle: `Reenvío: ${REENVIOS[que].toLowerCase()}${que === 'acta' ? ` ${r.actas.at(-1).numero}` : ''} a ${r.contacto?.correo ?? r.titular.correo} (por ${gestor.nombre})`,
  })
  guardarCambios()
  return true
}

/** Registra que Bienestar recibió el acta firmada. Devuelve el error, o null si quedó registrada. */
export function registrarActaFirmada(codigo, recibidaEn, gestor) {
  const r = reservaGuardada(codigo)
  if (!r) return 'No encontramos la reserva.'
  const error = errorActaFirmada(r, estadoReserva(r), recibidaEn, hoyISO())
  if (error) return error
  r.acta_firmada = { recibida_en: recibidaEn, por: quien(gestor), registrada_en: marcaDeTiempo() }
  guardarCambios()
  return null
}

/** Reservas que ingresó este encargado, en cualquier región, de la más reciente a la más antigua. */
export const reservasIngresadasPor = (gestor) =>
  reservasGuardadas()
    .filter((r) => r.registrada_por && ((r.registrada_por.id ?? null) === null ? r.registrada_por.nombre === gestor.nombre : r.registrada_por.id === gestor.id))
    .sort((a, b) => (a.creada_en < b.creada_en ? 1 : -1))
    .map((r) => obtenerReserva(r.codigo))

/* ---------- Sorteo: postulación asistida de jubilados/as (rediseño 02-12-2026) ---------- */

/** Postula a nombre de un jubilado/a: una casa y un turno, con la vía y el respaldo de la solicitud. */
export function postularAPedido(datos, formal, gestor) {
  if (datos.usuario.calidad !== 'jubilado') return { error: 'La postulación asistida es para afiliados/as jubilados/as: el personal de CONAF postula por su cuenta.' }
  if (!formalizacionValida(formal, datos.usuario.calidad)) return { error: 'Falta la vía o el respaldo de la solicitud.' }
  const r = postular(datos)
  if (r.error) return r
  const p = postulacionGuardada(r.codigo)
  p.ingreso = registroIngreso(gestor, formal, datos.usuario.calidad, marcaDeTiempo())
  p.registrada_por = p.ingreso.por
  guardarCambios()
  return r
}

const conVia = (gestor, { via, via_detalle = '' }) => ({ ...quien(gestor), en: marcaDeTiempo(), via, ...(via === 'otra' && { via_detalle: via_detalle.trim() }) })

/** Retira la postulación a pedido de la persona. */
export function retirarAPedido(codigo, via, gestor) {
  const p = postulacionGuardada(codigo)
  if (!p || p.estado !== 'postulada') return false
  retirarPostulacion(codigo)
  p.retirada_por = conVia(gestor, via)
  p.notificaciones.push({ tipo: 'retiro', en: marcaDeTiempo(), detalle: `Postulación retirada a pedido de la persona (registró ${gestor.nombre})` })
  guardarCambios()
  return true
}

/** ¿Sigue abierta la oferta? Dentro de las HORAS_OFERTA desde que se envió. */
export const ofertaVigente = (p, ahoraISO = marcaDeTiempo()) => p?.estado === 'ofertada' && ahoraISO <= p.oferta.vence_en

/**
 * Registra la respuesta que la persona dio al encargado a una oferta de la lista de espera,
 * dentro del plazo. Devuelve { reserva } si aceptó, {} si rechazó, o { error }.
 */
export function responderOfertaAPedido(codigo, acepta, via, gestor) {
  const p = postulacionGuardada(codigo)
  if (!ofertaVigente(p, marcaDeTiempo())) return { error: `La oferta ya no está vigente: el plazo es de ${HORAS_OFERTA} horas.` }
  p.oferta.registrada_por = conVia(gestor, via)
  const reserva = responderOferta(codigo, acepta)
  return acepta ? { reserva } : {}
}

/** Postulaciones del sorteo vigente que ingresó este encargado. */
export const postulacionesIngresadasPor = (gestor) => postulaciones().filter((p) => p.registrada_por?.id === gestor.id).sort((a, b) => (a.creada_en < b.creada_en ? 1 : -1))
