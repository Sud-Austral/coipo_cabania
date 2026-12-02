# Decisiones del producto

Registro de lo decidido y de lo que falta confirmar con Bienestar.

**Norma que rige:** Reglamento General de Uso de Casas de Veraneo o Descanso, propuesta de
actualización de octubre de 2026 (en adelante, "el reglamento"). Reemplaza a la versión de
agosto y prevalece sobre la solicitud de julio y sobre la especificación del 08-10-2026
cuando se contradicen.

## Alcance

- Solo casas de veraneo. Se eliminan las casas solo de huéspedes (Copiapó, Concepción,
  Santiago 1 y 2). Las de uso mixto (veraneo/huéspedes) se tratan como casas de veraneo.
- Quedan 30 casas. Los nombres repetidos se numeraron (Puerto Montt 1 y 2, P.N. Río
  Clarillo 1 y 2, Pichilemu 3, P.N. Puyehue 3).
- Se construye un producto nuevo; `coipo_cabania` no se repara.

## Confirmación automática (decisión 20-10-2026)

- **No hay confirmación manual.** Si las fechas están disponibles y se cumplen las reglas
  (anticipación, una reserva por mes, capacidad, aseo, temporada alta), la reserva queda
  **confirmada al instante** y se envían el comprobante y el acta de entrega.
- Ni la encargada regional ni la Oficina Central confirman o "no asignan"; se eliminó esa
  cola de sus paneles.
- **Otros servicios públicos (Art. 9):** como nadie revisa ya si el cupo lo demanda
  personal de CONAF, solo pueden reservar con **hasta 15 días de anticipación**
  (parámetro `anticipacion_maxima_otro_servicio_dias`). Así toman cupos que siguen libres
  cerca de la fecha.
- **Pago anticipado (Art. 21 a):** desde el 02-11-2026 la reserva queda **por confirmar**
  hasta que se registra el pago (ver sección siguiente); si el pago no se registra antes de
  la llegada, **solo se alerta a Bienestar** (Oficina Central, "Requiere atención" y
  "Pagos por registrar"). No se anula automáticamente.
- El backend debe validar la disponibilidad dentro de una transacción al confirmar, para
  que dos personas no tomen las mismas fechas a la vez. La maqueta ya avisa al usuario si
  otra persona tomó las fechas mientras completaba el formulario.
- **Diferencia con el reglamento:** el Art. 5 dice que la reserva "queda pendiente hasta
  la confirmación final". Bienestar debe ajustar ese texto o aceptar la diferencia.

## Reserva por confirmar cuando se paga por transferencia (decisión 02-11-2026)

- Quien paga por **transferencia** (jubilados/as, otros servicios públicos y plazo fijo que
  la elija) queda con la reserva **«Por confirmar»**: las fechas quedan apartadas y recibe
  por correo los datos para transferir.
- Cuando Oficina Central registra el pago en *Cobros › Pagos por registrar*, la reserva pasa
  a **Confirmada** y recién entonces se envían el comprobante y el acta de entrega.
- Las reservas con **descuento por planilla** se siguen confirmando al instante.
- Mensaje al solicitante: «Reserva por confirmar. Le enviamos a {correo} los datos para
  transferir. Sus fechas quedan apartadas: cuando Bienestar compruebe el pago, la reserva
  quedará confirmada y le enviaremos el comprobante y el acta de entrega al mismo correo.»
- En el código: `porConfirmar(r)` en `lib/reglas.js` (transferencia sin pago registrado) y
  `registrarPago` en `datos/servicio.js`, que confirma y envía el acta.

## Ingreso (ajuste 1, 20-10-2026)

1. Pregunta inicial: "¿Es usted funcionario/a de CONAF?"
   - **Sí** (incluye afiliados jubilados): RUT y nombre. El sistema busca el RUT en las
     nóminas de CONAF y Bienestar y deduce calidad, tipo de contrato, región, rol y perfil.
     La persona nunca elige su categoría.
   - **No, trabajo en otro servicio público** (Art. 9): RUT, nombre, servicio, región,
     correo institucional y teléfono opcional.
2. Verificación con un **código de 6 dígitos enviado al correo** (de la nómina, o el
   declarado por el externo). Vence en 10 minutos y se puede reenviar.
3. Si el RUT no existe o el nombre no coincide, el mensaje es el mismo en ambos casos,
   para no revelar quién está en la nómina.
