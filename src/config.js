// Datos fijos del negocio. Un solo lugar para editarlos.
// Nombre humano del asistente (como "Sofi" en Buda Accesorios).
export const ASISTENTE = "Max";

export const NEGOCIO = {
  nombre: "La Casa del Cubreasiento",
  direccion: "Paysandú 944, esquina Río Branco, Montevideo, Uruguay",
  ubicacionGoogle: "https://maps.google.com/?q=-34.9026396,-56.1965533", // ubicación para enviar al cliente
  telefonoFijo: "2 901 55 88",
  whatsappHumano: "091 629 784", // número PRINCIPAL (humano) al que derivamos desde Instagram
  whatsappHumanoIntl: "59891629784", // para armar el link wa.me
  email: "ventas@lacasadelcubreasiento.com.uy",
  web: "https://lacasadelcubreasiento.com.uy",
  facebook: "https://facebook.com/lacasadelcubreasiento",
  instagram: "@lacasadelcubreasiento",
  // Cortado al mediodía (cierra de 12:30 a 13:00) desde el 7 oct 2026.
  horario: "Lunes a viernes de 9:00 a 12:30 y de 13:00 a 18:00 hs (cerrado de 12:30 a 13:00). Sábados y domingos cerrado.",
  enviosTodoElPais: true,
  mediosPago: ["Tarjetas Visa, OCA y Master (hasta 6 pagos)", "Mercado Pago", "Transferencia bancaria (10% de descuento)", "Efectivo en el local"],
  descuentoTransferencia: 10, // % de descuento si paga por transferencia
  // DATOS DE COBRO que Max le comparte al cliente cuando quiere pagar.
  // Completá estos campos (dejá "" lo que no tengas). Si están vacíos, Max coordina con un humano.
  datosCobro: {
    transferencia: "Banco Itaú, cuenta Nº 5022900, a nombre de Everbox SA",
    mercadoPagoAlias: "", // alias o CVU de Mercado Pago (cargar si lo querés)
    mercadoPagoLink: "", // link de pago para tarjetas (lo generás en tu cuenta de Mercado Pago)
  },
};

// DÍAS DE SEMANA EN QUE EL LOCAL CIERRA (feriados que el negocio decide no abrir).
// Formato "YYYY-MM-DD": "motivo". Fuera de esta lista, de lunes a viernes SE ABRE.
// Max no puede decir que un día hábil "es feriado" o que "no se trabaja" si no está
// acá: el 15 oct 2026 le dijo a un cliente que el viernes 16 no abríamos por el
// "Día de la Cultura" (no era feriado: el 12 de octubre cayó lunes).
export const DIAS_CERRADO = {};

// LICENCIA DEL LOCAL (Pablo, 23 dic 2026): "estaremos cerrados por licencia desde el
// 24/12 al 11/01/27". Las dos fechas INCLUIDAS: el primer día abierto es el 12/01.
// Max lo avisa UNA vez por charla desde ya (avisoLicencia, lo pone el código) y deja de
// hacerlo solo cuando pasa `hasta`. Para la próxima licencia, cambiar fechas y textos.
export const LICENCIA = {
  desde: "2026-12-24",
  hasta: "2027-01-11",
  vuelta: "12/01",
  // Desde el cierre del último día abierto (23/12, 18:00 en Uruguay = 21:00 UTC) no
  // contesta nadie del equipo: ahí empieza licenciaEnCurso().
  sinEquipoDesde: Date.UTC(2026, 11, 23, 21),
  antes: "Te informamos que estaremos cerrados por licencia desde el 24/12 al 11/01/27. Podés dejarnos tu pedido por acá igual.",
  durante: "Te informamos que estamos cerrados por licencia desde el 24/12 al 11/01/27. Podés dejarnos tu pedido por acá y lo preparamos a la vuelta.",
};
for (let t = Date.parse(LICENCIA.desde); t <= Date.parse(LICENCIA.hasta); t += 86400000) {
  DIAS_CERRADO[new Date(t).toISOString().slice(0, 10)] = "licencia";
}
const _diaUy = (ms) => new Date(ms - 3 * 3600 * 1000).toISOString().slice(0, 10);
// ¿Hoy el equipo está de licencia? Todo lo especial de la licencia cuelga de acá: el
// 12/01 da false y Max vuelve solo a trabajar como siempre (pedido de Pablo).
export const licenciaEnCurso = (ahora = Date.now()) => ahora >= LICENCIA.sinEquipoDesde && _diaUy(ahora) <= LICENCIA.hasta;

