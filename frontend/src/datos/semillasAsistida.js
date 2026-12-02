// Datos de prueba de la reserva asistida (rediseño del 02-12-2026). Personas ficticias de datos/usuarios.js.

/**
 * Desde el 02-12-2026 jubilados/as y otros servicios no ingresan: en los datos de prueba sus
 * reservas y postulaciones las ingresó la encargada de Valparaíso (casas de su región) u Oficina Central.
 */
export const GESTORES_SEMILLA = {
  encargada: { id: 5, nombre: 'Carolina Núñez Vidal', perfil: 'encargada', region: '05' },
  central: { id: 6, nombre: 'Patricia Herrera Muñoz', perfil: 'central', region: null },
}
export const ingresoSemilla = (region, en, calidad) => ({
  por: region === '05' ? GESTORES_SEMILLA.encargada : GESTORES_SEMILLA.central,
  en,
  via: 'telefono',
  ...(['jubilado', 'otro_servicio'].includes(calidad) && { respaldo: { tipo: 'correo', referencia: 'asunto «Solicitud de casa de veraneo»', adjunto: null } }),
})
export const conIngresoSemilla = (r, region) => {
  if (!['jubilado', 'otro_servicio'].includes(r.titular.calidad) || r.ingreso) return r
  const ingreso = ingresoSemilla(region, r.creada_en, r.titular.calidad)
  return { ...r, ingreso, registrada_por: ingreso.por, aceptacion_pendiente: false, acepta_reglamento: null }
}
