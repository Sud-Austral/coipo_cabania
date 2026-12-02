import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, Ticket, UserCheck } from 'lucide-react'
import { buscarPersona, condicionSorteo, postulacionAbierta, postulacionDe, sorteoVigente, useDatos } from '../../datos/servicio.js'
import { ofertaVigente, responderOfertaAPedido, retirarAPedido } from '../../datos/asistida.js'
import { fechaCorta, fechaLarga, rangoFechas } from '../../lib/fechas.js'
import { formatearRut, plural, rutValido } from '../../lib/formato.js'
import { VIAS, textoRespaldo, textoVia } from '../../lib/asistida.js'
import { HORAS_OFERTA } from '../../lib/sorteo.js'
import { Aviso, Boton, Campo, Tarjeta, claseEntrada } from '../../componentes/ui.jsx'
import { INICIO, useSesion } from '../../componentes/Perfil.jsx'
import { EstadoPostulacion, fechaHora, salidaTurno } from '../../componentes/Postulacion.jsx'
import { ElegirVia } from './Formalizacion.jsx'
import { Formulario } from '../solicitante/Sorteo.jsx'

/**
 * Postulación asistida al sorteo de temporada alta (rediseño 02-12-2026): el encargado regional
 * o el encargado nacional postula a nombre de un afiliado/a jubilado/a, retira la postulación y
 * registra la respuesta a una oferta de la lista de espera dentro del plazo.
 */
export function PostulacionAsistida() {
  useDatos()
  const { usuario: gestor } = useSesion()
  const [p] = useSearchParams()
  const [persona, setPersona] = useState(() => (p.get('rut') ? buscarPersona(p.get('rut')) : null))
  const s = sorteoVigente()

  return (
    <div className="mx-auto max-w-5xl">
      <Link to={INICIO[gestor.perfil]} className="text-sm font-medium text-verde-700 hover:underline">
        ← Volver al inicio
      </Link>
      <h1 className="mt-3 text-2xl font-bold">Postular al sorteo por otra persona</h1>
      <p className="mt-1 max-w-3xl text-[15px] text-tinta-500">
        Los afiliados/as jubilados/as no ingresan al sistema: usted postula a su nombre a una casa y un turno, retira la postulación si se lo piden y registra su respuesta si se le ofrece un cupo de la lista de espera. Los funcionarios/as de otros servicios públicos no postulan: toman turnos vacantes después del sorteo (Art. 9).
      </p>
      {!s ? (
        <div className="mt-6">
          <Aviso>No hay un sorteo de temporada alta en curso.</Aviso>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          <BuscarJubilado persona={persona} onPersona={setPersona} />
          {persona && <Situacion key={persona.id} sorteo={s} persona={persona} gestor={gestor} />}
        </div>
      )}
    </div>
  )
}

function BuscarJubilado({ persona, onPersona }) {
  const [rut, setRut] = useState('')
  const [error, setError] = useState(null)
  if (persona)
    return (
      <Tarjeta className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
        <UserCheck className="size-8 shrink-0 text-verde-700" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] text-tinta-500">A nombre de</p>
          <p className="font-semibold">{persona.nombre}</p>
          <p className="text-[15px] text-tinta-700">{persona.rut} · Afiliado/a jubilado/a</p>
        </div>
        <Boton variante="secundario" onClick={() => onPersona(null)}>
          Cambiar
        </Boton>
      </Tarjeta>
    )
  function buscar() {
    if (!rutValido(rut)) return setError('El RUT no es válido. Revise el dígito verificador.')
    const x = buscarPersona(rut)
    if (!x) return setError('Ese RUT no está en la nómina de Bienestar.')
    if (x.calidad !== 'jubilado') return setError(`${x.nombre} es personal de CONAF: postula por su cuenta en «Temporadas», con su RUT.`)
    setError(null)
    onPersona(x)
  }
  return (
    <Tarjeta className="p-5">
      <h2 className="text-lg font-semibold">¿A nombre de quién?</h2>
      <form
        className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end"
        onSubmit={(e) => {
          e.preventDefault()
          buscar()
        }}
      >
        <Campo etiqueta="RUT del afiliado/a jubilado/a" className="sm:w-72">
          <input className={claseEntrada} value={rut} onChange={(e) => setRut(e.target.value)} onBlur={() => rutValido(rut) && setRut(formatearRut(rut))} placeholder="12.345.678-9" />
        </Campo>
        <Boton type="submit" variante="secundario">
          <Search className="size-4" aria-hidden /> Buscar en la nómina
        </Boton>
      </form>
      {error && (
        <div className="mt-3">
          <Aviso tipo="error">{error}</Aviso>
        </div>
      )}
      <p className="mt-3 text-[13px] text-tinta-500">Maqueta: pruebe con 33.333.333-3 (Hernán Soto, ya postulado).</p>
    </Tarjeta>
  )
}