// ───────────────────────────────────────────────────────────────────
// ENVÍOS — se hacen ÚNICAMENTE por DAC (agencia de encomiendas).
// Para coordinar un envío Max pide: nombre completo, teléfono y dirección.
// ───────────────────────────────────────────────────────────────────
export const ENVIOS = {
  empresa: "DAC",
  detalle: "Los envíos se realizan únicamente por DAC (agencia de encomiendas), a todo el país.",
  // Decisión de Pablo (27 oct 2026): el envío NUNCA está incluido en el precio.
  costo: "El envío NO está incluido en el precio: lo paga el cliente al recibirlo (cobro en destino, DAC).",
  // El texto lo arma AVISO_ENVIO / PLAZO_ENVIO más abajo.
  datosNecesarios: ["nombre completo", "teléfono", "dirección"],
};

// Tienda en Mercado Libre del negocio (vendedor Everbox, sellerId 164590340).
// Link para listar TODOS los artículos del vendedor que matchean un modelo de auto.
export const SELLER_ML_ID = "164590340";
export const tiendaMLPorModelo = (modelo) =>
  `https://listado.mercadolibre.com.uy/${encodeURIComponent(String(modelo || "").trim().replace(/\s+/g, "-"))}_CustId_${SELLER_ML_ID}`;

