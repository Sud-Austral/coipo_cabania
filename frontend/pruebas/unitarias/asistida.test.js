// Reserva asistida (rediseño del 02-12-2026): formalización y reglas que siguen rigiendo.
// Correr: npm test  (node --test, sin dependencias). La capa de datos corre en Node sin
// localStorage: siembra los datos de prueba en memoria.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FORMALIZACION_VACIA, erroresFormalizacion, formalizacionValida, registroIngreso } from '../../src/lib/asistida.js'
import { ADICIONAL_TARIFA, PARAMETROS, formasDePago, porConfirmar, tarifaPara, tarifaTramo, validarFechas } from '../../src/lib/reglas.js'
import { sumarDias } from '../../src/lib/fechas.js'
import { EXTERNO_DEMO, NOMINA } from '../../src/datos/usuarios.js'
import { crearReserva, listarCasas, obtenerReserva, ocupacionesDe } from '../../src/datos/servicio.js'

const GESTOR = { id: 5, nombre: 'Carolina Núñez Vidal', perfil: 'encargada', region: '05' }
const HOY = '2026-11-25'
const persona = (calidad) => NOMINA.find((p) => p.perfil === 'solicitante' && p.calidad === calidad && !p.plazo_fijo)
const OTRO_SERVICIO = { ...EXTERNO_DEMO, id: 'ext-' + EXTERNO_DEMO.rut, region: '13', calidad: 'otro_servicio', plazo_fijo: false }
const conVia = { ...FORMALIZACION_VACIA, via: 'telefono' }
const completa = { ...conVia, respaldo_tipo: 'correo', respaldo_referencia: 'Correo del 28-11, asunto Reserva' }

test('la vía es obligatoria en toda reserva asistida', () => {
  for (const calidad of ['afiliado', 'no_afiliado', 'jubilado', 'otro_servicio']) {
    assert.ok(erroresFormalizacion(FORMALIZACION_VACIA, calidad).via, calidad)
  }
  assert.ok(erroresFormalizacion({ ...conVia, via: 'otra' }, 'afiliado').via_detalle, '«otra» pide decir cuál')
  assert.equal(formalizacionValida({ ...conVia, via: 'otra', via_detalle: 'Carta' }, 'afiliado'), true)
})

test('el respaldo se pide solo para jubilados/as y otros servicios', () => {
  assert.equal(formalizacionValida(conVia, 'afiliado'), true)
  assert.equal(formalizacionValida(conVia, 'no_afiliado'), true)
  for (const calidad of ['jubilado', 'otro_servicio']) {
    const e = erroresFormalizacion(conVia, calidad)
    assert.ok(e.respaldo_tipo && e.respaldo_referencia, calidad)
    assert.equal(formalizacionValida(completa, calidad), true, calidad)
  }
  assert.ok(erroresFormalizacion({ ...completa, respaldo_tipo: 'whatsapp' }, 'jubilado').respaldo_tipo, 'un tipo fuera de los aceptados no vale')
})

test('el adjunto es opcional, salvo que el parámetro lo exija', () => {
  assert.equal(PARAMETROS.respaldo_adjunto_obligatorio, false)
  assert.equal(formalizacionValida(completa, 'jubilado'), true)
  const exige = { ...PARAMETROS, respaldo_adjunto_obligatorio: true }
  assert.ok(erroresFormalizacion(completa, 'jubilado', exige).adjunto)
  assert.equal(formalizacionValida({ ...completa, adjunto: { nombre: 'correo.pdf', tipo: 'application/pdf' } }, 'jubilado', exige), true)
})

test('el registro del ingreso guarda quién, cuándo, vía y respaldo, sin el contenido del archivo', () => {
  const f = { ...completa, adjunto: { nombre: 'correo.pdf', tipo: 'application/pdf', contenido: 'NO' } }
  const r = registroIngreso(GESTOR, f, 'jubilado', '2026-11-25T10:00:00')
  assert.deepEqual(r, {
    por: { id: 5, nombre: GESTOR.nombre, perfil: 'encargada', region: '05' },
    en: '2026-11-25T10:00:00',
    via: 'telefono',
    respaldo: { tipo: 'correo', referencia: completa.respaldo_referencia, adjunto: { nombre: 'correo.pdf', tipo: 'application/pdf' } },
  })
  assert.equal(registroIngreso(GESTOR, completa, 'afiliado', 'x').respaldo, undefined, 'al personal de CONAF no se le pide respaldo')
})

