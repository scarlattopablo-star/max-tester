// LICENCIA DEL LOCAL: Max NO vende, solo avisa (Pablo, 23 dic 2026).
// "Max ya no puede tomar más pedidos a partir de ahora. Cuando le piden cosas o quieren
// comprar o lo que sea es avisar de la licencia. Y en el caso de que el cliente quiera,
// el día que volvemos, que le mande un mensaje."
//
// Mientras dura (licenciaEnCurso, config.js) contesta el CÓDIGO, sin pasar por la IA: así
// no puede cotizar, tomar un pedido ni pasar un link de pago. El 12/01 se apaga solo y
// Max vuelve a trabajar exactamente como antes.
import { neon } from "@neondatabase/serverless";
import "./env.js";
import { LICENCIA, licenciaEnCurso } from "./config.js";
import { anotarEspera } from "./esperas.js";
import { aWaId, enviarPlantillaMeta, enviarTextoMeta, metaConfigurado } from "./meta_api.js";
import { agregar } from "./memoria.js";
import { dijoQueTransfirio } from "./ws_mensaje.js";

export const ID_ESPERA = `LICENCIA:${LICENCIA.hasta}`;
const PLANTILLA = "volvimos_licencia_max";

// La frase es la que pasó Pablo. Desde el 24/12 dice "estamos" (ver segunLaFecha).
const CERRADO = "estaremos cerrados por licencia desde el 24/12 al 11/01/27";
const VOLVEMOS = "Volvemos el martes 12/01";
export const TXT = {
  aviso: `¡Hola! Gracias por escribir a La Casa del Cubreasiento. Te informamos que ${CERRADO} y ya no estamos tomando pedidos. ${VOLVEMOS}.`,
  oferta: "¿Querés que te escribamos ese día para atenderte? Respondé SÍ y te anoto.",
  repite: `Te recordamos que ${CERRADO} y ya no estamos tomando pedidos. ${VOLVEMOS}.`,
  anotado: "¡Listo, quedaste anotado! El martes 12/01 te escribimos por acá para atenderte. ¡Felices fiestas!",
  yaAnotado: "Ya quedaste anotado: el martes 12/01 te escribimos por acá para atenderte. Hasta ese día no estamos tomando pedidos. ¡Felices fiestas!",
  noQuiere: `Perfecto, no te escribimos. ${VOLVEMOS}: cuando quieras, escribinos por acá. ¡Felices fiestas!`,
  fallo: `No pude anotarte en este momento. ${VOLVEMOS}: escribinos ese día por acá y te atendemos.`,
  archivo: "Recibí tu archivo y queda guardado para el equipo, que lo revisa a partir del 12/01.",
  pago: "Si ya hiciste un pago, mandame el comprobante por acá: queda guardado y el equipo lo revisa a partir del 12/01.",
};
// Todo lo que dijo Max en la licencia lleva alguna de estas marcas.
const _DE_LICENCIA = /por licencia|quedaste anotado|no te escribimos|a partir del 12\/01|No pude anotarte/i;

const plano = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
// Las notas del sistema ("[Contexto: … anuncio …]") no las escribió el cliente.
const dicho = (s) => plano(String(s || "").replace(/\[[^\]]*\]/g, " "));

const _NO = /^(no|nop|nah)([\s,.!]+(muchas )?(gracias|hace falta|por ahora|es necesario|quiero|deja|esta bien|te preocupes).*)?[\s.!]*$|no (me )?(escriban|avisen|manden|hace falta|es necesario)/;
const _SI_FUERTE = /\b(avis(a|ar|en)me|(me )?avis(as|an)\b|escrib(i|ir|an)me|mand(a|en)me (un )?(mensaje|aviso)|anot(a|ar|en)me)/;
const _SI = /^(si+|sip|sii+|dale|ok|oka|okey|oki|bueno|claro|obvio|de una|perfecto|genial|barbaro|por favor|porfa|me gustaria|👍.*)([\s,.!👍🙏]+(si|dale|por favor|porfa(vor)?|gracias|muchas|claro|obvio|quiero|me|avis|anot|escrib|mand|genial|perfecto|bueno|buenisimo|de una|esta bien|gustaria).*)?[\s.!👍🙏]*$/u;

export function quiereAviso(texto, seLoOfrecio) {
  const t = dicho(texto);
  if (!t || _NO.test(t)) return false;
  return _SI_FUERTE.test(t) || (seLoOfrecio && _SI.test(t));
}

/** Hoy "estaremos cerrados"; ya empezada la licencia, "estamos cerrados". */
export const segunLaFecha = (texto, ahora = Date.now()) =>
  new Date(ahora - 3 * 3600 * 1000).toISOString().slice(0, 10) >= LICENCIA.desde ? texto.replace("estaremos cerrados", "estamos cerrados") : texto;