function Situacion(props) {
  const [aviso, setAviso] = useState(null)
  return (
    <>
      {aviso && <Aviso tipo="info">{aviso}</Aviso>}
      <SituacionActual {...props} onAviso={setAviso} />
    </>
  )
}

function SituacionActual({ sorteo: s, persona, gestor, onAviso }) {
  const actual = postulacionDe(persona.id)
  const condicion = condicionSorteo(persona.id)
  if (actual) return <PostulacionVigente postulacion={actual} sorteo={s} gestor={gestor} onAviso={onAviso} />
  if (condicion.pierde_posibilidad)
    return <Aviso tipo="error">No puede participar en este sorteo: en {condicion.anterior?.toLowerCase()} desistió sin aviso o no se presentó (Art. 10 d).</Aviso>
  if (!postulacionAbierta())
    return <Aviso>{s.estado === 'postulacion' ? `La postulación abre el ${fechaLarga(s.postulacion.desde)}.` : `La postulación cerró el ${fechaCorta(s.postulacion.hasta, true)} y el sorteo ya se realizó.`}</Aviso>
  return (
    <Formulario
      sorteo={s}
      usuario={persona}
      condicion={condicion}
      gestor={gestor}
      onListo={(codigo) => {
        onAviso(`Postulación ${codigo} registrada. ${persona.nombre} recibirá el comprobante en el correo indicado.`)
      }}
    />
  )
}

function PostulacionVigente({ postulacion: p, sorteo, gestor, onAviso }) {
  const [abierta, setAbierta] = useState(null)
  const listo = (t) => {
    setAbierta(null)
    onAviso(t)
  }
  return (
    <Tarjeta className="p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Ticket className="size-5 text-verde-700" aria-hidden />
        <h2 className="text-lg font-semibold">Postulación {p.codigo}</h2>
        <EstadoPostulacion estado={p.estado} />
      </div>
      <p className="mt-1 text-[15px] text-tinta-700">
        {p.casa.nombre} · {sorteo.nombre} · {rangoFechas(p.turno, salidaTurno(p))} · {plural(p.personas, 'persona', 'personas')}
      </p>
      <IngresoPostulacion ingreso={p.ingreso} />
      <ResultadoPostulacion postulacion={p} />

      {p.estado === 'postulada' && abierta !== 'retirar' && (
        <Boton variante="textoPeligro" className="mt-3" onClick={() => setAbierta('retirar')}>
          Retirar a su nombre
        </Boton>
      )}
      {abierta === 'retirar' && (
        <ConVia
          titulo="¿Por qué vía le pidió retirar la postulación?"
          nombre="via-retiro"
          boton="Confirmar retiro"
          peligro
          onCancelar={() => setAbierta(null)}
          onConfirmar={(via) => retirarAPedido(p.codigo, via, gestor) && listo('Postulación retirada. Puede volver a postular mientras siga abierta.')}
        />
      )}
      {p.estado === 'ofertada' && <Oferta postulacion={p} gestor={gestor} onListo={listo} />}
    </Tarjeta>
  )
}

function IngresoPostulacion({ ingreso }) {
  if (!ingreso) return null
  return (
    <p className="mt-1 text-[13px] text-tinta-500">
      La ingresó {ingreso.por.nombre}; la persona la pidió {textoVia(ingreso).toLowerCase()}.{ingreso.respaldo ? ` Respaldo: ${textoRespaldo(ingreso.respaldo)}.` : ''}
    </p>
  )
}

