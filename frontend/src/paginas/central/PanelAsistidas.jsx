import { indicadoresAsistidas } from '../../lib/indicadores.js'
import { VIAS } from '../../lib/asistida.js'
import { BarrasHorizontales, Panel } from '../../componentes/graficos.jsx'
import { nombreRegion } from '../encargada/comun.jsx'

const CORTO = { jubilado: 'Jubilado/a', otro_servicio: 'Otro servicio público', afiliado: 'Afiliado/a activo/a', no_afiliado: 'No afiliado/a' }
const pct = (x) => `${Math.round(x * 100)}%`
const cargo = (e) => (e.perfil === 'central' ? 'Oficina Central' : `Encargada regional · ${nombreRegion(e.region)}`)

/** Dashboard: reservas que ingresaron los encargados a pedido de las personas (rediseño 02-12-2026). */
export function PanelAsistidas({ reservas, casas, desde, hasta, region }) {
  const a = indicadoresAsistidas({ reservas, casas, desde, hasta, region })
  return (
    <Panel titulo="Reservas asistidas" subtitulo={`Ingresadas por un encargado en el período: ${a.total} (${pct(a.proporcion)} de las reservas ingresadas)`}>
      {a.total === 0 ? (
        <p className="text-[15px] text-tinta-500">No hay reservas asistidas en el período.</p>
      ) : (
        <>
          <h3 className="text-[14px] font-semibold text-tinta-900">Por calidad de la persona</h3>
          <div className="mt-2">
            <BarrasHorizontales datos={a.porCalidad.map((c) => ({ etiqueta: CORTO[c.clave] ?? c.clave, valor: c.reservas }))} formato={(v) => `${v} (${pct(v / a.total)})`} />
          </div>
          <h3 className="mt-6 text-[14px] font-semibold text-tinta-900">Por encargado</h3>
          <div className="mt-2">
            <BarrasHorizontales datos={a.porEncargado.map((e) => ({ etiqueta: e.nombre, valor: e.reservas, e }))} formato={(v) => `${v}`} detalle={(d) => cargo(d.e)} />
          </div>
          <p className="mt-4 text-[13px] text-tinta-500">Vía de la solicitud: {a.porVia.map((v) => `${(VIAS[v.clave] ?? v.clave).toLowerCase()} ${v.reservas}`).join(' · ')}.</p>
        </>
      )}
    </Panel>
  )
}
