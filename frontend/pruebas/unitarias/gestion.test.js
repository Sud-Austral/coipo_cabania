// Gestión posterior a cargo del encargado (rediseño del 02-12-2026): permisos, desistimiento a
// nombre de la persona, reenvíos y acta firmada. Correr: npm test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FORMALIZACION_VACIA, puedeGestionar, puedeRegistrarActa, reenviosPosibles, registroIngreso } from '../../src/lib/asistida.js'
import { estadoReserva, formasDePago, tarifaPara } from '../../src/lib/reglas.js'
import { hoyISO, sumarDias } from '../../src/lib/fechas.js'
import { NOMINA } from '../../src/datos/usuarios.js'
import { crearReserva, listarCasas, obtenerReserva, ocupacionesDe, todasLasReservas } from '../../src/datos/servicio.js'
import { desistirAPedido, reenviar, registrarActaFirmada, reservasIngresadasPor } from '../../src/datos/asistida.js'

const ENCARGADA = NOMINA.find((p) => p.perfil === 'encargada')
const CENTRAL = NOMINA.find((p) => p.perfil === 'central')
const OTRA_ENCARGADA = { ...ENCARGADA, id: 999, nombre: 'Encargada de otra región', region: '99' }
const JUBILADO = NOMINA.find((p) => p.calidad === 'jubilado')
const formal = { ...FORMALIZACION_VACIA, via: 'telefono', respaldo_tipo: 'correo', respaldo_referencia: 'Correo del 24-11' }

function fechasLibres(casa, desde) {
  const ocup = ocupacionesDe(casa.id)
  for (let d = desde; d < 400; d++) {
    const entrada = sumarDias(hoyISO(), d)
    const salida = sumarDias(entrada, 2)
    if (!ocup.some((o) => entrada < sumarDias(o.salida, 1) && sumarDias(o.entrada, -1) < salida)) return { entrada, salida }
  }
  throw new Error('sin fechas libres')
}

/** Reserva asistida de un jubilado/a en una casa de otra región que la de la encargada. */
function reservaAsistida(gestor, { fueraDeRegion = true, desde = 60 } = {}) {
  const casa = listarCasas().find((c) => (fueraDeRegion ? c.region !== ENCARGADA.region : c.region === ENCARGADA.region))
  const codigo = crearReserva({
    usuario: JUBILADO,
    casa,
    ...fechasLibres(casa, desde),
    tarifa_noche: tarifaPara(casa, JUBILADO),
    ocupantes: [{ nombre: JUBILADO.nombre, parentesco: 'titular' }],
    contacto: { telefono: '+56 9 0000 0003', correo: 'jubilado@ejemplo.invalid' },
    forma_pago: { tipo: formasDePago(JUBILADO)[0], anticipado: true, glosa: 'x' },
    ingreso: registroIngreso(gestor, formal, JUBILADO.calidad),
  })
  return obtenerReserva(codigo)
}

test('quién gestiona: Oficina Central todas; la encargada, su región y las que ingresó', () => {
  const ajena = reservaAsistida(CENTRAL)
  const propia = reservaAsistida(ENCARGADA)
  const deSuRegion = reservaAsistida(CENTRAL, { fueraDeRegion: false })
  assert.equal(puedeGestionar(CENTRAL, ajena, ajena.casa.region), true)
  assert.equal(puedeGestionar(ENCARGADA, ajena, ajena.casa.region), false, 'otra región, ingresada por otro')
  assert.equal(puedeGestionar(ENCARGADA, propia, propia.casa.region), true, 'otra región, pero la ingresó ella')
  assert.equal(puedeGestionar(ENCARGADA, deSuRegion, deSuRegion.casa.region), true, 'casa de su región')
  assert.equal(puedeGestionar(OTRA_ENCARGADA, propia, propia.casa.region), false)
  assert.equal(puedeGestionar(JUBILADO, propia, propia.casa.region), false, 'una persona solicitante no gestiona')
})

