import { useState } from 'react'
import { FileDown, Send } from 'lucide-react'
import { desistirAPedido, reenviar, registrarActaFirmada } from '../../datos/asistida.js'
import { fechaCorta, hoyISO, rangoFechas } from '../../lib/fechas.js'
import { pesos } from '../../lib/formato.js'
import { PARAMETROS, cargoDesistimiento, estadoReserva, limiteDesistimiento } from '../../lib/reglas.js'
import { REENVIOS, VIAS, accionesDisponibles, textoRespaldo, textoVia } from '../../lib/asistida.js'
import { Aviso, Boton, Campo, claseEntrada } from '../../componentes/ui.jsx'
import { ElegirVia } from './Formalizacion.jsx'

const CARGO = { central: 'Oficina Central', encargada: 'encargada regional' }
const ENVIO = {
  confirmacion: 'se envió el comprobante de reserva',
  por_confirmar: 'se enviaron los datos para la transferencia',
  anulacion: 'se envió el aviso de anulación por Bienestar',
  devolucion: 'se envió el aviso de devolución',
}

async function descargar(reserva, numero) {
  const { descargarActa } = await import('../../lib/acta.js')
  await descargarActa(reserva, reserva.actas.find((a) => a.numero === numero))
}

const dia = (iso) => fechaCorta(iso.slice(0, 10), true)

/** Historial de la reserva: quién la ingresó y cómo, cada envío, el desistimiento y el acta firmada. */
export function Historial({ reserva: r }) {
  return (
    <>
      <p className="mt-4 text-[13px] font-medium text-tinta-500">Historial</p>
      <ul className="mt-1 space-y-1 text-sm text-tinta-700">
        <li>
          {dia(r.creada_en)}: {r.ingreso ? `la ingresó ${r.ingreso.por.nombre} (${CARGO[r.ingreso.por.perfil] ?? r.ingreso.por.perfil}); la persona la pidió ${textoVia(r.ingreso).toLowerCase()}` : 'reservada por la persona'} · {r.confirmada_por ?? 'confirmada'}
          {r.ingreso?.respaldo && <span className="block text-tinta-500">Respaldo: {textoRespaldo(r.ingreso.respaldo)}</span>}
        </li>
        {(r.notificaciones ?? []).map((n, i) =>
          n.tipo === 'acta' ? (
            <li key={i} className="flex flex-wrap items-center gap-x-2">
              <span>
                {dia(n.en)}: se envió el acta de entrega a {r.contacto?.correo ?? 'su correo'}
              </span>
              <button type="button" onClick={() => descargar(r, n.acta)} className="inline-flex items-center gap-1 rounded px-1 font-medium text-verde-700 hover:bg-verde-50 hover:underline">
                <FileDown className="size-4" aria-hidden /> {n.acta}.pdf
              </button>
            </li>
          ) : (
            <li key={i}>
              {dia(n.en)}: {ENVIO[n.tipo] ?? n.detalle}
            </li>
          ),
        )}
        {r.acta_firmada && (
          <li>
            {dia(r.acta_firmada.registrada_en)}: {r.acta_firmada.por.nombre} registró el acta firmada, recibida el {fechaCorta(r.acta_firmada.recibida_en, true)}
          </li>
        )}
      </ul>
    </>
  )
}

/**
 * Acciones del encargado a nombre de la persona (rediseño 02-12-2026): reenviar, desistir y
 * registrar el acta firmada. No aparece si el encargado no gestiona esa reserva.
 */
export function AccionesGestion({ reserva: r, gestor }) {
  const [abierta, setAbierta] = useState(null)
  const [aviso, setAviso] = useState(null)
  const puede = accionesDisponibles(gestor, r, estadoReserva(r))
  if (!puede) return null
  // Si ya no queda nada por hacer (p. ej., recién desistida) sigue visible el aviso de lo último que se hizo.
  if (!puede.alguna && !aviso) return null

  const alternar = (que) => setAbierta(abierta === que ? null : que)
  const listo = (texto) => {
    setAbierta(null)
    setAviso(texto)
  }

  return (
    <section className="mt-5 border-t border-borde pt-4" aria-label="Gestionar a nombre de la persona">
      <h3 className="font-semibold">Gestionar a nombre de {r.titular.nombre}</h3>
      {aviso && (
        <div className="mt-2">
          <Aviso tipo="info">{aviso}</Aviso>
        </div>
      )}
      <Botones puede={puede} abierta={abierta} onAlternar={alternar} />
      <ActaRecibida acta={r.acta_firmada} />

      {abierta === 'reenviar' && <Reenviar reserva={r} opciones={puede.reenvios} gestor={gestor} onListo={listo} />}
      {abierta === 'acta' && <ActaFirmada reserva={r} gestor={gestor} onListo={listo} />}
      {abierta === 'desistir' && <Desistir reserva={r} gestor={gestor} onListo={listo} onCancelar={() => setAbierta(null)} />}
    </section>
  )
}

