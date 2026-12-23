// Licencia 24/12/2026 al 11/01/2027: Max solo avisa. No vende ni ofrece nada.
import test from "node:test";
import assert from "node:assert/strict";
import { calendarioLocal } from "./cerebro.js";
import { licenciaEnCurso } from "./config.js";
import { responderEnLicencia, sinCharlaDeLicencia, horaDeAvisarVuelta, textoVuelta, TXT } from "./licencia.js";
import { pausarAlDerivar } from "./avisos_equipo.js";
import { maxVioUnComprobante } from "./ws_mensaje.js";

const uy = (y, m, d, h = 12, min = 0) => Date.UTC(y, m - 1, d, h + 3, min);
const HOY = uy(2026, 12, 23, 15);
function charla() {
  const previo = [];
  return (texto, extra = {}) => {
    const r = responderEnLicencia({ texto, previo, ...extra }, HOY);
    previo.push({ role: "user", content: texto }, { role: "assistant", content: r });
    return r;
  };
}

test("arranca el 23/12 a la tarde y se apaga solo el 12/01", () => {
  assert.ok(!licenciaEnCurso(uy(2026, 12, 23, 13)));
  for (const t of [uy(2026, 12, 23, 14), uy(2026, 12, 25), uy(2027, 1, 11, 23, 59)]) assert.ok(licenciaEnCurso(t));
  assert.ok(!licenciaEnCurso(uy(2027, 1, 12, 0)));
  assert.deepEqual(calendarioLocal(21, uy(2026, 12, 23)).filter((c) => c.abre).map((c) => c.fecha), ["2026-12-23", "2027-01-12"]);
});

test("pida lo que pida: solo el aviso, y después lo recuerda", () => {
  for (const t of ["Hola, precio de alfombra para Hilux?", "Quiero comprar una alfombra", "cubreasientos para gol", "pasame el link de pago", "necesito hablar con alguien", "[Contexto: vino de un anuncio] Hola"]) {
    const decir = charla();
    assert.equal(decir(t), TXT.aviso);
    for (const s of ["si", "avisame cuando vuelvan", "no gracias", "cuanto sale?"]) assert.equal(decir(s), TXT.repite);
  }
});

test("lleva la frase y las fechas de Pablo, y no ofrece escribirle a nadie", () => {
  for (const t of [TXT.aviso, TXT.repite]) {
    assert.ok(t.includes("estaremos cerrados por licencia desde el 24/12 al 11/01/27"));
    assert.ok(t.includes("no se toman pedidos hasta la vuelta"));
  }
  for (const t of Object.values(TXT)) assert.doesNotMatch(t, /\?|te escrib|anot|avisamos/i);
  assert.ok(responderEnLicencia({ texto: "hola" }, uy(2026, 12, 28)).includes("estamos cerrados por licencia desde el 24/12"));
});

test("a quien había dicho que sí también le contesta solo el aviso", () => {
  const previo = [{ role: "assistant", content: "¡Listo, quedaste anotado! El martes 12/01 te escribimos por acá para atenderte. ¡Felices fiestas!" }];
  assert.equal(responderEnLicencia({ texto: "gracias", previo }, HOY), TXT.repite);
});

test("comprobantes: se reciben, y una foto cualquiera no se da por pago", () => {
  assert.equal(charla()("", { conArchivo: true }), `${TXT.archivo}\n\n${TXT.aviso}`);
  assert.ok(!maxVioUnComprobante(`${TXT.archivo}\n\n${TXT.aviso}`));
  assert.ok(charla()("ya te transferí").startsWith(TXT.pago));
});

test("a la vuelta: cumple con los ya anotados y Max trabaja como siempre", () => {
  assert.ok(!horaDeAvisarVuelta(uy(2027, 1, 11, 12)));
  assert.ok(!horaDeAvisarVuelta(uy(2027, 1, 12, 8, 59)));
  assert.ok(horaDeAvisarVuelta(uy(2027, 1, 12, 9)));
  assert.ok(!horaDeAvisarVuelta(uy(2027, 1, 15, 12)));
  const previo = [{ role: "user", content: "hola" }, { role: "assistant", content: responderEnLicencia({ texto: "hola" }, uy(2026, 12, 28)) }, { role: "assistant", content: textoVuelta("Ana") }];
  assert.equal(sinCharlaDeLicencia(previo, uy(2027, 1, 12)).length, 2);
  const derivo = [{ herramienta: "derivar_a_humano", input: {}, resultado: { ok: true } }];
  const vivo = { destinos: [{ ok: true, ultimoOk: "2026-12-23T12:00:00.000Z" }] };
  assert.equal(pausarAlDerivar(derivo, vivo, uy(2026, 12, 28)), false);
  assert.equal(pausarAlDerivar(derivo, vivo, uy(2027, 1, 12)), true);
});