4. Un RUT de la nómina no puede ingresar como externo.
5. El perfil (solicitante, encargada, Oficina Central, UIA) sale del RUT. Las personas
   internas entran por la misma pantalla.
6. Maqueta: el recuadro "Probar como" carga personas ficticias y el código se muestra en
   pantalla. Se eliminó el selector "Ver como".
7. Solo maqueta (20-10-2026): un RUT válido que no está en la nómina de prueba entra como
   afiliado/a activo/a de demostración de la Región Metropolitana, con un aviso visible.
   En la versión real ese caso muestra el mensaje de "no encontramos".

## Panel de la encargada regional (paso 2, 20-10-2026)

Ve solo las casas de su región. Tres pestañas: **Inicio**, **Reservas** e **Inventario**.

**Inicio**, en este orden:
1. **Llegadas y salidas** de hoy y mañana, con teléfono de contacto.
2. **Ocupación de las próximas 4 semanas**: una franja por casa (ocupada, bloqueada por
   mantención, libre).
3. **Reservas nuevas de los últimos 7 días**, solo informativas, marcando si son de otro
   servicio público, si tienen pago anticipado pendiente o si llevan perro de asistencia.

**Reservas**: todas las de la región, con filtro por estado y casa, búsqueda por nombre,
RUT o código, y detalle con personas, pago e historial de envíos al usuario.

**Inventario** (Art. 2 e, Art. 13, Anexo B):
- Por casa: mobiliario, equipamiento, menaje y ropa de cama, con cantidad, estado
  (bueno, regular, malo) y observación; además llaves, controles, gas, vencimiento del
  extintor (avisa si está vencido) e indicaciones.
- Una casa sin inventario parte de una lista sugerida según su capacidad, o en blanco.
- Al guardar se crea una nueva versión y **se envía automáticamente** a cada reserva
  confirmada de esa casa que aún no comienza. Al crearse una reserva también se envía.
- El usuario lo ve en el detalle de su reserva, con el aviso de las 12 horas para
  informar diferencias (Art. 13).

**Acta de entrega-recepción** (Art. 2 f, Art. 13 y Anexo B; decisión 20-10-2026):
- Es un archivo PDF que se genera **al confirmarse la reserva** y se envía al correo del
  usuario. Si la encargada actualiza el inventario antes de la llegada, se genera y envía
  una versión nueva (ACTA-AAAA-NNNN-1, -2, ...).
- Contenido completo del Anexo B: casa, fechas y personas; inventario con estado y
  observaciones; llaves, gas y extintor; sección de ingreso (observaciones dentro de 12
  horas); sección de salida (aseo, daños, valorización, conformidad); firmas.
- Cada acta guarda una copia del inventario tal como se envió, para que el archivo
  descargado después sea idéntico al recibido por el usuario.
- La encargada la descarga desde el historial de la reserva (pestaña Reservas). El
  usuario también puede descargar una copia desde el detalle de su reserva.
- **Devolución por correo** (decisión 20-10-2026): el usuario envía a la encargada
  regional, por correo, el acta con la sección de ingreso completa dentro de las 12 horas
  y, al salir, el acta firmada. El acta y el detalle de la reserva indican el correo de la
  encargada de la región de la casa. El sistema no recibe esos archivos.

## Panel de la Oficina Central (paso 3, 20-10-2026)

Cinco pestañas: **Inicio**, **Cobros**, **Casas y tarifas**, **Sorteo** y **Dashboard**.
El sorteo se describe en la sección siguiente.

**Inicio nacional**
- *Requiere atención*: pagos anticipados sin registrar con llegada en 7 días, extintores
  vencidos o por vencer en 30 días, casas sin inventario y devoluciones pendientes.
- *Regiones · próximos 30 días*: casas, ocupación y reservas nuevas de los últimos 7 días.

**Cobros** (Art. 10, 11 y 21; Anexo A)
- *Nómina de descuentos* por mes: cada estadía finalizada con planilla se descuenta en sus
  cuotas a partir del mes siguiente a la salida; los cargos por desistimiento, en el mes
  siguiente al aviso. Agrupada por persona con detalle desplegable. Estados: programada,
  por informar, informada a Remuneraciones, descontada. Descarga CSV (separador `;`,
  abre en Excel).
