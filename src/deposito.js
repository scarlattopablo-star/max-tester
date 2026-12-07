// DEPÓSITO — control de retiro con doble escaneo (demo para Rodrigo, 7 dic 2026).
//
// Idea de Rodrigo/Pablo: cuando entra una venta de Mercado Libre llega la etiqueta
// de envío. Se ESCANEA esa etiqueta con el celular → la app dice qué producto es y
// EN QUÉ LUGAR del depósito está guardado → la persona va, ESCANEA la etiqueta del
// lugar → si coincide queda verificado y recién ahí se puede cerrar.
//
// No hace falta código universal ni inventar nada: el código de barras de la
// etiqueta es el número de ENVÍO, y con la conexión de Mercado Libre que ya usa Max
// (token de usuario, ml_user.js) se llega a la venta y a sus productos con su SKU.
//
// Datos propios (Neon si hay DATABASE_URL; si no, en memoria):
//   · deposito_ubicacion: en qué lugar está cada producto (clave = SKU, o
//     publicación+variante si no tiene SKU).
//   · deposito_control: qué ventas ya se verificaron.
//
// Solo LEE de Mercado Libre. No toca publicaciones, stock ni envíos.
import "./env.js";
import { neon } from "@neondatabase/serverless";
import { tokenUsuario } from "./ml_user.js";
import { SELLER_ML_ID } from "./config.js";
import { productos, agotados } from "./catalogo_vivo.js";

const API = "https://api.mercadolibre.com";
const usaDB = !!process.env.DATABASE_URL;
let _sql = null;
function sql(strings, ...vals) {
  if (!_sql) _sql = neon(process.env.DATABASE_URL);
  return _sql(strings, ...vals);
}

// ── Qué se escaneó ───────────────────────────────────────────────────────────
// Las etiquetas de LUGAR las imprime esta app y dicen "UBI:A-03".
const PREFIJO_LUGAR = "UBI:";
export const normLugar = (s) => String(s || "").toUpperCase().replace(/^UBI:/, "").replace(/[^A-Z0-9-]/g, "").slice(0, 20);

/** Interpreta el texto leído por la cámara.
 *  · etiqueta de lugar → { tipo: "lugar", lugar }
 *  · etiqueta de envío → { tipo: "envio", candidatos: [números] }  (el código de barras
 *    es el número de envío; el QR de la etiqueta es un JSON con "id") */
export function leerCodigo(texto) {
  const t = String(texto || "").trim();
  if (!t) return { tipo: "nada" };
  if (t.toUpperCase().startsWith(PREFIJO_LUGAR)) return { tipo: "lugar", lugar: normLugar(t) };
  const candidatos = [];
  try {
    const j = JSON.parse(t);
    for (const k of ["id", "shipment_id", "shipping_id", "order_id", "pack_id"]) if (j && j[k]) candidatos.push(String(j[k]).replace(/\D/g, ""));
  } catch { /* no es JSON: es el código de barras pelado */ }
  for (const m of t.match(/\d{9,}/g) || []) candidatos.push(m);
  const unicos = [...new Set(candidatos.filter(Boolean))];
  if (unicos.length) return { tipo: "envio", candidatos: unicos };
  // Un lugar tipeado a mano sin el prefijo ("a-03").
  if (/^[a-z]{1,3}-?\d{1,3}$/i.test(t)) return { tipo: "lugar", lugar: normLugar(t) };
  return { tipo: "desconocido" };
}

// ── Ventas de Mercado Libre ──────────────────────────────────────────────────
const fotoDe = (itemId) => {
  const p = [...productos(), ...agotados()].find((x) => x.id === itemId);
  return p?.img || "";
};

/** Clave con la que se guarda el lugar de un producto: el SKU si tiene, y si no la
 *  publicación + variante. */
export const claveProducto = ({ sku, itemId, variationId }) =>
  sku ? `SKU:${String(sku).trim().toUpperCase()}` : `ML:${itemId}${variationId ? `:${variationId}` : ""}`;

