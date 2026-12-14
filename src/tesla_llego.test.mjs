// 9 dic 2026: Max avisaba "llegaron las alfombras de Tesla" y al cliente que contestaba
// le seguía diciendo que llegaban a mediados de noviembre y que no había precio.
process.env.CUBREASIENTOS_AL_EQUIPO = "0";
import test from "node:test";
import assert from "node:assert/strict";
const { actualizarCatalogo, productos } = await import("./catalogo_vivo.js");
const { preventaTesla, buscarPrecio } = await import("./cerebro.js");

const base = productos().filter((p) => !/tesla/i.test(p.n));
const M3 = { id: "MLU705623113", n: "Alfombra Bandeja Antiderrame Tesla Model 3 2026 Negro", p: 3900, img: "x.jpg", imgs: ["x.jpg"] };

test("sin publicación de Tesla la preventa sigue abierta, y ya no promete noviembre", () => {
  actualizarCatalogo(base, "prueba");
  const r = preventaTesla("alfombra tesla model 3", "tenes alfombras para tesla?");
  assert.equal(r?.preventa, "tesla");
  assert.doesNotMatch(r.mensaje, /noviembre/i);
});

test("con la del Model 3 publicada, la preventa se cierra y Max la cotiza del catálogo", () => {
  actualizarCatalogo([...base, M3], "prueba");
  assert.equal(preventaTesla("alfombra tesla model 3", "pasame precio para el model 3"), null);
  assert.equal(preventaTesla("", "alfombras para mi tesla"), null, "sin modelo: se busca en el catálogo");
  const res = buscarPrecio("alfombra tesla model 3");
  assert.equal(res[0]?.id ?? res[0]?.itemId, "MLU705623113", JSON.stringify(res.slice(0, 2)));
});

test("llegó el Model 3 pero piden Model Y: sigue en preventa, sin ofrecer la del 3", () => {
  actualizarCatalogo([...base, M3], "prueba");
  const r = preventaTesla("alfombra tesla model y", "tengo un tesla model y");
  assert.equal(r?.preventa, "tesla");
  assert.match(r.mensaje, /Model Y TODAVIA NO/);
});

test("Model 3 y Model Y no se mezclan y salen todas las opciones del modelo pedido", async () => {
  const { soloSuTesla } = await import("./cerebro.js");
  const todas = [
    { n: "Alfombra Bandeja Tesla Model 3 + Baul Bandeja Negro" }, { n: "Alfombra Bandeja 5d Premium Tesla Model Y Negro" },
    { n: "Alfombra  Bandeja 5d Premium Tesla Model 3 Negro" }, { n: "Alfombra Bandeja Antiderrame  Tesla Model Y 2026 Negro" },
    { n: "Alfombra Bandeja Antiderrame Tesla Model 3 2026 Negro" }, { n: "Alfombra Bandeja Tesla Model Y + Alfombra Baul Negro" },
  ];
  const y = soloSuTesla("alfombra tesla model y", todas);
  assert.equal(y.length, 3);
  assert.ok(y.every((x) => /model y/i.test(x.n)));
  const tres = soloSuTesla("alfombras para tesla modelo 3", todas);
  assert.equal(tres.length, 3);
  assert.ok(tres.every((x) => /model 3/i.test(x.n)));
  assert.equal(soloSuTesla("alfombras tesla", todas).length, 6);            // sin modelo: no se recorta
  assert.equal(soloSuTesla("tengo un tesla y quiero alfombras", todas).length, 6); // "y" conjunción
});