function ResultadoPostulacion({ postulacion: p }) {
  if (p.estado === 'espera') return <p className="mt-2 text-[15px]">Lugar {p.posicion} de la lista de espera. Si se libera el turno, se le ofrece por correo y usted puede registrar su respuesta aquí.</p>
  if (p.estado === 'adjudicada' && p.reserva)
    return (
      <p className="mt-2 text-[15px]">
        Se adjudicó el turno.{' '}
        <Link to={`/gestion/reserva/${p.reserva}`} className="font-medium text-verde-700 hover:underline">
          Ver la reserva {p.reserva}
        </Link>
      </p>
    )
  if (['excluida', 'sin_cupo'].includes(p.estado)) return <p className="mt-2 text-[15px]">{p.motivo}</p>
  return null
}

function Oferta({ postulacion: p, gestor, onListo }) {
  const [respuesta, setRespuesta] = useState(null)
  const [error, setError] = useState(null)
  const vigente = ofertaVigente(p)
  if (!vigente) return <Aviso tipo="error">La oferta venció el {fechaHora(p.oferta.vence_en)} sin respuesta registrada.</Aviso>
  return (
    <div className="mt-3 rounded-lg border border-alerta-700/30 bg-alerta-50 p-4">
      <p className="text-[15px] text-alerta-700">
        Se liberó el turno y se le ofreció por correo. Tiene hasta el <strong>{fechaHora(p.oferta.vence_en)}</strong> ({HORAS_OFERTA} horas) para responder. Si le respondió a usted, regístrelo.
      </p>
      {!respuesta ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <Boton onClick={() => setRespuesta('acepta')}>Acepta el turno</Boton>
          <Boton variante="secundario" onClick={() => setRespuesta('rechaza')}>
            No lo acepta
          </Boton>
        </div>
      ) : (
        <ConVia
          titulo={respuesta === 'acepta' ? '¿Por qué vía aceptó?' : '¿Por qué vía lo rechazó?'}
          nombre="via-oferta"
          boton={respuesta === 'acepta' ? 'Registrar que acepta' : 'Registrar que no acepta'}
          onCancelar={() => setRespuesta(null)}
          onConfirmar={(via) => {
            const r = responderOfertaAPedido(p.codigo, respuesta === 'acepta', via, gestor)
            if (r.error) return setError(r.error)
            onListo(r.reserva ? `Aceptó el turno: quedó la reserva ${r.reserva}, por confirmar hasta que se registre la transferencia.` : 'Rechazó el turno: se ofrece a la siguiente persona de la lista.')
          }}
        />
      )}
      {error && (
        <div className="mt-3">
          <Aviso tipo="error">{error}</Aviso>
        </div>
      )}
    </div>
  )
}

/** Pide la vía antes de confirmar una acción a nombre de la persona. */
function ConVia({ titulo, nombre, boton, peligro = false, onCancelar, onConfirmar }) {
  const [via, setVia] = useState('')
  const [detalle, setDetalle] = useState('')
  const [intento, setIntento] = useState(false)
  const errores = { via: VIAS[via] ? null : 'Indique la vía.', via_detalle: via === 'otra' && !detalle.trim() ? 'Indique cuál fue la vía.' : null }
  return (
    <div className="mt-3">
      <ElegirVia nombre={nombre} etiqueta={titulo} via={via} detalle={detalle} onVia={setVia} onDetalle={setDetalle} errores={intento ? errores : {}} />
      <div className="mt-3 flex flex-wrap justify-end gap-2">
        <Boton variante="secundario" onClick={onCancelar}>
          Volver
        </Boton>
        <Boton
          variante={peligro ? 'peligro' : 'primario'}
          onClick={() => {
            setIntento(true)
            if (errores.via || errores.via_detalle) return
            onConfirmar({ via, via_detalle: detalle })
          }}
        >
          {boton}
        </Boton>
      </div>
    </div>
  )
}