/** Convierte las órdenes de orders/search en ventas por ENVÍO (un carrito con varios
 *  productos son varias órdenes con el mismo envío). PURA: se puede testear. */
export function ventasDesdeOrdenes(ordenes = []) {
  const porEnvio = new Map();
  for (const o of ordenes) {
    if (!o || o.status === "cancelled") continue;
    const envio = String(o.shipping?.id || "");
    const id = envio || `orden-${o.id}`;
    let v = porEnvio.get(id);
    if (!v) {
      v = { id, envio, ordenes: [], pack: o.pack_id ? String(o.pack_id) : "", fecha: o.date_created, items: [] };
      porEnvio.set(id, v);
    }
    v.ordenes.push(String(o.id));
    if (o.date_created && o.date_created < v.fecha) v.fecha = o.date_created;
    for (const oi of o.order_items || []) {
      const it = oi.item || {};
      const item = {
        itemId: String(it.id || ""),
        variationId: it.variation_id ? String(it.variation_id) : "",
        titulo: it.title || "?",
        variante: (it.variation_attributes || []).map((a) => `${a.name}: ${a.value_name}`).join(" · "),
        sku: String(it.seller_sku || it.seller_custom_field || "").trim(),
        cantidad: Number(oi.quantity) || 1,
        img: fotoDe(String(it.id || "")),
      };
      item.clave = claveProducto(item);
      v.items.push(item);
    }
  }
  return [...porEnvio.values()].sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
}

// Ventas de ejemplo para probar la app sin Mercado Libre (DEPOSITO_FAKE=1, solo local).
const _fake = () => ventasDesdeOrdenes([
  { id: 2000020051480602, status: "paid", date_created: new Date(Date.now() - 3600e3).toISOString(), shipping: { id: 44512345678 },
    order_items: [{ quantity: 1, item: { id: "MLU1", title: "Alfombra Bandeja 5d Omoda E5 Calidad Premium", seller_sku: "ALF-OMODA-5D" } }] },
  { id: 2000020048814528, status: "paid", date_created: new Date(Date.now() - 7200e3).toISOString(), shipping: { id: 44512345679 },
    order_items: [{ quantity: 2, item: { id: "MLU2", title: "Cubrevolante Cuero Saveiro/Polo/Up/Gol", seller_sku: "", variation_id: 99, variation_attributes: [{ name: "Color", value_name: "Negro" }] } }] },
  { id: 2000020048185432, status: "paid", date_created: new Date(Date.now() - 9000e3).toISOString(), shipping: { id: 44512345680 }, pack_id: 2000009999,
    order_items: [{ quantity: 1, item: { id: "MLU3", title: "Alfombra Montana Bandeja Negro", seller_sku: "ALF-MONTANA" } }] },
  { id: 2000020048185433, status: "paid", date_created: new Date(Date.now() - 9000e3).toISOString(), shipping: { id: 44512345680 }, pack_id: 2000009999,
    order_items: [{ quantity: 1, item: { id: "MLU4", title: "Alfombra Baúl Montana", seller_sku: "ALF-MONTANA-BAUL" } }] },
]);

let _cache = { t: 0, ventas: [] };
const CACHE_MS = 60 * 1000;
const DIAS = 10;
const TOPE = 400;