test('el acta firmada la registra la encargada de la región de la casa u Oficina Central', () => {
  const propia = reservaAsistida(ENCARGADA)
  assert.equal(puedeRegistrarActa(ENCARGADA, propia.casa.region), false, 'la ingresó ella, pero la casa es de otra región')
  assert.equal(puedeRegistrarActa(ENCARGADA, ENCARGADA.region), true)
  assert.equal(puedeRegistrarActa(CENTRAL, '01'), true)
})

test('«ingresadas por mí» trae las que ingresó, en cualquier región', () => {
  const propia = reservaAsistida(ENCARGADA)
  const lista = reservasIngresadasPor(ENCARGADA)
  assert.ok(lista.some((r) => r.codigo === propia.codigo))
  assert.ok(lista.every((r) => r.registrada_por.id === ENCARGADA.id))
})

test('desistir a nombre de la persona: costo vigente, quién y por qué vía', () => {
  const r = reservaAsistida(ENCARGADA, { desde: 80 })
  const cargo = desistirAPedido(r.codigo, { via: 'otra', via_detalle: ' Carta ' }, ENCARGADA)
  const d = obtenerReserva(r.codigo)
  assert.equal(cargo, 0, 'con más de 10 días hábiles no tiene costo')
  assert.equal(d.estado, 'desistida')
  assert.equal(d.cargo_desistimiento, 0)
  assert.equal(d.desistida_por.id, ENCARGADA.id)
  assert.equal(d.desistida_por.via, 'otra')
  assert.equal(d.desistida_por.via_detalle, 'Carta')
  assert.match(d.notificaciones.at(-1).detalle, /desistimiento sin costo.*carta.*Carolina/i)
})

test('desistir fuera de plazo cobra la estadía completa', () => {
  const r = reservaAsistida(ENCARGADA, { desde: 3 })
  assert.equal(desistirAPedido(r.codigo, { via: 'telefono' }, ENCARGADA), r.total)
})

test('reenviar deja una notificación nueva, solo de lo que corresponde', () => {
  const r = reservaAsistida(ENCARGADA, { desde: 90 })
  assert.deepEqual(reenviosPosibles(r, estadoReserva(r)), ['comprobante', 'transferencia'], 'por confirmar y sin acta')
  const antes = r.notificaciones.length
  assert.equal(reenviar(r.codigo, 'transferencia', ENCARGADA), true)
  assert.equal(reenviar(r.codigo, 'acta', ENCARGADA), false, 'no hay acta que reenviar')
  const n = obtenerReserva(r.codigo).notificaciones
  assert.equal(n.length, antes + 1)
  assert.equal(n.at(-1).tipo, 'reenvio')
  assert.match(n.at(-1).detalle, /datos para la transferencia a jubilado@ejemplo\.invalid/)
  desistirAPedido(r.codigo, { via: 'telefono' }, ENCARGADA)
  assert.deepEqual(reenviosPosibles(obtenerReserva(r.codigo), 'desistida'), [], 'una reserva desistida no se reenvía')
})

test('acta firmada: desde la llegada, con fecha válida, y queda quién la recibió', () => {
  const futura = reservaAsistida(ENCARGADA)
  assert.match(registrarActaFirmada(futura.codigo, hoyISO(), ENCARGADA), /desde el día de llegada/)
  const terminada = todasLasReservas().find((r) => estadoReserva(r) === 'finalizada' && r.actas?.length)
  assert.ok(terminada, 'los datos de prueba tienen una estadía terminada con acta')
  assert.match(registrarActaFirmada(terminada.codigo, sumarDias(hoyISO(), 1), CENTRAL), /futura/)
  assert.match(registrarActaFirmada(terminada.codigo, sumarDias(terminada.entrada, -1), CENTRAL), /anterior a la llegada/)
  assert.equal(registrarActaFirmada(terminada.codigo, terminada.salida, CENTRAL), null)
  const a = obtenerReserva(terminada.codigo).acta_firmada
  assert.equal(a.recibida_en, terminada.salida)
  assert.equal(a.por.nombre, CENTRAL.nombre)
})
