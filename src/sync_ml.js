// Sincronización AUTOMÁTICA del catálogo con la API oficial de Mercado Libre.
// Mantiene a Max al día con precios, stock, altas y bajas de publicaciones.
//
// Usa el grant "client_credentials" (token de aplicación, sin OAuth de usuario).
// Método principal (soportado hoy): /users/{seller}/items/search -> IDs de las
// publicaciones ACTIVAS del vendedor, y luego el multiget /items?ids=... para
// traer título, precio, foto y stock. Como respaldo, intenta la vieja búsqueda
// pública /sites/MLU/search?seller_id (que ML restringió y suele dar 403).
//
// Credenciales necesarias (variables de entorno, .env local / Environment en Render):
//   ML_CLIENT_ID     -> App ID de la aplicación creada en developers.mercadolibre.com
//   ML_CLIENT_SECRET -> Secret key de esa aplicación
// Sin credenciales, la sincronización se salta (el bot sigue con el snapshot).
import "./env.js";
import { productos, actualizarCatalogo, infoCatalogo, iniciarEsperaSync, marcarCatalogoFresco } from "./catalogo_vivo.js";
import { SELLER_ML_ID, DEMORAS_MANUALES } from "./config.js";
import { tokenUsuario } from "./ml_user.js";

const API = "https://api.mercadolibre.com";
const SITE = "MLU"; // Uruguay

export function haySyncML() {
  return !!(process.env.ML_CLIENT_ID && process.env.ML_CLIENT_SECRET);
}

// Resultado de la última sincronización (para diagnosticar en vivo vía /api/estado).
let _ultima = { ok: null, motivo: "todavía no corrió", cuando: null, cantidad: 0 };
export function ultimaSync() {
  return _ultima;
}
function ahora() {
  return new Date().toISOString().slice(0, 19).replace("T", " ");
}