// ───────────────────────────────────────────────────────────────────
// CUBREASIENTOS — tres líneas. Las reglas las usa el cerebro (cerebro.js).
// ───────────────────────────────────────────────────────────────────
export const CUBREASIENTOS = {
  // Línea ECONÓMICA: eco cuero. SOLO VENTA (no se coloca).
  economico: {
    nombre: "Cubreasiento eco cuero",
    material: "eco cuero",
    precioDesde: 6500,
    precioHasta: 6800,
    soloVenta: true,
    colocacion: false,
    // El eco cuero económico NO tiene variación de color de material: es SIEMPRE
    // cuero ecológico NEGRO. Lo único que varía es el color del PESPUNTE (costura).
    colorUnico: "Cuero ecológico negro",
    // Costuras REALES con foto (Pablo, 22 jul 2026): ocre (no decir "naranja"), azul y
    // la clara, que desde el 17 ago 2026 se llama GRIS (en la muestra es gris plata).
    pespuntes: ["Ocre", "Azul", "Gris"],
    // ⚠️ NO HAY FOTOS PROPIAS DEL ECO CUERO (17 ago 2026). Los archivos de
    // public/ecocuero/ son copias byte por byte de los de public/capitoneado/: son
    // fotos del material CAPITONEADO. Se apunta directo al original del capitoneado por
    // dos motivos: (1) el pie de la foto dice la verdad — "Capitoneado premium" — y Max
    // tiene prohibido presentarlas como el eco cuero (ver mostrar_ecocuero en
    // cerebro.js); (2) al ser la MISMA URL, armarRespuesta no manda la foto dos veces
    // cuando se muestran las dos líneas juntas.
    // 👉 Cuando Pablo pase fotos REALES del eco cuero, van a public/ecocuero/ y estas
    //    tres URLs vuelven a apuntar ahí (y los pies vuelven a decir "Eco cuero").
    muestras: {
      costuraOcre: `${process.env.APP_URL || "https://max-tester.onrender.com"}/capitoneado/negro-naranja.jpg`,
      costuraAzul: `${process.env.APP_URL || "https://max-tester.onrender.com"}/capitoneado/negro-azul.jpg`,
      costuraBlanca: `${process.env.APP_URL || "https://max-tester.onrender.com"}/capitoneado/negro-blanco.jpg`,
    },
    descripcion: "", // el económico NO necesita descripción extra del material
  },
  // Línea PREMIUM: capitoneado. SÍ se coloca (costo a consultar con vendedor).
  capitoneado: {
    nombre: "Cubreasiento capitoneado premium",
    colocacion: true,
    costoColocacion: "se cotiza con un vendedor (consultar)",
    // ⚠️ Las costuras ocre/azul/blanca valen para el capitoneado Y para el eco
    // cuero (Pablo, 22 jul 2026). "Ocre", nunca "naranja".
    // "Gris" y no "blanca": la costura clara de la muestra real es gris plata (Pablo, 17 ago 2026).
    coloresCapitoneado: ["Negro", "Rojo", "Negro con costura ocre", "Negro con costura azul", "Negro con costura gris"],
    logoOpcional: true,
    coloresLogo: ["Rojo", "Negro", "Gris", "Azul"],
    // Fotos REALES de muestra del material (en public/capitoneado/). URLs absolutas
    // para que funcionen tanto en el tester web como en WhatsApp.
    muestras: {
      negro: `${process.env.APP_URL || "https://max-tester.onrender.com"}/capitoneado/negro.jpg`,
      rojo: `${process.env.APP_URL || "https://max-tester.onrender.com"}/capitoneado/rojo.jpg`,
      negroOcre: `${process.env.APP_URL || "https://max-tester.onrender.com"}/capitoneado/negro-naranja.jpg`, // costura OCRE (archivo con nombre viejo)
      negroAzul: `${process.env.APP_URL || "https://max-tester.onrender.com"}/capitoneado/negro-azul.jpg`,
      negroBlanco: `${process.env.APP_URL || "https://max-tester.onrender.com"}/capitoneado/negro-blanco.jpg`,
      detalle: `${process.env.APP_URL || "https://max-tester.onrender.com"}/capitoneado/detalle.jpg`, // ambos colores + espuma a la vista
      espuma: `${process.env.APP_URL || "https://max-tester.onrender.com"}/capitoneado/espuma.jpg`, // grosor de espuma 8mm
    },
    // Descripción OFICIAL del cuero ecológico capitoneado (los puntos de venta de
    // siempre, en bloque textual — Pablo pidió el 22 jul 2026 que Max la dé TAL CUAL
    // cuando el cliente elige el capitoneado o pregunta por el material).
    descripcionExacta: `Cubreasientos premium en cuero ecológico capitoneado, de alta gama, pensados para renovar y proteger el interior del vehículo con máxima protección, confort y elegancia.

✅ Cuero ecológico premium de excelente calidad.
✅ Capitoneado de lujo con espuma de alta densidad de 8 mm.
✅ 100% impermeables.
✅ Lavables y de fácil mantenimiento.
✅ Material resistente al desgaste y al uso diario.
✅ Costuras reforzadas y terminaciones premium.
✅ Protegen los asientos originales conservando el valor de reventa del vehículo.
✅ Diseño elegante y moderno, con excelente presentación.
✅ Materiales importados directamente por la empresa, seleccionados para garantizar mayor durabilidad, resistencia y una terminación superior.
✅ Garantía de 1 año por defectos de fabricación.

Combinan protección, confort y estilo: son la opción ideal para mantener el interior del vehículo impecable y con una apariencia exclusiva.`,
  },
  // Línea TELA: a medida en tela de tapicería capitoneada de 8 mm. El precio final
  // depende del modelo, así que la cotización la cierra SIEMPRE un asesor: Max la
  // ofrece con el video real, junta marca/modelo/año y deriva.
  tela: {
    nombre: "Cubreasiento a medida en tela de tapicería capitoneada",
    precioDesde: 9500,
    precioHasta: 12500,
    // SÍ se coloca (Pablo, 28 jul 2026). El costo va aparte y lo cotiza un vendedor.
    colocacion: true,
    costoColocacion: "se cotiza con un vendedor (consultar)",
    video: `${process.env.APP_URL || "https://max-tester.onrender.com"}/capitoneado/tela.mp4`,
    // Descripción OFICIAL del negocio (Pablo, 22 jul 2026): Max la envía TAL CUAL,
    // sin cambiar una palabra, cuando el cliente se interesa por esta línea.
    descripcionExacta: `Trabajamos con cubreasientos a medida confeccionados en tela de tapicería capitoneada de 8 mm de alta densidad, con materiales de máxima calidad, excelente terminación y gran durabilidad.

✅ Diseño exclusivo y elegante.
✅ Espuma de 8 mm de alta densidad para mayor confort.
✅ Material resistente al uso diario.
✅ Excelente ajuste según el modelo de tu vehículo.
✅ Gran durabilidad y terminaciones premium.

💰 Precio: entre $9.500 y $12.500, dependiendo del modelo del vehículo.

📲 Para poder cotizarte correctamente, por favor indicanos:

Marca
Modelo
Año del vehículo`,
  },
  // Línea SPORT: premium en cuero automotriz Sport, a medida de cada vehículo.
  // Correcciones de Rodrigo (14 oct 2026): es el "material más exclusivo", con base
  // de FIBRA DE CUERO RECICLADO, 2 años de garantía total y precio ÚNICO de $19.800
  // COLOCADO, IVA incluido. Ya NO se publicita sola (sin fotos/video en la
  // presentación): va como una línea de texto después del eco cuero
  // (TEXTO_MATERIAL_EXCLUSIVO) y el material visual sale solo si el cliente pregunta.
  // El cierre lo sigue haciendo un asesor (Max junta marca/modelo/año y deriva).
  sport: {
    nombre: "Cubreasiento premium en cuero automotriz Sport",
    precioDesde: 19800,
    precioHasta: 19800,
    precioColocado: 19800,
    // El precio YA incluye la colocación (Rodrigo, 14 oct 2026).
    colocacion: true,
    costoColocacion: "incluida en el precio ($19.800 colocado, IVA incluido)",
    video: `${process.env.APP_URL || "https://max-tester.onrender.com"}/sport/video.mp4`,
    // Fotos de TRABAJOS REALES instalados (camioneta JMC, jul 2026). Pablo pidió
    // (23 jul 2026) mostrar SOLO estas — las viejas cuero-1/cuero-2 no van más.
    fotos: [
      `${process.env.APP_URL || "https://max-tester.onrender.com"}/sport/instalado-1.jpg`,
      `${process.env.APP_URL || "https://max-tester.onrender.com"}/sport/instalado-2.jpg`,
      `${process.env.APP_URL || "https://max-tester.onrender.com"}/sport/instalado-3.jpg`,
    ],
    // Descripción OFICIAL del negocio (Pablo, 22 jul 2026): Max la envía TAL CUAL,
    // sin cambiar una palabra, cuando el cliente se interesa por esta línea.
    // 14 oct 2026: material, garantía y precio actualizados con las correcciones de Rodrigo.
    descripcionExacta: `Contamos con una línea Premium en cuero automotriz Sport, confeccionada a medida para cada vehículo.

✅ Material exclusivo, fabricado con base de fibra de cuero reciclado.
✅ Espumas de 8 mm de alta densidad para mayor confort.
✅ Impermeables y lavables.
✅ Máxima resistencia y durabilidad.
✅ Excelente terminación y ajuste específico para cada modelo.
✅ 2 años de garantía total.

💰 Costo colocado: $19.800 IVA incluido.

Si esta opción es de su interés, por favor indíquenos la marca, modelo y año de su vehículo. Un asesor de ventas se comunicará con usted a la brevedad para coordinar la confección y brindarle toda la información que necesite.`,
  },
};

