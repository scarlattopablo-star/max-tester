// Licencia 24/12/2026 al 11/01/2027: Max solo avisa y anota a quien quiera que le escriban.
import test from "node:test";
import assert from "node:assert/strict";
import { calendarioLocal } from "./cerebro.js";
import { licenciaEnCurso } from "./config.js";
import { responderEnLicencia, quiereAviso, sinCharlaDeLicencia, horaDeAvisarVuelta, textoVuelta, TXT, ID_ESPERA } from "./licencia.js";
import { pausarAlDerivar } from "./avisos_equipo.js";
import { maxVioUnComprobante } from "./ws_mensaje.js";

const uy = (y, m, d, h = 12, min = 0) => Date.UTC(y, m - 1, d, h + 3, min);
const HOY = uy(2026, 12, 23, 15);
const contacto = { tel: "59899000000", nombre: "Ana" };
function charla() {
  const previo = [], notas = [];
  const decir = async (texto, extra = {}) => {
    const r = await responderEnLicencia({ texto, previo, contacto, ...extra }, async (x) => { notas.push(x); return { ok: true }; }, HOY);
    previo.push({ role: "user", content: texto }, { role: "assistant", content: r });
    return r;
  };
  return { decir, notas, previo };
}

test("arranca el 23/12 a la tarde y se apaga solo el 12/01", () => {
  assert.ok(!licenciaEnCurso(uy(2026, 12, 23, 13)));
  for (const t of [uy(2026, 12, 23, 14), uy(2026, 12, 25), uy(2027, 1, 11, 23, 59)]) assert.ok(licenciaEnCurso(t));
  assert.ok(!licenciaEnCurso(uy(2027, 1, 12, 0)));
  assert.deepEqual(calendarioLocal(21, uy(2026, 12, 23)).filter((c) => c.abre).map((c) => c.fecha), ["2026-12-23", "2027-01-12"]);
});

test("pida lo que pida: avisa y ofrece escribirle; nunca precio ni pago", async () => {
  for (const t of ["Hola, precio de alfombra para Hilux?", "Quiero comprar una alfombra", "cubreasientos para gol", "pasame el link de pago", "necesito hablar con alguien", "[Contexto: vino de un anuncio] Hola"]) {
    const { decir, notas } = charla();
    const r = await decir(t);
    assert.equal(r, `${TXT.aviso}\n\n${TXT.oferta}`);
    assert.equal(notas.length, 0);
  }
});

test("el aviso lleva la frase y las fechas que pasó Pablo", async () => {
  assert.ok(TXT.aviso.includes("estaremos cerrados por licencia desde el 24/12 al 11/01/27"));
  assert.ok(TXT.repite.includes("estaremos cerrados por licencia desde el 24/12 al 11/01/27"));
  const r = await responderEnLicencia({ texto: "hola", contacto }, undefined, uy(2026, 12, 28));
  assert.ok(r.includes("estamos cerrados por licencia desde el 24/12 al 11/01/27"));
  assert.equal(sinCharlaDeLicencia([{ role: "assistant", content: r }], uy(2027, 1, 12)).length, 0);
});

test("dice que sí: queda anotado una vez; después no se le vuelve a ofrecer", async () => {
  const { decir, notas } = charla();
  await decir("Hola");
  assert.equal(await decir("Sí, por favor"), TXT.anotado);
  assert.deepEqual(notas, [{ telefono: "59899000000", itemId: ID_ESPERA, titulo: "vuelta de la licencia", nombre: "Ana" }]);
  assert.equal(await decir("gracias!"), TXT.yaAnotado);
  assert.equal(await decir("dale"), TXT.yaAnotado);
  assert.equal(notas.length, 1);
});

test("dice que no: se respeta, y si cambia de idea se anota", async () => {
  const { decir, notas } = charla();
  await decir("Hola");
  assert.equal(await decir("No, gracias"), TXT.noQuiere);
  assert.equal(await decir("y cuánto sale la alfombra?"), TXT.repite);
  assert.equal(notas.length, 0);
  assert.equal(await decir("bueno avisame"), TXT.anotado);
});

test("qué cuenta como un sí", () => {
  for (const t of ["si", "Sí", "SI!", "dale", "ok", "sí por favor", "bueno dale", "Si, avisame", "👍", "si me gustaria"]) assert.ok(quiereAviso(t, true), t);
  for (const t of ["no", "si tenes alfombra para gol?", "quiero una alfombra", "hola", "no me avisen", "cuanto sale"]) assert.ok(!quiereAviso(t, true), t);
  assert.ok(!quiereAviso("ok", false));
  assert.ok(quiereAviso("avisame cuando vuelvan", false));
});

test("sin teléfono (web) no ofrece; si la base falla no promete", async () => {
  assert.equal(await responderEnLicencia({ texto: "hola", canal: "web" }, undefined, HOY), TXT.aviso);
  const previo = [{ role: "assistant", content: `${TXT.aviso}\n\n${TXT.oferta}` }];
  assert.equal(await responderEnLicencia({ texto: "si", previo, contacto }, async () => ({ ok: false })), TXT.fallo);
});

test("comprobantes: se reciben, y una foto cualquiera no se da por pago", async () => {
  const { decir } = charla();
  assert.ok((await decir("", { conArchivo: true })).startsWith(TXT.archivo));
  assert.ok(!maxVioUnComprobante(`${TXT.archivo}\n\n${TXT.aviso}\n\n${TXT.oferta}`));
  assert.ok((await charla().decir("ya te transferí")).startsWith(TXT.pago));
});

test("a la vuelta: escribe el 12/01 desde las 9 y Max trabaja como siempre", () => {
  assert.ok(!horaDeAvisarVuelta(uy(2027, 1, 11, 12)));
  assert.ok(!horaDeAvisarVuelta(uy(2027, 1, 12, 8, 59)));
  assert.ok(horaDeAvisarVuelta(uy(2027, 1, 12, 9)));
  assert.ok(!horaDeAvisarVuelta(uy(2027, 1, 15, 12)));
  assert.match(textoVuelta("Ana"), /^¡Hola Ana! Ya volvimos/);
  const previo = [{ role: "user", content: "hola" }, { role: "assistant", content: TXT.yaAnotado }, { role: "assistant", content: textoVuelta("Ana") }];
  assert.equal(sinCharlaDeLicencia(previo, uy(2027, 1, 12)).length, 2);
  const derivo = [{ herramienta: "derivar_a_humano", input: {}, resultado: { ok: true } }];
  const vivo = { destinos: [{ ok: true, ultimoOk: "2026-12-23T12:00:00.000Z" }] };
  assert.equal(pausarAlDerivar(derivo, vivo, uy(2026, 12, 28)), false);
  assert.equal(pausarAlDerivar(derivo, vivo, uy(2027, 1, 12)), true);
});
