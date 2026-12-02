# Prompt: jubilados/as y otros servicios sin ingreso propio

Versión corregida del 02-12-2026 del prompt de Álvaro Zegers (UIA). Se ejecuta en una sesión de
IA sobre `coipo_sistema-de-reservas`, con la maqueta en el diseño del 06-11-2026 (`2e92240`) y
los arreglos del 25-11 reaplicados. Cambios respecto de la versión original, al final.

---

# Contexto

Trabajas en el sistema de Reservas de Casas de Veraneo del Servicio de Bienestar de CONAF,
desarrollado por la Unidad de Información y Análisis (UIA). Permite reservar las 22 casas,
gestionar su ocupación y asignar por sorteo las temporadas altas. Hoy existe como maqueta
funcional de validación: aplicación React de una sola página, con datos ficticios guardados en
el navegador. Esta maqueta es además la especificación del aplicativo final
(`coipo_reserva_bienestar`), así que cada decisión que tomes queda escrita.

Antes de diseñar, lee:
- `manual-usuario.pdf` (versión del 6 de noviembre de 2026): reglas, perfiles y flujos.
- `index.html` de la raíz: la maqueta compilada. Úsala para entender el comportamiento, pero
  trabaja sobre el código fuente (`fuente/frontend/src/`), no sobre el compilado.
- El código fuente: perfiles (`solicitante`, `encargada`, `central`, `uia` en
  `componentes/Perfil.jsx`), calidades (`afiliado`, `jubilado`, `no_afiliado`,
  `otro_servicio`) y `PARAMETROS` de `lib/reglas.js` (anticipación, desistimiento, aseo,
  cuotas, horarios).
- `fuente/docs/DECISIONES.md` e `insumos/02-RASTRO.md`: las decisiones vigentes y su fuente.

# Tarea

Rediseña el sistema para que jubilados/as y funcionarios/as de otros servicios públicos dejen
de tener ingreso propio. Sus reservas las ingresa siempre el encargado regional de Bienestar o
el encargado nacional de Bienestar (perfil `central`, Oficina Central). Mantén todo lo demás tal
como está en el diseño del 06-11.

# Perfiles resultantes

Con ingreso (RUT y código de 6 dígitos al correo):
1. Solicitante: solo personal de CONAF en la nómina: afiliado/a activo/a, afiliado/a a plazo
   fijo y trabajador/a no afiliado/a.
2. Encargado/a regional de Bienestar.
3. Encargado/a nacional de Bienestar (Oficina Central).
4. Mantenimiento UIA (sigue en construcción).

Sin ingreso (existen solo como beneficiarios de una reserva asistida):
- Afiliado/a jubilado/a.
- Funcionario/a de otro servicio público.

# Cambios requeridos

1. Ingreso
   - Elimina la pregunta «¿Es usted funcionario/a de CONAF?» (`paginas/Ingreso.jsx`) y toda la
     rama de otro servicio (formulario con servicio, región y correo institucional, y la
     sesión `externo` de `componentes/Perfil.jsx`).
   - El ingreso queda en RUT, nombre y código. Un RUT de jubilado/a o fuera de la nómina recibe
     el mismo mensaje genérico, que además indica contactar al encargado regional de Bienestar.
     No debe revelar quién está registrado: el mismo texto, en el mismo paso y sin diferencia de
     tiempo visible.
   - Quita «Jubilado» y «Otro servicio público» de los accesos rápidos de la maqueta
     («Maqueta · probar como»).
   - Elimina textos, avisos y pantallas del solicitante dirigidos a esas calidades.

2. Reserva asistida («Reservar para otra persona», `paginas/gestion/ReservaAsistida.jsx`)
   - Es la única vía para jubilados/as y otros servicios. Mantén los dos tipos de persona:
     jubilado/a (se busca por RUT en la nómina de Bienestar) y otro servicio (se ingresan
     nombre, RUT, servicio, región, correo y teléfono).
   - Conservan sus reglas: pago siempre por transferencia antes de llegar (no tienen
     planilla); otro servicio con 15 días de anticipación máxima y adicional por noche;
     jubilado/a con tarifa del tramo sin adicional y 90 días.
   - Formalización: el encargado indica por qué vía se lo pidió la persona (teléfono, correo,
     presencial, otra) y registra el respaldo: su tipo (correo o formulario firmado) y una
     referencia (por ejemplo, la fecha y el asunto del correo). Adjuntar el archivo es
     opcional mientras Bienestar no decida; en la maqueta se guarda solo el nombre y el tipo
     del archivo, nunca su contenido (localStorage no aguanta archivos y sería un dato
     personal). Las dos cosas son parámetros: `respaldo_tipos_aceptados` y
     `respaldo_adjunto_obligatorio` (hoy `false`).
   - Para estas dos calidades la reserva no queda «pendiente de aceptación»: pasa directo a
     «por confirmar» hasta que Oficina Central registre el pago.
   - Registra en el historial de la reserva quién la ingresó, cuándo, por qué vía y con qué
     respaldo.
   - Para personal de CONAF, la reserva asistida no cambia (correo para aceptar el reglamento
     y autorizar el descuento por planilla).