// ── Token de aplicación (dura 6 h; lo cacheamos y renovamos solo) ──
let _token = null;
let _tokenVence = 0;
async function tokenApp() {
  if (_token && Date.now() < _tokenVence - 60_000) return _token;
  const res = await fetch(`${API}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: process.env.ML_CLIENT_ID,
      client_secret: process.env.ML_CLIENT_SECRET,
    }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.access_token) throw new Error(`token ML: ${body.message || body.error || res.status}`);
  _token = body.access_token;
  _tokenVence = Date.now() + (body.expires_in || 21600) * 1000;
  return _token;
}

// ── STOCK EN VIVO de UNA publicación (pedido de Pablo, 5 oct 2026) ──
// El catálogo se sincroniza cada media hora. Si Rodrigo repone una alfombra en ML,
// durante ese rato Max la seguía viendo agotada. Antes de decirle al cliente que
// "está entrando", se le pregunta a ML en el momento.
// Devuelve las unidades disponibles (0 si está pausada o en cero) o null si no se
// pudo saber (sin credenciales, ML caído): con null se sigue como estaba.
export async function stockEnVivo(id) {
  if (!haySyncML() || !id) return null;
  try {
    const tk = await tokenApp();
    const res = await fetch(`${API}/items?ids=${encodeURIComponent(id)}&attributes=id,status,available_quantity`, {
      headers: { Authorization: `Bearer ${tk}` },
    });
    const body = await res.json().catch(() => null);
    const it = Array.isArray(body) ? body[0]?.body : null;
    if (!it) return null;
    return it.status === "active" ? Math.max(0, Number(it.available_quantity) || 0) : 0;
  } catch {
    return null;
  }
}

// ── DISPONIBILIDAD: ¿este artículo es de ENTREGA INMEDIATA o A PEDIDO? ──
// Pedido de Pablo (2 sep 2026): activó publicaciones que se venden pero que recién
// están disponibles a los 21 días, y Max las cotizaba como si estuvieran en el local.
//
// En Mercado Libre ese plazo es el "tiempo de fabricación / disponibilidad de stock":
// viaja en `sale_terms` con id MANUFACTURING_TIME, normalmente así:
//   { id: "MANUFACTURING_TIME", value_name: "21 días",
//     value_struct: { number: 21, unit: "días" } }
// Se lee de las dos formas (la estructurada y el texto) porque ML no siempre manda
// las dos, y también se mira `attributes` por si la publicación lo trae ahí.
// Devuelve los DÍAS (entero > 0) o 0 si el artículo está listo para entregar.
export function diasDeDisponibilidad(item) {
  // Lo cargado a mano en config.js manda sobre lo que diga ML (escotilla para las
  // publicaciones que se venden a pedido pero en ML quedaron sin declararlo).
  const idNum = String(item?.id || "").replace(/\D/g, "");
  for (const [clave, dias] of Object.entries(DEMORAS_MANUALES || {})) {
    if (String(clave).replace(/\D/g, "") === idNum && idNum) return Math.max(0, Math.round(Number(dias) || 0));
  }
  const campos = [...(item?.sale_terms || []), ...(item?.attributes || [])];
  const term = campos.find((t) => String(t?.id || "").toUpperCase() === "MANUFACTURING_TIME");
  if (!term) return 0;
  const num = Number(term.value_struct?.number ?? term.values?.[0]?.struct?.number);
  const unidad = String(term.value_struct?.unit || term.values?.[0]?.struct?.unit || term.value_name || "").toLowerCase();
  if (Number.isFinite(num) && num > 0) return _aDias(num, unidad);
  // Sin dato estructurado: se lee el texto ("21 días", "48 horas", "3 días hábiles").
  const txt = String(term.value_name || term.values?.[0]?.name || "").toLowerCase();
  const m = /(\d+)\s*(h|d|s|m)/.exec(txt);
  if (!m) return 0;
  return _aDias(Number(m[1]), txt);
}

// Pasa a DÍAS lo que ML exprese en horas, semanas o meses. Las horas se redondean
// para arriba: "48 horas" son 2 días y "12 horas" es 1, nunca 0 (0 sería decirle al
// cliente que se lo lleva puesto).
function _aDias(numero, unidad) {
  const n = Math.max(0, Number(numero) || 0);
  if (!n) return 0;
  // ⚠️ La "h" suelta se busca pegada al número ("48 hs"). Con \bh\b sola, el
  // acento de "3 días hábiles" abre un borde de palabra y la h de "hábiles"
  // matcheaba: ese plazo se convertía en 1 día en vez de 3.
  if (/hora|hour|\d\s*h(s|rs)?\b/.test(unidad)) return Math.max(1, Math.ceil(n / 24));
  if (/semana|week/.test(unidad)) return Math.round(n * 7);
  if (/mes|month/.test(unidad)) return Math.round(n * 30);
  return Math.round(n); // días (hábiles o corridos: ML no distingue en este campo)
}

// Mapea un item de ML al formato del catálogo {n, p, l, img, imgs?, usd?, u?, v?}.
// precio = { venta, lista } resuelto desde /prices (incluye promociones activas).
// Si no se pudo obtener, cae al price/original_price del item (puede NO traer la promo).
function mapItem(it, precio) {
  const venta = precio ? precio.venta : Math.round(Number(it.price) || 0);
  const lista = precio ? precio.lista : (it.original_price ? Math.round(Number(it.original_price)) : null);
  if (!venta || !it.title) return null;
  const img = String(it.thumbnail || "").replace(/^http:/, "https:");
  // El `id` de la publicación es lo que ata una ESPERA ("avisame cuando llegue")
  // a un producto concreto: sin él no se puede saber que volvió el mismo artículo.
  const out = { id: String(it.id || ""), n: it.title, p: venta, l: lista && lista > venta ? lista : null, img };
  // Todas las fotos de la publicación (la web arma una galería con estas).
  if (Array.isArray(it.pictures) && it.pictures.length) {
    out.imgs = it.pictures
      .map((p) => String(p.secure_url || p.url || "").replace(/^http:/, "https:"))
      .filter(Boolean);
  }
  // DÍAS de disponibilidad (0 = entrega inmediata). Es lo que hace que Max avise
  // "se hace a pedido, está disponible en X días" antes de cerrar la venta.
  const dias = diasDeDisponibilidad(it);
  if (dias > 0) out.d = dias;
  if (it.currency_id === "USD") out.usd = 1;
  if (it.permalink) out.u = String(it.permalink).replace(/^http:/, "https:"); // link a la publicación de ML
  // Variaciones (colores): la web muestra selector y el stock se baja por variación.
  if (Array.isArray(it.variations) && it.variations.length) {
    out.v = it.variations.map((x) => {
      const c = (x.attribute_combinations || []).find((a) => a.id === "COLOR" || a.name === "Color");
      return { id: String(x.id), c: c?.value_name || "Único", s: Number(x.available_quantity) || 0 };
    });
  }
  return out;
}

// Precio REAL que ve el comprador en ML (incluye PROMOCIONES activas, que NO
// siempre vienen en item.price). Se consulta /items/{id}/prices: la venta es la
// "promotion" vigente si existe, sino el "standard"; el tachado es el de lista
// cuando hay promo. Devuelve { venta, lista|null } o null si no se pudo.
async function precioReal(tk, id) {
  try {
    const res = await fetch(`${API}/items/${id}/prices`, { headers: { Authorization: `Bearer ${tk}` } });
    if (!res.ok) return null;
    const body = await res.json().catch(() => ({}));
    const std = (body.prices || []).find((p) => p.type === "standard");
    const now = Date.now();
    const promo = (body.prices || []).find(
      (p) =>
        p.type === "promotion" &&
        (!p.conditions?.start_time || Date.parse(p.conditions.start_time) <= now) &&
        (!p.conditions?.end_time || Date.parse(p.conditions.end_time) >= now)
    );
    const base = std ? Math.round(Number(std.amount) || 0) : 0;
    if (promo) {
      const venta = Math.round(Number(promo.amount) || 0);
      const tachado = Math.round(Number(promo.regular_amount) || base || 0);
      if (venta) return { venta, lista: tachado > venta ? tachado : null };
    }
    if (base) return { venta: base, lista: null };
    return null;
  } catch {
    return null;
  }
}

// Resuelve los precios reales de muchos items con concurrencia limitada
// (rápido sin saturar la API de ML).
async function preciosReales(tk, ids) {
  const mapa = new Map();
  const CONC = 8;
  for (let i = 0; i < ids.length; i += CONC) {
    const grupo = ids.slice(i, i + CONC);
    const res = await Promise.all(grupo.map((id) => precioReal(tk, id)));
    grupo.forEach((id, j) => { if (res[j]) mapa.set(id, res[j]); });
  }
  return mapa;
}

// Quita repetidos por título (algunas publicaciones se duplican).
function dedup(items) {
  const out = [];
  const vistos = new Set();
  for (const m of items) {
    const clave = (m.n || "").toLowerCase().trim();
    if (!clave || vistos.has(clave)) continue;
    vistos.add(clave);
    out.push(m);
  }
  return out;
}

// ── Método principal: IDs de las publicaciones del vendedor, por estado ──
// `estado` = "active" (las que se venden) o "paused" (las caídas: agotadas o
// pausadas a mano, que son las que un cliente puede pedir que le avisemos).
async function idsPorEstado(tk, estado = "active") {
  const ids = [];
  let total = Infinity;
  for (let offset = 0; offset < Math.min(total, 1000); offset += 100) {
    const url = `${API}/users/${SELLER_ML_ID}/items/search?status=${estado}&limit=100&offset=${offset}`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${tk}` } });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`items/search ${res.status}: ${body.message || body.error || ""}`);
    total = body.paging?.total ?? 0;
    const batch = body.results || [];
    ids.push(...batch);
    if (batch.length < 100) break;
  }
  return ids;
}

