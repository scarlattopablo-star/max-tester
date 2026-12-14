// El detalle de publicaciones se pide de a 20. Si Mercado Libre rechaza un grupo
// (429), hay que reintentarlo; si no se completa, el sync falla en vez de dejar el
// catálogo recortado (14 dic 2026: Max decía "no llegaron" de las alfombras de Tesla).
import test from "node:test";
import assert from "node:assert/strict";
import { detallesDe, _ajustarReintento } from "./sync_ml.js";

const ids = Array.from({ length: 45 }, (_, i) => `MLU${1000 + i}`);
const item = (id) => ({ code: 200, body: { id, title: `Alfombra ${id}`, price: 3900, currency_id: "UYU", status: "active", available_quantity: 5, permalink: "https://x/" + id, pictures: [] } });
const json = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });

function conFetch(fn, cuerpo) {
  const real = globalThis.fetch;
  globalThis.fetch = fn;
  _ajustarReintento(1);
  return cuerpo().finally(() => { globalThis.fetch = real; _ajustarReintento(1500); });
}

test("un grupo rechazado con 429 se reintenta y el catálogo sale completo", async () => {
  let rechazos = 0;
  await conFetch(async (url) => {
    const u = String(url);
    if (!u.includes("/items?ids=")) return json(200, []);
    const grupo = new URL(u).searchParams.get("ids").split(",");
    if (grupo.includes("MLU1020") && rechazos < 2) { rechazos++; return json(429, { message: "too many requests" }); }
    return json(200, grupo.map(item));
  }, async () => {
    const { activos } = await detallesDe("tk", ids);
    assert.equal(activos.length, 45);
    assert.equal(rechazos, 2);
  });
});

test("si un grupo no se completa ni reintentando, falla entero (no devuelve un catálogo recortado)", async () => {
  await conFetch(async (url) => {
    const u = String(url);
    if (!u.includes("/items?ids=")) return json(200, []);
    const grupo = new URL(u).searchParams.get("ids").split(",");
    if (grupo.includes("MLU1020")) return json(429, { message: "too many requests" });
    return json(200, grupo.map(item));
  }, async () => {
    // (el camino "de a una" tampoco responde: /items/ID devuelve [] en este simulacro)
    await assert.rejects(() => detallesDe("tk", ids), /incompleto/);
  });
});

test("si ML da de baja el multiget (403 deprecated), se piden las publicaciones de a una", async () => {
  await conFetch(async (url) => {
    const u = String(url);
    if (u.includes("/items?ids=")) return json(403, { message: "Resource deprecated - client no longer allowed to consume this resource" });
    const m = u.match(/\/items\/(MLU\d+)\?/);
    if (m) return json(200, item(m[1]).body);
    return json(200, []);
  }, async () => {
    const { activos } = await detallesDe("tk", ids);
    assert.equal(activos.length, 45);
  });
});