// ───────────────────────────────────────────────────────────────────
// CORRECCIONES DE RODRIGO (14 oct 2026) — textos que pone el CÓDIGO, palabra por palabra.
// ───────────────────────────────────────────────────────────────────
// Teléfono al que se manda al cliente cuando insiste, quiere otra consulta o hay demora.
export const TELEFONO_CONSULTAS = NEGOCIO.telefonoFijo;

// El "material más exclusivo" (= la línea Sport): va UNA vez por charla, después de
// la información del eco cuero, como opción adicional y sin fotos ni video.
export const TEXTO_MATERIAL_EXCLUSIVO = `También contamos con un material más exclusivo, fabricado con base de fibra de cuero reciclado, con 2 años de garantía total.
Costo colocado: $19.800 IVA incluido.`;

// ALFOMBRA que NO tenemos para ese modelo (no hay publicación en Mercado Libre, ni
// activa ni agotada): sin "está ingresando", sin "por ahora" y sin promesas.
// CUBREASIENTO para un auto que NO está en Mercado Libre (decisión de Pablo, 15 oct
// 2026, después de que el equipo tuviera que desmentir "lo confeccionamos a medida"
// para Jack Ytterby, Yaris, Tundland, Tesla y Dongfeng DF 1317): Max contesta lo mismo
// que contestaba el equipo, sin asesor. JMC queda afuera: la casa los hace todos.
export const AVISO_CUBREASIENTO_NO_DISPONIBLE = `De momento no tenemos cubreasientos para ese vehículo.`;
export const AVISO_ALFOMBRA_NO_DISPONIBLE = `De momento no contamos con alfombras disponibles para ese modelo.`;

