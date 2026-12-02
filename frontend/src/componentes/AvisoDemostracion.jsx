import { TriangleAlert } from 'lucide-react'

/**
 * Franja permanente de advertencia: esto es una maqueta, no un sistema.
 *
 * Portada de coipo_cabania (frontend/src/components/layout/AvisoDemostracion.jsx) el
 * 02-12-2026, para publicar esta maqueta en https://reserva-bienestar.conaf.cl, donde
 * cualquiera de la red CONAF puede entrar y creer que está reservando de verdad. No se
 * quita sin decisión de Bienestar o de la UIA.
 *
 * Va DEBAJO del banner institucional, nunca encima: el banner empieza en y=0. No es un
 * <header> ni lleva role="banner": la página tiene un solo landmark de cada tipo.
 *
 * Ámbar intenso y no el ámbar claro del aviso de demostración que puede aparecer
 * debajo: dos tonos claros se leerían como un error de color y no como dos avisos.
 *
 * Se imprime a propósito (sin `no-imprimir`): el comprobante es justo el papel que
 * alguien podría confundir con un documento válido. Texto oscuro sobre fondo claro,
 * legible aunque el navegador imprima sin fondos.
 */
export function AvisoDemostracion() {
  return (
    <div className="border-b border-amber-500 bg-amber-400">
      <p className="mx-auto flex max-w-6xl items-start gap-2 px-4 py-2 text-sm text-amber-950">
        <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>
          <strong>Maqueta de demostración.</strong> Las personas y reservas que aparecen son ficticias y se
          guardan solo en este navegador. Nada de lo que se haga en esta pantalla constituye una reserva ni
          tiene valor operativo ante el Servicio de Bienestar CONAF.
        </span>
      </p>
    </div>
  )
}