// Activas + pausadas. Desde el 23 dic 2026 ML le contesta 200 con la lista VACÍA al
// token de la aplicación (y ese día también al del vendedor: figuraban todas pausadas). Si pasa, se
// vuelve a pedir con el token del VENDEDOR. `quien` sale en /api/estado.
export async function listarIds(tk, tokenVendedor = tokenUsuario) {
  const listar = (t) => Promise.all([
    idsPorEstado(t, "active"),
    // Que falle el listado de pausados NO puede voltear el sync entero: en el
    // peor caso nos quedamos sin agotados nuevos, pero el catálogo se actualiza.
    idsPorEstado(t, "paused").catch((e) => {
      console.error("⚠ No pude listar las publicaciones pausadas:", e.message);
      return [];
    }),
  ]);
  const [idsAct, idsPau] = await listar(tk);
  if (idsAct.length) return { idsAct, idsPau, quien: "app" };
  let tkV = null;
  try { tkV = await tokenVendedor(); } catch (e) { return { idsAct, idsPau, quien: `app; el del vendedor falló: ${e.message}` }; }
  if (!tkV) return { idsAct, idsPau, quien: "app; no hay token de vendedor vigente" };
  try {
    const [a, p] = await listar(tkV);
    return { idsAct: a, idsPau: p.length ? p : idsPau, quien: "vendedor" };
  } catch (e) {
    return { idsAct, idsPau, quien: `app; con el del vendedor: ${e.message}` };
  }
}