/** Ventas de los últimos días, agrupadas por envío. { autorizado, ventas } */
export async function ventasRecientes({ fresco = false } = {}) {
  if (process.env.DEPOSITO_FAKE === "1") return { autorizado: true, ventas: _fake() };
  if (!fresco && Date.now() - _cache.t < CACHE_MS) return { autorizado: true, ventas: _cache.ventas };
  const tk = await tokenUsuario();
  if (!tk) return { autorizado: false, ventas: [] };
  const desde = new Date(Date.now() - DIAS * 86400e3).toISOString();
  const ordenes = [];
  for (let offset = 0; offset < TOPE; offset += 50) {
    const url = new URL(`${API}/orders/search`);
    url.searchParams.set("seller", SELLER_ML_ID);
    url.searchParams.set("order.date_created.from", desde);
    url.searchParams.set("sort", "date_desc");
    url.searchParams.set("limit", "50");
    url.searchParams.set("offset", String(offset));
    const r = await fetch(url, { headers: { Authorization: `Bearer ${tk}` } });
    const body = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`orders/search ML: ${body.message || body.error || r.status}`);
    const res = Array.isArray(body.results) ? body.results : [];
    ordenes.push(...res.filter((o) => o.status === "paid"));
    if (res.length < 50) break;
  }
  _cache = { t: Date.now(), ventas: ventasDesdeOrdenes(ordenes) };
  return { autorizado: true, ventas: _cache.ventas };
}

/** Busca la venta de un código escaneado: por número de envío, de orden o de carrito. */
export function buscarEnVentas(ventas, candidatos = []) {
  for (const c of candidatos) {
    const v = ventas.find((x) => x.envio === c || x.ordenes.includes(c) || x.pack === c);
    if (v) return v;
  }
  return null;
}

// Si el envío no está entre las ventas recientes, se le pregunta a ML directo.
async function ventaPorEnvioDirecto(envio) {
  const tk = await tokenUsuario();
  if (!tk) return null;
  try {
    const r = await fetch(`${API}/shipments/${envio}/items`, { headers: { Authorization: `Bearer ${tk}`, "x-format-new": "true" } });
    if (!r.ok) return null;
    const items = await r.json();
    const ids = [...new Set((Array.isArray(items) ? items : []).map((i) => i.order_id).filter(Boolean))];
    const ordenes = [];
    for (const id of ids.slice(0, 10)) {
      const ro = await fetch(`${API}/orders/${id}`, { headers: { Authorization: `Bearer ${tk}` } });
      if (ro.ok) { const o = await ro.json(); ordenes.push({ ...o, shipping: { id: envio } }); }
    }
    return ventasDesdeOrdenes(ordenes)[0] || null;
  } catch { return null; }
}

// ── Lugares y control (Neon o memoria) ───────────────────────────────────────
const memLugares = new Map();  // clave -> { lugar, titulo }
const memControl = new Map();  // ventaId -> { ok: [claves], cuando }
let listo = false;
async function tablas() {
  if (listo || !usaDB) return;
  await sql`create table if not exists deposito_ubicacion (clave text primary key, lugar text not null, titulo text default '', actualizado timestamptz default now())`;
  await sql`create table if not exists deposito_control (venta text primary key, verificados jsonb not null default '[]', cerrada boolean default false, cuando timestamptz default now())`;
  listo = true;
}

export async function lugares() {
  if (!usaDB) return [...memLugares.entries()].map(([clave, v]) => ({ clave, ...v }));
  await tablas();
  return (await sql`select clave, lugar, titulo from deposito_ubicacion order by lugar, titulo`);
}
export async function guardarLugar(clave, lugar, titulo = "") {
  const l = normLugar(lugar);
  if (!clave || !l) return { ok: false, motivo: "faltan datos" };
  if (!usaDB) memLugares.set(clave, { lugar: l, titulo });
  else {
    await tablas();
    await sql`insert into deposito_ubicacion (clave, lugar, titulo) values (${clave}, ${l}, ${titulo})
      on conflict (clave) do update set lugar = ${l}, titulo = ${titulo}, actualizado = now()`;
  }
  return { ok: true, clave, lugar: l };
}
async function controles() {
  if (!usaDB) return new Map([...memControl.entries()]);
  await tablas();
  const rows = await sql`select venta, verificados, cerrada, cuando from deposito_control where cuando > now() - interval '30 days'`;
  return new Map(rows.map((r) => [r.venta, { ok: r.verificados || [], cerrada: !!r.cerrada, cuando: r.cuando }]));
}
async function guardarControl(venta, ok, cerrada) {
  if (!usaDB) { memControl.set(venta, { ok, cerrada, cuando: new Date().toISOString() }); return; }
  await tablas();
  await sql`insert into deposito_control (venta, verificados, cerrada) values (${venta}, ${JSON.stringify(ok)}, ${cerrada})
    on conflict (venta) do update set verificados = ${JSON.stringify(ok)}, cerrada = ${cerrada}, cuando = now()`;
}

