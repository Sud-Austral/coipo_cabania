import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CheckCircle2, Ticket } from 'lucide-react'
import { REGIONES } from '../../datos/casas.js'
import { condicionSorteo, demanda, elegirSorteo, estadoTemporada, listarTemporadas, sorteoDe, listarCasas, postulacionAbierta, postulacionDe, postular, sorteoVigente, turnosVacantes, useDatos } from '../../datos/servicio.js'
import { fechaCorta, fechaLarga, nombreMes, rangoFechas } from '../../lib/fechas.js'
import { pesos, plural } from '../../lib/formato.js'
import { PARAMETROS, TRAMOS, formasDePago, tarifaPara, tramoDe } from '../../lib/reglas.js'
import { HORAS_OFERTA, codigoTurno, inicioTemporada, nochesTurno, nombreDia } from '../../lib/sorteo.js'
import { rutaFoto } from '../../componentes/fotos.js'
import { ResumenCalendarios, TarjetaPostulacion, salidaTurno } from '../../componentes/Postulacion.jsx'
import { Aviso, Boton, Campo, Tarjeta, claseEntrada } from '../../componentes/ui.jsx'
import { useSesion } from '../../componentes/Perfil.jsx'
import { postularAPedido } from '../../datos/asistida.js'
import { FORMALIZACION_VACIA, erroresFormalizacion } from '../../lib/asistida.js'
import { Formalizacion } from '../gestion/Formalizacion.jsx'

const nombreRegion = (c) => REGIONES.find((r) => r.codigo === c)?.nombre ?? ''

export function Sorteo() {
  useDatos()
  const { usuario } = useSesion()
  const navegar = useNavigate()
  const s = sorteoVigente()
  const mia = postulacionDe(usuario.id)
  const abierta = postulacionAbierta()
  const condicion = condicionSorteo(usuario.id)
  const [nueva, setNueva] = useState(null)

  if (!s)
    return (
      <>
        <h1 className="text-2xl font-bold text-tinta-900 sm:text-[28px]">Temporadas</h1>
        <ListaTemporadas />
        <p className="mt-6">No hay un sorteo de temporada alta en curso.</p>
      </>
    )

  return (
    <>
      <h1 className="text-2xl font-bold text-tinta-900 sm:text-[28px]">Temporadas</h1>
      <ListaTemporadas actual={s.id} />
      <h2 className="mt-8 text-xl font-bold text-tinta-900">Sorteo · {s.nombre}</h2>
      <p className="mt-1 max-w-3xl text-[15px] text-tinta-500">
        En temporada alta las casas no se reservan directo: se asignan por sorteo entre quienes postulan (Art. 6). <ResumenCalendarios temporada={s.temporada} />
      </p>

      <ul className="mt-4 grid gap-2 text-[15px] text-tinta-700 sm:grid-cols-3">
        <Regla t="Una opción" d="Postula a una casa y un turno. Se adjudica un solo período por temporada y no se puede ceder a terceros." />
        <Regla t="Prioridad" d={`Tiene prioridad quien no tuvo casa en ${condicion.anterior?.toLowerCase() ?? 'la temporada alta anterior'}.`} />
        <Regla t="Lista de espera" d={`Si alguien desiste, el cupo se ofrece por correo en orden; hay ${HORAS_OFERTA} horas para aceptar.`} />
      </ul>

      <div className="mt-6">
        {nueva ? (
          <Exito codigo={nueva} postulacion={mia} />
        ) : mia ? (
          <>
            <h2 className="mb-3 text-lg font-semibold">Su postulación</h2>
            <TarjetaPostulacion postulacion={mia} sorteo={s} onReserva={(c) => navegar(`/reserva/${c}?nueva=1`)} />
          </>
        ) : condicion.pierde_posibilidad ? (
          <Aviso tipo="error">
            No puede participar en este sorteo: en {condicion.anterior?.toLowerCase()} desistió sin aviso o no se presentó (Art. 10 d). Después del sorteo podrá reservar los turnos que queden vacantes.
          </Aviso>
        ) : abierta ? (
          <Formulario sorteo={s} usuario={usuario} condicion={condicion} onListo={setNueva} />
        ) : s.estado === 'postulacion' ? (
          <Aviso>La postulación abre el {fechaLarga(s.postulacion.desde)}.</Aviso>
        ) : (
          <Aviso>La postulación cerró el {fechaCorta(s.postulacion.hasta, true)} y el sorteo ya se realizó.</Aviso>
        )}
      </div>

      {s.estado === 'sorteado' && <Vacantes />}
    </>
  )
}