/** Respuesta de Max mientras dura la licencia. `anotar` y `ahora` se inyectan en los tests. */
export async function responderEnLicencia(datos, anotar = anotarEspera, ahora = Date.now()) {
  return segunLaFecha(await _responder(datos, anotar), ahora);
}
async function _responder({ texto = "", previo = [], contacto = {}, canal = "whatsapp", conArchivo = false }, anotar) {
  const deMax = (previo || []).filter((m) => m.role === "assistant").map((m) => String(m.content || ""));
  const ultimo = deMax[deMax.length - 1] || "";
  const yaAviso = deMax.some((t) => _DE_LICENCIA.test(t));
  const decision = [...deMax].reverse().find((t) => /quedaste anotado|no te escribimos/i.test(t)) || "";
  const anotado = /quedaste anotado/i.test(decision);
  const puedeAvisar = canal !== "web" && !!contacto?.tel; // sin teléfono no hay a quién escribirle
  const juntar = (...p) => p.filter(Boolean).join("\n\n");
  const oferta = puedeAvisar && !decision ? TXT.oferta : "";

  if (conArchivo) return juntar(TXT.archivo, yaAviso ? "" : TXT.aviso, oferta);
  if (dijoQueTransfirio(texto)) return juntar(TXT.pago, yaAviso ? "" : TXT.aviso, oferta);
  if (puedeAvisar && !anotado && quiereAviso(texto, ultimo.includes(TXT.oferta) || /no te escribimos/i.test(ultimo))) {
    const r = await anotar({ telefono: contacto.tel, itemId: ID_ESPERA, titulo: "vuelta de la licencia", nombre: contacto.nombre || "" });
    if (!r?.ok) return TXT.fallo;
    return yaAviso ? TXT.anotado : juntar(TXT.aviso, TXT.anotado);
  }
  if (_NO.test(dicho(texto)) && (ultimo.includes(TXT.oferta) || anotado)) {
    if (anotado) await cancelarAviso(contacto.tel);
    return TXT.noQuiere;
  }
  if (anotado) return TXT.yaAnotado;
  return juntar(yaAviso ? TXT.repite : TXT.aviso, oferta);
}

/** Después de la licencia, lo que Max dijo en esos días no puede confundirlo. */
export function sinCharlaDeLicencia(previo = [], ahora = Date.now()) {
  if (licenciaEnCurso(ahora)) return previo;
  const fijos = Object.values(TXT);
  return (previo || []).filter((m) => m.role !== "assistant" || !fijos.some((t) => String(m.content || "").replace("estamos cerrados", "estaremos cerrados").includes(t)));
}

// ── El día de la vuelta: mensaje a los que dijeron que sí ─────────────────────
let _sql = null;
function sql(strings, ...vals) {
  if (!_sql) _sql = neon(process.env.DATABASE_URL);
  return _sql(strings, ...vals);
}
async function cancelarAviso(tel) {
  if (!process.env.DATABASE_URL || !tel) return;
  try { await sql`update esperas set estado = 'cancelada' where telefono = ${aWaId(tel)} and item_id = ${ID_ESPERA} and estado = 'pendiente'`; }
  catch (e) { console.error("⚠ no pude cancelar el aviso de la vuelta:", e.message); }
}

export const textoVuelta = (nombre) =>
  `¡Hola ${nombre || "de nuevo"}! Ya volvimos de la licencia en La Casa del Cubreasiento. Nos habías pedido que te escribiéramos a la vuelta, así que estamos para atenderte. ¿En qué te podemos ayudar?`;

/** ¿Es hora de mandar? El día de la vuelta (y dos más, por si algo falló), de 9 a 18. */
export function horaDeAvisarVuelta(ahora = Date.now()) {
  const uy = new Date(ahora - 3 * 3600 * 1000);
  const dias = (Date.parse(uy.toISOString().slice(0, 10)) - Date.parse(LICENCIA.hasta)) / 86400000;
  return dias >= 1 && dias <= 3 && uy.getUTCHours() >= 9 && uy.getUTCHours() < 18;
}

/** Los que pidieron que les escribamos a la vuelta (GET /api/licencia y el envío). */
export async function anotadosVuelta() {
  if (!process.env.DATABASE_URL) return [];
  return await sql`select e.telefono, e.nombre, e.estado, e.creada, e.avisada_en, c.opt_in
    from esperas e left join clientes c on c.telefono = e.telefono
    where e.item_id = ${ID_ESPERA} order by e.creada`;
}

let _mandando = false;
export async function avisarVuelta(ahora = Date.now()) {
  if (_mandando || !horaDeAvisarVuelta(ahora) || !process.env.DATABASE_URL || !metaConfigurado()) return 0;
  _mandando = true;
  let n = 0;
  try {
    const filas = (await anotadosVuelta()).filter((f) => f.estado === "pendiente");
    for (const f of filas) {
      if (f.opt_in === false) { await cancelarAviso(f.telefono); continue; } // pidió la BAJA
      // Se marca ANTES de mandar: ante un reinicio, mejor uno de menos que dos veces.
      const mio = await sql`update esperas set estado = 'avisada', avisada_en = now()
        where telefono = ${f.telefono} and item_id = ${ID_ESPERA} and estado = 'pendiente' returning telefono`;
      if (!mio.length) continue;
      const nombre = String(f.nombre || "").replace(/\s+/g, " ").trim().slice(0, 40);
      const texto = textoVuelta(nombre);
      try {
        try {
          await enviarPlantillaMeta(f.telefono, PLANTILLA, "es", [{ type: "body", parameters: [{ type: "text", text: nombre || "de nuevo" }] }]);
        } catch (e) {
          console.log(`⚠ plantilla "${PLANTILLA}" falló (${e.message}): pruebo texto libre`);
          await enviarTextoMeta(f.telefono, texto);
        }
        agregar(f.telefono, "assistant", texto);
        n++;
      } catch (e) {
        console.error(`⚠ no pude avisar la vuelta a ${f.telefono}: ${e.message}`);
        await sql`update esperas set estado = 'pendiente', avisada_en = null where telefono = ${f.telefono} and item_id = ${ID_ESPERA}`;
      }
      await new Promise((r) => setTimeout(r, 300));
    }
    if (n) console.log(`🏖️ Vuelta de la licencia: les escribí a ${n} cliente(s).`);
  } catch (e) {
    console.error("⚠ aviso de vuelta de la licencia:", e.message);
  } finally { _mandando = false; }
  return n;
}
export function programarAvisoVuelta() {
  avisarVuelta();
  setInterval(() => avisarVuelta(), 10 * 60 * 1000);
}
