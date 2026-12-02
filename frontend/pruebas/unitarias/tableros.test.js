// Tableros (rediseño del 02-12-2026): conteo de reservas asistidas y «ingresadas por mí». Correr: npm test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { indicadoresAsistidas } from '../../src/lib/indicadores.js'
import { NOMINA } from '../../src/datos/usuarios.js'
import { listarCasas, todasLasReservas } from '../../src/datos/servicio.js'
import { postulacionesIngresadasPor, reservasIngresadasPor } from '../../src/datos/asistida.js'

const casas = [
  { id: 1, region: '05' },
  { id: 2, region: '13' },
]
const carolina = { id: 5, nombre: 'Carolina', perfil: 'encargada', region: '05' }
const patricia = { id: 6, nombre: 'Patricia', perfil: 'central', region: null }
const r = (casa_id, creada_en, calidad, por, via = 'telefono') => ({ casa_id, creada_en, titular: { calidad }, ...(por && { ingreso: { por, via } }) })
const reservas = [
  r(1, '2026-11-02T10:00:00', 'jubilado', carolina),
  r(1, '2026-11-03T10:00:00', 'otro_servicio', carolina, 'correo'),
  r(2, '2026-11-04T10:00:00', 'jubilado', patricia),
  r(2, '2026-11-05T10:00:00', 'afiliado', null),
  r(1, '2026-10-30T10:00:00', 'jubilado', carolina), // fuera del período
  r(2, '2026-12-01T00:00:00', 'jubilado', patricia), // día de cierre: fuera
]
const periodo = { reservas, casas, desde: '2026-11-01', hasta: '2026-12-01' }

test('cuenta las asistidas del período por calidad, por encargado y por vía', () => {
  const a = indicadoresAsistidas(periodo)
  assert.equal(a.total, 3)
  assert.equal(a.proporcion, 3 / 4)
  assert.deepEqual(a.porCalidad, [{ clave: 'jubilado', reservas: 2 }, { clave: 'otro_servicio', reservas: 1 }])
  assert.deepEqual(a.porEncargado.map((e) => [e.nombre, e.perfil, e.reservas]), [['Carolina', 'encargada', 2], ['Patricia', 'central', 1]])
  assert.deepEqual(a.porVia, [{ clave: 'telefono', reservas: 2 }, { clave: 'correo', reservas: 1 }])
})

test('el filtro de región cuenta por la región de la casa', () => {
  const a = indicadoresAsistidas({ ...periodo, region: '13' })
  assert.equal(a.total, 1)
  assert.equal(a.proporcion, 1 / 2)
  assert.equal(a.porEncargado[0].nombre, 'Patricia')
})

test('sin reservas en el período no divide por cero', () => {
  assert.deepEqual(indicadoresAsistidas({ ...periodo, desde: '2025-01-01', hasta: '2025-02-01' }).proporcion, 0)
})

test('con los datos de prueba: las asistidas de cada encargado suman el total', () => {
  const a = indicadoresAsistidas({ reservas: todasLasReservas(), casas: listarCasas({ incluirInactivas: true }), desde: '2026-01-01', hasta: '2027-01-01' })
  assert.ok(a.total > 0)
  assert.equal(a.porEncargado.reduce((s, e) => s + e.reservas, 0), a.total)
  assert.ok(a.porCalidad.every((c) => ['jubilado', 'otro_servicio', 'afiliado', 'no_afiliado'].includes(c.clave)))
})

test('«ingresadas por mí» trae solo lo de esa persona, reservas y postulaciones', () => {
  const encargada = NOMINA.find((p) => p.perfil === 'encargada')
  const mias = reservasIngresadasPor(encargada)
  assert.ok(mias.length > 0, 'la encargada de prueba tiene reservas ingresadas')
  assert.ok(mias.every((x) => x.registrada_por.id === encargada.id))
  assert.ok(postulacionesIngresadasPor(encargada).every((p) => p.registrada_por.id === encargada.id))
  const central = NOMINA.find((p) => p.perfil === 'central')
  assert.ok(reservasIngresadasPor(central).every((x) => x.registrada_por.id === central.id))
})