function Regla({ t, d }) {
  return (
    <li className="rounded-lg bg-white px-4 py-3 ring-1 ring-borde">
      <span className="block font-semibold text-tinta-900">{t}</span>
      {d}
    </li>
  )
}

function Exito({ codigo, postulacion }) {
  return (
    <Tarjeta className="mx-auto max-w-xl p-6 text-center">
      <CheckCircle2 className="mx-auto size-12 text-verde-600" aria-hidden />
      <h2 className="mt-3 text-xl font-bold">Postulación recibida</h2>
      <p className="mt-1 text-[15px] text-tinta-500">
        Código <strong className="text-tinta-900">{codigo}</strong>. Le enviamos el comprobante a {postulacion?.contacto.correo}.
      </p>
      {postulacion && (
        <p className="mt-3 text-[15px]">
          {postulacion.casa.nombre} · {rangoFechas(postulacion.turno, salidaTurno(postulacion))}
        </p>
      )}
      <p className="mt-3 text-[15px] text-tinta-700">El sorteo se realiza al cierre de la postulación. Puede ver el estado o retirar su postulación en Mis reservas.</p>
      <Boton a="/mis-reservas" variante="secundario" className="mt-5">
        Ir a Mis reservas
      </Boton>
    </Tarjeta>
  )
}