// ── Detalle (título, fotos, stock) de cada publicación, de a 20 (multiget) ──
// Devuelve DOS listas:
//   activos  → se pueden vender hoy (status active y stock > 0). Es el catálogo.
//   agotados → existen pero no se pueden comprar (pausadas, o activas en cero).
// Antes las caídas se tiraban a la basura, y por eso Max no podía distinguir
// "se agotó" de "no trabajamos ese modelo".
let _esperaReintento = 1500; // ms antes del primer reintento (se duplica en cada uno)
export function _ajustarReintento(ms) { _esperaReintento = ms; }
export async function detallesDe(tk, ids) {
  const vendibles = [];
  const caidos = [];
  const ATTRS = "id,title,price,original_price,currency_id,thumbnail,pictures,available_quantity,status,permalink,variations,sale_terms";
  // Cada grupo se REINTENTA si Mercado Libre lo rechaza (429 por exceso de pedidos,
  // 5xx, respuesta rota). Antes un grupo fallido se salteaba en silencio y el
  // catálogo quedaba recortado: el 14 dic 2026 bajó de ~265 a 80 y después a 40
  // publicaciones, y Max decía "todavía no llegaron" de alfombras que se estaban
  // vendiendo (las de Tesla). Si ni reintentando se completa, el sync FALLA entero
  // y se sigue con el catálogo anterior: mejor media hora viejo que incompleto.
  // Tres caminos, en orden, porque Mercado Libre le fue cerrando recursos al token
  // de la APLICACIÓN (14 dic 2026: "403 Resource deprecated - client no longer
  // allowed to consume this resource" en el multiget):
  //   1) multiget con el token de la aplicación (el de siempre)
  //   2) multiget con el token del VENDEDOR (la cuenta conectada en /api/ml/conectar)
  //   3) cada publicación por separado (/items/ID), con el token que funcione
  const tkUsuario = await tokenUsuario().catch(() => null);
  const tokens = [tk, tkUsuario].filter(Boolean);
  let camino = 0; // el que funcionó la última vez: se arranca por ahí
  const pedir = async (url, t) => {
    let ultimo = "";
    for (let intento = 0; intento < 4; intento++) {
      if (intento) await new Promise((r) => setTimeout(r, _esperaReintento * 2 ** (intento - 1)));
      try {
        const res = await fetch(url, { headers: { Authorization: `Bearer ${t}` } });
        const body = await res.json().catch(() => null);
        if (res.ok && body) return { body };
        ultimo = `${res.status} ${body?.message || body?.error || ""}`.trim();
        if (res.status !== 429 && res.status < 500) break; // 401/403/404: reintentar no lo arregla
      } catch (e) {
        ultimo = String(e.message || e);
      }
    }
    return { error: ultimo };
  };
  const multiget = async (grupo, t) => {
    const r = await pedir(`${API}/items?ids=${grupo.join(",")}&attributes=${ATTRS}`, t);
    if (r.error) return r;
    // Un grupo "bueno" con publicaciones adentro en 403/429/5xx también es incompleto.
    const malas = Array.isArray(r.body) ? r.body.filter((w) => w && (w.code === 403 || w.code >= 429)) : null;
    if (!malas) return { error: "respuesta rota" };
    if (malas.length) return { error: `${malas[0].code} dentro del grupo` };
    return r;
  };
  const deAUna = async (grupo, t) => {
    const out = [];
    let fallas = 0, ultimo = "";
    for (let k = 0; k < grupo.length; k += 5) {
      const res = await Promise.all(grupo.slice(k, k + 5).map((id) => pedir(`${API}/items/${id}?attributes=${ATTRS}`, t)));
      for (const r of res) {
        if (r.error || !r.body?.id) { fallas++; ultimo = r.error || "sin datos"; } else out.push({ code: 200, body: r.body });
      }
    }
    // Alguna suelta puede faltar (publicación borrada); un grupo casi entero caído, no.
    if (fallas > Math.max(1, grupo.length * 0.1)) return { error: ultimo };
    return { body: out };
  };
  const caminos = [];
  for (const t of tokens) caminos.push((g) => multiget(g, t));
  for (const t of [...tokens].reverse()) caminos.push((g) => deAUna(g, t));
  const pedirGrupo = async (grupo) => {
    const errores = [];
    for (let c = camino; c < caminos.length; c++) {
      const r = await caminos[c](grupo);
      if (!r.error) { camino = c; return r.body; }
      errores.push(r.error);
    }
    throw new Error(`detalle de publicaciones incompleto (${errores.join(" | ")})`);
  };
  for (let i = 0; i < ids.length; i += 20) {
    const grupo = ids.slice(i, i + 20);
    if (i) await new Promise((r) => setTimeout(r, Math.min(150, _esperaReintento))); // sin ráfagas: ML corta por exceso
    const body = await pedirGrupo(grupo);
    for (const wrap of body) {
      const it = wrap?.body;
      if (!it || (wrap.code && wrap.code !== 200)) continue;
      // "closed" = publicación terminada para siempre: no vuelve, no interesa.
      if (it.status && it.status !== "active" && it.status !== "paused") continue;
      const sinStock = typeof it.available_quantity === "number" && it.available_quantity <= 0;
      if (it.status === "paused" || sinStock) caidos.push(it);
      else vendibles.push(it);
    }
  }
  // Precio REAL (con promociones activas) vía /prices: SOLO de los vendibles.
  // De un producto agotado alcanza con el título (es lo único que sale en el aviso),
  // así el sync no duplica las llamadas a la API de ML.
  const precios = await preciosReales(tk, vendibles.map((r) => r.id));
  const activos = [];
  for (const it of vendibles) {
    const m = mapItem(it, precios.get(it.id));
    if (m) activos.push(m);
  }
  // Para los agotados NO exigimos precio (mapItem descarta lo que no lo tenga, y una
  // publicación pausada bien puede venir en cero): alcanza con id + título, que es
  // lo único que necesita el aviso "volvió a estar disponible".
  const agotados = caidos
    .filter((it) => it.id && it.title)
    .map((it) => ({
      id: String(it.id),
      n: it.title,
      img: String(it.thumbnail || "").replace(/^http:/, "https:"),
      motivo: it.status === "paused" ? "pausada" : "sin stock",
    }));
  return { activos, agotados };
}

