// Licencia del local 24/12/2026 al 11/01/2027 (Pablo, 23 dic 2026).
// Correr: node --test src/licencia.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { avisoLicencia, conAvisoLicencia, calendarioLocal } from "./cerebro.js";
import { LICENCIA } from "./config.js";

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