- *Pagos por registrar*: transferencias de reservas confirmadas, con plazo antes de llegar.
  La glosa trae el código de la reserva. Se registra el N° de operación.
- *Devoluciones*: reservas pagadas que Bienestar anuló (Art. 11).

**Casas y tarifas** (Art. 11 y 19). Tres pestañas (ajuste 02-11-2026):
- *Casas*: cada casa está **En servicio** o **Retirada**. «Retirar del sistema» es para
  sacar una casa sin fecha de término (venta o entrega, término de convenio o arriendo,
  daño mayor sin fecha de reparación, otro): pide el motivo, muestra las reservas que aún
  no comienzan y las anula con aviso y devolución si pagó. Una estadía en curso no se
  anula. «Reincorporar» la vuelve al buscador. Reemplaza al interruptor «Disponible».
- *Tarifas*: la tarifa de afiliado por noche se actualiza de dos formas, a elección:
  **digitar en pantalla** (tabla de todas las casas, revisión de cambios y guardado en un
  paso) o **cargar planilla Excel (.xlsx) o CSV**. Se descarga un formato tipo con las
  casas, su ID y su tarifa vigente, y una hoja de instrucciones. Columnas, en este orden:
  ID casa · Casa · Región · Tarifa vigente afiliado ($/noche) · Nueva tarifa afiliado
  ($/noche). El sistema identifica la casa por el ID; la nueva tarifa en blanco = sin
  cambio. Antes de aplicar valida la cabecera, IDs existentes y no repetidos, montos
  enteros entre $5.000 y $500.000 (`lib/planillaTarifas.js`), y avisa si el
  nombre no coincide o la variación supera 30%. Con un error no se aplica nada. Toda
  actualización queda en un historial (fecha, persona, forma y archivo). Los cambios rigen
  para reservas nuevas. La tarifa diferenciada global se mantiene.
- *Bloqueos de fechas*: cierran noches concretas de una casa que sigue en servicio
  (mantención, fumigación, fuerza mayor). Antes de bloquear muestra las reservas
  afectadas; al confirmar, se anulan, se avisa a cada persona con el motivo y se marca la
  devolución si había pagado.

**Dashboard para la toma de decisiones**
- Filtros: período (año a la fecha, últimos 90 días, este mes, próximos 90 días) y región.
- Indicadores: usuarios distintos, reservas, noches ocupadas, ocupación, ingresos e
  ingreso por noche, anticipación promedio, desistimientos con sus cargos y reservas
  anuladas por Bienestar.
- *Hallazgos del período* en texto: casa más usada, casa con más ingresos, concentración
  de ingresos en las 5 primeras, casa con menor ocupación, región con mayor ocupación y
  tasa de desistimiento.
- Gráficos: ingresos por mes, noches por mes, top 10 casas por uso y por ingresos,
  ocupación por región, reservas por calidad de usuario y por forma de pago.
- Tabla de todas las casas, ordenable por cualquier columna, con descarga CSV.
- Reglas de cálculo documentadas en `frontend/src/lib/indicadores.js`, para replicarlas en
  el backend.

## Reserva asistida (20-10-2026)

Hay personas que no manejan el computador y piden la reserva a la encargada regional o a
Oficina Central. Ambas tienen en su inicio el aviso **«¿Alguien le pidió una reserva?»**
con el botón *Reservar para otra persona*.

1. **Persona**: si es de CONAF (activo/a o jubilado/a) se busca por RUT en la nómina; si es
   de otro servicio público se ingresan nombre, RUT, servicio, región, correo y teléfono.
2. **Casa**: cualquier casa del país (la encargada parte con las de su región).
3. **Reserva**: el mismo flujo del solicitante (calendario, quiénes van, pago), con las
   mismas reglas calculadas para la persona: anticipación según su calidad, una reserva por
   mes, temporada alta por sorteo y formas de pago.
4. **Respaldo**: quien registra declara que la persona le pidió la reserva. La reserva queda
   a nombre de la persona, con *registrada por* (nombre y perfil). La persona recibe por
   correo el comprobante, el acta y un enlace para aceptar el reglamento y, si paga por
   planilla, autorizar el descuento. Mientras no acepte, la reserva figura como pendiente
   de aceptación para la persona, la encargada y Oficina Central.

### Rediseño: jubilados/as y otros servicios sin ingreso propio (02-12-2026)