function ActaRecibida({ acta }) {
  if (!acta) return null
  return <p className="mt-2 text-[15px] text-verde-800">Acta firmada recibida el {fechaCorta(acta.recibida_en, true)} ({acta.por.nombre}).</p>
}

function Botones({ puede, abierta, onAlternar }) {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {puede.reenvios.length > 0 && (
        <Boton variante="secundario" aria-expanded={abierta === 'reenviar'} onClick={() => onAlternar('reenviar')}>
          <Send className="size-4" aria-hidden /> Reenviar
        </Boton>
      )}
      {puede.acta && (
        <Boton variante="secundario" aria-expanded={abierta === 'acta'} onClick={() => onAlternar('acta')}>
          Registrar acta firmada
        </Boton>
      )}
      {puede.desistir && (
        <Boton variante="textoPeligro" aria-expanded={abierta === 'desistir'} onClick={() => onAlternar('desistir')}>
          Desistir a su nombre
        </Boton>
      )}
    </div>
  )
}

function Reenviar({ reserva: r, opciones, gestor, onListo }) {
  const [que, setQue] = useState(opciones[0])
  return (
    <div className="mt-3 rounded-lg bg-stone-50 p-4">
      <Campo etiqueta="¿Qué reenviar?" ayuda={`Se envía a ${r.contacto?.correo ?? r.titular.correo}, el correo de contacto de la reserva.`}>
        <select className={claseEntrada} value={que} onChange={(e) => setQue(e.target.value)}>
          {opciones.map((o) => (
            <option key={o} value={o}>
              {REENVIOS[o]}
            </option>
          ))}
        </select>
      </Campo>
      <Boton className="mt-3" onClick={() => reenviar(r.codigo, que, gestor) && onListo(`Se reenvió: ${REENVIOS[que].toLowerCase()}. Quedó en el historial.`)}>
        Reenviar
      </Boton>
    </div>
  )
}

function ActaFirmada({ reserva: r, gestor, onListo }) {
  const hoy = hoyISO()
  const [fecha, setFecha] = useState(hoy < r.salida ? hoy : r.salida)
  const [error, setError] = useState(null)
  return (
    <div className="mt-3 rounded-lg bg-stone-50 p-4">
      <Campo etiqueta="Fecha en que la recibió" error={error}>
        <input type="date" className={`${claseEntrada} sm:w-56`} value={fecha} min={r.entrada} max={hoy} onChange={(e) => setFecha(e.target.value)} />
      </Campo>
      <p className="mt-2 text-[13px] text-tinta-500">Queda registrado que usted la recibió.</p>
      <Boton
        className="mt-3"
        onClick={() => {
          const e = registrarActaFirmada(r.codigo, fecha, gestor)
          if (e) return setError(e)
          onListo('Se registró la recepción del acta firmada.')
        }}
      >
        Registrar
      </Boton>
    </div>
  )
}

function Desistir({ reserva: r, gestor, onListo, onCancelar }) {
  const [via, setVia] = useState('')
  const [detalle, setDetalle] = useState('')
  const [intento, setIntento] = useState(false)
  const cargo = cargoDesistimiento(r)
  const limite = fechaCorta(limiteDesistimiento(r.entrada), true)
  const errores = {
    via: VIAS[via] ? null : 'Indique por qué vía le pidió desistir.',
    via_detalle: via === 'otra' && !detalle.trim() ? 'Indique cuál fue la vía.' : null,
  }
  return (
    <div className="mt-3 rounded-lg bg-stone-50 p-4">
      <p className="text-[15px]">
        {r.casa.nombre}, {rangoFechas(r.entrada, r.salida)}.
      </p>
      <p className={`mt-2 rounded-lg px-3 py-2 text-[15px] ${cargo ? 'bg-alerta-50 text-alerta-700' : 'bg-verde-50 text-verde-800'}`}>
        {cargo
          ? `El plazo para desistir sin costo venció el ${limite} (${PARAMETROS.aviso_desistimiento_dias_habiles} días hábiles antes de la llegada): se cobra la estadía completa (${pesos(cargo)}), salvo fuerza mayor acreditada.`
          : `Dentro del plazo (hasta el ${limite}): no tiene costo.`}
      </p>
      <ElegirVia
        className="mt-3"
        nombre="via-desistimiento"
        etiqueta="¿Por qué vía le pidió desistir?"
        via={via}
        detalle={detalle}
        onVia={setVia}
        onDetalle={setDetalle}
        errores={intento ? errores : {}}
      />
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Boton variante="secundario" onClick={onCancelar}>
          Volver
        </Boton>
        <Boton
          variante="peligro"
          onClick={() => {
            setIntento(true)
            if (errores.via || errores.via_detalle) return
            const c = desistirAPedido(r.codigo, { via, via_detalle: detalle }, gestor)
            onListo(`Reserva desistida a nombre de ${r.titular.nombre}: ${c ? `cargo de ${pesos(c)}` : 'sin costo'}. Se le envió el aviso.`)
          }}
        >
          Confirmar desistimiento
        </Boton>
      </div>
    </div>
  )
}
