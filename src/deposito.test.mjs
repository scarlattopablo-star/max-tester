// Depósito: control de retiro con doble escaneo (demo para Rodrigo, 7 dic 2026).
process.env.DEPOSITO_FAKE = "1";
delete process.env.DATABASE_URL;
import test from "node:test";
import assert from "node:assert/strict";
const { leerCodigo, ventasDesdeOrdenes, buscarEnVentas, claveProducto, escanear, verificar, guardarLugar, listaVentas, _reiniciar } = await import("./deposito.js");

test("qué se escaneó: etiqueta de envío (barras o QR) o etiqueta de lugar", () => {
  assert.deepEqual(leerCodigo("44512345678"), { tipo: "envio", candidatos: ["44512345678"] });
  assert.deepEqual(leerCodigo('{"id":"44512345678","sender_id":164590340,"hash_code":"abc"}').candidatos[0], "44512345678");
  assert.deepEqual(leerCodigo("UBI:A-03"), { tipo: "lugar", lugar: "A-03" });
  assert.deepEqual(leerCodigo("a-03"), { tipo: "lugar", lugar: "A-03" });
  assert.equal(leerCodigo("hola").tipo, "desconocido");
  assert.equal(leerCodigo("").tipo, "nada");
});

test("un carrito (dos órdenes, un envío) es UNA venta con dos productos", () => {
  const o = (id, envio, sku) => ({ id, status: "paid", date_created: "2026-12-07T10:00:00Z", shipping: { id: envio }, order_items: [{ quantity: 1, item: { id: "MLU" + id, title: "P" + id, seller_sku: sku } }] });
  const v = ventasDesdeOrdenes([o(1, 900000000001, "A"), o(2, 900000000001, ""), o(3, 900000000002, "C"), { ...o(4, 900000000003, "D"), status: "cancelled" }]);
  assert.equal(v.length, 2);
  const carrito = v.find((x) => x.envio === "900000000001");
  assert.deepEqual(carrito.items.map((i) => i.clave), ["SKU:A", "ML:MLU2"]);
  assert.equal(buscarEnVentas(v, ["2"]).envio, "900000000001", "también se encuentra por número de orden");
  assert.equal(claveProducto({ sku: " abc-1 ", itemId: "MLU9" }), "SKU:ABC-1");
});

test("el flujo completo: escanear etiqueta → lugar → confirmar con el segundo escaneo", async () => {
  _reiniciar();
  const r = await escanear("44512345678");
  assert.equal(r.tipo, "venta");
  const item = r.venta.items[0];
  assert.equal(item.lugar, "", "todavía no tiene lugar asignado");
  assert.equal((await verificar(r.venta.id, item.clave, "UBI:A-01")).motivo, "sin_lugar");

  await guardarLugar(item.clave, "ubi:a-01", item.titulo);
  assert.equal((await escanear("44512345678")).venta.items[0].lugar, "A-01");

  const mal = await verificar(r.venta.id, item.clave, "UBI:B-07");
  assert.deepEqual([mal.ok, mal.motivo, mal.esperado, mal.leido], [false, "lugar_equivocado", "A-01", "B-07"]);

  const bien = await verificar(r.venta.id, item.clave, "UBI:A-01");
  assert.equal(bien.ok, true);
  assert.equal(bien.cerrada, true, "un solo producto: la venta queda cerrada");
  const lista = await listaVentas();
  assert.equal(lista.ventas.find((v) => v.id === r.venta.id).cerrada, true);
});

test("venta con dos productos: no se cierra hasta verificar los dos", async () => {
  _reiniciar();
  const { venta } = await escanear("44512345680");
  assert.equal(venta.items.length, 2);
  for (const [i, lugar] of [[0, "C-01"], [1, "C-02"]]) await guardarLugar(venta.items[i].clave, lugar);
  assert.equal((await verificar(venta.id, venta.items[0].clave, "C-01")).cerrada, false);
  assert.equal((await verificar(venta.id, venta.items[1].clave, "C-02")).cerrada, true);
});

test("escanear un lugar dice qué hay guardado ahí; un envío desconocido no inventa nada", async () => {
  _reiniciar();
  await guardarLugar("SKU:X1", "D-04", "Alfombra X");
  const l = await escanear("UBI:D-04");
  assert.deepEqual([l.tipo, l.lugar, l.productos.length], ["lugar", "D-04", 1]);
  assert.equal((await escanear("99999999999")).tipo, "no_encontrada");
});
