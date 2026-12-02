import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useDatos } from '../../datos/servicio.js'
import { postulacionesIngresadasPor, reservasIngresadasPor } from '../../datos/asistida.js'
import { REGIONES } from '../../datos/casas.js'
import { fechaCorta, rangoFechas } from '../../lib/fechas.js'
import { plural } from '../../lib/formato.js'
import { textoVia } from '../../lib/asistida.js'
import { CALIDADES, ESTADOS, estadoReserva } from '../../lib/reglas.js'
import { Estado, Tarjeta } from '../../componentes/ui.jsx'
import { EstadoPostulacion, salidaTurno } from '../../componentes/Postulacion.jsx'
import { useSesion } from '../../componentes/Perfil.jsx'

const nombreRegion = (c) => REGIONES.find((r) => r.codigo === c)?.nombre ?? '—'
const FILTROS = ['todas', 'por_confirmar', 'confirmada', 'en_curso', 'finalizada', 'desistida', 'anulada']

/**
 * «Ingresadas por mí» (rediseño 02-12-2026): las reservas y postulaciones que el encargado
 * registró a pedido de las personas, en cualquier región. Desde aquí se abre cada reserva para
 * gestionarla a nombre de la persona.
 */
export function Ingresadas() {
  useDatos()
  const { usuario } = useSesion()
  const [filtro, setFiltro] = useState('todas')
  const todas = reservasIngresadasPor(usuario).map((r) => ({ ...r, visible: estadoReserva(r) }))
  const lista = todas.filter((r) => filtro === 'todas' || r.visible === filtro)
  const postulaciones = postulacionesIngresadasPor(usuario)
  const cuenta = (f) => (f === 'todas' ? todas.length : todas.filter((r) => r.visible === f).length)

  return (
    <>
      <h1 className="text-2xl font-bold">Ingresadas por mí</h1>
      <p className="mt-1 max-w-3xl text-[15px] text-tinta-500">
        Reservas y postulaciones que usted registró a pedido de las personas, en cualquier región. Abra una reserva para reenviar documentos, desistir a nombre de la persona o ver su historial.
      </p>

      <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Filtrar por estado">
        {FILTROS.filter((f) => f === 'todas' || cuenta(f) > 0).map((f) => (
          <button
            key={f}
            type="button"
            role="tab"
            aria-selected={filtro === f}
            onClick={() => setFiltro(f)}
            className={`rounded-full px-3 py-1.5 text-sm ring-1 ring-inset ${filtro === f ? 'bg-verde-700 font-semibold text-white ring-verde-700' : 'bg-white text-tinta-700 ring-borde hover:bg-stone-50'}`}
          >
            {f === 'todas' ? 'Todas' : ESTADOS[f].etiqueta} <span className="opacity-70">{cuenta(f)}</span>
          </button>
        ))}
      </div>

      {lista.length === 0 ? (
        <Tarjeta className="mt-4 p-6 text-center text-tinta-500">
          Aún no ha ingresado reservas.{' '}
          <Link to="/gestion/reservar" className="font-medium text-verde-700 hover:underline">
            Reservar para otra persona
          </Link>
        </Tarjeta>
      ) : (
        <ul className="mt-4 divide-y divide-borde rounded-xl border border-borde bg-white">
          {lista.map((r) => (
            <li key={r.codigo}>
              <Link to={`/gestion/reserva/${r.codigo}`} className="flex flex-col gap-1 px-4 py-3 hover:bg-stone-50 sm:flex-row sm:items-center sm:gap-4">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-verde-800">{r.titular.nombre}</p>
                  <p className="text-[13px] text-tinta-500">
                    {CALIDADES[r.titular.calidad]} · pedida {textoVia(r.ingreso).toLowerCase()} · ingresada el {fechaCorta(r.creada_en.slice(0, 10), true)}
                  </p>
                </div>
                <div className="min-w-0 sm:w-64">
                  <p className="text-[15px]">{r.casa.nombre}</p>
                  <p className="text-[13px] text-tinta-500">
                    {rangoFechas(r.entrada, r.salida)} · {nombreRegion(r.casa.region)}
                  </p>
                </div>
                <div className="sm:w-32 sm:text-right">
                  <Estado estado={r.visible} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-[13px] text-tinta-500">{plural(lista.length, 'reserva', 'reservas')}</p>

      {postulaciones.length > 0 && (
        <>
          <h2 className="mt-8 text-lg font-semibold">Postulaciones al sorteo</h2>
          <ul className="mt-3 divide-y divide-borde rounded-xl border border-borde bg-white">
            {postulaciones.map((p) => (
              <li key={p.codigo}>
                <Link to={`/gestion/postular?rut=${encodeURIComponent(p.titular.rut)}`} className="flex flex-col gap-1 px-4 py-3 hover:bg-stone-50 sm:flex-row sm:items-center sm:gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-verde-800">{p.titular.nombre}</p>
                    <p className="text-[13px] text-tinta-500">
                      {p.codigo} · ingresada el {fechaCorta(p.creada_en.slice(0, 10), true)}
                    </p>
                  </div>
                  <p className="text-[15px] sm:w-64">
                    {p.casa.nombre} · {rangoFechas(p.turno, salidaTurno(p))}
                  </p>
                  <div className="sm:w-32 sm:text-right">
                    <EstadoPostulacion estado={p.estado} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