/** Postulación propia o, con `gestor`, la que el encargado registra a nombre de un jubilado/a. */
export function Formulario({ sorteo: s, usuario, condicion, onListo, gestor }) {
  const casas = listarCasas()
  const [region, setRegion] = useState('')
  const [casaId, setCasaId] = useState('')
  const [turno, setTurno] = useState('')
  const [personas, setPersonas] = useState(1)
  const formas = formasDePago(usuario)
  const [pago, setPago] = useState(formas.length === 1 ? formas[0] : '')
  const [autoriza, setAutoriza] = useState(false)
  const [correo, setCorreo] = useState(usuario.correo)
  const [telefono, setTelefono] = useState(usuario.telefono ?? '')
  const [editarContacto, setEditarContacto] = useState(Boolean(gestor))
  const [formal, setFormal] = useState(FORMALIZACION_VACIA)
  const [acepta, setAcepta] = useState(false)
  const [intento, setIntento] = useState(false)
  const [error, setError] = useState(null)

  const casa = casas.find((c) => String(c.id) === casaId)
  const dem = demanda()
  const visibles = casas.filter((c) => !region || c.region === region)
  const turnos = casa ? s.turnosCasa(casa.id) : []
  const elegido = turnos.find((t) => t.entrada === turno)
  const nochesN = nochesTurno(s.temporada)
  const tarifa = casa ? tarifaPara(casa, usuario) : 0
  const total = tarifa * nochesN
  const cuotas = s.temporada.cuotas ?? PARAMETROS.cuotas_temporada_alta
  const desdeMes = s.temporada.primera_cuota ? nombreMes(s.temporada.primera_cuota + '-01') : null

  const errores = {
    casa: !casa && 'Elija una casa.',
    turno: !turno && 'Elija un turno.',
    personas: casa && (personas < 1 || personas > casa.capacidad) && `La casa admite hasta ${casa.capacidad} personas.`,
    pago: !pago ? 'Elija una forma de pago.' : pago === 'planilla' && !autoriza ? 'Debe autorizar el descuento si se adjudica el turno.' : null,
    contacto: !/^\S+@\S+\.\S+$/.test(correo) ? 'Escriba un correo válido.' : telefono.replace(/\D/g, '').length < 8 ? 'Escriba un teléfono de contacto.' : null,
    acepta: !acepta && (gestor ? 'Debe declarar que la persona pidió postular.' : 'Debe aceptar el reglamento.'),
  }
  const erroresFormal = gestor ? erroresFormalizacion(formal, usuario.calidad) : {}
  if (Object.values(erroresFormal).some(Boolean)) errores.formal = true
  const valido = !Object.values(errores).some(Boolean)

  function enviar() {
    setIntento(true)
    if (!valido) return
    const datos = {
      usuario,
      casa_id: casa.id,
      turno,
      personas,
      forma_pago: pago === 'planilla' ? { tipo: 'planilla', autorizacion: true } : { tipo: 'transferencia', anticipado: true },
      contacto: { correo, telefono },
    }
    const r = gestor ? postularAPedido(datos, formal, gestor) : postular(datos)
    if (r.error) setError(r.error)
    else {
      window.scrollTo({ top: 0 })
      onListo(r.codigo)
    }
  }

  const err = (k) => intento && errores[k] && <p className="mt-2 text-sm text-error-700">{errores[k]}</p>

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="min-w-0 space-y-5">
        <Aviso tipo={condicion.prioridad ? 'info' : 'alerta'}>
          Postulación abierta hasta el <strong>{fechaLarga(s.postulacion.hasta)}</strong>. {textoPrioridad(condicion, Boolean(gestor))}
        </Aviso>

        <p className="text-[15px] text-tinta-700">
          {gestor ? 'Postula a nombre de' : 'Postula como'} <strong>{usuario.nombre}</strong> · RUT {usuario.rut} · {nombreRegion(usuario.region)}. Estos datos salen de la nómina{gestor ? '.' : ': no tiene que escribirlos.'}
        </p>

        <Tarjeta className="p-5">
          <h2 className="text-lg font-semibold">1. Casa</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Campo etiqueta="Región">
              <select
                className={claseEntrada}
                value={region}
                onChange={(e) => {
                  setRegion(e.target.value)
                  setCasaId('')
                  setTurno('')
                }}
              >
                <option value="">Todas las regiones</option>
                {REGIONES.filter((r) => casas.some((c) => c.region === r.codigo)).map((r) => (
                  <option key={r.codigo} value={r.codigo}>
                    {r.nombre}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo etiqueta="Casa">
              <select
                className={claseEntrada}
                value={casaId}
                onChange={(e) => {
                  setCasaId(e.target.value)
                  setTurno('')
                }}
              >
                <option value="">Elija una casa</option>
                {visibles.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} · hasta {c.capacidad} personas{region ? '' : ` · ${nombreRegion(c.region)}`}
                  </option>
                ))}
              </select>
            </Campo>
          </div>
          {err('casa')}
        </Tarjeta>

        <Tarjeta className="p-5">
          <h2 className="text-lg font-semibold">2. Turno</h2>
          <p className="mt-1 text-[13px] text-tinta-500">
            {nochesN} noches: llegada desde las {PARAMETROS.hora_ingreso} y salida hasta las {PARAMETROS.hora_salida}. Los turnos de esta casa parten el día que se indica. Se muestra cuántas personas ya postularon a cada turno.
          </p>
          {!casa ? (
            <p className="mt-3 text-[15px] text-tinta-500">Elija primero una casa.</p>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Turno">
              {turnos.map((t) => {
                const n = dem[`${casa.id}|${t.entrada}`] ?? 0
                const activo = turno === t.entrada
                return (
                  <button
                    key={t.entrada}
                    type="button"
                    role="radio"
                    aria-checked={activo}
                    onClick={() => setTurno(t.entrada)}
                    className={`rounded-lg p-3 text-left ring-inset ${activo ? 'bg-verde-50 ring-2 ring-verde-600' : 'bg-white ring-1 ring-borde hover:bg-stone-50'}`}
                  >
                    <span className="block text-[13px] text-tinta-500">
                      {codigoTurno(t)} · {nombreDia(t.entrada)} a {nombreDia(t.salida)}
                    </span>
                    <span className="block font-semibold">{rangoFechas(t.entrada, t.salida)}</span>
                    <span className={`block text-[13px] ${n ? 'text-alerta-700' : 'text-verde-700'}`}>{n ? plural(n, 'postulante', 'postulantes') : 'Sin postulantes'}</span>
                  </button>
                )
              })}
            </div>
          )}
          {err('turno')}
        </Tarjeta>

        <Tarjeta className="p-5">
          <h2 className="text-lg font-semibold">3. Personas y contacto</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-[140px_1fr]">
            <Campo etiqueta="Personas" ayuda={casa ? `Máximo ${casa.capacidad}, con usted` : 'Con usted'}>
              <input type="number" min="1" max={casa?.capacidad ?? 10} className={claseEntrada} value={personas} onChange={(e) => setPersonas(Number(e.target.value))} />
            </Campo>
            {!editarContacto && (
              <div className="text-[15px] sm:pt-7">
                Le avisaremos el resultado a <strong>{correo}</strong>
                {telefono ? ` · ${telefono}` : ''}.{' '}
                <button type="button" className="font-medium text-verde-700 hover:underline" onClick={() => setEditarContacto(true)}>
                  Cambiar
                </button>
              </div>
            )}
          </div>
          {editarContacto && (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Campo etiqueta="Correo" ayuda="Aquí le avisaremos el resultado.">
                <input type="email" className={claseEntrada} value={correo} onChange={(e) => setCorreo(e.target.value)} autoComplete="email" />
              </Campo>
              <Campo etiqueta="Teléfono">
                <input type="tel" className={claseEntrada} value={telefono} onChange={(e) => setTelefono(e.target.value)} autoComplete="tel" />
              </Campo>
            </div>
          )}
          {err('personas')}
          {err('contacto')}
          <p className="mt-3 text-[13px] text-tinta-500">Si se adjudica el turno, podrá indicar los nombres de quienes viajan antes de llegar (Art. 14).</p>
        </Tarjeta>

        <Tarjeta className="p-5">
          <h2 className="text-lg font-semibold">4. Pago, si se adjudica</h2>
          <div className="mt-3 grid gap-3" role="radiogroup" aria-label="Forma de pago">
            {formas.includes('planilla') && (
              <Opcion
                activa={pago === 'planilla'}
                onClick={() => setPago('planilla')}
                titulo="Descuento por planilla"
                detalle={`En ${plural(cuotas, 'cuota', 'cuotas')}${desdeMes ? `, a partir de ${desdeMes}` : ''}.`}
              >
                {pago === 'planilla' && (
                  <div onClick={(e) => e.stopPropagation()}>
                    <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-lg bg-white p-3 ring-1 ring-borde">
                      <input type="checkbox" className="mt-0.5 size-5 accent-verde-700" checked={autoriza} onChange={(e) => setAutoriza(e.target.checked)} />
                      <span className="text-[15px]">
                        Si me adjudico el turno, autorizo el descuento por planilla del total de la estadía{casa ? ` (${pesos(total)})` : ''} en {plural(cuotas, 'cuota', 'cuotas')}
                        {desdeMes ? ` desde ${desdeMes}` : ''}.
                      </span>
                    </label>
                  </div>
                )}
              </Opcion>
            )}
            {formas.includes('transferencia') && (
              <Opcion
                activa={pago === 'transferencia'}
                onClick={() => setPago('transferencia')}
                titulo="Transferencia electrónica"
                detalle="Antes de llegar. Si se adjudica el turno, recibirá la cuenta de CONAF y la glosa con su código de reserva."
              />
            )}
          </div>
          {err('pago')}
        </Tarjeta>

        {gestor && <Formalizacion valor={formal} onCambio={setFormal} calidad={usuario.calidad} titulo="Cómo le pidió postular" errores={intento ? erroresFormal : {}} />}

        <Tarjeta className="p-5">
          <label className="flex cursor-pointer items-start gap-3">
            <input type="checkbox" className="mt-0.5 size-5 accent-verde-700" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} />
            <span className="text-[15px]">
              {gestor ? (
                `Declaro que ${usuario.nombre} me pidió postular y que le informé que, si se adjudica el turno, puede desistir sin costo hasta ${PARAMETROS.aviso_desistimiento_dias_habiles} días hábiles antes de la llegada y después paga la estadía completa; y que si desiste fuera de plazo o no se presenta, pierde la posibilidad en el sorteo siguiente (Art. 10 d). Recibirá en ${correo} el comprobante de postulación y el resultado.`
              ) : (
                <>Conozco y acepto el Reglamento General de Uso de Casas de Veraneo o Descanso. Entiendo que la casa es para mí y mi familia directa, que si me adjudico el turno puedo desistir sin costo hasta {PARAMETROS.aviso_desistimiento_dias_habiles} días hábiles antes de la llegada y que después pago la estadía completa; y que si desisto fuera de plazo o no me presento, pierdo la posibilidad en el sorteo de la temporada alta siguiente (Art. 10 d).</>
              )}
            </span>
          </label>
          {err('acepta')}
          {error && (
            <div className="mt-3">
              <Aviso tipo="error">{error}</Aviso>
            </div>
          )}
        </Tarjeta>

        <div className="flex justify-end">
          <Boton onClick={enviar}>
            <Ticket className="size-4" aria-hidden /> Enviar postulación
          </Boton>
        </div>
      </div>

      <aside className="lg:sticky lg:top-4 lg:self-start">
        <Tarjeta className="overflow-hidden">
          {casa ? <img src={rutaFoto(casa.fotos[0])} alt="" className="aspect-[16/9] w-full object-cover" /> : <div className="aspect-[16/9] w-full bg-stone-100" />}
          <div className="p-4">
            <p className="font-semibold">{casa ? casa.nombre : 'Su postulación'}</p>
            {casa && <p className="text-[13px] text-tinta-500">{nombreRegion(casa.region)}</p>}
            <dl className="mt-3 space-y-2 text-[15px]">
              <div>
                <dt className="text-[13px] text-tinta-500">Turno</dt>
                <dd>{elegido ? `${codigoTurno(elegido)} · ${rangoFechas(elegido.entrada, elegido.salida)}` : '—'}</dd>
              </div>
              <div>
                <dt className="text-[13px] text-tinta-500">Personas</dt>
                <dd>{plural(personas, 'persona', 'personas')}</dd>
              </div>
              {casa && (
                <div className="flex justify-between border-t border-borde pt-2 text-[17px] font-bold">
                  <dt>Total si se adjudica</dt>
                  <dd>{pesos(total)}</dd>
                </div>
              )}
            </dl>
            {casa && (
              <p className="mt-1 text-[13px] text-tinta-500">
                {nochesN} noches × {pesos(tarifa)} · tarifa {usuario.grado ? TRAMOS[tramoDe(usuario)].toLowerCase() : TRAMOS.a.toLowerCase()}
              </p>
            )}
            <p className="mt-3 text-[13px] text-tinta-500">
              ¿Prefiere otra fecha fuera de temporada alta? <Link to={gestor ? '/gestion/reservar' : '/'} className="font-medium text-verde-700 hover:underline">Reserve directo</Link>.
            </p>
          </div>
        </Tarjeta>
      </aside>
    </div>
  )
}