Plan aprobado por Álvaro Zegers el 02-12-2026 (`fuente/docs/PROMPT-rediseno-reserva-asistida.md`).
Reemplaza, para esas dos calidades, lo dicho arriba sobre el enlace de aceptación.

- **Ingreso**: solo el personal de CONAF y los encargados. Un RUT fuera de la nómina de personal
  recibe el mismo mensaje genérico, que orienta a pedir la reserva al encargado regional. Se retira
  el ingreso de demostración para RUT fuera de la nómina y el de «otro servicio público».
- **Vía**: toda reserva asistida registra por qué vía se pidió (teléfono, correo, en persona u
  otra, con detalle). **Respaldo** solo para jubilados/as y otros servicios: tipo (correo de la
  persona o formulario firmado), referencia de al menos 5 caracteres y adjunto opcional
  (parámetros `respaldo_tipos_aceptados` y `respaldo_adjunto_obligatorio`). Esas dos calidades no
  reciben enlace de aceptación; el personal de CONAF asistido sí.
- **Gestión posterior**: reenviar comprobante, acta o datos para transferir (al correo de contacto
  de la reserva), desistir a nombre de la persona (con vía) y registrar el acta firmada recibida,
  con historial. La encargada gestiona las reservas de casas de su región y las que ella ingresó;
  Oficina Central, todas. El acta firmada la registra la encargada de la región de la casa u
  Oficina Central.
- **Sorteo**: la encargada y Oficina Central postulan, retiran y responden ofertas de la lista de
  espera a nombre de un jubilado/a (con vía; postular pide además respaldo). El personal de CONAF
  postula por su cuenta. Otros servicios no postulan; las vacantes respetan su anticipación de
  15 días (parámetro `vacantes_otro_servicio_respetan_anticipacion`).
- **Tableros**: pestaña «Ingresadas por mí» para encargada y Oficina Central, y panel «Reservas
  asistidas» en el Dashboard (total, proporción, por calidad, por encargado y por vía; con región,
  cuenta por la región de la casa).
- Supuestos de la UIA, a confirmar: se puede desistir a nombre de cualquier reserva gestionable,
  también del personal de CONAF; la encargada gestiona la postulación de cualquier jubilado/a del
  país; la postulación asistida es solo para jubilados/as.

## Sorteo de temporada alta (paso 4, 20-10-2026)

Aplica el Art. 6.

**Temporadas configurables** (ajuste 02-11-2026): Oficina Central crea y edita cada
temporada alta en la pestaña Sorteo: tipo (verano o invierno), nombre, llegada del
primer turno, salida del último, día de cambio de turno y plazo de postulación. Antes
de guardar ve los turnos que se sortearán; las fechas deben completar turnos enteros y
la postulación debe cerrar antes de que empiece la temporada. Desde que se guarda,
esas noches quedan cerradas a la reserva directa. Con postulaciones solo se puede
cambiar el cierre de la postulación; una temporada sorteada no se modifica.

**Un sorteo por temporada, con apertura manual** (decisión 02-11-2026): cada temporada
alta (verano o invierno) tiene su propio sorteo. La postulación **no se abre por fecha**:
se abre cuando Oficina Central pulsa «Habilitar postulación» en la temporada, y queda
abierta desde ese día hasta el cierre definido. La pestaña del solicitante se llama
«Temporadas»: muestra las temporadas de verano e invierno con su estado (postulación aún
no habilitada, abierta, cerrada o sorteo realizado) y abre el sorteo de la que elija. En
Oficina Central la pestaña también se llama «Temporadas»; «Ver sorteo» cambia el sorteo
que se muestra debajo. La prioridad (Art. 6 a) sale del último sorteo realizado antes de
esa temporada; si no hay uno, todos postulan con prioridad. «Mis reservas» muestra las
postulaciones de todos los sorteos.

Decisiones del 20-10-2026:

1. **Turnos fijos por casa**: 7 noches, de sábado a sábado por defecto (Art. 6 b). Verano
   2027: 8 turnos, del 2 de enero al 27 de febrero; invierno 2027: 2 turnos, del 10 al 24
   de julio. El cambio de turno se hace el mismo día (salida 12:00, ingreso 15:00).
2. **Una sola opción** por postulante: una casa y un turno. Se ve cuántas personas ya
   postularon a cada turno. Se puede retirar la postulación mientras siga abierta.
