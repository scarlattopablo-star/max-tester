# ESTADO del Agente IA "Max" — RETOMAR ACÁ

Bot de WhatsApp para La Casa del Cubreasiento. Asistente **Max** (antes Vale). Carpeta: `agente_ia/`.

> ⚠️ **CÓMO LEER ESTE ARCHIVO.** Abajo hay secciones HISTÓRICAS que se contradicen entre sí
> (hubo una migración a Meta, una vuelta a Baileys y otra vez a Meta). **No decidas nada mirando
> una sección suelta.** El 14 ago 2026 una de ellas ("el canal es BAILEYS de nuevo", del 10 jul,
> revertida el 22 jul) casi provocó que se borrara el canal que estaba corriendo.
> **La verdad se chequea contra producción:** `GET /api/estado` → `build.commit`, y
> `GET /webhook` → **403** significa que el webhook de Meta está montado (404 sería que no).

## 📡 CANAL (14 ago 2026) — ESTO ES LO VIGENTE

**Max atiende ÚNICAMENTE por la Cloud API de Meta vía 360dialog** (`src/whatsapp_meta.js`,
webhook `/webhook` montado desde `web.js` con `WA_PROVIDER=meta`).

**Baileys se ELIMINÓ** (commit `c0a9448`, −697 líneas): se fueron `src/whatsapp.js`,
`src/auth_db.js`, `src/qr_estado.js`, `reset_sesion.mjs`, los endpoints `/qr`, `/qr.png`,
`/api/qr` y `/api/wa-reset`, y las dependencias `baileys`/`qrcode`/`qrcode-terminal`.
Ya no hay QR ni sesión que revincular. Todo lo que este archivo diga más abajo sobre Baileys,
QR, `WHATSAPP_ON` o revinculación es **historia, no instrucciones**.

## 🪑 SESIÓN 7 dic — CUBREASIENTOS: TODO AL EQUIPO + NÚMERO DE AVISOS NUEVO (LO MÁS NUEVO)

- **Pedido de Pablo:** "todo lo que refiere a cubreasientos lo derive al equipo y si es urgente
  que pase el número de teléfono fijo para que llamen" (2901 5588).
- **Qué hace Max ahora:** ante cualquier consulta de cubreasientos (líneas, precios, colores,
  colocación, turnos) NO cotiza, NO muestra fotos y NO vende. El CÓDIGO contesta un texto fijo
  (`AVISO_CUBREASIENTO_AL_EQUIPO` en `config.js`, con el teléfono fijo para urgencias) y le manda
  al equipo el aviso "🪑 CONSULTA DE CUBREASIENTOS" con lo que escribió el cliente y el link al chat.
  Un aviso por charla cada 3 h. Alfombras, volantes, cubreautos y accesorios siguen igual.
  Reclamos, "quiero hablar con alguien" y comprobantes de transferencia siguen su camino de siempre.
- **Dónde:** `cerebro.js` → `herramientaDeCubreasiento` (frena las herramientas) y
  `cubreasientosAlEquipo` (arma la respuesta y la derivación). Las reglas viejas de cubreasientos
  quedan en el código pero no corren.
- **Volver atrás sin tocar código:** `CUBREASIENTOS_AL_EQUIPO=0` en Render.
- **Número de avisos:** el equipo pasó el **098 076 287** → `NUMERO_AVISOS=59898076287` en Render
  (reemplaza al 096 895 164, que rebotaba con 131026 desde septiembre). Los avisos salen por la
  plantilla `aviso_equipo_max`: ese celular NO necesita escribirle a Max para recibirlos.
- **☎️ SIN TELÉFONO FIJO (misma tarde, pisa lo de arriba):** Pablo: "olvidate del teléfono fijo, que
  solo quede en la memoria de Max por si alguien quiere hablar personalmente" y "si tiene que derivar
  sea al equipo; si no tenemos, que avise que no tenemos". Se sacó el 2901 5588 del texto de
  cubreasientos, de los "de momento no tenemos…" (alfombras, cubreasientos, Yuan Pro híbrida) y ya no
  se pega la frase de demora al derivar. Max da el fijo SOLO si el cliente pide un teléfono o hablar
  personalmente (o pregunta por un feriado); si lo ofrece por su cuenta, `telefonoSoloSiLoPide`
  (cerebro.js) le borra la oración.
- **Pruebas:** `src/cubreasientos_al_equipo.test.mjs` y `test_cubreasientos_al_equipo_e2e.mjs` (IA real, queda solo en la Mac).

## 🚨 SESIÓN 19 nov — LOS AVISOS AL EQUIPO ESTUVIERON MUDOS ~2 MESES