function textoPrioridad(condicion, asistida) {
  if (!condicion.anterior) return 'Todas las personas postulan con prioridad: no hay un sorteo anterior realizado (Art. 6 a).'
  const anterior = condicion.anterior.toLowerCase()
  if (condicion.prioridad) return asistida ? `Tiene prioridad: no tuvo casa en ${anterior}.` : `Usted tiene prioridad: no tuvo casa en ${anterior}.`
  return asistida ? `Participa sin prioridad porque tuvo casa en ${anterior} (Art. 6 a).` : `Usted participa sin prioridad porque tuvo casa en ${anterior} (Art. 6 a).`
}

function Opcion({ activa, onClick, titulo, detalle, children }) {
  return (
    <div
      role="radio"
      aria-checked={activa}
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && e.target === e.currentTarget && (e.preventDefault(), onClick())}
      className={`cursor-pointer rounded-lg p-4 ring-inset ${activa ? 'bg-verde-50 ring-2 ring-verde-600' : 'bg-white ring-1 ring-borde hover:bg-stone-50'}`}
    >
      <span className="flex items-center gap-3">
        <span className={`grid size-5 shrink-0 place-items-center rounded-full ring-2 ${activa ? 'ring-verde-700' : 'ring-stone-300'}`}>
          {activa && <span className="size-2.5 rounded-full bg-verde-700" />}
        </span>
        <span>
          <span className="block font-semibold">{titulo}</span>
          <span className="block text-sm text-tinta-500">{detalle}</span>
        </span>
      </span>
      {children}
    </div>
  )
}