// ALFOMBRAS DEL BYD YUAN PRO (Rodrigo, 24 nov 2026): "ALFOMBRA BYD YUAN PRO, NO SIRVE
// PARA LA HIBRIDA DMI. SOLO ELECTRICA". Cada vez que Max cotiza o muestra una alfombra
// del Yuan Pro el sistema agrega la aclaración; si el cliente ya dijo que la suya es
// la híbrida, para él no hay alfombra.
export const AVISO_ALFOMBRA_YUAN_PRO = `Importante: las alfombras del BYD Yuan Pro son solo para la versión 100% eléctrica. No sirven para la Yuan Pro híbrida (DM-i).`;
export const AVISO_ALFOMBRA_YUAN_PRO_HIBRIDA = `Las alfombras que tenemos para el BYD Yuan Pro son solo para la versión 100% eléctrica: para la híbrida (DM-i) de momento no contamos con alfombras.`;

// Cuando Max pasa la charla a una persona puede haber demora: se le ofrece el teléfono.
export const AVISO_DEMORA = `Si estamos demorando en responder y necesitás resolver tu consulta con mayor rapidez, te recomendamos comunicarte por teléfono al ${TELEFONO_CONSULTAS}.`;

// UNA sola imagen con los 5 colores (rojo, azul, ocre, gris y negro) en vez de una
// foto por color. Se arma con armar_colores.py a partir de las muestras reales.
export const MUESTRA_COLORES = {
  img: `${process.env.APP_URL || "https://max-tester.onrender.com"}/colores/colores.jpg`,
  nombre: "Colores disponibles: rojo, azul, ocre, gris y negro (muestras del capitoneado premium)",
};

// ───────────────────────────────────────────────────────────────────
// AVISO DE COLOCACIÓN — texto EXACTO que el CÓDIGO agrega al cerrar la
// venta de un cubreasiento COLOCABLE (capitoneado, tela y Sport; el eco
// cuero es solo venta). Pedido de Pablo el 28 jul 2026: el cliente llegaba
// al local sin turno confirmado. Lo manda el código, NO el modelo, para que
// salga SIEMPRE palabra por palabra. Si Pablo cambia el texto, se edita acá.
// ───────────────────────────────────────────────────────────────────
// ───────────────────────────────────────────────────────────────────
// CUBREASIENTO A MEDIDA — red de seguridad para cuando el vehículo del cliente
// no está en el catálogo. Pedido de Pablo (28 ago 2026): "cuando Max no
// encuentre el material que piden, que lo envíe a un asesor".
//
// El cubreasiento NO se agota: se cose a medida para cada auto. El problema es
// que a veces el modelo se apura, llama a la derivación y contesta SOLO "ya
// quedó anotado, en breve se comunican con vos" — el cliente preguntó si
// tenemos para su auto y se queda sin respuesta. Por eso esta frase la pone el
// CÓDIGO: si Max ya lo dijo con sus palabras, no se toca nada; si se lo comió,
// se le antepone esta.
// ✏️ Para cambiar cómo se lo dice a los clientes, se edita ACÁ y nada más.
// ⛔ Sin precios y sin plazos: eso lo confirma el asesor.
// ───────────────────────────────────────────────────────────────────
// ⚠️ 15 oct 2026: antes decía "se puede hacer sin problema" y el equipo tuvo que
// desmentirlo (Jack Ytterby: "de momento no tenemos para dicho vehículo"). Para un
// auto que no está en el catálogo Max NO promete: avisa que lo confirma un asesor.
export const AVISO_A_MEDIDA = `Los cubreasientos se confeccionan a medida, y para tu vehículo lo tiene que confirmar el equipo.`;

// PRIMERO EL AUTO, DESPUÉS LOS MATERIALES. Pedido de Pablo (28 ago 2026): "si el
// modelo no está que derive a asesor, ANTES de hablar de materiales". Enumerarle
// las 4 líneas a alguien de quien todavía no sabemos el auto es empezar la venta al
// revés: si después resulta que de ese vehículo no tenemos nada, ya le prometimos un
// material y hay que dar marcha atrás. Si a Max se le escapa la enumeración, el
// código le borra esas frases y —si no le quedó nada— pone esta pregunta.
// ✏️ Editable acá.
export const PEDIR_VEHICULO = `¿Para qué marca y modelo de auto es? Así te confirmo las opciones y el precio exacto.`;

// Y la otra mitad: que lo pasamos con un asesor. Va aparte porque se agregan por
// separado — a veces Max dice una y se come la otra, y repetirle al cliente algo
// que Max ya dijo queda peor que no decirlo.
export const AVISO_PASO_ASESOR = `Te paso con un asesor para que te confirme si lo podemos hacer y el precio exacto.`;

