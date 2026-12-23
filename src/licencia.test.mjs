// Licencia del local 24/12/2026 al 11/01/2027 (Pablo, 23 dic 2026).
// Correr: node --test src/licencia.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { avisoLicencia, conAvisoLicencia, calendarioLocal, textoEnLicencia } from "./cerebro.js";
import { LICENCIA, licenciaEnCurso, AVISO_CUBREASIENTO_AL_EQUIPO, AVISO_CUBREASIENTO_YA_DERIVADO, AVISO_ENVIO, AVISO_ALFOMBRA_ENTRANDO, FRASE_CONSULTO } from "./config.js";
import { pausarAlDerivar } from "./avisos_equipo.js";

const uy = (y, m, d, h = 12) => Date.UTC(y, m - 1, d, h + 3);

test("avisa antes y durante, y se apaga solo el 12/01", () => {
  assert.equal(avisoLicencia(uy(2026, 12, 23)), LICENCIA.antes);
  assert.equal(avisoLicencia(uy(2026, 12, 24, 0)), LICENCIA.durante);
  assert.equal(avisoLicencia(uy(2027, 1, 11, 23)), LICENCIA.durante);
  assert.equal(avisoLicencia(uy(2027, 1, 12, 0)), null);
});

test("el calendario cierra del 24/12 al 11/01 y abre el 23/12 y el 12/01", () => {
  const cal = calendarioLocal(21, uy(2026, 12, 23));
  assert.deepEqual(cal.filter((c) => c.abre).map((c) => c.fecha), ["2026-12-23", "2027-01-12"]);
});

test("el aviso sale una sola vez por charla", () => {
  const t = uy(2026, 12, 23);
  const r = conAvisoLicencia("Hola, ¿en qué te ayudo?", [], t);
  assert.ok(r.endsWith(LICENCIA.antes));
  assert.equal(conAvisoLicencia("Sale $3.360.", [{ role: "assistant", content: r }], t), "Sale $3.360.");
  const propio = "Cerramos por licencia del 24/12 al 11/01.";
  assert.equal(conAvisoLicencia(propio, [], t), propio);
  assert.equal(conAvisoLicencia("", [], t), "");
  assert.equal(conAvisoLicencia("Hola", [], uy(2027, 1, 12)), "Hola");
});

const FIJOS = [AVISO_CUBREASIENTO_AL_EQUIPO, AVISO_CUBREASIENTO_YA_DERIVADO, AVISO_ENVIO, AVISO_ALFOMBRA_ENTRANDO, FRASE_CONSULTO,
  "¡Gracias! Un momento, que el equipo verifica el pago y te lo confirma enseguida.", "Son $5.990 y es entrega inmediata.",
  "Un asesor de ventas se comunicará con usted a la brevedad para coordinar."];
const derivo = [{ herramienta: "derivar_a_humano", input: { motivo: "otro", resumen: "Clio" }, resultado: { ok: true } }];
const vivo = { destinos: [{ numero: "…123", ok: true, ultimoOk: "2026-12-23T12:00:00.000Z" }] };

test("de licencia: nadie promete respuesta enseguida ni entrega inmediata, y Max no se pausa", () => {
  for (const t of [uy(2026, 12, 23, 19), uy(2026, 12, 28), uy(2027, 1, 11, 23)]) {
    assert.ok(licenciaEnCurso(t));
    for (const f of FIJOS) {
      const r = textoEnLicencia(f, t);
      assert.ok(!/brevedad|enseguida|inmediata/i.test(r), r);
      assert.match(r, /12\/01/);
    }
    assert.equal(pausarAlDerivar(derivo, vivo, t), false);
  }
});

test("el 12/01 (y hoy hasta el cierre) todo es EXACTAMENTE como siempre", () => {
  for (const t of [uy(2026, 12, 23, 17), uy(2027, 1, 12, 0), uy(2027, 1, 12), uy(2027, 3, 1)]) {
    assert.ok(!licenciaEnCurso(t));
    for (const f of FIJOS) assert.equal(textoEnLicencia(f, t), f);
    assert.equal(pausarAlDerivar(derivo, vivo, t), true);
  }
  assert.equal(conAvisoLicencia("Hola", [], uy(2027, 1, 12, 0)), "Hola");
  assert.ok(calendarioLocal(1, uy(2027, 1, 12))[0].abre);
});
