// LICENCIA DEL LOCAL: Max NO vende, solo avisa (Pablo, 23 dic 2026).
// Lo único que contesta es que estamos de licencia y que no se toman pedidos hasta la
// vuelta. Unas horas ofreció además escribirle al cliente el 12/01; Pablo lo sacó el mismo
// 23/12. A quien ya había dicho que sí se le cumple (avisarVuelta, más abajo).
//
// Mientras dura (licenciaEnCurso, config.js) contesta el CÓDIGO, sin pasar por la IA: así
// no puede cotizar, tomar un pedido ni pasar un link de pago. El 12/01 se apaga solo y
// Max vuelve a trabajar exactamente como antes.
import { neon } from "@neondatabase/serverless";
import "./env.js";
import { LICENCIA, licenciaEnCurso } from "./config.js";
import { aWaId, enviarPlantillaMeta, enviarTextoMeta, metaConfigurado } from "./meta_api.js";
import { agregar } from "./memoria.js";
import { dijoQueTransfirio } from "./ws_mensaje.js";

export const ID_ESPERA = `LICENCIA:${LICENCIA.hasta}`;
const PLANTILLA = "volvimos_licencia_max";

// La frase es la que pasó Pablo. Desde el 24/12 dice "estamos" (ver segunLaFecha).
const CERRADO = "estaremos cerrados por licencia desde el 24/12 al 11/01/27 y no se toman pedidos hasta la vuelta, el martes 12/01";
export const TXT = {
  aviso: `¡Hola! Gracias por escribir a La Casa del Cubreasiento. Te informamos que ${CERRADO}.`,
  repite: `Te recordamos que ${CERRADO}.`,
  archivo: "Recibí tu archivo y queda guardado para el equipo, que lo revisa a partir del 12/01.",
  pago: "Si ya hiciste un pago, mandame el comprobante por acá: queda guardado y el equipo lo revisa a partir del 12/01.",
};
// Todo lo que dijo Max en la licencia lleva alguna de estas marcas (las tres últimas, de
// cuando ofrecía escribir a la vuelta). El mensaje del 12/01 dice "de LA licencia": no entra.
const _DE_LICENCIA = /por licencia|a partir del 12\/01|quedaste anotado|no te escribimos|No pude anotarte/i;

/** Hoy "estaremos cerrados"; ya empezada la licencia, "estamos cerrados". */
export const segunLaFecha = (texto, ahora = Date.now()) =>
  new Date(ahora - 3 * 3600 * 1000).toISOString().slice(0, 10) >= LICENCIA.desde ? texto.replace("estaremos cerrados", "estamos cerrados") : texto;

/** Respuesta de Max mientras dura la licencia. `ahora` se inyecta en los tests. */
export function responderEnLicencia({ texto = "", previo = [], conArchivo = false }, ahora = Date.now()) {
  const yaAviso = (previo || []).some((m) => m.role === "assistant" && _DE_LICENCIA.test(String(m.content || "")));
  const pago = conArchivo ? TXT.archivo : dijoQueTransfirio(texto) ? TXT.pago : "";
  const aviso = yaAviso ? (pago ? "" : TXT.repite) : TXT.aviso;
  return segunLaFecha([pago, aviso].filter(Boolean).join("\n\n"), ahora);
}

/** Después de la licencia, lo que Max dijo en esos días no puede confundirlo. */
export function sinCharlaDeLicencia(previo = [], ahora = Date.now()) {
  if (licenciaEnCurso(ahora)) return previo;
  return (previo || []).filter((m) => m.role !== "assistant" || !_DE_LICENCIA.test(String(m.content || "")));
}

// ── El día de la vuelta: mensaje a los que YA habían dicho que sí ─────────────────────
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