// ───────────────────────────────────────────────────────────────────
// CUBREASIENTOS: TODO AL EQUIPO (pedido de Pablo, 7 dic 2026).
// "Todo lo que refiere a cubreasientos lo derive al equipo y si es urgente que pase
// el número de teléfono fijo para que llamen."
// Max ya NO asesora, cotiza, muestra ni vende cubreasientos (ninguna línea, ni
// colocación ni turnos): ante cualquier consulta de cubreasientos el CÓDIGO contesta
// este texto fijo y le avisa al equipo. Las reglas viejas de cubreasientos quedan en
// cerebro.js pero no corren. Para volver a como estaba antes sin tocar código:
// cargar CUBREASIENTOS_AL_EQUIPO=0 en Render.
// ✏️ Los textos son editables acá.
// ☎️ SIN TELÉFONO FIJO (Pablo, 7 dic 2026, misma tarde: "olvidate del teléfono fijo, que
// solo quede en la memoria de Max por si alguien quiere hablar personalmente"). Ningún
// texto fijo manda al cliente a llamar: si hay que derivar, es al equipo; si no
// tenemos, se dice que no tenemos. Max da el fijo SOLO si el cliente lo pide
// (ver telefonoSoloSiLoPide en cerebro.js).
// ───────────────────────────────────────────────────────────────────
export const cubreasientosAlEquipoActivo = () => process.env.CUBREASIENTOS_AL_EQUIPO !== "0";
export const TELEFONO_URGENCIAS = "2901 5588";
export const AVISO_CUBREASIENTO_AL_EQUIPO = `Las consultas de cubreasientos las atiende directamente nuestro equipo de ventas. Ya le pasé tu consulta a un asesor, que se va a comunicar con vos a la brevedad.`;
// Si el cliente insiste y el equipo ya fue avisado hace poco: no se le repite todo.
export const AVISO_CUBREASIENTO_YA_DERIVADO = `Tu consulta de cubreasientos ya la tiene nuestro equipo de ventas y un asesor se va a comunicar con vos a la brevedad.`;

// CUBREASIENTOS EN STOCK QUE NO ESTÁN EN MERCADO LIBRE (pedido de Pablo, 19 nov 2026).
// La lista de autos está en src/stock_sin_publicar.js. Sin precio: lo da el asesor.
// ✏️ Editable acá.
export const AVISO_STOCK_SIN_PUBLICAR = (auto) =>
  `¡Sí! Para tu ${auto} tenemos cubreasientos en stock. Te paso con un asesor para que te informe bien los modelos, colores y el precio.`;

// ───────────────────────────────────────────────────────────────────
// AVISO DE ENVÍO — texto EXACTO que el CÓDIGO agrega al cerrar una venta
// que va POR ENVÍO. Lo manda el código, NO el modelo, para que el plazo salga
// siempre igual (un plazo inventado por la IA es una promesa que el negocio no hizo).
// Si Pablo cambia el plazo, se edita PLAZO_ENVIO y listo (lo usan el aviso y el prompt).
//
// Historia: 14 ago 2026 era "se despacha dentro de los 2 o 3 días" (plazo de
// DESPACHO). 1 oct 2026 Pablo lo cambió a propósito: toda compra o consulta con
// envío (Max Y la web) tiene una DEMORA DE ENTREGA de 4 a 5 días hábiles.
// ───────────────────────────────────────────────────────────────────
export const PLAZO_ENVIO = "4 a 5 días hábiles";
export const AVISO_ENVIO = `Sobre el ENVÍO:

• Lo mandamos por DAC (agencia de encomiendas), a todo el país.
• El costo del envío NO está incluido en el precio: se abona al recibirlo (cobro en destino).
• Tenemos una demora de entrega de ${PLAZO_ENVIO}.`;