/** Primeras dos noches libres de una casa, desde 30 días después de hoy. */
function fechasLibres(casa, desde = 30) {
  const ocup = ocupacionesDe(casa.id)
  for (let d = desde; d < 400; d++) {
    const entrada = sumarDias(new Date().toISOString().slice(0, 10), d)
    const salida = sumarDias(entrada, 2)
    if (!ocup.some((o) => entrada < sumarDias(o.salida, 1) && sumarDias(o.entrada, -1) < salida)) return { entrada, salida }
  }
  throw new Error('sin fechas libres')
}

function reservar(usuario, formalizacion, casaIndice) {
  const casa = listarCasas()[casaIndice]
  const forma = formasDePago(usuario)[0]
  return obtenerReserva(
    crearReserva({
      usuario,
      casa,
      ...fechasLibres(casa),
      tarifa_noche: tarifaPara(casa, usuario),
      ocupantes: [{ nombre: usuario.nombre, parentesco: 'titular' }],
      contacto: { telefono: '+56 9 0000 0001', correo: 'persona@ejemplo.invalid' },
      forma_pago: forma === 'planilla' ? { tipo: 'planilla', cuotas: 1, autorizacion: !formalizacion } : { tipo: 'transferencia', anticipado: true, glosa: 'x' },
      ...(formalizacion && { ingreso: registroIngreso(GESTOR, formalizacion, usuario.calidad, '2026-11-25T10:00:00') }),
    }),
  )
}

test('jubilado/a asistido: queda por confirmar, sin enlace de aceptación y con su respaldo', () => {
  const r = reservar(persona('jubilado'), completa, 0)
  assert.equal(porConfirmar(r), true)
  assert.equal(r.aceptacion_pendiente, false)
  assert.equal(r.notificaciones.some((n) => n.tipo === 'aceptacion'), false)
  assert.deepEqual(r.notificaciones.map((n) => n.tipo), ['por_confirmar'])
  assert.equal(r.ingreso.respaldo.tipo, 'correo')
  assert.equal(r.registrada_por.nombre, GESTOR.nombre)
})

test('otro servicio asistido: igual que jubilado/a, por confirmar y sin enlace', () => {
  const r = reservar(OTRO_SERVICIO, completa, 1)
  assert.equal(porConfirmar(r), true)
  assert.equal(r.aceptacion_pendiente, false)
  assert.equal(r.notificaciones.some((n) => n.tipo === 'aceptacion'), false)
})

test('personal de CONAF asistido: sigue recibiendo el enlace para aceptar y autorizar', () => {
  const r = reservar(persona('afiliado'), conVia, 2)
  assert.equal(r.aceptacion_pendiente, true)
  assert.equal(r.acepta_reglamento, false)
  assert.ok(r.notificaciones.some((n) => n.tipo === 'aceptacion' && /autorizar el descuento/.test(n.detalle)))
  assert.equal(r.ingreso.via, 'telefono')
  assert.equal(r.ingreso.respaldo, undefined)
})

test('la reserva propia del personal de CONAF no cambia', () => {
  const r = reservar(persona('afiliado'), null, 3)
  assert.equal(r.acepta_reglamento, true)
  assert.equal(r.ingreso, undefined)
  assert.equal(r.registrada_por, undefined)
  assert.deepEqual(r.notificaciones.map((n) => n.tipo), ['confirmacion'])
})

test('en la reserva asistida siguen rigiendo anticipación, pago y tarifa', () => {
  const jubilado = persona('jubilado')
  const casa = listarCasas()[0]
  const sinNada = { noDisponibles: new Set(), hoy: HOY }
  // Pago: siempre transferencia antes de llegar.
  assert.deepEqual(formasDePago(jubilado), ['transferencia'])
  assert.deepEqual(formasDePago(OTRO_SERVICIO), ['transferencia'])
  // Tarifa: jubilado/a sin adicional; otro servicio con adicional por noche.
  assert.equal(tarifaPara(casa, jubilado), tarifaTramo(casa, 'a') + ADICIONAL_TARIFA.jubilado)
  assert.equal(ADICIONAL_TARIFA.jubilado, 0)
  assert.ok(tarifaPara(casa, OTRO_SERVICIO) > tarifaPara(casa, jubilado))
  // Anticipación: 15 días para otro servicio, 90 para jubilado/a.
  const en20 = { entrada: sumarDias(HOY, 20), salida: sumarDias(HOY, 22) }
  assert.ok(validarFechas({ ...sinNada, ...en20, calidad: 'otro_servicio' }).some((e) => /15 días/.test(e)))
  assert.equal(validarFechas({ ...sinNada, ...en20, calidad: 'jubilado' }).filter((e) => /anticipación/.test(e)).length, 0)
  const en100 = { entrada: sumarDias(HOY, 100), salida: sumarDias(HOY, 102) }
  assert.ok(validarFechas({ ...sinNada, ...en100, calidad: 'jubilado' }).some((e) => /90 días/.test(e)))
})
