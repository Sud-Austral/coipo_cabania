# coipo_cabania — Sistema de Reservas Bienestar CONAF

Maqueta del sistema de reservas de las **casas de veraneo** del Servicio de Bienestar de CONAF:
22 casas con las tarifas del llamado de verano 2027 (Memorándum N° 6188/2026) y las reglas del
Reglamento General de Uso de Casas de Veraneo o Descanso (propuesta de octubre de 2026).

Es **solo frontend** (React 19 + Vite 8 + Tailwind 4, en `frontend/`): no hay backend ni base de
datos, los datos son ficticios y el estado de la demostración vive en el `localStorage` del
navegador. Una franja permanente advierte que es una maqueta sin valor operativo
([AvisoDemostracion.jsx](frontend/src/componentes/AvisoDemostracion.jsx)).

## De dónde viene esta versión

Desde el 02-12-2026 el frontend es el de
[alvarozvprofile/coipo_sistema-de-reservas](https://github.com/alvarozvprofile/coipo_sistema-de-reservas)
(commit `c5141fa`, carpeta `fuente/frontend/`): el diseño validado el 06-11-2026 más el rediseño
de la reserva asistida del 02-12-2026 (jubilados/as y funcionarios/as de otros servicios no
ingresan; el encargado regional u Oficina Central reserva, postula y gestiona a su nombre). Las
historias de los dos repositorios no se unieron: la versión anterior de esta maqueta (34
inmuebles, valoraciones, perfil admin) sigue completa en la historia de git de este repositorio.

El aplicativo definitivo, con backend, es `coipo_reserva_bienestar`; esta maqueta es su
especificación.

## Estructura

| Ruta | Contenido |
|---|---|
| `frontend/src/` | `paginas/` (por perfil: `solicitante`, `encargada`, `central`, `gestion`, `otros`), `componentes/`, `datos/` (servicio sobre `localStorage` y datos de prueba), `lib/` (reglas puras: fechas, reglamento, sorteo, reserva asistida, indicadores) |
| `frontend/pruebas/` | `unitarias/` (`node --test`) y `e2e/` (recorridos con Chrome) |
| `frontend/scripts/` | `pagina.mjs` (maqueta en un solo HTML) y `manual/` (capturas y PDF del manual) |
| `docker-compose.yml`, `frontend/Dockerfile`, `frontend/nginx.conf` | un solo servicio `app` (nginx con el build de React, puerto interno 8000, `/health` propio) |
| `deploy/`, `.github/workflows/deploy-prod.yml` | vhost de referencia y despliegue al servidor |
| `docs/reservas/` | decisiones de diseño (`DECISIONES.md`) y plan del aplicativo final |
| `docs/manual/` | fuente del manual de usuario (`manual.html`) y sus capturas |
| `docs/` (resto), `INSUMO/`, `INSUMO_PRODUCCION/`, `insumos/` | documentos de la versión anterior de la maqueta; requisitos y guías de la flota |

Variables de entorno (solo nombres, ver `.env.example`): `APP_NAME`, `APP_PORT` (8114).

## Dónde está publicada

**https://reserva-bienestar.conaf.cl** — servidor CONAF, red interna, puerto 8114. La despliega
[.github/workflows/deploy-prod.yml](.github/workflows/deploy-prod.yml) en cada push a `main`.

> La maqueta se publicaba además en GitHub Pages. Esa publicación se retiró al desplegar en el
> servidor: Pages gratuito exige que el repositorio sea **público**, y el pipeline institucional
> exige que sea **privado** — su workflow reusable vive en un repositorio privado, que un repo
> público no puede invocar. Para mostrar la maqueta fuera de la red interna, `npm run dev` en el
> propio equipo, o la copia pública de la misma maqueta en
> https://alvarozvprofile.github.io/coipo_sistema-de-reservas/ (repositorio de origen).

## Desarrollo

```bash
cd frontend
npm ci
npm run dev          # http://localhost:5173/
npm run lint         # oxlint
npm run build
```

Todos los `npm` se ejecutan **dentro de `frontend/`**.

En la pantalla de ingreso, el recuadro «Maqueta · probar como» entra con una persona ficticia de
cada perfil. Los RUT de prueba son los de Clave Única (11.111.111-1 a 88.888.888-8) y los correos
terminan en `.invalid`.

## Pruebas

```bash
npm test             # reglas puras y servicio (node --test)
npm run build && npm run e2e   # recorridos con el Chrome instalado (playwright-core, canal chrome), fecha fija 25-11-2026
npm run manual       # capturas y PDF del manual (antes: npm run build)
```

No corren en CI: el runner no trae navegador.

## Despliegue

[INSUMO/](INSUMO/) documenta el pipeline institucional (guías 6 y 8, Docker y conexión a Postgres). Lo mínimo que hay que saber:

- La carpeta del servidor es `/opt/apps/coipo_cabania/`, derivada del nombre del repo. El `.env`
  real vive solo ahí y **no** lo crea el pipeline: si falta, el deploy falla en su primer paso.
  La plantilla es [.env.example](.env.example).
- [deploy/nginx-reserva-bienestar.conaf.cl.conf](deploy/nginx-reserva-bienestar.conaf.cl.conf) es la
  copia de referencia del vhost del servidor; instalarlo o editarlo es un paso manual.
- El pipeline valida el despliegue con un único `curl` a `/health`, cinco segundos después de
  levantar y sin reintentos. Lo responde el nginx del contenedor
  ([frontend/nginx.conf](frontend/nginx.conf)), no un backend.
- Pages gratuito ya no se usa: el repo debe seguir **privado**.

**No tocar sin confirmar:** `deploy-prod.yml`, `deploy/*.conf`, `INSUMO/` e `INSUMO_PRODUCCION/` (copias de guías de la flota).

## Pendiente con Bienestar

Las preguntas abiertas están en [docs/reservas/DECISIONES.md](docs/reservas/DECISIONES.md),
secciones «Supuestos a validar con Bienestar» y «Por confirmar con Bienestar». Las preguntas de la
versión anterior de esta maqueta siguen en la historia de git de este archivo.

Documentación: [CLAUDE.md](CLAUDE.md) · [Manual de usuario](frontend/public/manual-usuario.pdf) · [insumos/00-PROBLEMA.md](insumos/00-PROBLEMA.md) · [insumos/01-SOLUCION.md](insumos/01-SOLUCION.md)
