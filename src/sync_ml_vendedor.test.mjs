// 23 dic 2026: ML contesta 200 con la lista vacía al token de la aplicación aunque las
// publicaciones siguen activas. Se vuelve a pedir con el token del vendedor.
import test from "node:test";
import assert from "node:assert/strict";
import { listarIds } from "./sync_ml.js";

const json = (body, status = 200) => ({ ok: status < 300, status, json: async () => body });
async function conML(porToken, cuerpo) {
  const real = globalThis.fetch;
  globalThis.fetch = async (url, o) => {
    const ids = porToken[o.headers.Authorization.replace("Bearer ", "")]?.[new URL(url).searchParams.get("status")];
    return ids ? json({ paging: { total: ids.length }, results: ids }) : json({ message: "forbidden" }, 403);
  };
  try { return await cuerpo(); } finally { globalThis.fetch = real; }
}

test("lista vacía con la app: usa la del vendedor", async () => {
  await conML({ app: { active: [], paused: [] }, vend: { active: ["A", "B"], paused: ["C"] } }, async () => {
    assert.deepEqual(await listarIds("app", async () => "vend"), { idsAct: ["A", "B"], idsPau: ["C"], quien: "vendedor" });
  });
});

test("si la app trae publicaciones, no se toca el token del vendedor", async () => {
  await conML({ app: { active: ["A"], paused: [] } }, async () => {
    const r = await listarIds("app", async () => { throw new Error("no debería pedirse"); });
    assert.deepEqual(r, { idsAct: ["A"], idsPau: [], quien: "app" });
  });
});

test("sin token de vendedor, o rechazado, no explota y dice por qué", async () => {
  await conML({ app: { active: [], paused: ["C"] } }, async () => {
    assert.match((await listarIds("app", async () => null)).quien, /no hay token/);
    assert.match((await listarIds("app", async () => "vend")).quien, /403/);
    assert.match((await listarIds("app", async () => { throw new Error("vencido"); })).quien, /vencido/);
  });
});