3. Gestión posterior a cargo del encargado
   Como estas personas no tienen «Mis reservas», el encargado debe poder, a su nombre:
   - desistir, con el cálculo de costo vigente y registrando por qué vía lo pidió la persona;
   - reenviar el comprobante, el acta y los datos de transferencia: en la maqueta, «reenviar»
     deja una notificación nueva en el historial (el envío es simulado);
   - registrar la recepción del acta firmada (fecha y quién la recibió).

4. Sorteo de temporada alta
   - Jubilados/as: hoy postulan por sí mismos (`paginas/solicitante/Sorteo.jsx`). Diseña la
     postulación asistida: el encargado postula por la persona (una casa y un turno), puede
     retirarla y registra la respuesta a una oferta de lista de espera dentro del plazo de
     `HORAS_OFERTA` (hoy 48 horas, `lib/sorteo.js`).
   - Otros servicios: siguen sin postular. Los turnos vacantes tras el sorteo los toma el
     encargado a su nombre, respetando su anticipación máxima de 15 días (Art. 9): un turno
     vacante que empieza más allá de ese plazo no se les ofrece. Déjalo como parámetro
     (`vacantes_otro_servicio_respetan_anticipacion`, hoy `true`) y como pregunta para
     Bienestar.

5. Notificaciones
   La persona beneficiaria sigue recibiendo por correo la confirmación, los datos de
   transferencia, el comprobante, el acta y los avisos de anulación. Ningún correo debe llevar
   enlaces que exijan ingresar al sistema; para jubilados/as y otros servicios, tampoco el
   enlace de aceptación del reglamento.

6. Tableros de encargado regional y Oficina Central
   - Conserva las alertas por otro servicio y pago anticipado pendiente.
   - Agrega una vista de «reservas ingresadas por mí» y, en el Dashboard de Oficina Central,
     el conteo de reservas asistidas por calidad y por encargado.

# Reglas que se mantienen (diseño del 06-11)

- Confirmación automática si hay disponibilidad; con transferencia queda «por confirmar»
  hasta que Oficina Central registre el número de operación.
- Una reserva por mes calendario en cualquier casa (Art. 7, `reservas_por_mes`), día de aseo
  entre reservas, capacidad no superable (niños y niñas cuentan), sin mascotas salvo perros de
  asistencia.
- Ingreso a las 15:00, salida a las 12:00, 12 horas para observar el inventario.
- Temporada alta solo por sorteo, en turnos de 6 noches.
- Tarifas por noche y por familia en dos tramos de grado (04 a 14 y 15 a 19).
- El encargado regional ve en su panel solo las casas de su región, pero puede reservar para
  otra persona en cualquier casa del país.

# Pendientes: déjalos como parámetros, no los resuelvas

- Plazo de desistimiento sin costo: 10 días hábiles según el memo (hoy en `PARAMETROS`), 7
  días en otra sección del manual y en el reglamento propuesto.
- Tramo tarifario de jubilados/as y otros servicios (hoy 04 a 14, por confirmar).
- Cómo se cuentan los feriados en los días hábiles (hoy no se descuentan).
- Si el beneficio de noches liberadas por matrimonio aplica a jubilados/as en reserva asistida.
- Tipo de respaldo exigido al encargado y si es obligatorio adjuntarlo.
- Si los turnos vacantes que toma un otro servicio deben respetar sus 15 días de anticipación.

Lista estos puntos al final como preguntas para Bienestar.

# Criterios de diseño

- Mantén la identidad visual, los componentes y el lenguaje de la maqueta actual.
- Español de Chile, registro institucional, lenguaje llano y sin jerga técnica.
- La reserva asistida debe poder completarse en pocos pasos y por teléfono.
- Utilizable en celular (la maqueta ya incluye la «Vista celular» de 390 × 844 px).
- Accesible: contraste AA, navegación por teclado, foco visible y errores explicados junto al
  campo.