3. **Quién postula**: funcionarios/as de CONAF activos/as (afiliados, no afiliados y plazo
   fijo) y jubilados/as. Los funcionarios de otros servicios públicos no postulan: toman
   vacantes después del sorteo (Art. 9).
4. **Prioridad** (Art. 6 a): quien no tuvo casa en la temporada alta anterior queda antes
   que quien sí tuvo. Quien desistió tarde o no se presentó en la temporada alta anterior
   no puede postular (Art. 10 d).
5. **Sorteo**: por cada casa y turno se ordena al azar a los postulantes, primero los con
   prioridad. El primero se adjudica el turno y su reserva queda confirmada con la forma de
   pago que indicó al postular; el resto queda en lista de espera en ese orden. Se registra
   la semilla del sorteo para reproducir y auditar el resultado. Se avisa a todos por
   correo (Art. 6 c). Lo realiza Oficina Central al cierre de la postulación.
6. **Lista de espera** (Art. 6 d): si alguien desiste (por el sistema o por aviso escrito que
   registra Oficina Central), el sistema ofrece el turno por correo a la siguiente persona,
   que tiene **48 horas** para aceptar; si no responde o rechaza, pasa a la siguiente.
7. **Vacantes**: los turnos sin postulantes, o cuya lista de espera se agotó, quedan abiertos
   a reserva directa con las reglas habituales (anticipación, una reserva por mes, Art. 9).

En la maqueta, la postulación de verano 2027 está abierta con postulaciones ficticias, y
Oficina Central puede adelantar el sorteo y simular el vencimiento de una oferta.

## Práctica vigente del llamado a postular (decisión 06-11-2026)

Fuente: Memorándum N° 6188/2026 de la Jefatura del Departamento de Bienestar del Personal
(06-11-2026, «Llamado a postular uso de casas en vacaciones de verano 2027») y el
formulario Google de postulación. Bienestar indica que verano e invierno se operan igual.
Álvaro Zegers decidió llevar a la maqueta la práctica vigente donde el reglamento
propuesto dice otra cosa:

| Tema | Práctica vigente (aplicada) | Reglamento propuesto (oct-2026) |
|---|---|---|
| Turno | 6 noches | máximo 7 noches (Art. 6 b) |
| Calendario | general: del martes 5 de enero al 1 de abril, 2 noches libres entre turnos (11 turnos, cada uno parte un día distinto); cabañas 02 y 10 de Puyehue: del sábado 2 de enero al 2 de abril, 1 noche libre (13 turnos, sábado a viernes) | — |
| Tarifa | por noche y por familia, en dos tramos según grado: 04 a 14 y 15 a 19 | una tarifa por casa y categoría (Art. 19) |
| Desistimiento | sin costo hasta 10 días hábiles antes de la llegada; después se paga la estadía completa | 7 días corridos; después una noche (Art. 10 a) |
| Pago de temporada alta | descuento por planilla en 6 cuotas desde marzo 2027 | número de cuotas según Anexo A |
| Casas | 22 casas en el llamado, con capacidad de 4 a 6 personas | — |

Cómo quedó en la maqueta:

- Cada temporada se define en Oficina Central con: noches por turno, fin de la temporada,
  calendario general (llegada del primer turno y noches libres) y, si hace falta, un
  calendario especial para algunas casas; además, cuotas y mes de la primera cuota.
  Los turnos se muestran como en el llamado (S01, S02…).
- Las casas son las 22 del memorándum, con sus nombres, capacidades y tarifas. Las ocho
  que estaban en la maqueta y no aparecen en el llamado (El Belloto, Temuco, P.N.
  Conguillío, Puerto Montt 1 Pelluco, Coyhaique, La Junta, Cochrane y Punta Arenas) se
  sacaron.
- La nómina de prueba tiene el grado de cada trabajador/a activo/a; jubilados/as y otros
  servicios pagan el tramo 04 a 14. El adicional de no afiliados y otros servicios se
  suma al tramo.
- La carga masiva de tarifas trae dos columnas nuevas (una por tramo) y avisa si la
  tarifa 15 a 19 queda mayor que la 04 a 14.
- El desistimiento cuenta los días hábiles de lunes a viernes, sin descontar feriados.
- La reserva directa fuera de temporada mantiene hasta 3 cuotas desde el mes siguiente a
  la salida.
