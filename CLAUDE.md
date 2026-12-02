# coipo_cabania — Sistema de Reservas Bienestar CONAF

Maqueta solo-frontend (React 19 + Vite 8 + Tailwind 4, `frontend/`) del sistema de reservas de las
casas de veraneo del Servicio de Bienestar CONAF. Desde el 02-12-2026 su frontend viene de
`alvarozvprofile/coipo_sistema-de-reservas` (`fuente/frontend/`, commit `c5141fa`). Las decisiones
de diseño, con fecha y fuente, están en `docs/reservas/DECISIONES.md`; el aplicativo definitivo con
backend es `coipo_reserva_bienestar`, y esta maqueta es su especificación.

## Guía para agentes

**Estado:** solo frontend, sin backend ni base de datos; el estado de la demo vive en `localStorage`
(`frontend/src/datos/servicio.js`, clave `reserva_veraneo_v15`) y los datos son ficticios. Publicada con un
único contenedor nginx en `reserva-bienestar.conaf.cl` (puerto 8114) en cada push a `main`
(`.github/workflows/deploy-prod.yml`, workflow reusable de `infra-docker-base`: **no se edita por app**).

**Estructura:** `frontend/src/{paginas,componentes,datos,lib}`; las reglas del reglamento son funciones puras en
`frontend/src/lib/` (`reglas.js`, `fechas.js`, `sorteo.js`, `asistida.js`, `indicadores.js`).
`frontend/pruebas/` (unitarias y e2e); `frontend/scripts/manual/` (manual de usuario);
`docs/reservas/` (decisiones y plan); `docs/manual/` (fuente del manual).

**Comandos** (siempre dentro de `frontend/`): `npm ci`, `npm run dev`, `npm run lint` (oxlint), `npm run build`,
`npm test` (`node --test`), `npm run e2e` (después de `npm run build`; Chrome instalado, fecha fija 25-11-2026), `npm run manual`
(después de `npm run build`). No hay CI de QA.

**Convenciones:** textos de interfaz y documentos en español. Datos de prueba sintéticos: RUT de prueba de Clave
Única (11.111.111-1 a 88.888.888-8), correos `.invalid`, teléfonos `+56 9 0000 NNNN`. Ninguna persona real.

**Trampas conocidas:**
- El `healthcheck` del compose usa `127.0.0.1` y no `localhost` a propósito (el wget de BusyBox no reintenta por IPv4; ver el comentario en `docker-compose.yml`).
- `/health` lo responde el propio nginx; el pipeline lo consulta una sola vez, 5 s después de levantar.
- El `.env` real vive solo en `/opt/apps/coipo_cabania/`; con finales de línea Unix. Si falta, el deploy falla en su primer paso.
- La franja de «maqueta sin valor operativo» (`frontend/src/componentes/AvisoDemostracion.jsx`) y el banner institucional no se quitan sin decisión de Bienestar/UIA.
- El build del contenedor copia solo `package.json`, `package-lock.json`, `index.html`, `vite.config.js`, `public/` y `src/`: lo que la app necesite en tiempo de build tiene que estar ahí.
- Pages gratuito ya no se usa: el repo debe seguir **privado**.

**No tocar sin confirmar:** `deploy-prod.yml`, `deploy/*.conf`, `INSUMO/` e `INSUMO_PRODUCCION/` (copias de guías de la flota).
