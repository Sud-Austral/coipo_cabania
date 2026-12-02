// Sorteo con jubilados/as sin ingreso (rediseño del 02-12-2026): postulación asistida, retiro,
// respuesta a una oferta dentro de las 48 horas y vacantes de otro servicio. Correr: npm test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FORMALIZACION_VACIA } from '../../src/lib/asistida.js'
import { PARAMETROS, estadoNoche, validarFechas } from '../../src/lib/reglas.js'
import { HORAS_OFERTA } from '../../src/lib/sorteo.js'
import { hoyISO, sumarDias } from '../../src/lib/fechas.js'
import { NOMINA } from '../../src/datos/usuarios.js'
import { buscarPersona, desistirReserva, obtenerReserva, postulacionDe, postulacionGuardada, realizarSorteo, sorteoVigente, todasLasReservas } from '../../src/datos/servicio.js'
import { ofertaVigente, postularAPedido, responderOfertaAPedido, retirarAPedido } from '../../src/datos/asistida.js'

const ENCARGADA = NOMINA.find((p) => p.perfil === 'encargada')
const CENTRAL = NOMINA.find((p) => p.perfil === 'central')
const HERNAN = NOMINA.find((p) => p.calidad === 'jubilado')
const MARIA = NOMINA.find((p) => p.calidad === 'afiliado' && p.perfil === 'solicitante')
const formal = { ...FORMALIZACION_VACIA, via: 'telefono', respaldo_tipo: 'correo', respaldo_referencia: 'Correo del 24-11' }
const TELEFONO = { via: 'telefono' }

/** Datos de postulación a la primera casa y turno disponibles. */
function datos(usuario, turnoIndice = 0, casaId = 15) {
  const s = sorteoVigente()
  return { usuario, casa_id: casaId, turno: s.turnosCasa(casaId)[turnoIndice].entrada, personas: 2, forma_pago: { tipo: 'transferencia', anticipado: true }, contacto: { correo: usuario.correo, telefono: usuario.telefono } }
}

test('los datos de prueba ya traen a los jubilados/as postulados por un encargado', () => {
  const p = postulacionDe(HERNAN.id)
  assert.ok(p.ingreso && p.registrada_por, 'Hernán fue postulado por un encargado')
  assert.ok(sorteoVigente().postulaciones.filter((x) => x.titular.calidad === 'jubilado').every((x) => x.ingreso?.respaldo))
  const sinIngreso = todasLasReservas().filter((r) => ['jubilado', 'otro_servicio'].includes(r.titular.calidad) && !r.ingreso)
  assert.equal(sinIngreso.length, 0, 'ninguna reserva de jubilado/a u otro servicio aparece hecha por la persona')
})

test('retirar a nombre de la persona registra quién y por qué vía; luego se puede volver a postular', () => {
  const p = postulacionDe(HERNAN.id)
  assert.equal(retirarAPedido(p.codigo, { via: 'correo' }, ENCARGADA), true)
  const g = postulacionGuardada(p.codigo)
  assert.equal(g.estado, 'retirada')
  assert.equal(g.retirada_por.via, 'correo')
  assert.equal(g.retirada_por.nombre, ENCARGADA.nombre)
  assert.equal(retirarAPedido(p.codigo, TELEFONO, ENCARGADA), false, 'no se retira dos veces')
  assert.equal(postulacionDe(HERNAN.id), null)
})

test('postular a nombre de un jubilado/a exige vía y respaldo, y queda registrado quién la ingresó', () => {
  const hernan = buscarPersona(HERNAN.rut)
  assert.match(postularAPedido(datos(hernan), FORMALIZACION_VACIA, CENTRAL).error, /vía o el respaldo/)
  const r = postularAPedido(datos(hernan), formal, CENTRAL)
  assert.ok(r.codigo, r.error)
  const p = postulacionGuardada(r.codigo)
  assert.equal(p.ingreso.por.nombre, CENTRAL.nombre)
  assert.equal(p.ingreso.respaldo.tipo, 'correo')
  assert.match(postularAPedido(datos(hernan, 1), formal, CENTRAL).error, /un solo turno/, 'sigue siendo una postulación por persona')
})

test('la postulación asistida es solo para jubilados/as', () => {
  assert.match(postularAPedido(datos(buscarPersona(MARIA.rut)), formal, ENCARGADA).error, /jubilados/)
})

test('respuesta a una oferta: dentro de las 48 horas, con vía; la reserva hereda el ingreso', () => {
  realizarSorteo(CENTRAL)
  const s = sorteoVigente()
  // Un turno adjudicado con lista de espera encabezada por un jubilado/a.
  const enEspera = s.postulaciones.filter((p) => p.estado === 'espera' && p.posicion === 1 && p.titular.calidad === 'jubilado')
  const caso = enEspera.find((e) => s.postulaciones.some((p) => p.estado === 'adjudicada' && p.casa_id === e.casa_id && p.turno === e.turno))
  assert.ok(caso, 'hay un jubilado/a primero en una lista de espera')
  const adjudicada = s.postulaciones.find((p) => p.estado === 'adjudicada' && p.casa_id === caso.casa_id && p.turno === caso.turno)
  desistirReserva(adjudicada.reserva)
  const ofertada = postulacionGuardada(caso.codigo)
  assert.equal(ofertada.estado, 'ofertada')
  assert.equal(ofertaVigente(ofertada, ofertada.oferta.enviada_en), true)
  assert.equal(ofertaVigente(ofertada, sumarDias(ofertada.oferta.vence_en.slice(0, 10), 1) + 'T00:00:00'), false, `pasadas las ${HORAS_OFERTA} horas ya no vale`)
  const r = responderOfertaAPedido(caso.codigo, true, { via: 'telefono' }, ENCARGADA)
  assert.ok(r.reserva, r.error)
  assert.equal(postulacionGuardada(caso.codigo).oferta.registrada_por.nombre, ENCARGADA.nombre)
  const reserva = obtenerReserva(r.reserva)
  assert.equal(reserva.registrada_por.nombre, caso.ingreso.por.nombre, 'la reserva queda como ingresada por quien postuló')
  assert.equal(reserva.aceptacion_pendiente, false)
  assert.match(responderOfertaAPedido(caso.codigo, true, TELEFONO, ENCARGADA).error, /ya no está vigente/)
})

test('vacantes para otro servicio: respetan los 15 días mientras el parámetro lo diga', () => {
  const hoy = hoyISO()
  const lejos = sumarDias(hoy, 40)
  const liberadas = new Set([lejos, sumarDias(lejos, 1)])
  const rango = { entrada: lejos, salida: sumarDias(lejos, 2), noDisponibles: new Set(), hoy, calidad: 'otro_servicio', liberadas }
  assert.equal(PARAMETROS.vacantes_otro_servicio_respetan_anticipacion, true)
  assert.equal(estadoNoche(lejos, new Set(), hoy, 'otro_servicio', liberadas), 'fuera_plazo')
  assert.ok(validarFechas(rango).some((e) => /15 días/.test(e)))
  PARAMETROS.vacantes_otro_servicio_respetan_anticipacion = false
  try {
    assert.equal(estadoNoche(lejos, new Set(), hoy, 'otro_servicio', liberadas), 'disponible')
    assert.equal(validarFechas(rango).filter((e) => /15 días/.test(e)).length, 0)
    assert.ok(validarFechas({ ...rango, salida: sumarDias(lejos, 3) }).some((e) => /15 días/.test(e)), 'si una noche no es vacante, rige el plazo')
  } finally {
    PARAMETROS.vacantes_otro_servicio_respetan_anticipacion = true
  }
})