/** Le pega a cada venta el lugar de sus productos y qué ya está verificado. */
export function conEstado(venta, mapaLugares, control) {
  const c = control || { ok: [], cerrada: false };
  const items = venta.items.map((i) => ({ ...i, lugar: mapaLugares.get(i.clave)?.lugar || "", verificado: c.ok.includes(i.clave) }));
  return { ...venta, items, cerrada: !!c.cerrada || (items.length > 0 && items.every((i) => i.verificado)) };
}

export async function listaVentas(opts) {
  const { autorizado, ventas } = await ventasRecientes(opts);
  const mapa = new Map((await lugares()).map((l) => [l.clave, l]));
  const ctrl = await controles();
  return { autorizado, ventas: ventas.map((v) => conEstado(v, mapa, ctrl.get(v.id))) };
}

/** Escaneo de una etiqueta. Devuelve la venta (con lugares) o el lugar leído. */
export async function escanear(texto) {
  const leido = leerCodigo(texto);
  if (leido.tipo === "lugar") {
    const todos = await lugares();
    return { tipo: "lugar", lugar: leido.lugar, productos: todos.filter((l) => l.lugar === leido.lugar) };
  }
  if (leido.tipo !== "envio") return { tipo: "desconocido" };
  const { autorizado, ventas } = await ventasRecientes();
  if (!autorizado) return { tipo: "sin_ml" };
  let v = buscarEnVentas(ventas, leido.candidatos);
  if (!v) v = buscarEnVentas((await ventasRecientes({ fresco: true })).ventas, leido.candidatos);
  if (!v && process.env.DEPOSITO_FAKE !== "1") {
    for (const c of leido.candidatos) { v = await ventaPorEnvioDirecto(c); if (v) break; }
  }
  if (!v) return { tipo: "no_encontrada", candidatos: leido.candidatos };
  const mapa = new Map((await lugares()).map((l) => [l.clave, l]));
  return { tipo: "venta", venta: conEstado(v, mapa, (await controles()).get(v.id)) };
}

/** Segundo escaneo: ¿el lugar leído es donde está guardado ese producto? */
export async function verificar(ventaId, clave, lugarLeido) {
  const { ventas } = await ventasRecientes();
  const v = ventas.find((x) => x.id === String(ventaId));
  if (!v) return { ok: false, motivo: "venta_no_encontrada" };
  const item = v.items.find((i) => i.clave === clave);
  if (!item) return { ok: false, motivo: "producto_no_es_de_la_venta" };
  const mapa = new Map((await lugares()).map((l) => [l.clave, l]));
  const esperado = mapa.get(clave)?.lugar || "";
  const leido = normLugar(leerCodigo(lugarLeido).lugar || lugarLeido);
  if (!esperado) return { ok: false, motivo: "sin_lugar", leido };
  if (leido !== esperado) return { ok: false, motivo: "lugar_equivocado", esperado, leido };
  const c = (await controles()).get(v.id) || { ok: [] };
  const ok = [...new Set([...c.ok, clave])];
  const cerrada = v.items.every((i) => ok.includes(i.clave));
  await guardarControl(v.id, ok, cerrada);
  return { ok: true, esperado, cerrada, venta: conEstado(v, mapa, { ok, cerrada }) };
}

// Para las pruebas.
export function _reiniciar() { memLugares.clear(); memControl.clear(); _cache = { t: 0, ventas: [] }; }