- El formulario de postulación ya no pide correo, región, RUT ni nombre (salen del
  ingreso y de la nómina; el contacto se puede cambiar). Sigue pidiendo casa, turno,
  personas (para validar la capacidad), forma de pago y aceptación del reglamento. Una
  persona postula una vez; si se equivoca, retira la postulación y vuelve a postular,
  sin depuración manual.

Observaciones al formulario Google actual (para Bienestar):

- Quien elige una casa del calendario general también debe responder la fecha de las
  cabañas de Puyehue: el comprobante de una postulación real (06-11-2026) trae las dos
  fechas. VERIFICADO con ese comprobante.
- La opción S01 del calendario general tiene un destino distinto al de los demás turnos
  (VERIFICADO en la configuración; su efecto no se comprobó).

## Perfiles (4)

1. **Solicitante**: afiliado activo, afiliado jubilado, trabajador CONAF no afiliado o
   funcionario de otro servicio público.
2. **Encargada regional**: las casas de su región.
3. **Administración Oficina Central**: vista nacional, cobros, tarifas, temporadas, sorteo.
4. **Mantenimiento UIA**: usuarios, nóminas, parámetros técnicos y auditoría.

## Reglas aplicadas al solicitante

| Regla | Aplicación | Fuente |
|---|---|---|
| Confirmación | Automática si hay disponibilidad y se cumplen las reglas (difiere del texto del Art. 5) | Decisión 20-10-2026 |
| Temporada alta (enero-febrero e invierno) | Solo por sorteo, a turnos de sábado a sábado; los turnos vacantes después del sorteo se reservan directo | Art. 6, decisión 20-10-2026 |
| Reservas por mes | Una por mes calendario | Art. 7 |
| Otros servicios públicos | Reservan con hasta 15 días de anticipación (cupos no tomados por personal de CONAF); tarifa diferenciada y pago anticipado | Art. 9, decisión 20-10-2026 |
| Desistimiento | Sin costo con 7 o más días corridos; si no, o si no se presenta, una noche; fuerza mayor acreditada sin costo | Art. 10 |
| Retiro anticipado | Aviso con 2 días; sin aviso se cobra el período completo (en condiciones de uso) | Art. 10 e) |
| Horarios | Ingreso 15:00, salida 12:00 | Art. 12 |
| Capacidad | No se puede superar al solicitar; se cuentan niños y niñas | Art. 14 |
| Perro de asistencia | Se informa en la solicitud y se adjuntan la credencial de usuario de perro de asistencia de la entidad adiestradora (D.S. N° 223/2006, Art. 6) y el certificado sanitario vigente con vacuna antirrábica (Art. 9) | Art. 15, Anexo A; decisión 20-10-2026 |
| Buscador | Solo filtra por región; las fechas se eligen en el calendario de cada casa y las personas en el paso 2 | Decisión 20-10-2026 |
| Quiénes van | Solo aparece quien hace la solicitud, con la opción «Yo también viajo»; el resto se ingresa a mano (no se sugiere el grupo familiar). Si no viaja, sigue siendo el usuario/a responsable y debe indicar a una persona mayor de edad a cargo en la casa | Art. 2 a), 8 y 22; decisión 20-10-2026 |
| Tarifa | Por noche y por casa; diferenciada para no afiliados y otros servicios | Art. 19 |
| Matrimonio o AUC | Aviso en la ficha a afiliados; se solicita a la encargada (flujo completo en un paso posterior) | Art. 20 |
| Formas de pago | Funcionarios/as de CONAF: descuento por planilla (con autorización y hasta 3 cuotas). Plazo fijo: planilla o transferencia. Jubilados y otros servicios públicos: solo transferencia antes de llegar. No hay pago en dependencias de Bienestar. Si una transferencia no se registra, solo se alerta a Bienestar | Art. 21, decisión 20-10-2026 |
| Datos de la transferencia | Corporación Nacional Forestal, RUT 61.313.000-4, Banco de Chile, cuenta corriente N° 500-04. Glosa: "Pago casa {nombre de la casa} {código}", por ejemplo "Pago casa Viña del Mar R-2026-0201". Se muestran en un cuadro al elegir la transferencia (hay que cerrarlo para continuar) y en el comprobante | Decisión 20-10-2026 |
| Datos de la solicitud | Usuario responsable: nombre, RUT, rol, región, calidad. Acompañantes: solo nombre y edad (y relación) | Anexo A |
| Aceptación del reglamento | Obligatoria al confirmar | Art. 27, Anexo A |
| Anticipación máxima | 90 días, como parámetro editable (el reglamento de octubre no la fija) | Decisión 20-10-2026 |
| Aseo | Un día libre entre reservas | Decisión de Bienestar |
| Motivo de la estadía | No se pide (médico, laboral o personal); el reglamento no lo usa para asignar | Decisión 20-10-2026 |

