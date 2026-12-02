import { createContext, useContext, useMemo, useState } from 'react'
import { porId } from '../datos/usuarios.js'
import { CALIDADES_CON_INGRESO } from '../lib/ingreso.js'

const CLAVE = 'reserva_veraneo_sesion_v3'
const Contexto = createContext(null)

/**
 * Sesión de la maqueta. Guarda quién ingresó: una persona de la nómina, por su id.
 * En producción la sesión la emite el backend tras validar el código.
 */
function leer() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE))
  } catch {
    return null
  }
}

function resolver(s) {
  if (!s) return null
  const persona = porId(s.id)
  // Una sesión guardada antes del 02-12-2026 (jubilado/a, otro servicio o persona de
  // demostración) no conserva el acceso: hoy esas personas no ingresan (lib/ingreso.js).
  if (!persona || (persona.perfil === 'solicitante' && !CALIDADES_CON_INGRESO.includes(persona.calidad))) return null
  return persona
}

export function ProveedorSesion({ children }) {
  const [sesion, setSesion] = useState(leer)

  const valor = useMemo(() => {
    const guardar = (s) => {
      try {
        if (s) localStorage.setItem(CLAVE, JSON.stringify(s))
        else localStorage.removeItem(CLAVE)
      } catch {
        // sin persistencia
      }
      setSesion(s)
    }
    const usuario = resolver(sesion)
    return {
      usuario,
      perfil: usuario?.perfil ?? null,
      ingresar: guardar,
      salir: () => guardar(null),
    }
  }, [sesion])

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useSesion = () => useContext(Contexto)

/** Inicio de cada perfil. */
// eslint-disable-next-line react-refresh/only-export-components
export const INICIO = { solicitante: '/', encargada: '/encargada', central: '/central', uia: '/uia' }