// ───────────────────────────────────────────────────────────────────
// DISPONIBILIDAD A PEDIDO — pedido de Pablo (2 sep 2026). En Mercado Libre hay
// publicaciones ACTIVAS que NO son de entrega inmediata: el vendedor declara en
// ML una "disponibilidad de stock" de X días (típico: 21). Max las cotizaba como
// cualquier otra y el cliente compraba creyendo que lo llevaba ese mismo día.
//
// El plazo lo trae la propia publicación (campo MANUFACTURING_TIME de la API de
// ML, ver `diasDeDisponibilidad` en sync_ml.js), así que se actualiza solo: si
// Pablo lo cambia en ML, Max lo dice cambiado en la próxima sincronización.
//
// El texto lo pone el CÓDIGO, no el modelo, para que salga siempre igual.
// ✏️ Para cambiar cómo se lo dice a los clientes, se edita ACÁ y nada más.
// ⛔ Sin fecha exacta ("el martes 12"): el plazo cuenta desde la compra y lo que
//    se promete es lo que declara la publicación, ni un día menos.
// ───────────────────────────────────────────────────────────────────
export const AVISO_DISPONIBILIDAD = (dias) => `Sobre la DISPONIBILIDAD de ese producto:

• Se hace a pedido: hoy no lo tenemos para entrega inmediata.
• Queda disponible a los ${dias} ${dias === 1 ? "día" : "días"} de la compra.
• Lo podés encargar igual: se pide al confirmar la compra y el equipo te coordina la entrega.`;

// Plazos cargados A MANO (escotilla de emergencia). Normalmente NO hace falta
// tocar nada: el plazo sale de Mercado Libre. Esto es para el caso en que una
// publicación se vende a pedido pero en ML quedó sin declarar la disponibilidad.
// Formato: id de la publicación (con o sin "MLU") -> días.
//   export const DEMORAS_MANUALES = { MLU123456789: 21 };
// ⚠️ Lo que se cargue acá PISA lo que diga Mercado Libre: si el artículo vuelve a
// tener entrega inmediata, hay que borrar la línea o Max va a seguir avisando.
export const DEMORAS_MANUALES = {};

export const AVISO_COLOCACION = `Importante sobre la COLOCACIÓN:

• La colocación NO está incluida en el precio del cubreasiento: se cotiza y se abona aparte.
• El día y la hora se coordinan con el equipo y quedan sujetos a disponibilidad de agenda.
• Recién cuando el equipo te confirme la fecha y la hora podés acercarte al local. Por favor no vengas antes de tener esa confirmación, porque sin el turno confirmado no vamos a poder hacerte la colocación.`;

// ───────────────────────────────────────────────────────────────────
// PRODUCTO AGOTADO — pedido de Pablo (3 ago 2026): "es importante que sea algo así
// el mensaje SIEMPRE". Cuando la publicación existe en Mercado Libre pero está
// pausada o sin stock, Max manda ESTE texto, palabra por palabra, y después espera
// la respuesta del cliente. Si el cliente dice que sí, se anota la espera y cuando
// el producto vuelve el sistema le escribe solo.
// ✏️ Para cambiar cómo se lo dice a los clientes, se edita ACÁ y nada más.
// ⛔ Sin fechas ni plazos concretos: no los sabemos y el cliente los reclama.
export const AVISO_AGOTADO = `Actualmente está agotado, no tenemos en stock. Estamos esperando que reingrese stock.

¿Querés que te avise apenas llegue?`;

// ALFOMBRA AGOTADA (la publicación existe en ML pero está pausada o en cero).
// Correcciones de Rodrigo (14 oct 2026): nada de "está ingresando" ni "esperamos que
// reingrese": se dice que no hay y se ofrece el aviso, sin prometer que vuelva.
export const AVISO_AGOTADO_ALFOMBRA = `De momento no tenemos disponibilidad de esa alfombra.

¿Querés que te avise si vuelve a haber stock?`;

// ───────────────────────────────────────────────────────────────────
// ALFOMBRAS QUE ESTÁN ENTRANDO — pedido de Pablo (5 oct 2026): "todo lo que es
// alfombra y la gente consulte ya están entrando, así que para saber el día exacto
// de la entrega que le comunique a un asesor para que le diga al cliente".
// Pisa al AVISO_AGOTADO cuando el producto es una ALFOMBRA AGOTADA (sin stock en
// ML): en vez de "agotado, ¿te aviso?", Max dice que ya está entrando y la pasa
// DIRECTO a un asesor (sin preguntarle al cliente).
// ⚠️ Corrección de Rodrigo (5 oct 2026): las alfombras CON stock en ML se venden
// normal, y las A PEDIDO se venden con los días que da ML (AVISO_DISPONIBILIDAD).
// ⛔ Sin días ni fechas: la fecha exacta la confirma el asesor.
// ✏️ Cuando dejen de estar entrando, se vuelve a lo de antes poniendo
// ALFOMBRAS_ENTRANDO en false.
// ⛔ APAGADO el 14 oct 2026 (correcciones de Rodrigo): "el bot no debe decir ni
// insinuar que están ingresando". Las agotadas vuelven al aviso (AVISO_AGOTADO_ALFOMBRA).
// ───────────────────────────────────────────────────────────────────
export const ALFOMBRAS_ENTRANDO = false;
export const AVISO_ALFOMBRA_ENTRANDO = `Esa alfombra ya está entrando. Para confirmarte el día exacto de entrega te paso con un asesor, que enseguida se comunica con vos.`;