/** Turnos que quedaron sin adjudicar: se reservan directo (Art. 6 c). */
function Vacantes() {
  const lista = turnosVacantes()
  if (!lista.length) return null
  const porCasa = Object.values(
    lista.reduce((m, v) => {
      ;(m[v.casa.id] ??= { casa: v.casa, turnos: [] }).turnos.push(v)
      return m
    }, {}),
  )
  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold">Turnos vacantes después del sorteo</h2>
      <p className="mt-1 text-[15px] text-tinta-500">Quedaron sin postulantes: se reservan directo, como cualquier fecha, mientras sigan libres.</p>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {porCasa.map(({ casa, turnos }) => (
          <li key={casa.id} className="rounded-xl border border-borde bg-white p-4">
            <p className="font-semibold">{casa.nombre}</p>
            <p className="text-[13px] text-tinta-500">{nombreRegion(casa.region)}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {turnos.map((t) => (
                <Link
                  key={t.entrada}
                  to={`/casa/${casa.id}?entrada=${t.entrada}&salida=${t.salida}`}
                  className="rounded-md bg-verde-50 px-2 py-1 text-[13px] font-medium text-verde-800 hover:underline"
                >
                  {rangoFechas(t.entrada, t.salida)}
                </Link>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

const ESTADO_TEMPORADA = {
  programada: 'Postulación aún no habilitada',
  postulacion: 'Postulación abierta',
  por_sortear: 'Postulación cerrada, por sortear',
  sorteada: 'Sorteo realizado',
}

/** Temporadas altas de verano e invierno que define Oficina Central (Art. 6). Las que tienen sorteo se pueden abrir. */
function ListaTemporadas({ actual }) {
  const lista = listarTemporadas().filter((t) => estadoTemporada(t) !== 'terminada')
  if (!lista.length) return null
  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      {lista.map((t) => {
        const e = estadoTemporada(t)
        const s = sorteoDe(t.id)
        const elegida = t.id === actual
        const contenido = (
          <>
            <p className="text-[13px] font-semibold uppercase tracking-wide text-tinta-500">{t.tipo === 'invierno' ? 'Invierno' : 'Verano'}</p>
            <p className="mt-0.5 font-semibold text-tinta-900">{t.nombre}</p>
            <p className="text-[15px] text-tinta-700">{rangoFechas(inicioTemporada(t), t.hasta)}</p>
            <p className={`mt-1 text-[13px] ${e === 'postulacion' ? 'font-semibold text-verde-800' : 'text-tinta-500'}`}>
              {ESTADO_TEMPORADA[e]}
              {e === 'postulacion' && ` hasta el ${fechaCorta(s.postulacion.hasta, true)}`}
            </p>
          </>
        )
        const clase = `rounded-xl border bg-white p-4 text-left ${elegida ? 'border-verde-600 ring-1 ring-verde-600' : 'border-borde'}`
        return s ? (
          <button key={t.id} type="button" aria-pressed={elegida} onClick={() => elegirSorteo(t.id)} className={`${clase} hover:border-verde-600`}>
            {contenido}
          </button>
        ) : (
          <div key={t.id} className={clase}>
            {contenido}
          </div>
        )
      })}
    </div>
  )
}