Todos los números están en `frontend/src/lib/reglas.js` (`PARAMETROS` y `ADICIONAL_TARIFA`).

### Cambios respecto de decisiones anteriores

- El 08-10 se definió confirmación automática en temporada normal; el reglamento de
  octubre exige confirmación (Art. 5). El 20-10 se volvió a la confirmación automática,
  ahora en todos los casos (ver sección "Confirmación automática").
- El 08-10 se definió que los contratos a plazo fijo podían usar planilla; luego se aplicó
  el pago anticipado del Art. 21 a). El 20-10 se decidió que el plazo fijo elige planilla
  o transferencia, que los afiliados de planta pagan solo por planilla y que se elimina el
  pago en dependencias de Bienestar. Difiere del Art. 21: conviene ajustar su redacción.
- El 08-10 los externos solo solicitaban por correo: ahora reservan en el sistema, con hasta
  15 días de anticipación (Art. 9).
- El 08-10 la tarifa del trabajador no afiliado era igual a la del afiliado: el Art. 19
  la hace diferenciada.

## Supuestos a validar con Bienestar

- Montos de la tarifa diferenciada (hoy: +$5.000 por noche para no afiliados y +$15.000
  para otros servicios, solo referenciales).
- Plazo de 15 días de anticipación para funcionarios de otros servicios públicos.
- Mes en que se inicia el descuento por planilla (hoy: mes siguiente a la salida).
- Tope de 3 cuotas para el descuento por planilla (el reglamento pide indicar las cuotas
  pero no fija un máximo).

## Por confirmar con Bienestar

- Resolución anual de tarifas 2026 por casa y categoría, con capacidad máxima (Art. 14 y 19).
- Planilla oficial de inmuebles y fotos reales.
- Fechas oficiales de temporada alta y ventana de postulación al sorteo (la maqueta ya
  permite que Oficina Central las configure).
- Rango de tarifas aceptado en la carga masiva ($5.000 a $500.000) y umbral de aviso de
  variación (30%).
- Si la práctica del Memorándum 6188/2026 (turnos de 6 noches, tarifa por grado,
  desistimiento con 10 días hábiles, 6 cuotas desde marzo) reemplaza lo que dice el
  reglamento propuesto, o al revés.
- Qué tramo de tarifa pagan jubilados/as y funcionarios/as de otros servicios (hoy 04 a 14).
- Calendario de feriados para contar los días hábiles del desistimiento.
- Si las ocho casas que no aparecen en el llamado de verano siguen en la red el resto del
  año.
- Mes de la primera cuota y fechas del sorteo de invierno 2027 (hoy referenciales).
- Plazo de 48 horas para aceptar un cupo de la lista de espera.
- Si la prioridad del Art. 6 a) considera la temporada de invierno anterior para el verano
  (así está en la maqueta) o solo la temporada equivalente del año anterior.
- Si se mantiene la anticipación máxima de 90 días.
- Ajuste del texto del Art. 5 a la confirmación automática.
- Qué hacer con una reserva por confirmar que no paga antes de llegar, y si debe haber un
  plazo para transferir después del cual se liberan las fechas (hoy quedan apartadas
  hasta la llegada).
- Qué pasa si la persona no acepta el reglamento de una reserva asistida antes de llegar (hoy solo queda pendiente).
- Qué respaldo de la solicitud se acepta en la reserva asistida y si el adjunto es obligatorio.
- Si jubilados/as reservados por un encargado conservan las noches liberadas por matrimonio (Art. 20).
- Si las vacantes del sorteo respetan para otros servicios la anticipación de 15 días (hoy sí).
- Si se acepta que el usuario/a responsable no viaje (la maqueta lo permite con persona a cargo).
- Casilla oficial de correo de cada encargada regional (hoy solo Valparaíso tiene una
  persona en la nómina de prueba; el resto usa una casilla genérica ficticia).
- Clasificación de El Belloto y P.N. Puyehue; fila duplicada de Bahía Inglesa.