// ── Respaldo: vieja búsqueda pública por seller_id (ML la restringió, suele dar 403) ──
async function viaSitesSearch(tk) {
  const items = [];
  let total = Infinity;
  for (let offset = 0; offset < Math.min(total, 1000); offset += 50) {
    const res = await fetch(`${API}/sites/${SITE}/search?seller_id=${SELLER_ML_ID}&limit=50&offset=${offset}`, {
      headers: { Authorization: `Bearer ${tk}` },
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`${res.status}: ${body.message || ""}`);
    total = body.paging?.total ?? 0;
    for (const it of body.results || []) {
      const m = mapItem(it);
      if (m) items.push(m);
    }
    if (!body.results || body.results.length < 50) break;
  }
  return items;
}

// ── Diagnóstico de pausadas (23 dic 2026: ML pasó a "0 activas y 740 pausadas") ──
// SOLO LECTURA. Mira la cuenta y, de lo que Max tiene como vendible, cómo está hoy cada
// publicación en ML: estado, motivo (sub_status), stock y cuándo cambió por última vez.
export async function diagnosticoPausadas() {
  const tkV = await tokenUsuario();
  if (!tkV) return { ok: false, motivo: "no hay token de vendedor" };
  const leer = async (ruta) => {
    const r = await fetch(`${API}${ruta}`, { headers: { Authorization: `Bearer ${tkV}` } });
    const b = await r.json().catch(() => ({}));
    return r.ok ? b : { _error: `${r.status} ${b.message || b.error || ""}`.trim() };
  };
  const me = await leer("/users/me");
  const cuenta = me._error ? me : { id: me.id, estado: me.status, tags: me.tags };
  const conteo = {};
  await Promise.all(["active", "paused", "closed", "under_review", "inactive"].map(async (s) => {
    const b = await leer(`/users/${SELLER_ML_ID}/items/search?status=${s}&limit=1`);
    conteo[s] = b._error || b.paging?.total;
  }));
  const ids = productos().map((p) => p.id);
  const items = [];
  for (let i = 0; i < ids.length; i += 10) {
    items.push(...await Promise.all(ids.slice(i, i + 10).map(async (id) => {
      const b = await leer(`/items/${id}?attributes=id,title,status,sub_status,available_quantity,last_updated,tags`);
      return b._error ? { id, error: b._error } : { id, n: b.title, estado: b.status, motivo: b.sub_status, stock: b.available_quantity, cambio: b.last_updated, tags: b.tags };
    })));
  }
  return { ok: true, cuenta, conteo, items };
}

let _achiqueVisto = null;
// Descarga las publicaciones activas del vendedor y reemplaza el catálogo.
export async function sincronizar() {
  if (!haySyncML()) {
    _ultima = { ok: false, motivo: "Sin credenciales ML (ML_CLIENT_ID / ML_CLIENT_SECRET)", cuando: ahora(), cantidad: 0 };
    return _ultima;
  }
  try {
    const tk = await tokenApp();
    let items = [];
    let caidos = null; // null = esta vía no sabe de agotados; no pisamos los que había
    let via = "";
    // 1) Método recomendado: items del propio vendedor + multiget de detalles.
    //    Pedimos los ACTIVOS y también los PAUSADOS: de estos últimos sale la lista
    //    de agotados que Max usa para ofrecer "te aviso cuando llegue".
    try {
      const { idsAct, idsPau, quien } = await listarIds(tk);
      const det = await detallesDe(tk, [...idsAct, ...idsPau]);
      items = dedup(det.activos);
      caidos = det.agotados;
      via = `users/items, token ${quien}, ${idsAct.length} activas y ${idsPau.length} pausadas`;
    } catch (e1) {
      // 2) Respaldo: búsqueda pública por seller_id (por si vuelve a habilitarse).
      try {
        items = dedup(await viaSitesSearch(tk));
        via = "sites/search";
      } catch (e2) {
        throw new Error(`items/search -> ${e1.message} || sites/search -> ${e2.message}`);
      }
    }
    // Cinturón de seguridad: si la API devolvió poquísimo, NO pisamos el catálogo
    // (puede ser un fallo transitorio); mejor seguir con lo que hay.
    if (items.length < 30) {
      _ultima = { ok: false, motivo: `solo ${items.length} items (via ${via}); no piso el catálogo`, cuando: ahora(), cantidad: items.length };
      return _ultima;
    }
    // Segundo cinturón: un catálogo que de un sync al otro pierde más de un tercio de
    // las publicaciones es casi seguro una respuesta recortada de ML, no la realidad.
    // No se pisa; si de verdad se pausaron tantas, entra en el segundo sync seguido.
    const antes = infoCatalogo().cantidad || 0;
    if (antes >= 60 && items.length < antes * 0.65 && _achiqueVisto !== items.length) {
      _achiqueVisto = items.length;
      console.error(`⚠ Sync ML: vinieron ${items.length} publicaciones y había ${antes}; no piso el catálogo (se confirma en el próximo sync).`);
      _ultima = { ok: false, motivo: `vinieron ${items.length} y había ${antes}; no piso el catálogo`, cuando: ahora(), cantidad: items.length };
      return _ultima;
    }
    _achiqueVisto = null;
    actualizarCatalogo(items, "api-ml", caidos);
    // Cuántas publicaciones son A PEDIDO. Se loguea y sale en /api/estado: es la
    // forma de comprobar que Mercado Libre está mandando el plazo de verdad (si
    // esto queda en 0 teniendo artículos a 21 días, el dato no viene de ML y hay
    // que cargarlo a mano en DEMORAS_MANUALES).
    const aPedido = items.filter((x) => x.d > 0).length;
    console.log(`🔄 Catálogo sincronizado con Mercado Libre: ${items.length} publicaciones activas${caidos ? ` y ${caidos.length} agotadas` : ""}${aPedido ? `, ${aPedido} a pedido` : ""} (${via}).`);
    _ultima = { ok: true, motivo: `ok (${via})`, cuando: ahora(), cantidad: items.length, agotados: caidos ? caidos.length : null, aPedido };
    // Con el catálogo fresco, avisamos a los clientes cuyo producto volvió.
    // Nunca puede voltear la sincronización: si falla, se reintenta en la próxima.
    try {
      const { revisarReposiciones } = await import("./esperas.js");
      await revisarReposiciones();
    } catch (e) {
      console.error("⚠ Repaso de esperas falló:", e.message);
    }
    return _ultima;
  } catch (e) {
    console.error("⚠ Sync ML falló:", e.message);
    _ultima = { ok: false, motivo: String(e.message || e).slice(0, 400), cuando: ahora(), cantidad: 0 };
    return _ultima;
  }
}

// Programa la sincronización periódica (cada `horas`). La corre ya al arrancar.
export function programarSync(horas = 6) {
  if (!haySyncML()) {
    console.log("ℹ Sync ML desactivado (faltan ML_CLIENT_ID / ML_CLIENT_SECRET). Catálogo:", JSON.stringify(infoCatalogo()));
    return;
  }
  // Hasta que termine esta primera sync, las herramientas del catálogo esperan (si
  // falla, se sigue con lo que haya: mejor el snapshot que dejar al cliente mudo).
  iniciarEsperaSync();
  sincronizar().finally(marcarCatalogoFresco);
  setInterval(sincronizar, horas * 3600 * 1000);
  console.log(`⏰ Sync con Mercado Libre programado cada ${horas} h.`);
}