- Todos los datos siguen siendo ficticios. Las personas con nombre usan los RUT de prueba de
  Clave Única (11.111.111-1 a 88.888.888-8), los correos terminan en `.invalid` y los teléfonos
  en `+56 9 0000 NNNN` (`docs/DATOS_DE_PRUEBA.md` de `coipo_master_produccion`). No incorpores
  personas ni RUT reales.
- No hagas crecer los archivos grandes: `datos/servicio.js` ya pasa de 1.000 líneas. Lo nuevo
  va en módulos propios (por ejemplo, `datos/asistida.js`), cada uno bajo 800 líneas.
- `npm run lint` no debe terminar con más errores que antes de empezar (hoy 73).

# Forma de trabajo

1. Explora el repositorio, el manual y la maqueta. No escribas código todavía.
2. Entrégame un plan breve: pantallas que se eliminan, se modifican y se crean; cambios al
   modelo de datos y a los estados; y tus dudas. Espera mi aprobación.
3. Implementa por etapas: ingreso, reserva asistida, gestión posterior, sorteo, tableros.
4. Verifica, y agrega pruebas para estos casos:
   - ningún flujo deja a un jubilado/a o a un tercero ingresar;
   - los flujos de afiliados, plazo fijo y no afiliados funcionan igual que antes;
   - las reglas de anticipación, pago y tarifa siguen aplicándose en la reserva asistida.

   La maqueta no tiene ejecutor de pruebas versionado: agrega Vitest para las reglas puras
   (`lib/`) y recorridos con `playwright-core` (canal `chrome`, sin descargar navegadores) en
   `fuente/frontend/pruebas/`, con `npm test` y `npm run e2e`. Mira las capturas de las
   pantallas cambiadas, en escritorio y en 390 × 844.
5. Actualiza el manual de usuario (perfiles, ingreso, reserva asistida, gestión posterior,
   sorteo y tareas por perfil). El manual del 06-11 no tiene fuente versionada: escríbela en
   `fuente/docs/manual/manual.html`, con capturas que tome un script y un PDF que imprima otro,
   como se hizo el 25-11 (ver `983a370` en la historia de git). Genera de nuevo la maqueta
   compilada (`npm run build:pagina` y copia a `index.html` de la raíz).
6. Registra cada decisión con su fecha en `fuente/docs/DECISIONES.md` y en
   `insumos/02-RASTRO.md`, y cierra con un resumen de cambios, supuestos y las preguntas para
   Bienestar.

---

## Cambios respecto de la versión original

| Qué | Por qué |
|---|---|
| `reservas-casas-diseno-0611.html` → `index.html` de la raíz | El archivo nombrado no está en el repositorio |
| Se nombran archivos y módulos concretos (`Ingreso.jsx`, `Perfil.jsx`, `ReservaAsistida.jsx`, `lib/sorteo.js`) | Para que quien lo ejecute no tenga que adivinar dónde está cada cosa |
| Respaldo: tipo y referencia obligatorios, adjunto opcional, solo metadatos en la maqueta, dos parámetros | El original lo exigía en un punto y lo dejaba pendiente en otro |
| Agregado y aceptado por Álvaro Zegers (02-12-2026): el encargado registra la vía por la que la persona pidió la reserva o el desistimiento | No estaba en el diseño del 06-11 (entró el 12-11 y salió con la vuelta atrás); es la mitad de la formalización que pide el punto 2 |
| Jubilados/as y otros servicios pagan siempre por transferencia | Es lo que hace `formasDePago()`; el original no lo decía |
| Desistimiento asistido registra la vía; «reenviar» deja una notificación nueva | El original no lo precisaba y el envío es simulado |
| Vacantes de otro servicio respetan los 15 días, como parámetro y pregunta | El original permitía turnos que su anticipación máxima prohíbe |
| Sin enlace de aceptación del reglamento para estas dos calidades | Consecuencia de que no tengan ingreso |
| Datos de prueba con la convención de la fábrica | Ya aplicada el 02-12; el original solo decía «ficticios» |
| Límite de tamaño de archivos y de errores de lint | `datos/servicio.js` tiene 1.169 líneas y hay 73 errores de lint |
| Dónde viven las pruebas y cómo se corren | La maqueta no tiene ejecutor de pruebas versionado |
| Cómo se rehace el manual | El PDF del 06-11 no tiene fuente versionada |
| Registrar las decisiones en `DECISIONES.md` y el rastro | La maqueta es la especificación del aplicativo final |