- **Hallazgo:** `/api/estado` → `avisos.ok:false`, **470 rebotes seguidos** (code 131026 "Message
  undeliverable"), `ultimoOk:null` desde el arranque del 27 oct. Probablemente roto desde el **18 sep**
  (mismo código). La alarma del 21 sep existía pero solo en `/api/estado` y nadie la miraba.
- **Causa probable:** `NUMERO_AVISOS` apunta a un número que no puede recibir. El default del código y de
  `.env.example` era `091629784` = **el número de Max** (Coexistence): mandarse un aviso a uno mismo rebota
  siempre. No se pudo ver el valor real en Render (sin sesión).
- **La plantilla `aviso_equipo_max` SIGUE EXISTIENDO en Meta** (crearla de nuevo da "Content in This
  Language Already Exists"). Que `plantillas_360.mjs listar` dé 0 es un problema del listado de 360dialog.
- **Arreglo (rama `fix/avisos-no-pueden-callar`):** `NUMERO_AVISOS` acepta lista y cada aviso sale a TODOS
  (+ `NUMERO_AVISOS_RESPALDO`); el número propio se aprende del webhook (`metadata.display_phone_number`) y
  se descarta como destino; sin default 091; salud POR NÚMERO en `/api/estado` → `avisos.destinos`,
  `mudo`, `configurados`, `descartados` (enmascarados); workflow **`alarma-avisos`** cada ~30 min → issue
  + mail si rebota 3 seguidas o no hay destinos, recordatorio diario, se cierra solo al volver.
- **Falta (Pablo):** cargar en Render `NUMERO_AVISOS` con 1–2 celulares de asesores con WhatsApp.

## 📦 SESIÓN 27 oct — EL ENVÍO DAC NUNCA ESTÁ INCLUIDO (LO MÁS NUEVO)

- **Caso:** un cliente preguntó "¿y DAC lo pagás tú?" y Max contestó "DAC lo pagamos nosotros
  igual, ya está incluido en el precio … pagás $4.410 (ya con el envío incluido)". FALSO.
- **Regla de Pablo:** el envío por DAC lo paga el CLIENTE al recibirlo (cobro en destino). Nunca
  incluido, tampoco con el 10% de transferencia (ese descuento es sobre el producto).
- **Arreglo (PR #40, en producción, commit `4f93350`):** `ENVIOS.costo` + una línea en
  `AVISO_ENVIO` (config.js), regla en el prompt (ENTREGA y Datos del negocio) y
  `filtrarEnvioIncluido()` en cerebro.js, que borra "(con el envío incluido)" y reemplaza
  cualquier oración de "envío incluido / gratis / lo pagamos nosotros" por la regla real.
  Test: `src/envio_incluido.test.mjs`.
- **Web (repo lacasadelcubreasiento, PR #3):** en `/admin/transacciones` la columna Acción
  quedaba aplastada (botón Nota del 12 oct + Detalle con un link largo). Página a 1680 px y el
  Detalle corta palabras largas.
- **Panel (PR #41):** el Detalle ya no muestra la nota interna de Max sobre adjuntos
  (`textoParaPanel()` → "Comprobante en PDF: archivo.pdf", sin el link ni el token), y una foto
  de un pago por MERCADO PAGO ya no registra una transferencia de $0 duplicada
  (`esPagoMercadoPago()` en avisos_equipo.js). Test: `src/panel_detalle.test.mjs`. Las filas
  viejas (Néstor y la de $0 del 27 oct) quedan como estaban en la base.

## 🚫 SESIÓN 15 oct (tarde) — AUTO SIN ML = "DE MOMENTO NO TENEMOS" + PREGUNTA PRECARGADA DEL SPORT

- **Decisión de Pablo:** cubreasientos para un auto que NO está en Mercado Libre → Max contesta
  `AVISO_CUBREASIENTO_NO_DISPONIBLE` ("De momento no tenemos cubreasientos para ese vehículo" +
  teléfono), **sin asesor y sin "a medida"**, igual que las alfombras de Rodrigo. **JMC sigue
  derivando** (la casa los hace todos). Reemplaza la regla del 28 ago ("derivar al asesor").
  Modelo mal escrito: antes del "no tenemos" se buscan modelos PARECIDOS de la misma marca y con
  la misma primera letra (`modelosParecidos`) y Max pregunta "¿Te referís a la Fiat Mobi?".
  Además: la búsqueda ya no tira el modelo de 3 letras (Honda Fit, Chevrolet Joy) ni deja solo
  un número (Tesla Model 3) — antes ofrecía la WR-V, el Onix o la Wingle — y el corrector de
  tipeo ya no toca marcas ("tesla" se volvía "tela").
- **Sport (PR #35, en producción):** "¿Cuánto cuesta el cuero sport premium?" es la pregunta
  PRECARGADA del botón de WhatsApp de TODOS los anuncios (32 veces el 15 oct, solo 5 del anuncio
  del Sport). Ya no cuenta como elección. Conviene cambiarla en el Administrador de anuncios.
- **Avisos al equipo:** una derivación rechazada, solo ofrecida o repetida en el mismo turno ya
  no manda aviso (antes llegaban dobles).
- **Afirmar sin buscar:** si Max dice "tenemos / a medida" sin mirar el catálogo, vuelta extra
  para que busque (`afirmaSinBuscar`).
- **Lecciones automáticas apagadas por defecto** (PR #34). Prender: `LECCIONES=on`.
- **Render despliega solo al mergear a main** (no hace falta "Deploy latest commit").

## 🧠 SESIÓN 15 oct — MAX MEZCLABA CHARLAS VIEJAS + PROMETÍA "A MEDIDA"

Dos capturas de Pablo:
1. **Strada → Golf MK7.** Cliente (anuncio de Meta): "¿Cuánto cuesta el cuero sport premium? Q sale
   para una Strada pikup". Max: "Ese cubreasiento lo confeccionamos a medida…" + "De alfombras para el
   **Golf MK7** estamos sin stock" + "Te paso con un asesor". La Strada SÍ tiene cubreasientos en el
   catálogo. Causa: `memoria.js` guardaba los últimos 40 mensajes **para siempre** y la IA los veía
   todos → buscó el auto de una charla vieja; la búsqueda vacía disparó las frases fijas de "a medida".
   **Arreglo:** cada mensaje guarda su hora (`ts`) y `contextoVigente()` le pasa a la IA solo la
   VISITA actual (corta en silencios de más de `HORAS_VISITA` = 48 h). El historial completo sigue
   guardado para el panel. Test: `src/contexto_vigente.test.mjs`.
2. **Jack Ytterby.** Max: "lo confeccionamos a medida, te paso con un asesor"; el equipo después:
   "de momento no tenemos para dicho vehículo, perdón el error". **Arreglo:** para un auto sin
   catálogo Max ya NO promete que se hace: "te paso con un asesor que te confirma si lo podemos
   confeccionar y el precio" (`AVISO_A_MEDIDA` / `AVISO_PASO_ASESOR` en config.js + notas del prompt).
3. Prompt Sport: si el cliente pide el cuero Sport por nombre, ya eligió → descripción oficial (rango)
   + fotos + derivar, con el vehículo de ESTE mensaje.

### Auditoría de 100 charlas reales (15 oct, tarde) + ajustes
- **Producción responde con `claude-haiku-4-5-20251001`** (`/api/estado`). El default del código es
  `claude-sonnet-5`, así que **`IA_MODEL` está cargada en Render con Haiku**. En el simulador, con los
  mismos casos, Sonnet 5 hace el flujo del Sport bien y Haiku inventa (motivos de precio, "$20.500").
- **Lecciones automáticas** (`/api/aprendizaje`): congeladas desde el 16 ago (Groq da 404 con
  `llama-3.3-70b-versatile`) y contradicen reglas ("ofrecé anotarlo para avisarle", "el cliente no
  recuerda la charla anterior", "preguntá línea y color antes del precio"). No traen datos de otros
  clientes. **APAGADAS por defecto** (pedido de Pablo, 15 oct): no entran al prompt. Para prenderlas, **`LECCIONES=on`** en Render.
- **Fallas del CÓDIGO encontradas y arregladas** (tests en `src/auditoria_15oct.test.mjs`):
  1. El texto del anuncio de Meta ("…la mejor calidad de cubreasientos…") contaba como palabras del
     cliente → consultas por ALFOMBRAS o CUBRE VOLANTE sin catálogo salían con "Ese cubreasiento lo
     confeccionamos a medida" pegado (BYD Song Plus, Changan, Toyota). `sinNotasDelSistema()` y la
     categoría de la búsqueda manda sobre el texto suelto.
  2. Las frases fijas `AVISO_A_MEDIDA`/`AVISO_PASO_ASESOR` salían antes de saber el auto (el anuncio
     nombraba una Hilux) y en cada turno (2-3 veces por charla). Ahora: solo con auto dicho por el
     cliente y una vez (mira `_recientesMax`).
  3. "Geely EX2 **Max**" / "EX5 Max" daban 0 en el catálogo → "sin stock" de alfombras que estaban a
     la venta. `buscarPrecio` reintenta una vez sin "max".
  4. El rango oficial del Sport ($18.000–$22.000) lo borraba el filtro de precios inventados y al
     equipo le llegaba "Max estuvo por dar un precio que NO salió del catálogo".
  5. Max mandaba la descripción oficial del Sport ("un asesor se comunicará con usted") y no
     derivaba → el equipo nunca se enteraba. Ahora deriva el código.
  6. Buscar "cuero sport strada" trae las otras líneas y Haiku concluía "el Sport no está cargado
     para ese modelo": nota interna en la herramienta.
- **Pendiente (no tocado):** "Strada Ultra" y "CS55 Plus" dan 0 (decidir si son el mismo auto que
  Strada/CS55); derivaciones duplicadas en el mismo turno (2 avisos al equipo); Max inventó un
  feriado ("viernes 16, Día de la Cultura") → ✅ resuelto el 19 oct (PR #38: calendario en el prompt,
  `DIAS_CERRADO` en config.js, `filtrarFeriados()`; en producción `01c3d64`). El "ya está entrando" lo sacó el PR #32 (mergeado antes que este).
- **Con el PR #32:** el Sport pasa a precio único $19.800 colocado. El filtro de precios lo toma de
  `CUBREASIENTOS.sport` solo, y la regla "si pide el Sport por nombre, ya eligió" ahora manda también
  las opciones de su modelo (pedido de Rodrigo).

## 📝 SESIÓN 14 oct — CORRECCIONES DE RODRIGO 

Pedido de Rodrigo (hoja con 5 puntos + audio). Todo lo que dice el cliente lo pone el CÓDIGO
(`config.js`), así sale siempre igual. Teléfono para el cliente: `TELEFONO_CONSULTAS` = fijo 2 901 55 88.

1. **Alfombras que no tenemos** (sin publicación en ML) → `AVISO_ALFOMBRA_NO_DISPONIBLE`
   ("De momento no contamos con alfombras disponibles para ese modelo..." + teléfono). Sin asesor,
   sin aviso, sin "por ahora". **Se apagó el "está entrando"** (`ALFOMBRAS_ENTRANDO = false`).
   Las **agotadas** (existen en ML) → `AVISO_AGOTADO_ALFOMBRA` (no hay disponibilidad + ¿te aviso?),
   sin "esperamos que reingrese" (decisión de Pablo). El chequeo de stock en vivo sigue corriendo
   antes de decir que no hay. Por código se caen las oraciones de Max que prometan un ingreso.
2. **Sin publicidad del Cuero Sport**: ya no va `mostrar_cuero_sport` en la presentación. Fotos y
   video del Sport SOLO si el cliente pregunta, y en ese caso Max **también muestra las opciones de
   su modelo** (`enviar_foto`) — pedido del audio de Rodrigo.
3. **Material exclusivo = el Cuero Sport** (confirmado por Pablo): `TEXTO_MATERIAL_EXCLUSIVO` va una
   vez por charla después de la info del eco cuero. Sport: fibra de cuero reciclado, 2 años de
   garantía total, **$19.800 colocado IVA incluido** (descripción oficial actualizada; el precio
   está permitido en `filtrarPrecios`).
4. **Colores**: UNA sola imagen `public/colores/colores.jpg` (rojo, azul, ocre, gris, negro) en
   vez de una foto por color. Se arma con `python3 armar_colores.py`.
5. **Demora**: cuando la derivación queda registrada se agrega `AVISO_DEMORA` (teléfono), una vez por charla.
+ Regla general en la REGLA N°0: nunca inventar disponibilidad, próximos ingresos, productos,
  precios ni características.

Tests: `src/correcciones_rodrigo.test.mjs` (reemplaza a `alfombras_entrando.test.mjs`, 68/68 en
verde) y `node test_correcciones_rodrigo_e2e.mjs` (conversación real, 5/5).

## 🖼️ SESIÓN 10 oct — "¿CUÁL DE LAS OPCIONES?" SIN HABER MOSTRADO NADA (LO MÁS NUEVO)

Reportado por Pablo (captura del chat): cliente pide alfombras para su **Oroch doble cabina**
y Max contesta *"¿Cuál de las opciones te interesa?"* y después *"¿Cuál te gustó de las
opciones que te mostré?"* — sin ninguna foto ni precio. Las dos alfombras de la Oroch
(caja $3.325, bandeja de piso $3.790) SÍ están en el catálogo y `enviar_foto` las devuelve
bien: el modelo (Haiku 4.5) copiaba la pregunta de cierre del flujo de fotos y se salteaba
la llamada a la herramienta. No se reproduce siempre (es intermitente).

**Arreglo (por código, como siempre):** `opcionesSinFotos()` en `cerebro.js`. Si la respuesta
le pide al cliente elegir entre opciones ("cuál de las opciones / cuál te gustó / las que te
mostré / decime el número"), sin precios en el texto, y ni en este turno ni en los últimos 3
mensajes de Max se mostró nada (fotos o la nota interna de cotizadas), se le da UNA vuelta
más con `NOTA_OPCIONES_SIN_FOTOS` para que llame a `enviar_foto`. Si ya las había mostrado
hace poco, no se toca (no hay reenvío de fotos).
Tests: `src/opciones_sin_fotos.test.mjs` (8 casos, entra en `npm test`).

## 🌐 SESIÓN 7 oct (noche) — PEDIDOS WEB POR TRANSFERENCIA: AVISO RECIÉN CON EL COMPROBANTE

La tienda web mandaba mail + WhatsApp ("Pedido por transferencia (esperando comprobante)")
en el checkout, antes de que el cliente pagara. Ahora:
- El checkout de la web hace `POST /api/notificar-venta` con `esperarComprobante: true`:
  Max lo guarda en Neon (`pedidos_web_espera`, 14 días) y **no avisa**.
- La página de gracias manda al cliente al WhatsApp **091 629 784 = Max** con "Hice el pedido
  #XXXXXXXX… Les mando el comprobante".
- Llega el comprobante → el aviso al equipo trae el pedido web entero (ítems, total, entrega,
  cliente) + el link para CONFIRMAR la venta. Se busca por teléfono (últimos 8 dígitos) o por
  el código `#XXXXXXXX` del mensaje. Y Max le pide a la web `POST /api/aviso-comprobante`
  → recién ahí sale el **mail** (Resend vive en la web).
- ⚠️ Deploy: primero Max, después la web (si la web sale antes, Max viejo avisa en el checkout).

## 🧩 SESIÓN 7 oct — ALFOMBRAS 3D / 4D / 5D TAL CUAL ML (pedido de Rodrigo)

Son productos distintos con precio distinto y hay modelos con más de una (Dongfeng Vigo:
3D $4.900, 4D $3.900). Antes: el que pedía la 3D recibía también la 4D, y la "4D" no existía
para la búsqueda ("4 D" separado, como la del Swift, daba cero).
- `buscarPrecio`: si el cliente nombra 3D/4D/5D, se sacan las publicaciones que dicen OTRA
  versión (las que no dicen ninguna se quedan). Si de ese modelo no hay la pedida, muestra
  lo que hay. "4 D"/"3 D" se pegan en `ERRATAS_ML`. Tests: `src/alfombras_version.test.mjs`.
- Prompt (REGLAS DE ORO): nombrar cada alfombra con la versión de su título y su precio,
  no inventar diferencias entre versiones (solo lo que dicen los títulos).

## 🏦 SESIÓN 7 oct — TRANSFERENCIAS: AL EQUIPO SOLO CON EL COMPROBANTE

Max avisaba al equipo apenas el cliente decía "ya transferí" (o al tomar un pedido por
transferencia), antes de tener el comprobante. Ahora **el equipo se entera recién cuando
llega el comprobante**, y ese aviso trae el pedido para cerrar la venta.

- "ya transferí" sin comprobante → se **registra** (sigue en `/admin`) pero **no avisa**.
  Max le pide el comprobante al cliente y no dice "ya le aviso al equipo".
- `tomar_pedido` con medio transferencia → el aviso de venta queda **en espera** por chat
  (`pedidosEsperandoComprobante` en `avisos_equipo.js`, en memoria, 7 días).
- Llega el comprobante (herramienta con `comprobante=true`, PDF, o foto que Max reconoce)
  → **un** aviso: "COMPROBANTE … verificá la plata y cerrá la venta" + el pedido.
- Chat tomado por un asesor: solo el PDF avisa; el "ya transferí" escrito se registra callado.
- Pedidos por otro medio (efectivo, MP, tarjeta) se avisan al momento, como antes.
- ⚠️ Si Render reinicia entre el pedido y el comprobante, el aviso sale igual pero sin la
  línea del pedido (el detalle de la transferencia suele traer producto y monto).

## 🧶 SESIÓN 5 oct — ALFOMBRAS: STOCK Y DÍAS DE ENTREGA DE MERCADO LIBRE

Pedido de Pablo y Rodrigo (PRs #13, #14 y #15, en producción desde el commit `7098d56`).
Regla final, todo sale de Mercado Libre:

- **Alfombra CON stock en ML** → se vende normal (precio, foto, link). Sin cambios.
- **Alfombra A PEDIDO** (con días de entrega en ML) → se vende con los días de ML
  (`AVISO_DISPONIBILIDAD`), igual que cualquier otro producto a pedido.
- **Alfombra AGOTADA** (pausada o en cero en ML) → ya NO va el "agotado, ¿te aviso?".
  Max manda `AVISO_ALFOMBRA_ENTRANDO` ("ya está entrando… te paso con un asesor para el
  día exacto") y deriva DIRECTO, sin preguntar (la derivación se registra aunque el modelo
  no la llame). Interruptor: `ALFOMBRAS_ENTRANDO` en `config.js`.
- **Stock en vivo:** antes de decir "está entrando", `stockEnVivo()` (sync_ml.js) consulta esa
  publicación en ML; si ya tiene stock, resincroniza en el momento (máx. 1 cada 2 min) y la
  vende normal. El sync general sigue cada 30 min.
- Cubreasientos, cubre volantes, etc.: sin cambios (el agotado sigue ofreciendo el aviso).

Tests: `src/alfombras_entrando.test.mjs` + `src/disponibilidad.test.mjs` (56/56 en verde).
⚠️ El workflow `deploy-a-render` falla por falta del secret `RENDER_DEPLOY_HOOK`, pero Render
deploya solo en cada push a `main` (verificado con `/api/estado` → `build.commit`).

## ⏳ SESIÓN 2 sep — ARTÍCULOS A PEDIDO: LA DISPONIBILIDAD A 21 DÍAS (LO MÁS NUEVO)

Reportado por Pablo. Activó/despausó publicaciones en Mercado Libre que **se venden pero
están disponibles recién dentro de 21 días**. Para Max eran productos normales: cotizaba,
mandaba las fotos con precio y cerraba la venta **sin decir nada del plazo**. Detalle
completo en `docs/2026-09-02-disponibilidad-a-pedido.md`.

**De dónde sale el plazo:** de la propia publicación de ML (`sale_terms` →
`MANUFACTURING_TIME`, la "disponibilidad de stock" del formulario de ML). El sync lo pide
en el multiget y `diasDeDisponibilidad()` (`sync_ml.js`) lo lee estructurado, como texto
("21 días", "3 días hábiles") o en otra unidad (48 h → 2 días). Queda como campo `d` del
catálogo y como `demora_dias` en lo que ven las herramientas. **Si Pablo cambia el plazo en
ML, Max lo dice cambiado en la próxima sincronización — no hay nada que tocar.**

**Qué hace Max:** el aviso lo pone el CÓDIGO (`AVISO_DISPONIBILIDAD` en `config.js`), como
el de colocación y el de envío.
- Cotizando o mandando fotos: si TODO lo encontrado es a pedido con el mismo plazo, va el
  texto oficial; si solo ALGUNAS opciones tienen demora, se le pasa el detalle por producto
  al modelo y **el pie de cada foto lo aclara** ("(a pedido: disponible en 21 días)").
- Al cerrar la venta (`tomar_pedido`, `confirmar_transferencia`) y al pasar el link de pago:
  el aviso se repite, que es cuando el cliente decide.
- Si Max escribe su propio plazo, esa oración se le cae… salvo que la poda se lleve el
  mensaje entero o el PRECIO (suele meter todo en una oración): ahí se deja como estaba.

⛔ **A pedido NO es agotado:** se compra hoy, con demora. Max no dice "sin stock" ni ofrece
"te aviso cuando llegue" (eso sigue siendo solo para las pausadas / en cero).

**Verificación en producción:** `GET /api/estado` → `catalogo.aPedido` y `ultimaSync.aPedido`
dicen cuántas publicaciones activas traen plazo. Si da **0** teniendo artículos a 21 días,
ML no está mandando el dato: cargarlos a mano en **`DEMORAS_MANUALES`** (`config.js`), por id
de publicación (eso pisa lo que diga ML).

**Pruebas:** `node src/disponibilidad.test.mjs` (21 casos, sin red ni IA, entra en `npm test`)
y `node test_disponibilidad_e2e.mjs` (conversación real, necesita API key).

### ✅ EN PRODUCCIÓN Y CON DATOS REALES (2 sep, 16:51)

Verificado con el workflow nuevo **`ver estado de Max`** (Actions → Run workflow: hace un
GET a `/api/estado` + `/api/catalogo` y deja la tabla en el resumen del run). Producción
corre el commit del merge y la sincronización con ML trajo el plazo de **76 de las 231
publicaciones activas**:

| Días | Publicaciones |
|---|---|
| 2 | 16 |
| 3 | 13 |
| 4 | 2 |
| 5 | 36 |
| 6 | 1 |
| **20** | **6** |
| **25** | **2** |

Los largos (20/25 días) son los que reportó Pablo: alfombras **Omoda C5/E5, Geely EX2,
Dongfeng Nammi, BYD Yuan Pro** y cubreasientos **VW Bora capitoneado** y **VW Up tela**.
⚠️ En ML están declarados **20 y 25** días, no 21: Max dice el número que declara cada
publicación, así que si el plazo real es otro se corrige en ML y listo.

**Decisión de Pablo (2 sep):** se avisan **TODOS** los plazos, también los cortos (2 a 6
días, casi todos cubreasientos a medida). Si alguna vez molesta en los cortos, el umbral
se agrega en `conDisponibilidad()` (`cerebro.js`) — hoy a propósito no hay ninguno.

### ⚠️ EL DEPLOY: LO QUE REALMENTE PASA (corrige lo que dice más abajo)

**El auto-deploy nativo de Render SÍ está funcionando.** El merge fue 16:42:26 y producción
arrancó con ese commit 16:42:57, sin que el workflow hiciera nada. Lo que está roto es el
workflow `deploy-a-render`: **el secret `RENDER_DEPLOY_HOOK` nunca se cargó**, así que
falla al primer paso — y viene fallando desde el 26 ago (los 5 runs en rojo). Es una cruz
roja que no significa "no se deployó".

Para arreglarlo: Render → max-tester → Settings → **Deploy Hook** → copiar la URL →
GitHub → Settings → Secrets and variables → Actions → **`RENDER_DEPLOY_HOOK`**.
Mientras tanto, si algo no llegó: Render → **Manual Deploy → Deploy latest commit**.
Para saber si llegó, `ver estado de Max` compara el commit de producción con el de `main`.

## 🚚 SESIÓN 26 ago — LOS CAMIONES JMC: DOBLE CABINA Y CABINA SIMPLE COTIZADOS IGUAL

Reportado por Pablo. **Las dos cabinas del JMC recibían la misma respuesta.** Detalle completo en
`docs/2026-08-26-jmc-cabina-simple-y-doble.md`. Tres causas encadenadas:

1. **`"camión"` no era genérica** (sí lo eran `"camioneta"` y `"pickup"`): se exigía dentro del
   título, ningún cubreasiento la trae, y *"camión JMC doble cabina"* y *"camión JMC cabina simple"*
   daban las dos **cero** ⇒ la misma frase genérica de JMC + pase a un asesor.
2. **La publicación que no declara la cabina se tomaba como universal.** De los 5 cubreasientos JMC
   activos, **uno solo** dice la cabina ("Doble Cabina Jx1044", $18.000). Los del N822 2850 ($6.900 y
   $11.900) no la dicen y pasaban los dos filtros ⇒ el $6.900 encabezaba también la lista de doble
   cabina.
3. **`mezclaCabinas()` solo miraba las cabinas escritas** ⇒ el conjunto parecía unánime y
   `faltaCabina()` no preguntaba nunca.

**Fix (todo sacado del catálogo, no se infiere ninguna cabina):** `"camion"/"camiones"` a
`STOP_BUSQUEDA`; `cabinaDelProducto()` lee con `_tituloDe` y entiende `D/cabina`, `D Cab`,
`Cab. Simple`, `C/Simple` y `Pik Up` (⛔ solo en títulos, y el **VW Up** no se confunde);
`modelosDeDosCabinas()` detecta solo cuáles se publican en las dos (hoy **Strada, Saveiro y JMC N822
2850** — lo prueban sus dos alfombras, "Cab Simple" y "Doble Cabina"); `cabinaAmbigua()`;
`mezclaCabinas()` cuenta la ambigua ⇒ Max **pregunta**; el filtro deja pasar la ambigua solo si es del
**mismo vehículo** que la que sí declara la cabina; y `cabinaSinConfirmar()` cotiza pidiendo confirmar
cuando el cliente dijo la cabina y ninguna publicación la declara.

⚠️ El **VW Saveiro** tenía el mismo bug (D/cabina $9.500 y Pik Up $5.900 salían iguales para las dos):
también quedó arreglado. La **Fiat Strada no perdió ni una línea** (control de no-regresión).

**Pruebas:** `node test_cabina_jmc.mjs` (32 casos, sin red ni IA) + toda la regresión offline en verde.

**Estado:** mergeado a `main`. ⏳ Falta que llegue a producción — ver abajo.

### 😴 QUE MAX NO SE DUERMA (26 ago 2026)

Render Free duerme el servicio a los **15 min sin tráfico**, y dormido **no contesta WhatsApp**.
Había dos defensas y **las dos estaban flojas**:

1. **El auto-ping de la app** (`web.js`) pingueaba cada **10** min. Con la ventana en 15, UN
   solo ping perdido (timeout, latencia, arranque lento) abría un hueco de 20 min y Max se
   dormía igual. → Ahora cada **5 min**, y un fallo **reintenta a los 45s** en vez de esperar
   al próximo ciclo. Hacen falta 3 fallos seguidos para perder la ventana.
   ⚠️ Este ping SOLO corre si está cargada la variable **`APP_URL`**. Si falta, el keep-alive
   está apagado: antes eso solo se veía como un `keepAlive:false` que nadie mira, ahora **grita
   en el log de arranque** y el workflow lo marca como warning. Chequealo en `/api/estado`.
2. **El workflow `keep-max-awake`** decía `*/5 * * * *`, pero **GitHub estrangula los `schedule`**:
   mirando el historial real de este repo, los runs salían cada **25 a 70 minutos**, no cada 5.
   Con la ventana en 15 min, Max estuvo dormido buena parte del día. → Ahora **cada run cubre una
   ventana**: cuando GitHub por fin lo larga, el job se queda **~50 min pingueando cada 4**, con
   `concurrency: cancel-in-progress` para que siempre haya exactamente uno vivo. El atraso del
   cron deja de importar. Además el job reintenta 3 veces por ciclo (un arranque en frío tarda
   ~50s y el primer intento siempre falla) y **falla ruidosamente** si Max no responde en 3
   ciclos seguidos: eso ya no es "dormido", es "caído".

⚠️ **Todo esto es una MULETA del plan free.** Lo definitivo es un hosting que no duerma:
**Render Starter ~US$7/mes** (un botón, mismo servicio y misma URL) o **Railway Hobby ~US$5**.
Mientras siga en Free, Max se va a dormir cada tanto por más parches que le pongamos.
⚠️ GitHub apaga los `schedule` de repos públicos tras **60 días sin commits**. Si Max empieza a
dormirse y hace rato que nadie toca el repo, es eso: se reactiva desde la pestaña Actions.

### 🚀 DEPLOY: ahora lo hace GitHub Actions, no un git hook local

**Por qué se había roto.** El auto-deploy lo disparaba un `curl` al Deploy Hook desde
`.git/hooks/pre-push`. **Los git hooks no viajan con el repo**: en cualquier clon nuevo
desaparecen y los `git push` dejan de deployar **en silencio**. Por eso el fix de las
cabinas JMC quedó en `main` sin llegar a Max.

**Cómo quedó.** `.github/workflows/deploy.yml` (vive EN el repo, no se pierde más):
dispara el Deploy Hook en cada push a `main` —salvo cambios solo de documentación, que no
justifican un arranque en frío— y también a mano desde la pestaña Actions. Después del
deploy espera y verifica que `/api/estado` → `build.commit` sea el commit pusheado.

⚠️ **SETUP, una sola vez:** Settings → Secrets and variables → Actions → New repository
secret, nombre **`RENDER_DEPLOY_HOOK`**, valor = la URL del Deploy Hook de Render (la misma
que estaba en el archivo `.deploy_hook`). **Hasta que ese secret exista el workflow falla a
propósito**, con el mensaje de qué cargar: preferimos una cruz roja visible antes que un
verde que no deployó nada.

⚠️ Claude **no puede** deployar desde su entorno: la política de red rechaza el CONNECT a
`api.render.com` y a `max-tester.onrender.com` (403). Ni siquiera con la URL del hook en la
mano. Los runners de GitHub Actions **sí** llegan: por eso el deploy vive ahí.

## 💸 SESIÓN 14 ago — LAS TRANSFERENCIAS VOLVÍAN A AVISAR (LO MÁS NUEVO)

Dos bugs de la migración a Meta del 22 jul, los dos por lo mismo: **la lógica estaba duplicada
en los dos transportes y se copió incompleta.**

1. **El aviso mudo** (`be4148d`): `whatsapp_meta.js` avisaba derivación, pedido y turno pero
   **no `confirmar_transferencia`**, y no tenía la red de seguridad `dijoQueTransfirio`.
   3 semanas sin avisos, 32 gestiones. Era invisible porque el registro lo hace `cerebro.js`
   y las filas seguían apareciendo en `/admin`.
2. **El comprobante perdido** (`af00e9e`, peor): el tipo de mensaje `document` **no existía**
   en `whatsapp_meta.js` → el PDF del banco se ignoraba en silencio. Max ni contestaba.

**Fixes:** los avisos viven UNA sola vez en `src/avisos_equipo.js`; `TIPOS_QUE_ATIENDE` está
atado al comportamiento (un tipo declarado que llegue al fallback se loguea como bug);
y hay 3 disparadores del aviso, 2 por código: la herramienta, el texto del cliente, y
**que haya llegado un PDF** (`04938b7` — el caso más común es el PDF sin texto).

**Auditoría:** `GET /api/comprobantes-perdidos?desde=&hasta=` (`874f58e`) cruza las
conversaciones contra las transferencias registradas. Si devuelve algo, hay plata sin seguir.
⚠️ Los PDF perdidos **no dejaron rastro**: el endpoint señala DÓNDE mirar en el celular, no
reconstruye lo perdido.

**Aviso de envío** (`0ce5dcc`): al cerrar una venta con envío el CÓDIGO agrega
*"El pedido se despacha dentro de los 2 o 3 días"* (`AVISO_ENVIO` en `config.js`). Es plazo de
**despacho, no de entrega**. Se dispara por el campo `entrega` de `tomar_pedido`, nunca por la
charla. De paso se corrigió un bug viejo: el filtro que saca la paráfrasis del modelo trabajaba
por párrafo y borraba el mensaje ENTERO (afectaba también al aviso de colocación); ahora va por
oración (`_sacarOraciones`).

`npm test` corre los tests (26 verdes).

## 🚫🚫 SESIÓN 31 jul — MAX NO INVENTA

**Pedido de Pablo:** *"Max no puede inventar. Hoy mandó un mensaje diciendo que le podían hacer la
alfombra a medida, y eso no existe. Y en el caso de no poder resolver, que lo derive a un trabajador."*

Se atacó en DOS capas (el prompt solo no alcanza: el modelo generaliza el "a medida" de los
cubreasientos al resto de los productos):

1. **REGLA N°0 del prompt** (`cerebro.js`, arriba de todo, antes que la personalidad): *solo existe
   lo que está escrito en el prompt o lo que devuelven las herramientas*. Prohibido afirmar de
   memoria/por lógica que fabricamos, conseguimos, encargamos, adaptamos o arreglamos algo. Ante la
   mínima duda: decirlo con sinceridad + **`derivar_a_humano`**. Se reforzaron además las secciones
   "SI NO ENCONTRÁS EL PRODUCTO" (nada de "te lo conseguimos"), "REGLAS DE ORO" (alfombras) y
   "Cuándo PASAR A UN HUMANO".
   - Lista editable **`NO_HACEMOS`** en `config.js` (cosas confirmadas que NO hacemos: alfombras a
     medida, cubre volantes a medida, colocación de alfombras/cubre volante/cubreauto/accesorios/eco
     cuero). El prompt la lee sola → **para sumar un caso nuevo, agregá una línea ahí**.
   - ⚠️ El **"a medida" existe SOLO para los CUBREASIENTOS** (las 4 líneas). Alfombras, cubre
     volantes, cubreautos y accesorios: solo lo publicado en el catálogo.
   - ⚠️ **El texto del ANUNCIO no es una promesa:** el aviso de Facebook/Instagram de las alfombras
     dice *"a la medida exacta de tu auto"* / *"calce exacto a tu modelo"* → eso es el MOLDE de cada
     modelo publicado, NO fabricación a pedido. De ahí salió el error. Queda explicado en el prompt.
   - 📸 **Caso real que no se repite** (charla de la MG ZS, quedó escrito en el prompt como ejemplo):
     cliente del anuncio pregunta por alfombras para una MG ZS → Max: *"No tengo publicada todavía la
     MG ZS en el catálogo, pero tranquilo, la hacemos igual a medida"* + le pide el año para cotizar.
     Todo mal: esa alfombra no existe y el cliente esperó una cotización imposible (después escribió
     *"nunca me pasaron costo de bandejas"*). Lo correcto: decir que no hay publicada, consultarlo con
     un asesor y derivar.
2. **FILTRO ANTI-INVENTO por CÓDIGO** (`filtrarInventos()` en `cerebro.js`, mismo criterio que
   `corregirSaludo`): si la respuesta promete fabricar / adaptar / conseguir / colocar algo que NO se
   hace a medida (alfombra, cubre volante, cubreauto), **se le borra esa frase del mensaje**, se le
   dice al cliente la verdad (`FRASE_CONSULTO` de config.js: "Dejame consultarlo con un asesor…") y
   se registra una **derivación automática** → el equipo recibe el aviso "❓ MAX NO PUDO RESOLVER"
   con el detalle de lo que estuvo por prometer, y el chat queda SIN LEER en la bandeja.
   - Detecta por cercanía producto↔promesa y respeta las negaciones: si Max dice la VERDAD ("las
     alfombras no se hacen a medida") no se toca nada.
   - Si la promesa NO nombra el producto (*"la hacemos igual a medida"*, *"igual te la conseguimos"*),
     lo saca del **contexto de la charla** (lo último de lo que se venía hablando) — es exactamente el
     caso MG ZS. Y corta por cláusula: la parte honesta del mensaje ("no la tengo publicada") se
     conserva, se borra solo lo que va después del "pero".
   - **`prometioAsesor()`**: si Max le dice al cliente "lo consulto con un asesor" / "te paso con un
     asesor" / "un asesor se comunicará" pero se olvidó de llamar la herramienta, **la derivación se
     registra igual por código**. Nadie queda esperando una respuesta que el equipo nunca vio.
3. **Tests:** `node src/no_inventar.test.mjs` (15 casos: inventos que se cortan, verdades que no se
   tocan, y qué frases derivan y cuáles no).

## 🟢🟢 SESIÓN 22 jul (tarde) — AVISOS AL EQUIPO + "SIN LEER" EN HANDOFF + LÍNEAS TELA Y CUERO SPORT (LO MÁS NUEVO)

**Contexto: desde el 22 jul Max corre en la Cloud API vía 360dialog Coexistence** (`WA_PROVIDER=meta` + `D360_API_KEY`; Baileys = legado). Esta sesión arregló los avisos al equipo y sumó 2 líneas de producto:

> ✅✅ **CIERRE (22 jul ~15:15): AVISOS RESUELTOS DEFINITIVO.** La plantilla **`aviso_equipo_max`**
> (id 4573476226266094, UTILITY, es) fue creada por la API de 360dialog y **APROBADA**; Pablo cargó
> saldo en 360dialog (auto-recharge €50 al bajar de €10; antes daba 403 "lack of payment") y la
> **prueba real por plantilla LLEGÓ al 096** (sin status failed). El transporte usa la plantilla POR
> DEFECTO (`PLANTILLA_AVISO ?? "aviso_equipo_max"`; "" la desactiva) con caída a texto libre — sin
> tocar Render. Ya NO hace falta el mensaje diario del 096. ⚠️ El nombre `aviso_equipo` quedó quemado
> (primera versión con encoding roto por curl/Windows; crear plantillas siempre con cuerpo ASCII).
> ⚠️ Dos avisos reales de las 15:03–15:05 del 22 jul se perdieron (pre-aprobación): revisar bandeja.

1. **AVISOS AL EQUIPO (096 895 164) — diagnóstico y arreglo.** Los avisos son texto libre y la Cloud API **solo los entrega si el 096 le escribió a Max en las últimas 24 h**; fuera de esa ventana la API "acepta" el envío pero Meta lo descarta en silencio (status `failed` code 131047 al webhook, que se ignoraba). Cambios en `whatsapp_meta.js`:
   - Los `statuses` **fallados ahora se loguean** (evento `envio_fallido` en `/api/diag` + consola) — antes no dejaban rastro.
   - Si el **096 le escribe a Max**, ya no lo trata como cliente: responde confirmando el canal (máx. 1 vez/12 h) y esa escritura ABRE la ventana de 24 h. **Mientras no haya plantilla, el 096 debe mandarle un mensaje por día a Max** (un "ok" alcanza).
   - **Solución definitiva: plantilla UTILITY `aviso_equipo`** (cuerpo `🔔 Aviso de Max: {{1}}`, ver PLANTILLAS_WHATSAPP.md). Cuando Pablo cargue fondos en 360dialog y la plantilla esté aprobada → cargar `PLANTILLA_AVISO=aviso_equipo` en Render y los avisos llegan SIEMPRE (el transporte ya la usa solo).
2. **CHAT SIN LEER cuando Max pide al equipo:** antes Max marcaba TODO como leído (✓✓ + escribiendo) y las conversaciones con aviso (derivación/venta/turno) eran imposibles de encontrar en la bandeja. Ahora el "marcar leído" se hace DESPUÉS de pensar y **se saltea si la respuesta generó `derivar_a_humano`/`tomar_pedido`/`solicitar_turno`** → esos chats quedan resaltados sin leer en la app del 091.
3. **LÍNEA TELA DE TAPICERÍA CAPITONEADA** (8 mm, $9.500–$12.500 según modelo): Max la ofrece como alternativa, manda el **VIDEO real** (`public/capitoneado/tela.mp4`, tool `mostrar_tela`), pide marca/modelo/año y **deriva a asesor** (no cobra él). Frase de cierre pedida por Pablo incluida.
4. **LÍNEA CUERO AUTOMOTRIZ SPORT** (premium, $18.000–$22.000 según modelo): ídem con **2 fotos + video** (`public/sport/`, tool `mostrar_cuero_sport`), deriva a "un asesor de ventas se comunicará…". No cobra Max.
5. **COLORES DEL ECO CUERO (corrección de Pablo):** las 3 fotos de costuras (ocre —NO decir "naranja"—, azul y blanca) eran del **ECO CUERO**, no del capitoneado. El capitoneado volvió a Negro/Rojo; tool nueva `mostrar_ecocuero` (fotos en `public/ecocuero/`) que Max usa SIEMPRE que preguntan colores del eco cuero. Pespuntes en config: Ocre/Azul/Blanco.
   - ⚠️ **CORREGIDO EL 17 AGO 2026 (esto de arriba era falso, commit `ceb8173`):** los 3 archivos de `public/ecocuero/` son **copias byte por byte** de los de `public/capitoneado/` → esas fotos son del **CAPITONEADO**, el eco cuero NO tiene fotos propias. Max le mandaba a una clienta "3) Eco cuero negro - Costura blanca" con precio de eco cuero ($6.500) y le vendía una cosa mostrándole otra. Ahora el pie dice **solo "Capitoneado premium - Costura ocre/azul/gris"** (nunca "eco cuero") y `economico.muestras` apunta directo al archivo del capitoneado (misma URL = no se manda dos veces). La costura clara se llama **GRIS**, no blanca (en la muestra real es gris plata), tanto acá como en los 5 colores del capitoneado. La línea desde la que se mostró la foto viaja aparte, en la nota interna del historial (`(línea: eco cuero y capitoneado premium)`), para que `eleccionAmbigua` siga frenando el cobro de la línea equivocada. Prueba: `node test_captions_capitoneado.mjs`. 👉 **Cuando Pablo pase fotos REALES del eco cuero:** van a `public/ecocuero/` y las 3 URLs de `economico.muestras` vuelven a apuntar ahí, con el pie diciendo "Eco cuero".
- **Videos por WhatsApp:** `enviarVideoMeta` en `meta_api.js` + circuito `videosEnviar` (cerebro → handler → whatsapp_meta / web tester). Anti-repetición con marcador de contexto interno en el historial.
- Prueba local: `node test_lineas_nuevas.mjs` (3 charlas reales contra el cerebro).

**AJUSTES DE LA TARDE (22 jul, todos verificados en prod — commits 7ef4c2c…1da272c):**
6. **Presentación COMPLETA una vez POR MODELO:** al preguntar por cubreasientos para CUALQUIER modelo (aunque no esté en ML — nunca decir "no hay"), Max manda TODO junto: catálogo + costuras eco cuero + 5 colores capitoneado + video tela + fotos/video Sport (~10 fotos + 2 videos), con texto de VENDEDOR HUMANO en 2-3 burbujas (sin listados robóticos). Cada modelo nuevo en el mismo chat la repite ("en caso de duda mostrá todo"). Test: `node test_presentacion_completa.mjs`.
7. **Razonamiento sobre las líneas:** preguntas genéricas sin modelo ("¿qué colores tenés?"/"¿tenés de tela?"/"¿el más top?"/"¿el más barato?") las resuelve razonando qué línea aplica y SIEMPRE con el material visual; el modelo del auto se pide después.
8. **Capitoneado con los 5 COLORES** (Negro, Rojo, Negro con costura ocre/azul/**gris** — era "blanca" hasta el 17 ago 2026): las costuras valen para el capitoneado Y el eco cuero. "OCRE", nunca "naranja"; y a la clara decile **GRIS**, no blanca.
9. **Videos SIN AUDIO** (ffmpeg -an, pedido de Pablo: sin ruido de fondo de la grabación).
10. **DESCRIPCIONES OFICIALES TEXTUALES** (tela / cuero Sport / capitoneado): los textos exactos del dueño (con ✅/💰) viven en `config.js` (`descripcionExacta`) y los agrega EL CÓDIGO vía la tool `descripcion_oficial` (armarRespuesta los apendea byte a byte y deduplica lo que escriba el modelo). Para cambiar un texto: editar `descripcionExacta` en config.js.

## 🔴🔴 ESTADO VIEJO (10-jul tarde): Max EN BAILEYS (se revirtió Meta — LUEGO se volvió a Meta vía 360dialog el 22 jul)

**El canal es BAILEYS de nuevo**, no Meta. El 091 volvió a la app de WhatsApp Business del celular; Baileys corre como dispositivo vinculado. Se revirtió la migración a Meta porque el equipo odiaba el panel `/equipo`. Render: `WA_PROVIDER=baileys` + `WHATSAPP_ON=1`. Modelo Sonnet 5. Verificado: Max cotiza y deriva OK.

Cosas del corte (10-jul):
- Se sacó el 091 de Meta (🗑 en WhatsApp Manager, pide password de Rodrigo — la cuenta Meta es de él, 2FA a su tel …99) y se re-registró en el celular.
- **`/api/wa-reset?clave=<NOTIFY_TOKEN>`** (nuevo): borra la sesión vieja de Baileys en Neon (`wa_auth`) y reinicia → QR nuevo. La sesión vieja impedía el QR.
- **Auto-handoff DESHABILITADO** (`whatsapp.js`): al vincular a un celular en uso, los salientes sincronizados + `@lid` disparaban 586 falsas pausas → Max mudo. **`/api/reset-handoffs?clave=<NOTIFY_TOKEN>`** (nuevo) las limpia. Contra: Max ya no se pausa si un asesor responde a mano.
- `/api/estado` `conectado:false` es **glitch cosmético** — Max está conectado (mirar `/api/diag` o logs).
- **PENDIENTE: mover a Railway** (~US$5/mes) — Render Free se duerme y la conexión parpadea.

QR para revincular: `/qr?clave=<NOTIFY_TOKEN>`. Ver también memoria [[max-migracion-meta]].

---

## (HISTORIAL) SESIÓN 9–10 jul — MIGRACIÓN A META (ya revertida, datos por si se retoma Coexistence)

**Max corre en la API oficial de Meta. Verificado en vivo: responde mensajes reales.**

- **Código:** commit `ff3c373` "Migración a la WhatsApp Cloud API oficial (Meta) — gateada con WA_PROVIDER=meta" (webhook `/webhook` en el server, `whatsapp_meta.js`/`meta_api.js`). Baileys quedó apagado (sin `WHATSAPP_ON`); por eso `/api/estado` muestra `whatsapp.on:false` — es lo esperado, el estado de Meta NO se refleja ahí todavía (pendiente cosmético).
- **Render (env):** `WA_PROVIDER=meta`, `WHATSAPP_TOKEN` (token permanente de System User), `WHATSAPP_PHONE_ID`, `WHATSAPP_VERIFY_TOKEN`, `NUMERO_AVISOS` — todo cargado.
- **Meta:** app **"RePost Cubreasiento"** (ID 2442553329591792, negocio "La Casa Del Cubreasiento", business_id 1568026806653348, developers.facebook.com con la cuenta de Pablo). Caso de uso WhatsApp con los 4 pasos de producción en verde (webhook suscrito, número registrado, pago cargado, número probado). **Verificación del negocio: APROBADA.** La app también tiene el caso de uso de Instagram.
- **App PUBLICADA (10-jul):** estaba "En desarrollo" (los webhooks solo llegaban de números con rol en la app — a Pablo le andaba por ser admin, a clientes reales no les iba a responder). Se completó lo que faltaba para publicar: **política de privacidad** en `https://max-tester.onrender.com/privacidad.html` (archivo `public/privacidad.html`, commit `421e51a`) + **categoría "Compras"** en Configuración básica → botón Publicar → "Tu app se publicó correctamente". Estado: **Publicada**.
- **IA:** **Sonnet 5** (`claude-sonnet-5`) desde el 10-jul (commit `5b00669`, preset claude de `config.js`) — se subió de Haiku 4.5 a pedido de Pablo, ya con la migración a Meta hecha. OJO presupuesto: el límite mensual Anthropic (US$200) es COMPARTIDO con Sofi/Juli y Sonnet gasta ~2-3x Haiku; si se toca el tope, subir el límite en la Consola o revertir a `claude-haiku-4-5-20251001`.
- **Pendientes menores:** (1) `/api/estado` no reporta el estado del canal Meta; (2) probar un lead real de ANUNCIO (fb/ig) — la razón de fondo de la migración era responder el 100% de los anuncios; (3) el campo "URL de Condiciones del servicio" y "Eliminación de datos" en Meta quedaron con placeholder facebook.com de la sesión anterior — se puede apuntar a páginas propias si Meta lo exige algún día.

## 🔵🔵 SESIÓN 25–27 jun — FIXES + PLAN MIGRACIÓN A API OFICIAL + HOSTING (LO MÁS NUEVO, RETOMAR ACÁ)

### Fixes hechos esta sesión (en `main`, rama `claude/max-message-response-21nigk`)
- **Saludo por código (mañana/tarde):** el modelo (Haiku) decía "buenas tardes" de mañana aunque el prompt le indicaba la hora. Se reforzó el prompt Y, sobre todo, se agregó `corregirSaludo()` en `cerebro.js` (`armarRespuesta`): reescribe de forma **determinística** el saludo del INICIO del mensaje según la hora real de Uruguay. No toca despedidas ni mensajes sin saludo.
- **Material del cubreasiento:** regla nueva en el prompt → en TODOS los cubreasientos a medida, el FRENTE es cuero ecológico y la parte de ATRÁS es **licra** (no cuero). Aplica a eco cuero y capitoneado.
- **Resiliencia IA:** `maxRetries` de 1 → 3 en los clientes OpenAI/Anthropic (`cerebro.js`) para que baches transitorios (429/529/5xx/timeout) se recuperen solos.
- **Mensaje de error más cálido:** se reemplazó "Disculpá, tuve un problemita técnico..." por "¡Perdón! Se me cruzó un cable 😅 ¿Me lo repetís?" (whatsapp.js + web.js).
- **Conexión de WhatsApp robustecida (config portada de Sofi/Buda):** `whatsapp.js` ahora (1) pide SIEMPRE la última versión del protocolo con `fetchLatestBaileysVersion` (antes usaba la default vieja → causaba caídas 440/515 y mensajes no descifrables/"vacíos"), (2) setea `browser: ["Max - La Casa del Cubreasiento","Chrome","1.0.0"]`, y (3) reconecta con BACKOFF (3s normal, 10s si code 440/515/503) con bandera `reconectando` anti-loop. Diagnóstico Max vs Sofi: misma librería (Baileys 7.0.0-rc13), pero Sofi estaba mejor configurada (última versión + browser + backoff) y mejor hospedada (Railway always-on, confirmado en su código) vs Max en Render free (se duerme). Estos cambios cierran casi toda la brecha sin migrar; el 100% de anuncios sigue siendo la API oficial.
- **Contexto del anuncio en la respuesta:** cuando un lead llega desde un anuncio, Max ahora lee el TÍTULO/CUERPO del aviso (del `externalAdReply`) y lo prefija como contexto al texto que lee el cerebro, para orientar la respuesta a ese producto (antes solo detectaba el anuncio pero no usaba el dato). Ojo: el video/reel NO viaja en el mensaje (solo título, cuerpo, miniatura y un link redirect) → no se puede "ver" el reel; sí se usa el texto del anuncio.
- **Mensajes "vacíos"/no legibles ya no se pierden:** cuando entra un mensaje sin contenido legible (`formato=vacío`, típico de un 1er mensaje de contacto nuevo/anuncio que WhatsApp no descifró), en vez de ignorarlo en silencio, Max manda UN saludo para reenganchar ("¡Hola! No me llegó bien tu mensaje, ¿me lo reenviás?"), con anti-spam de 1 vez cada 10 min por chat (Map `vaciosAvisados` en whatsapp.js). Antes esos leads se perdían (evento `ignorado_sin_texto`).
- **Lectura de más formatos de mensaje (portado de Sofi):** `textoDelMensaje` (ws_mensaje.js) ahora lee botones (`buttonsResponseMessage`), listas (`listResponseMessage`), plantillas (`templateMessage` hidratadas) y respuestas interactivas (`interactiveResponseMessage`) — formatos que antes Max ignoraba y Sofi sí leía. +4 tests en ws_mensaje.test.mjs (12 OK). NO arregla el #1723 de anuncios, pero tapa otros agujeros para "contestar todo".
- **Aclaración del cliente (25 jun):** el número de Max es TAN o MÁS antiguo que el de Buda/Sofi → se DESCARTA la antigüedad del número como causa de "FB sí, IG no". Comparado el código de Sofi (Buda-Agente, server.js, mismo Baileys 7.0.0-rc13): Sofi NO tiene ningún workaround de #1723 ni detección de anuncios; responde al jid original igual que Max. Conclusión: el problema de anuncios NO es por Render ni por el número; es la limitación intermitente #1723. Railway daría hosting always-on (~US$ 5/mes Hobby) = más estable, pero NO garantiza los anuncios. El 100% solo lo da la API oficial.
- Causa raíz original del día: la API key de Anthropic se había quedado **sin crédito** → el usuario la recargó y Max volvió a responder.

### DECISIÓN DEL CLIENTE (25 jun): preparar migración a la API OFICIAL, pero NO hacerla todavía
- **Por ahora seguimos con Baileys** y respondiendo los leads de anuncios **A MANO**. Dejar todo "medio preparado" para hacer la migración más adelante.
- **Número:** se migrará el **CHIP que ya usa el bot** (NO el 091 629 784 principal). Los anuncios ya apuntan a ese número → no hay que tocar los anuncios. Ese número, al pasar a la Cloud API, deja de funcionar en la app del celular (queda solo para el bot).
- **Técnico:** el cerebro (`handler.js` + `cerebro.js`, catálogo, precios, fotos, derivación) **se reutiliza tal cual**; se reemplaza `whatsapp.js` (Baileys) por un **webhook de la Cloud API** (recibir + enviar). Hace falta: verificación de Meta Business (1–3 días), app en developers.facebook.com (producto WhatsApp), y luego **Phone Number ID + WhatsApp Business Account ID + token permanente** (van en Render → Environment, NO al código). La memoria de conversaciones está en Neon → se conserva tras migrar.
- **Control del equipo (2 opciones, ya documentadas en el PDF):**
  - **Opción 1 (recomendada): panel web propio** — gratis, a medida. La BASE YA EXISTE: `web.js` tiene `/conversaciones` (ver charlas). Falta completarlo para **responder/tomar el control** desde ahí (con la misma lógica de handoff de `previas.js`: cuando un humano escribe, Max se pausa).
  - **Opción 2: bandeja externa tipo app** (Wati ~US$ 49/mes, Respond.io ~US$ 79/mes; varias suman ~20% de recargo por mensaje). App tipo WhatsApp para los asesores; hay que integrar Max.
- **Costos (Uruguay/Resto LatAm, 2026):** responder anuncios = GRATIS (ventana 72 h del Click-to-WhatsApp) y responder clientes = GRATIS (ventana 24 h). Solo se paga lo que el negocio INICIA: marketing template **US$ 0,0777** c/u, utility **US$ 0,0119** c/u. La IA Claude cuesta **~US$ 50/mes** (consumo real informado por el cliente) y es **independiente del canal** (igual con Baileys o con la API oficial); subiría algo al atender más leads.
- **PDF entregado al cliente (para presentarle a Rodrigo Delfino):** `Max_WhatsApp_API_Oficial_vs_Actual.pdf` (cómo funciona, control del equipo con las 2 opciones, costos con escenarios, plan de 5 pasos). Generado con reportlab; el script quedó en el scratchpad (efímero) — si hay que regenerarlo, rehacer con reportlab.

### 🔎 INVESTIGACIÓN (25 jun): "Facebook sí contesta, Instagram no"
- Observación del cliente: un lead que vino de un anuncio de **Facebook** se respondió, pero los de **Instagram** no.
- **Conclusión:** es la MISMA limitación **#1723** de WhatsApp (retiene el PRIMER mensaje de anuncios hasta una respuesta MANUAL desde el teléfono / hasta guardar el contacto). La issue oficial de Baileys trata FB e IG **juntos, sin diferencia y SIN workaround** (issue abierta). Es **intermitente**: por eso uno pasa y otro no — NO es una regla "FB sí / IG no". **No hay fix de código confiable** del lado de Baileys.
- **Mitigaciones mientras seguimos con Baileys:** (1) responder a mano la 1ra vez (lo que ya hacen) → destraba y Max sigue; (2) activar **"Mensaje de bienvenida"** de WhatsApp Business en el teléfono del bot (puede destrabar la entrega); (3) verificar en **`/api/diag?clave=NOTIFY_TOKEN`** qué llega realmente (evento "recibido" con `anuncio` fuente fb/ig, `esLid`, `tel`) para confirmar si los de IG ni siquiera llegan.
- **La única solución de fondo para el 100% de los anuncios (FB e IG) es la API oficial** → refuerza la decisión de migrar.

### 🚉 DECISIÓN DE HOSTING (25 jun): mover Max a Railway (recomendado), NO mover Sofi a Render
- **Max → Railway = lo mejor.** Railway es always-on (no se duerme como Render free). Con la config nueva (última versión + backoff) Max quedaría a la par de Sofi. Ventajas: conexión 24/7 estable, menos mensajes perdidos, **auto-deploy con cada `git push`** (en Render no andaba el webhook → había que "Deploy latest commit" a mano), el número es el mismo, y como la sesión de Max vive en Neon (`DATABASE_URL` → `useDBAuthState`) **probablemente NO haga falta reescanear el QR**. Costo ~US$ 5/mes (Hobby). Variables a cargar en Railway: ANTHROPIC_API_KEY, DATABASE_URL, NOTIFY_TOKEN, ML_CLIENT_ID/SECRET, MP_ACCESS_TOKEN, APP_URL, WHATSAPP_ON=1, IA_PROVIDER=claude, IA_MODEL.
- **Sofi → Render = NO.** Render free se duerme → Sofi empezaría a tener los problemas de Max. No mover lo que funciona. Sofi confirmado en Railway (su server.js maneja el apagado de Railway).
- **Hosting (Railway) y API oficial son cosas distintas:** Railway = estabilidad (ya, ~US$5/mes); API oficial = recibir el 100% sin baneo (más adelante). No se pisan.

### 🆕 DELIVERABLES Y CÓMO PROBAR (25 jun)
- **PDF actualizado** `Max_WhatsApp_API_Oficial_vs_Actual.pdf` (entregado al cliente, para Rodrigo): suma la **maqueta del Panel del Equipo** (imagen incrustada), una sección de **Beneficios de pasar de Baileys a Meta** (encabezada por "responde el 100% de los mensajes, no solo anuncios"), y **costos un poco inflados** a pedido del cliente (IA ~US$70/mes, total ~US$75–90, escenarios 75-90 / 110-130 / 150-180, bandeja externa US$60–140+). Generado con reportlab (scripts en scratchpad EFÍMERO: `gen_pdf_whatsapp.py` + maqueta `panel_equipo.html`→`panel_equipo.png` con chromium headless). ⚠️ Al regenerar, mantener estos números/estructura.
- **Maqueta del panel** (`panel_equipo.png`): lista de conversaciones con etiquetas (🤖 Max atendiendo / 🧑 Atiende: <nombre> / 📣 vino de anuncio) + chat abierto + botón "Tomar la conversación" (Max se pausa solo). Es el ejemplo visual de la Opción 1.
- **Cómo ver/probar a Max:** (1) **Chat de prueba web:** https://max-tester.onrender.com (raíz, `chat.html`) — prueba el CEREBRO, no la conexión WA. (2) **WhatsApp real:** escribir al chip desde otro teléfono. (3) **Diagnóstico:** `/api/diag?clave=NOTIFY_TOKEN` (recibido→respondido por mensaje), `/api/estado` (whatsapp.conectado/hayQr/keepAlive, catálogo, IA). NOTIFY_TOKEN está en Render → Environment.

### 🔧 ESTADO AL CIERRE (27 jun) — RETOMAR ACÁ
- Todos los cambios de esta sesión están en `main` (último commit `572982b` "Conexión WhatsApp robustecida…") y en la rama `claude/max-message-response-21nigk`. **PENDIENTE: redeployar en Render** para que tomen efecto (Render no auto-deploya; "Manual Deploy → Deploy latest commit"). Hubo una desconexión de WhatsApp (conectado:false, hayQr:false) — la config nueva (última versión del protocolo) debería ayudar a reconectar estable.
- ⚠️ NO puedo deployar yo: el panel de Render necesita login del usuario, el Deploy Hook está en la PC del usuario (gitignored), y el entorno de Claude tiene bloqueado api.render.com/onrender.com (403). El deploy lo hace el usuario.
- **PRÓXIMOS PASOS sugeridos (en orden):** (1) redeploy en Render y probar con un lead real de anuncio + chat de prueba; (2) si querés estabilidad total, mover Max a Railway (~US$5/mes); (3) más adelante, API oficial de Meta (todo ya documentado en el PDF y arriba).

## 🟢🟢 SESIÓN 12 jun — SYNC ML EN VIVO RESUELTO
- **✅ CREDENCIALES ML CARGADAS:** se creó la app **"Max Cubreasiento Sync"** en developers.mercadolibre.com.uy con la cuenta **EVERBOX S.A.** (App ID `4018742690592031`). `ML_CLIENT_ID` + `ML_CLIENT_SECRET` cargadas en Render → Environment. `/api/estado` muestra `syncML:true` y `mercadoPago:true` (el `MP_ACCESS_TOKEN` ya estaba cargado, empieza con `APP_USR-`).
- **✅ FIX DEL ENDPOINT DE SYNC:** el viejo `/sites/MLU/search?seller_id=` ahora da **403** (ML restringió la búsqueda pública). Se reescribió `src/sync_ml.js` para usar el método soportado: **`/users/{seller}/items/search?status=active`** (IDs) + **multiget `/items?ids=...`** (detalles). El `/sites/search` quedó como respaldo. Verificado en vivo vía `/api/sync-ahora`: `ok:true`, `motivo:"ok (users/items)"`, **270 publicaciones**, `fuente:"api-ml"`. Se actualiza solo cada 6 h.
- **Diagnóstico nuevo:** `/api/estado` ahora incluye `ultimaSync` (ok/motivo/cuándo/cantidad) y se agregó **`/api/sync-ahora`** (fuerza la sync y devuelve el resultado) para verificar sin revisar logs.
- **`.env.example` documentado** con `MP_ACCESS_TOKEN`, `ML_CLIENT_ID`, `ML_CLIENT_SECRET`, `APP_URL`, `IA_MODEL`.
- Commit: 865eb53 (en `main`, desplegado en Render). **Pendiente que sigue:** Instagram oficial (API de Meta) — decisión del cliente: ¿vende completo en IG o deriva a WhatsApp?

## 🟣🟣 SESIÓN 9 jun (anterior)
- **Link en vivo:** https://max-tester.onrender.com · Estado de config en vivo: **/api/estado** (muestra catálogo, syncML, mercadoPago).
- **REGLAS DE NEGOCIO NUEVAS (pedido del cliente, implementadas y en vivo):**
  1. **ENVÍOS SOLO POR DAC** (agencia): al elegir envío, Max pide NOMBRE + TELÉFONO + DIRECCIÓN. Config en `config.js` → `ENVIOS`.
  2. **Cubreasientos, DOS LÍNEAS** (`config.js` → `CUBREASIENTOS`): **eco cuero** $6500–6800 SOLO VENTA (no se coloca, sin descripción extra) vs **capitoneado premium** (SÍ se coloca; costo de colocación lo cotiza un VENDEDOR → derivar).
  3. **Colores capitoneado: NEGRO o ROJO** con FOTOS REALES del material en `public/capitoneado/` (negro.jpg, rojo.jpg, detalle.jpg, espuma.jpg) — tool **`mostrar_capitoneado`** las manda (también con que:"espuma" para el detalle de espuma 8mm). Fuente de las fotos: Desktop\publicidad...\CUBREASIENTOS_HILUX\WhatsApp Image 2026-06-09*.
  4. **LOGO bordado opcional**: colores ROJO/NEGRO/GRIS/AZUL.
  5. **CIERRE de compra capitoneado**: confirmar AÑO del auto + COLOR capitoneado + LOGO sí/no y color → pago.
  6. **DESCRIPCIÓN del material** (espuma 8mm, impermeable, garantía 1 año, importado): SOLO capitoneado y DESPUÉS de que lo elige. El económico no lleva.
  7. **Al confirmar compra**: ofrecer el resto de artículos del modelo con link a la tienda ML filtrada: `https://listado.mercadolibre.com.uy/<Modelo>_CustId_164590340` (helper `tiendaMLPorModelo()`). Verificado: da 200.
  8. **Cabina simple/doble NO bloqueante** y solo para ALFOMBRAS de camioneta; cubreasientos piden AÑO (no cabina).
- **🔗 LINK DE PAGO MERCADO PAGO GENERADO POR MAX:** tool **`crear_link_pago`** (`src/pagos.js`, Checkout Pro /checkout/preferences) crea un link por el MONTO EXACTO con título producto+modelo+año. ⏳ **Falta `MP_ACCESS_TOKEN`** (token de producción de la cuenta MP del negocio) → hasta entonces Max deriva con elegancia. El token lo pega EL USUARIO (en Render → Environment y en .env local); Claude no maneja credenciales.
- **🔄 SYNC AUTOMÁTICO CON API OFICIAL ML:** `src/sync_ml.js` (grant client_credentials, sin OAuth de usuario) + `src/catalogo_vivo.js` (catálogo en memoria, reemplaza al import estático en cerebro.js). `web.js` corre `programarSync(6)` al arrancar: sincroniza al boot y cada 6 h; guard anti-pisada (si la API devuelve <30 items no reemplaza). ⏳ **Faltan `ML_CLIENT_ID` + `ML_CLIENT_SECRET`**: crear app en developers.mercadolibre.com.uy (Mis aplicaciones → Crear aplicación, redirect https://max-tester.onrender.com) con la cuenta Everbox y pegar credenciales en Render Environment + .env. Mientras tanto usa el snapshot (270 productos, 7 jun).
- **ejecutarHerramienta ahora es ASYNC** (await en el loop de responder) por crear_link_pago.
- **PLAN MAÑANA (en orden):** (1) crear app ML → pegar credenciales → verificar /api/estado syncML:true y que el catálogo se refresque; (2) token MP → mercadoPago:true → probar un link de pago real (monto chico); (3) DESPUÉS: Instagram oficial (API de Meta) — decisión pendiente del cliente: ¿vende completo en IG o atiende y deriva a WhatsApp? Plan: app en developers.facebook.com + webhook en el server + revisión de Meta. NO usar librería no oficial con el IG principal (riesgo de baneo).
- Commits clave: bc25098 (capitoneado+MP+syncML), dd53bbf (reglas DAC/dos líneas/cierre). 

## 🟢🟢 SESIÓN 7 jun (tarde/noche) — (anterior)
- **Link en vivo:** https://max-tester.onrender.com
- **AUTO-DEPLOY RESUELTO con DEPLOY HOOK:** el auto-deploy nativo de Render por webhook de GitHub NO dispara (el repo no tiene el webhook; arreglarlo requiere reconectar GitHub con OAuth del usuario). Solución: se usa el **Deploy Hook** de Render (URL privada guardada en `agente_ia/.deploy_hook`, gitignored). Hay un git hook **`.git/hooks/pre-push`** que tras cada `git push` dispara el Deploy Hook (curl con 6s de delay). ⇒ **Ahora alcanza con `git push` y se redespliega solo.** (Si el hook se pierde, recrearlo; o disparar manual: `curl -s "$(cat agente_ia/.deploy_hook)"`). El Auto-Deploy del panel quedó en "On Commit".
- **CATÁLOGO ACTUALIZADO: 270 productos** (antes 232) en `src/productos_ml.json`. Re-scrapeado de ML (cuenta Everbox, seller_id 164590340) leyendo `window._n.ctx.r.appProps.pageProps.viewData.rows` de cada página de `/publicaciones?page=N` (22 páginas, 657 crudas → 270 activas con stock). Método de extracción out-of-browser: **descarga Blob** (botón inyectado + click real de la extensión = gesto de usuario; el `.crdownload` ya trae el JSON completo) → se mueve con PowerShell. (La API pública de ML da 403; clipboard API cuelga vía CDP; el output del tool trunca >~20KB.)
  - Formato item: `{n,p,l,img,usd?}`. `p`=precio venta (con promo si hay), `l`=precio lista/tachado, `usd:1`=precio en DÓLARES (11 productos). En `price.lines`: la línea `highlight:true` es el precio de LISTA; `"en promoción a $X"` es el precio de VENTA. Puntos=miles, coma=decimal.
- **Mejoras de atención (todas en vivo):**
  1. **Pago:** Max pregunta PRIMERO cómo quiere abonar y da solo los datos de ESE medio; si preguntan "¿qué medios tienen?" enumera todos (`datosPagoTexto()` reescrito).
  2. **Entrega:** tras el pago pregunta envío / retiro / colocación.
  3. **Colocación:** explica seña 50% (transferencia o MP), dura ~1h30, y pregunta "¿Desea agendar? Lo contactamos a la brevedad" → deriva a humano.
  4. **Cabina simple/doble** SOLO en camionetas (no autos). Filtro suave `cabinaDe()` + STOP_BUSQUEDA ampliado.
  5. **Opciones NUMERADAS** (1,2,3…) y pregunta qué número.
  6. **Específico por TIPO** de producto (`categoriaDe()`: alfombra/cubreasiento/cubrevolante/cubreauto) — no mezcla categorías.
  7. **Modelos cortos** (q5/x3/a3) tratados como término obligatorio (`esModeloCorto`).
  8. **Moneda USD:** `_fmtPrecio()` muestra "US$ X" para usd:1; el resto "$ X" (formato es-UY). Prompt avisa al LLM.
  9. **Fotos reforzadas:** ofrecer opciones de un modelo SIEMPRE con `enviar_foto` (no solo texto). Verificado: Audi Q5 manda 2 fotos numeradas con US$.
- **AJUSTES POSTERIORES (7 jun, noche — todos en vivo):**
  10. **SOLO lo que el cliente pide:** se quitó la regla que sumaba el cubre volante "de yapa". Si piden cubreasientos → solo cubreasientos, alfombras → solo alfombras, etc. Venta adicional únicamente si el cliente pregunta "¿qué más tienen?". (REGLA DE ORO en el prompt.)
  11. **Filtro suave sedán/hatch** (`carroceriaDe()`) + agregadas sedan/hatch/hatchback/cross a STOP_BUSQUEDA, para no quedar vacío.
  12. **Productos de a UNO con su foto:** la numeración (1,2,3) va en el PIE de cada foto (la arma el código en `responder()`, dedup por url). El texto NO repite la lista (intro breve + pregunta el número). Ver reglas en MANDAR FOTOS.
  13. **FIX selección "quiero la 1":** las opciones mostradas se guardan como CONTEXTO INTERNO en el historial (en `handler.js`, tras separador invisible `⁣`) para que el LLM sepa qué es "la 1" y AVANCE (no repita). `web.js /api/history` recorta ese contexto (el cliente no lo ve).
  14. **NO reenviar fotos / no preguntar variante después de mostrar:** si necesita una variante (sedán/hatch, cabina) la pregunta ANTES de mostrar; nunca muestra todo y después pregunta (eso causaba re-envío). Para ALFOMBRAS de auto muestra todas las opciones de una y el cliente elige por número.
  15. **Fotos de a una con ESPERA humana:** `chat.html` (tester) muestra cada foto con "escribiendo…" + 1-2s entre cada una; `whatsapp.js` hace lo mismo con presencia "composing".
  16. **Colocación SOLO en CUBREASIENTOS:** cubre volante, alfombras y demás accesorios NO se colocan (solo envío o retiro). Cubreasientos sí (seña 50%, agenda, ~1h30).
  17. **Cubre volante por MARCA sin pedir modelo exacto:** con la marca alcanza; muestra directo.
- **Backup catálogo viejo (232):** está en git history.
- Commits clave: adfb75a (catálogo 270 + USD), a11170a (refuerzo fotos), 0c9f7af (no reenviar fotos), ee375e5 (fix "la 1"), 9586046 (colocación solo cubreasientos). HEAD ~0c9f7af.
- **PENDIENTE opcional:** (1) que para CUBREASIENTOS no pregunte sedán/hatch (va directo); (2) alias/link de Mercado Pago para tarjetas (sigue sin cargar); (3) conectar WhatsApp real con chip dedicado; (4) API oficial ML para sync precios/stock automático.

## 🟢 ÚLTIMA SESIÓN (5 jun, noche) — RETOMAR ACÁ
- **Link permanente EN VIVO:** https://max-tester.onrender.com (Render, gratis, anda con la PC apagada). Para actualizarlo: `git push` + Render → "Manual Deploy → Deploy latest commit".
- **Mejoras de comunicación hechas y PUSHEADAS a GitHub (commit ed16438) pero FALTA REDESPLEGAR en Render** (el link en vivo todavía muestra la versión anterior; hay que hacer "Manual Deploy → Deploy latest commit"):
  - SIN emojis/emoticones (obligatorio en el prompt).
  - NO repreguntar lo ya respondido / no insistir; si el cliente confirma ("ese está bien"), seguir su ritmo.
  - Rioplatense en TODA la charla (no solo el saludo): "dale, bárbaro, joya, ta, mirá", voseo.
  - Saludo según hora de Uruguay (UTC-3): buenos días / buenas tardes / buenas noches (`momentoUruguay()` en cerebro.js).
  - Recomienda y OPINA ("quedan divinos", "te queda re lindo puesto"), con humor agradable, genera vínculo sutil.
  - Llama al cliente por su NOMBRE si se presenta o tras preguntar "¿con quién tengo el gusto?".
  - **Transferencia = 10% de descuento** (`NEGOCIO.descuentoTransferencia=10`). Probado: Max lo dice bien.
  - **FIX saludo (5 jun, deployado):** se presentaba 2 veces en el tester web (burbuja fija + LLM). Ahora el saludo lo genera el SERVIDOR una sola vez (`saludoInicial()` en cerebro.js, endpoint `/api/greeting` en web.js, se guarda en memoria), con "¿cómo estás?", variado y según la hora UY. El LLM no se re-presenta (lo ve en el historial). `chat.html`: sacada la burbuja fija; al abrir pide `/api/history` y si vacío `/api/greeting`. Probado en vivo OK. (commit 8f662df, ya desplegado en Render).
  - ⚠️ **Para actualizar Render**: el panel se cuelga seguido; el truco que funciona = abrir **pestaña NUEVA** en `.../deploys` y ejecutar JS que clickea "Manual Deploy" → "Deploy latest commit".
- **⏳ PENDIENTE MAÑANA — DATOS DE COBRO:** estructura lista en `config.js` → `NEGOCIO.datosCobro` (campos vacíos: `transferencia`, `mercadoPagoAlias`, `mercadoPagoLink`). El usuario los pasa mañana (no los tenía ahora). Max ya sabe usarlos: si están cargados los comparte cuando el cliente quiere pagar; si están vacíos, coordina con un humano sin inventar (lógica `datosPagoTexto()` en cerebro.js). Puede usar la MISMA cuenta de Mercado Pago de la tienda ML (solo falta el alias o el link de pago). Claude NO escribe datos financieros ni accede a la config de pagos: los pega/da el usuario.
- **Después de cargar el cobro → redesplegar en Render** (un solo deploy con todo).

## 🟢 SESIÓN 7 jun — RETOMAR ACÁ
- **Link permanente en vivo:** https://max-tester.onrender.com (Render free). Actualizar = `git push` + Render "Manual Deploy → Deploy latest commit" (truco: pestaña NUEVA en .../deploys + JS que clickea los botones; el panel se cuelga si no).
- **13 de 14 pedidos del cliente HECHOS y deployados:**
  1 dirección + ubicación Google (`NEGOCIO.ubicacionGoogle`, Max la envía) · 2 horarios L-V 9-18 · 3 ✅ **catálogo SOLO activas con stock (232 productos)** — re-scrapeado filtrando estado (Pausada/Inactiva) y stock>0 · 5 cada opción con su foto+precio (enviar_foto hasta 4, captions) · 6 medios de pago Visa/OCA/Master 6 pagos + MP + transferencia 10% · 7 cuenta Itaú Nº 5022900 a nombre de Everbox SA (`datosCobro.transferencia`) · 8 envíos a todo el país · 9 ofrece TODAS las opciones del modelo con fotos · 10 **TONO FORMAL (usted, sin jerga ni humor, sin emojis)** · 11 si no encuentra → consulta a un vendedor (derivar) · 12 pregunta instalado o envío · 13 costo de colocación no especificado → cotiza con vendedor · 14 agenda de colocación → coordina con vendedor.
- **#4 (descripciones completas de ML): RESUELTO — el cliente eligió (a)**: usar el TÍTULO completo de cada publicación (que ya es descriptivo). No requiere cambios. NOTA: la opción (b) on-demand NO es viable (ML devuelve 403 al leer item/description sin credencial de API desde el server). Si algún día quieren descripciones completas reales + sync de precios/stock, hay que conectar la API oficial de ML (crear app en developers.mercadolibre.com + OAuth) — pendiente opcional.
- **Datos de cobro:** transferencia cargada (Itaú/Everbox). Falta (opcional) alias o link de pago de Mercado Pago para tarjetas.
- **Método transferir datos scrapeados al server:** endpoint TEMPORAL `/api/_ingest` en web.js + POST desde la página de ML al túnel HTTPS lhr.life. Se AGREGA para cargar y se QUITA después (seguridad). Hoy NO está en el código.

## 🔧 FIX búsqueda (7 jun, deployado)
- Problema: Max mandaba fotos de cubreasientos de OTRO modelo (ej: para "HB20" mandaba Fiat Strada y universal). Causa: `buscarPrecio` matcheaba por palabras genéricas (cubreasiento/cuero/negro).
- Solución: `buscarPrecio` ahora ignora una lista de palabras genéricas (`STOP_BUSQUEDA`) y exige que el producto contenga las palabras DISTINTIVAS (modelo/marca, ej: "hb20", "toyota"+"hilux"). Probado en vivo: "HB20" → solo HB20 (cubreasiento + alfombras HB20). commit 9c163ef, desplegado.

## ✅ Lo que YA funciona (probado)
- **Cerebro: Claude** (`IA_PROVIDER=claude`, modelo `claude-sonnet-4-6`) vía endpoint OpenAI-compatible de Anthropic (`https://api.anthropic.com/v1/`).
  - API key **"Vale - Casa Cubreasiento"** creada en la cuenta Anthropic de **Pablo Scarlatto** (scarlattopablo@gmail.com), ~USD 15 de crédito. Está en `.env` (gitignored), **separada** de las otras keys de esa cuenta (`Buda`, `buda bot`, `bot`, `pablo`).
  - ⚠️ NO reusar la key `Buda`: esa corre el bot "Sofi" de Buda Accesorios. Cada bot, su key (control de gasto por separado).
  - Respaldo: **Groq** gratis (`GROQ_API_KEY` en `.env`, poner `IA_PROVIDER=groq`). PERO el tier gratis de Groq (100k tokens/día) es chico y lo comparte con otro bot ("Secretaria Virtual") de la misma cuenta → se agota. Por eso se eligió Claude.
- **Personalidad humana**: se presenta como Vale, pregunta primero en qué ayudar, mensajes cortos (1-2 frases), no abruma, no inventa.
- **Pausa humana**: muestra "escribiendo…" y espera antes de responder (`src/humano.js`).
- **Buffer + cola de mensajes** (`src/whatsapp.js`): si el cliente manda varios mensajes seguidos o "corta" mientras Vale escribe, junta todo (ventana 3.5s) y responde una vez considerando el último mensaje. Si llega algo nuevo mientras genera, rehace la respuesta.
- **Herramientas**: `consultar_precio` (cubreasientos desde ML), `consultar_disponibilidad`, `agendar_turno`, `tomar_pedido`, `derivar_a_humano`.
- **Precios reales de TODO el catálogo**: `src/productos_ml.json` (**611 productos**, snapshot 2026-06-04) sacados de "Mis publicaciones" de la cuenta ML del negocio (seller_id 164590340). Incluye cubreasientos, alfombras, **cubre volantes**, **cubreautos antigranizo**, llaveros, etc. Max los dice con la herramienta `consultar_precio` (busca por nombre/modelo). Cada item: `{n:nombre, p:precio venta/oferta, l:precio lista}`. (El viejo `precios_ml.json` de solo cubreasientos fue reemplazado por este.)
- **Instagram**: textos de derivación listos para pegar en la Respuesta Instantánea de IG → `INSTAGRAM_RESPUESTAS.md`.
- **Catálogo** (`src/catalogo.json`): incluye TODOS los tipos (cubreasientos a medida, GR, **cubre volantes de cuero**, **cubreautos antigranizo neopreno 6mm**, **alfombras** bandeja 3D / con logo / de baúl). Vale ya los ofrece. Solo les faltan PRECIOS (ver pendientes).
- **Cómo correr**: doble clic en `Desktop\Hablar con Vale.bat` (o `npm run sim`). WhatsApp real: `npm run whatsapp` (QR).
- **fix técnico**: `src/env.js` carga el `.env` con `override:true` (porque el entorno ya tenía una ANTHROPIC_API_KEY que tapaba la del archivo).

## ✅ RESUELTO (4 jun): precios de todos los productos
- Se entró a "Mis publicaciones" de la **cuenta ML correcta del negocio** (seller_id 164590340, distinta de la cuenta personal con 2 publicaciones de cachorros). Tenía **651 publicaciones**.
- Se bajaron las 22 páginas con `fetch` interno + parser por `#id` (el API público de ML pide auth; el HTML SSR sí trae título+precio). Resultado: **611 productos únicos** → `src/productos_ml.json`. Incluye los cubre volantes y alfombras que "faltaban".
- **Para refrescar precios a futuro:** repetir el scrape de `https://www.mercadolibre.com.uy/publicaciones?page=N&sort=DEFAULT` (logueado), parser por `#id`, regenerar `productos_ml.json`. (O automatizarlo.)

## ✅ RESUELTO (4 jun): horarios y personalidad
- **Horarios** (sacados de Google Maps): Lunes a viernes 9:00–18:00 corrido, sábado y domingo cerrado. Cargados en `NEGOCIO.horario` + `FRANJAS_TURNO` (09 a 17) en `config.js`.
- **Personalidad de Max** afinada: simpático/agradable, paciente, NO presiona para vender ni cobrar, da espacio (no insiste si el cliente no contesta). Ritmo: "piensa" y escribe con pausa variable (`humano.js`).

## ✅ RESUELTO (4 jun, parte 2): tester web + saludo variado
- **Tester web** (`npm run web` → `src/web.js` + `public/chat.html`): pantalla de chat tipo WhatsApp, mobile-friendly, mismo cerebro (canal "web"). Para compartir por LINK: túnel con `ssh -R 80:localhost:3000 nokey@localhost.run` (da `https://xxx.lhr.life`, limpio, sin interstitial). Acceso directo: `Desktop\Tester web de Max.bat` (abre server + túnel; la URL cambia cada vez salvo crear cuenta en localhost.run). ❌ localtunnel descartado (pantalla fea que pide IP). Para link FIJO/permanente: deploy a Render/Railway (pendiente, mejor para celular sin PC prendida).
- **Saludo**: ahora incluye el negocio y VARÍA cada vez (rioplatense). Truco: `OPENERS` random en `cerebro.js`.

## ✅ RESUELTO (4 jun, parte 3): Max VE fotos (visión) + fallback "lo consulto"
- **Visión (input):** el cliente manda una foto y Max la VE y la asocia con el producto/modelo. Probado: reconoció Toyota Hilux y VW Polo con sus alfombras. Implementado en `cerebro.js` (`responder(texto, prev, imagenes)` con bloques `image_url`), `handler.js` (param `imagenes`), tester web (botón 📎 en `chat.html` + `web.js` acepta `imagen` base64, json limit 15mb), y WhatsApp (`whatsapp.js` descarga la foto con `downloadMediaMessage` → data-URI; buffer ahora lleva `{textos, imagenes}`). Modelo `claude-sonnet-4-6` tiene visión.
- **Fallback:** si Max no sabe o no puede resolver algo, dice natural "lo consulto con el equipo y te confirmo 🙌" y usa `derivar_a_humano` (motivo "otro"). Nunca inventa. (Reglas en el system prompt de `cerebro.js`.)

## 🚧 EN CURSO (4 jun): nombre MAX, deploy permanente, visión, fotos-output
- **Renombre Vale → Max** ✅ (config.js ASISTENTE="Max", género masculino en prompt, acceso directo `Desktop\Hablar con Max.bat`).
- **Saludo:** una sola vez, con el negocio, VARIADO (OPENERS random) y rioplatense. Si hay historial previo, NO se re-presenta (saluda como conocido). ✅
- **Memoria:** sube a 40 mensajes; el tester web carga el historial al abrir (`/api/history`). ✅
- **Visión (Max VE fotos):** ✅ hecho y probado (web + WhatsApp). Ver parte 3 arriba.
- **✅ DEPLOY PERMANENTE (Render) — HECHO (5 jun):** Max vive en la nube en **https://max-tester.onrender.com** (link fijo, anda con la PC apagada, gratis). Cuenta Render de scarlattopablo@gmail.com (login con GitHub, email verificado). Web Service "max-tester", plan Free, repo público `scarlattopablo-star/max-tester` (branch main), build `npm install`, start `npm run start` (= node src/web.js), env vars `IA_PROVIDER=claude` + `ANTHROPIC_API_KEY` (cargada por el usuario). ⚠️ Free duerme tras 15 min idle (arranque en frío ~50s). Para actualizar el deploy: `git push` + en Render "Manual Deploy → Deploy latest commit" (auto-deploy NO está, porque se conectó como repo público). Probado: chat + clave + envío de fotos OK en la nube.
- **DEPLOY (notas históricas):**
  - Código preparado para nube: `package.json` "start" = `node src/web.js`; `web.js` usa `process.env.PORT`. ✅
  - Repo git creado y **pusheado a GitHub**: `https://github.com/scarlattopablo-star/max-tester` (usuario GitHub: scarlattopablo-star, ya logueado en su Chrome). El `.env` NO se subió (gitignored). ✅
  - Render: cuenta a nombre de scarlattopablo@gmail.com, **autorizó Render en GitHub** ✅, pero **falta verificar el email** (el mail de verificación de Render no llegaba al inbox al cierre — revisar Spam o reintentar "Resend"). Render no deja entrar al dashboard hasta verificar.
  - **PARA TERMINAR EL DEPLOY (cuando el user verifique el email y entre a Render):** New + → Web Service → conectar repo `max-tester` → Runtime Node → Build `npm install` → Start `npm start` (corre `node src/web.js`) → Plan Free → **Environment**: `IA_PROVIDER=claude` y `ANTHROPIC_API_KEY=<la del .env>` (⚠️ la API key la PEGA EL USUARIO, Claude no escribe claves en campos) → Create. Queda link fijo `https://max-tester.onrender.com` (o similar). Ojo: Free duerme tras 15 min (arranque en frío ~1 min) y el filesystem es efímero (la memoria de charlas se resetea en cada redeploy — ok para tester).
- **Link temporal mientras tanto:** túnel localhost.run (`Desktop\Tester web de Max.bat` o el ssh `-R 80:localhost:3000 nokey@localhost.run`). Inestable (se corta). La última URL viva fue `https://e58478d92a62d4.lhr.life` (cambia en cada relanzado).
- **FOTOS que Max ENVÍA (output) — ✅ HECHO (5 jun):** `src/productos_ml.json` ahora tiene `img` (URL foto mlstatic) en los 611 productos. Tool `enviar_foto` (busca por producto/modelo, devuelve hasta 2 fotos). `responder()` devuelve `imagenesEnviar` → handler → canales: tester web las renderiza (`chat.html` `addImage`), WhatsApp las manda como imagen (`sendMessage {image:{url}}`). Las URLs se agrandan de `-I.jpg` (miniatura 4KB) a `-O.jpg` (grande ~48KB) en `buscarPrecio`. Probado OK.
  - **Cómo se transfirió la data del navegador al archivo (truco que funcionó):** endpoint temporal `POST /api/_ingest` en `web.js` (con CORS `*` + header PNA), y desde la página de ML (`mercadolibre.com.uy`, que tiene la data en `localStorage['maxclean2']`) se hizo `fetch` al **túnel HTTPS** (`https://xxx.lhr.life/api/_ingest`, público→público, sin bloqueo PNA). El POST a localhost directo se bloquea por Private Network Access; el download de Chrome se bloquea tras la 1ª descarga. Para refrescar fotos a futuro: re-scrapear con `img` y repetir este ingest por el túnel.

## ⏳ PENDIENTES (retomar por acá)
1. **Chip/número dedicado de WhatsApp** (NO el 091 629 784) para escanear el QR y salir al aire.
2. **Max ENVÍA fotos del producto (output)** — DISTINTO de lo de arriba (eso es que Max VE; esto es que MANDE). Falta: re-scrapear ML capturando la URL de la foto principal de cada publicación (hoy `productos_ml.json` solo tiene n/p/l), tool `enviar_foto` + envío de imagen en WhatsApp (`sendMessage {image}`) y en el tester web. Fuente: fotos reales de ML vs diseños de Instagram.
3. **Link permanente** (deploy en Render/Railway) si quieren un link fijo para el celular sin depender de la PC.
2. (Opcional) Automatizar la actualización de precios leyendo la tienda de ML cada tanto (hoy es snapshot manual).
3. (Opcional) Pegar en Instagram la Respuesta Instantánea (texto en `INSTAGRAM_RESPUESTAS.md`).
4. (Opcional) Hosting 24/7 con PM2 en un VPS (pasos en `README.md`).

## Archivos clave
- `src/cerebro.js` — IA + system prompt + herramientas
- `src/config.js` — datos del negocio + nombre Max + horarios + proveedores IA
- `src/catalogo.json` — productos (tipos/descripciones) · `src/productos_ml.json` — 611 productos con precio (ML)
- `src/whatsapp.js` — Baileys + buffer/cola · `src/simulador.js` — prueba en terminal
- `.env` — IA_PROVIDER=claude + claves (NO subir a git)

## 📦 SESIÓN 7 dic (tarde) — Demo de DEPÓSITO para Rodrigo (`/deposito`)

App para el celular: se escanea la **etiqueta de envío de Mercado Libre** → dice qué
producto es y **en qué lugar** está guardado → se escanea la **etiqueta del lugar** →
si coincide queda verificado; con todos los productos verificados la venta se cierra.

- `src/deposito.js` — lógica. Solo LEE de Mercado Libre (orders/search con el token de
  usuario de Max). Lugares y control en Neon (`deposito_ubicacion`, `deposito_control`).
- `public/deposito.html` — la app (cámara con html5-qrcode, etiquetas de lugar en QR
  "UBI:A-01" imprimibles desde la pestaña Lugares).
- Rutas `/api/deposito/*` protegidas con el header `x-deposito-pin` = `DEPOSITO_PIN`
  (Render). **Sin `DEPOSITO_PIN` cargado no se exponen ventas reales**: la página solo
  ofrece "Probar la demo" (ventas de ejemplo con fotos del catálogo, todo en el celular).
- Local: `DEPOSITO_FAKE=1 DEPOSITO_PIN=1234 PORT=3111 node src/web.js`.
- ⚠️ SIN VERIFICAR con una etiqueta real: se asume que el código de barras es el número
  de envío (y que el QR trae un JSON con `id`). Si la venta no aparece, la app muestra
  el texto que leyó la cámara para poder ajustar `leerCodigo()`.
