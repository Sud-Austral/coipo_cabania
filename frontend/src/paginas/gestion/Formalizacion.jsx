import { useState } from 'react'
import { Paperclip } from 'lucide-react'
import { TIPOS_RESPALDO, VIAS, pideRespaldo } from '../../lib/asistida.js'
import { PARAMETROS } from '../../lib/reglas.js'
import { Campo, Tarjeta, claseEntrada } from '../../componentes/ui.jsx'

/**
 * Formalización de una reserva asistida: por qué vía la pidió la persona y, para jubilados/as y
 * otros servicios, el respaldo de la solicitud (rediseño 02-12-2026). `errores` llega ya filtrado
 * por el intento de envío.
 */
export function Formalizacion({ valor, onCambio, calidad, errores = {}, titulo = 'Cómo le pidió la reserva' }) {
  const respaldo = pideRespaldo(calidad)
  const cambiar = (k, v) => onCambio({ ...valor, [k]: v })
  return (
    <Tarjeta className="p-5">
      <h2 className="text-lg font-semibold">{titulo}</h2>
      <p className="mt-1 text-[13px] text-tinta-500">Queda registrado, con su nombre y la fecha.</p>

      <ElegirVia
        className="mt-4"
        nombre="via-solicitud"
        etiqueta="Vía de la solicitud"
        via={valor.via}
        detalle={valor.via_detalle}
        onVia={(v) => cambiar('via', v)}
        onDetalle={(v) => cambiar('via_detalle', v)}
        errores={errores}
      />

      {respaldo && (
        <div className="mt-5 border-t border-borde pt-4">
          <p className="text-[15px] text-tinta-700">
            Como la persona no ingresa al sistema, registre el respaldo de su solicitud. No recibirá enlace para aceptar el reglamento.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Campo etiqueta="Tipo de respaldo" error={errores.respaldo_tipo}>
              <select className={claseEntrada} value={valor.respaldo_tipo} onChange={(e) => cambiar('respaldo_tipo', e.target.value)}>
                <option value="">Elija el tipo</option>
                {PARAMETROS.respaldo_tipos_aceptados.map((t) => (
                  <option key={t} value={t}>
                    {TIPOS_RESPALDO[t] ?? t}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo etiqueta="Referencia" ayuda="Por ejemplo: correo del 28-11, asunto «Reserva Pucón»." error={errores.respaldo_referencia}>
              <input className={claseEntrada} value={valor.respaldo_referencia} onChange={(e) => cambiar('respaldo_referencia', e.target.value)} />
            </Campo>
          </div>
          <ArchivoRespaldo archivo={valor.adjunto} onCambio={(a) => cambiar('adjunto', a)} obligatorio={PARAMETROS.respaldo_adjunto_obligatorio} error={errores.adjunto} />
        </div>
      )}
    </Tarjeta>
  )
}

/** Vía por la que la persona pidió algo (la reserva, el desistimiento). */
export function ElegirVia({ nombre, etiqueta, via, detalle, onVia, onDetalle, errores = {}, className = '' }) {
  return (
    <div className={className}>
      <fieldset>
        <legend className="mb-1 text-sm font-medium text-tinta-700">{etiqueta}</legend>
        <div className="flex flex-wrap gap-2">
          {Object.entries(VIAS).map(([v, t]) => (
            <label
              key={v}
              className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 text-[15px] ring-inset has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-verde-600 ${via === v ? 'bg-verde-50 font-semibold ring-2 ring-verde-600' : 'bg-white ring-1 ring-borde hover:bg-stone-50'}`}
            >
              <input type="radio" name={nombre} value={v} checked={via === v} onChange={() => onVia(v)} className="size-4 accent-verde-700" />
              {t}
            </label>
          ))}
        </div>
        {errores.via && <span className="mt-1 block text-sm text-error-700">{errores.via}</span>}
      </fieldset>
      {via === 'otra' && (
        <Campo etiqueta="¿Cuál?" error={errores.via_detalle} className="mt-3 sm:w-80">
          <input className={claseEntrada} value={detalle} onChange={(e) => onDetalle(e.target.value)} />
        </Campo>
      )}
    </div>
  )
}

/** Guarda solo el nombre y el tipo del archivo, nunca su contenido. */
function ArchivoRespaldo({ archivo, onCambio, obligatorio, error }) {
  const [problema, setProblema] = useState(null)
  return (
    <div className="mt-3">
      <label className="relative flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-borde bg-white px-3 py-2 hover:border-verde-600 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-verde-600">
        <Paperclip className="size-4 shrink-0 text-tinta-500" aria-hidden />
        <span className="min-w-0 text-[15px]">
          <span className="font-medium text-tinta-700">Adjuntar respaldo{obligatorio ? '' : ' (opcional)'}</span>
          <span className={`block truncate text-[13px] ${archivo ? 'text-verde-700' : 'text-tinta-500'}`}>{archivo ? `✓ ${archivo.nombre}` : 'PDF, imagen o correo guardado, hasta 5 MB'}</span>
        </span>
        <input
          type="file"
          accept="application/pdf,image/*,.eml,.msg"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (!f) return
            if (f.size > 5 * 1024 * 1024) return setProblema('El archivo supera 5 MB.')
            setProblema(null)
            onCambio({ nombre: f.name, tipo: f.type || 'desconocido' })
          }}
        />
      </label>
      {(problema || error) && <span className="mt-1 block text-sm text-error-700">{problema || error}</span>}
      {archivo && (
        <button type="button" onClick={() => onCambio(null)} className="mt-1 text-sm font-medium text-error-700 hover:underline">
          Quitar el archivo
        </button>
      )}
    </div>
  )
}