// ───────────────────────────────────────────────────────────────────
// LO QUE **NO** HACEMOS — pedido de Pablo (31 jul 2026): "Max no puede inventar".
// Max le dijo a un cliente que le podíamos hacer una ALFOMBRA A MEDIDA. Eso NO
// existe: La Casa del Cubreasiento no fabrica alfombras a pedido. Todo lo que
// esté en esta lista, Max lo dice con sinceridad (no lo ofrece nunca) y, si el
// cliente igual lo necesita, deriva a un asesor.
// ⚠️ Esta lista es de cosas CONFIRMADAS que no hacemos. Lo que NO figura acá ni
// en el prompt ni lo devuelven las herramientas, Max NO lo afirma ni lo niega:
// lo consulta con un asesor (regla "PROHIBIDO INVENTAR" en cerebro.js).
// Para sumar un caso nuevo: agregá una línea acá (la lee el prompt solo).
// ───────────────────────────────────────────────────────────────────
export const NO_HACEMOS = [
  "ALFOMBRAS a medida, a pedido, cortadas o adaptadas: NO existen. Las alfombras son ÚNICAMENTE las que están publicadas en el catálogo (vienen moldeadas por modelo de vehículo). Si para el vehículo del cliente no aparece ninguna, no hay: lo verifica un asesor.",
  "CUBRE VOLANTES a medida: no se fabrican a pedido. Vienen por MARCA, en las medidas ya definidas.",
  "COLOCACIÓN de alfombras, cubre volantes, cubreautos, accesorios y del cubreasiento eco cuero económico: esos productos NO se colocan (solo se venden).",
];

// Frase para cuando Max no puede resolver algo o no está seguro: la dice y deriva.
export const FRASE_CONSULTO = "Dejame consultarlo con un asesor así te confirmo bien; enseguida se comunican con vos.";

// Link directo a WhatsApp del humano (para derivar desde Instagram).
export const WA_LINK = `https://wa.me/${NEGOCIO.whatsappHumanoIntl}`;

// Horarios de turnos disponibles en el local (franjas). Editá a gusto.
export const FRANJAS_TURNO = ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"];

// ───────────────────────────────────────────────────────────────────
// CEREBRO IA — proveedor configurable (todos hablan "estilo OpenAI").
// Cambiás de cerebro con la variable IA_PROVIDER en el .env.
//   gemini  -> GRATIS, solo tu Gmail (recomendado)   clave: GEMINI_API_KEY
//   groq    -> GRATIS, modelos Llama                 clave: GROQ_API_KEY
//   openai  -> pago (ChatGPT API)                    clave: OPENAI_API_KEY
//   claude  -> pago (Anthropic, compat OpenAI)       clave: ANTHROPIC_API_KEY
// ───────────────────────────────────────────────────────────────────
const PRESETS = {
  gemini: {
    baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
    model: "gemini-2.0-flash",
    envKey: "GEMINI_API_KEY",
  },
  groq: {
    baseURL: "https://api.groq.com/openai/v1",
    model: "llama-3.3-70b-versatile",
    envKey: "GROQ_API_KEY",
  },
  openai: {
    baseURL: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
    envKey: "OPENAI_API_KEY",
  },
  claude: {
    baseURL: "https://api.anthropic.com/v1/",
    model: "claude-sonnet-5", // Sonnet 5 (10-jul-2026): más inteligente, ~2-3x el costo de Haiku. OJO: comparte el límite mensual de Anthropic con Sofi/Juli — si se vuelve a tocar el tope, subir el límite en la Consola o volver a "claude-haiku-4-5-20251001".
    envKey: "ANTHROPIC_API_KEY",
  },
};

export function proveedorIA() {
  const nombre = (process.env.IA_PROVIDER || "gemini").toLowerCase();
  const preset = PRESETS[nombre] || PRESETS.gemini;
  return {
    nombre,
    baseURL: preset.baseURL,
    model: process.env.IA_MODEL || preset.model,
    apiKey: process.env[preset.envKey] || "",
    envKey: preset.envKey,
  };
}
