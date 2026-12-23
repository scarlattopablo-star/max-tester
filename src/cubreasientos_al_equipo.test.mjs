// CUBREASIENTOS: TODO AL EQUIPO (pedido de Pablo, 7 dic 2026).
// "Todo lo que refiere a cubreasientos lo derive al equipo." El teléfono fijo salió de
// los textos esa misma tarde ("olvidate del teléfono fijo, que solo quede en la memoria
// de Max por si alguien quiere hablar personalmente").
import test from "node:test";
import assert from "node:assert/strict";
import { ejecutarHerramienta, armarRespuesta, hablaDeCubreasientos, telefonoSoloSiLoPide, _olvidarCubreasientosDerivados } from "./cerebro.js";
import { AVISO_CUBREASIENTO_AL_EQUIPO, AVISO_CUBREASIENTO_YA_DERIVADO, AVISO_DEMORA } from "./config.js";
import { armarAvisos } from "./avisos_equipo.js";

delete process.env.CUBREASIENTOS_AL_EQUIPO;
const derivadas = (acciones) => acciones.filter((a) => a.herramienta === "derivar_a_humano" && a.resultado?.ok);
const ctxDe = (ultimo, extra = {}) => ({ _ultimoUsuario: ultimo, dichoPorElCliente: ultimo, textoCharla: ultimo, _turno: { busco: false }, ...extra });

test("qué cuenta como consulta de cubreasientos", () => {
  for (const t of [
    "hola, precio de cubreasientos para hilux?", "tenes cubre asientos para un gol", "cuanto sale el capitoneado",
    "¿Cuánto cuesta el cuero sport premium?", "fundas para los asientos de una saveiro", "tienen eco cuero?", "la tela de tapicería",
  ]) assert.ok(hablaDeCubreasientos(t), t);
  for (const t of [
    "hola, hablo con la casa del cubreasiento?", "alfombras para hilux", "cubre volante de cuero", "cubreauto para ford ecosport",
    "[Contexto: el cliente llegó desde un anuncio de cubreasientos] tienen alfombras?", "a qué hora abren",
  ]) assert.ok(!hablaDeCubreasientos(t), t);
});

test("ninguna herramienta corre por un cubreasiento", async () => {
  const casos = [
    ["enviar_foto", { producto: "cubreasiento hilux" }],
    ["consultar_precio", { modelo: "cubreasiento hb20" }],
    ["consultar_precio", { modelo: "hilux" }],            // buscó solo el auto: manda el cliente
    ["mostrar_capitoneado", {}], ["mostrar_ecocuero", {}], ["mostrar_tela", {}], ["mostrar_cuero_sport", {}],
    ["descripcion_oficial", { linea: "capitoneado" }],
    ["solicitar_turno", { nombre: "Ana", detalle: "colocación" }],
    ["tomar_pedido", { producto: "Cubreasiento Toyota Hilux eco cuero", cantidad: 1 }],
    ["crear_link_pago", { titulo: "Cubreasiento capitoneado Hilux", monto: 9000 }],
  ];
  for (const [nombre, input] of casos) {
    const ctx = ctxDe("precio de cubreasientos para mi hilux");
    const r = await ejecutarHerramienta(nombre, input, ctx);
    assert.equal(r.cubreasientoAlEquipo, true, nombre);
    assert.equal(r.ok, false, nombre);
    assert.equal(ctx._turno.cubreasientoAlEquipo, true, nombre);
  }
});

test("las alfombras y lo demás siguen como siempre", async () => {
  const ctx = ctxDe("alfombras para hilux");
  const r = await ejecutarHerramienta("consultar_precio", { modelo: "alfombra hilux" }, ctx);
  assert.ok(!r.cubreasientoAlEquipo);
  assert.ok(!ctx._turno.cubreasientoAlEquipo);
  const out = armarRespuesta("Te paso las alfombras.", [{ herramienta: "consultar_precio", input: { modelo: "alfombra hilux" }, resultado: r }], ctx);
  assert.ok(!out.texto.includes(AVISO_CUBREASIENTO_AL_EQUIPO));
  assert.equal(derivadas(out.acciones).length, 0);
});

test("consulta de cubreasientos: texto fijo SIN teléfono, UN aviso al equipo, sin precios ni fotos", async () => {
  _olvidarCubreasientosDerivados();
  const ctx = ctxDe("hola! precio de cubreasientos para hilux 2020?", { chatId: "59899111222@s.whatsapp.net" });
  const r = await ejecutarHerramienta("enviar_foto", { producto: "cubreasiento hilux" }, ctx);
  const acciones = [{ herramienta: "enviar_foto", input: { producto: "cubreasiento hilux" }, resultado: r }];
  const out = armarRespuesta("¡Hola! Para tu Hilux tenemos eco cuero desde $ 6.500 y capitoneado. ¿De qué año es tu auto?", acciones, ctx);
  assert.equal(out.texto, `¡Hola!\n\n${AVISO_CUBREASIENTO_AL_EQUIPO}`);
  assert.ok(!/901/.test(out.texto));
  assert.ok(!/\$\s?\d/.test(out.texto));
  assert.ok(!out.texto.includes(AVISO_DEMORA));
  assert.equal(out.imagenesEnviar.length, 0);
  const d = derivadas(out.acciones);
  assert.equal(d.length, 1);
  assert.equal(d[0].input.motivo, "cubreasientos");
  assert.match(d[0].input.resumen, /hilux 2020/);
  // El aviso que recibe el equipo
  const { avisos } = armarAvisos({ acciones: out.acciones, contacto: { nombre: "Ana", tel: "59899111222" }, texto: ctx._ultimoUsuario, chatId: ctx.chatId });
  assert.equal(avisos.length, 1);
  assert.match(avisos[0], /CONSULTA DE CUBREASIENTOS/);
  assert.match(avisos[0], /wa\.me\/59899111222/);
});

test("Max contesta de memoria sin llamar herramientas: igual se deriva", () => {
  _olvidarCubreasientosDerivados();
  const ctx = ctxDe("cuanto sale el capitoneado?", { chatId: "c2" });
  const out = armarRespuesta("El capitoneado ronda los $ 12.000 sin colocación. ¿Para qué marca y modelo de auto es?", [], ctx);
  assert.equal(out.texto, AVISO_CUBREASIENTO_AL_EQUIPO);
  assert.equal(derivadas(out.acciones).length, 1);
});

test("la frase suelta 'así te muestro las opciones' no sale antes del texto fijo (captura del 7 dic)", () => {
  _olvidarCubreasientosDerivados();
  const out = armarRespuesta("Perfecto. Así te muestro las opciones que tenemos.", [], ctxDe("cubreasientos para un gol", { chatId: "c2b" }));
  assert.equal(out.texto, `Perfecto.\n\n${AVISO_CUBREASIENTO_AL_EQUIPO}`);
});

test("si Max derivó por su cuenta, igual sale UN solo aviso (el del sistema)", () => {
  _olvidarCubreasientosDerivados();
  const ctx = ctxDe("quiero cubreasientos para un gol", { chatId: "c3" });
  ctx._turno.busco = true;
  ctx._turno.derivacionPendiente = { motivo: "otro", resumen: "cubreasientos gol" };
  const acciones = [{ herramienta: "derivar_a_humano", input: { motivo: "otro", resumen: "cubreasientos gol" }, resultado: { ok: true, pendiente: true } }];
  const out = armarRespuesta("Te paso con un asesor.", acciones, ctx);
  const d = derivadas(out.acciones);
  assert.equal(d.length, 1);
  assert.equal(d[0].input.motivo, "cubreasientos");
  assert.equal(armarAvisos({ acciones: out.acciones, contacto: { tel: "59899000111" } }).avisos.length, 1);
});

test("el cliente insiste en la misma charla: no se repite el aviso al equipo", () => {
  _olvidarCubreasientosDerivados();
  const chatId = "c4";
  const a = armarRespuesta("", [], ctxDe("precio de cubreasientos?", { chatId }));
  assert.equal(derivadas(a.acciones).length, 1);
  const b = armarRespuesta("", [], ctxDe("y el capitoneado en rojo?", { chatId }));
  assert.equal(b.texto, AVISO_CUBREASIENTO_YA_DERIVADO);
  assert.ok(!/901/.test(b.texto));
  assert.equal(derivadas(b.acciones).length, 0);
});

test("pregunta por cubreasientos Y por alfombras: se atiende la alfombra y se deriva el cubreasiento", async () => {
  _olvidarCubreasientosDerivados();
  const ctx = ctxDe("precio de alfombras y cubreasientos para hilux", { chatId: "c5" });
  const alf = await ejecutarHerramienta("enviar_foto", { producto: "alfombra hilux" }, ctx);
  const cub = await ejecutarHerramienta("enviar_foto", { producto: "cubreasiento hilux" }, ctx);
  assert.ok(!alf.cubreasientoAlEquipo);
  assert.equal(cub.cubreasientoAlEquipo, true);
  const acciones = [
    { herramienta: "enviar_foto", input: { producto: "alfombra hilux" }, resultado: alf },
    { herramienta: "enviar_foto", input: { producto: "cubreasiento hilux" }, resultado: cub },
  ];
  const out = armarRespuesta("Te comparto las alfombras disponibles para tu Hilux:", acciones, ctx);
  assert.ok(out.texto.endsWith(AVISO_CUBREASIENTO_AL_EQUIPO));
  assert.equal(derivadas(out.acciones).length, 1);
  if ((alf.fotos || []).length) assert.ok(out.imagenesEnviar.length > 0, "las fotos de las alfombras salen igual");
});

test("un reclamo o un pedido de hablar con alguien sigue su camino", () => {
  _olvidarCubreasientosDerivados();
  const ctx = ctxDe("el cubreasiento que compré llegó roto, quiero hablar con alguien", { chatId: "c6" });
  ctx._turno.derivacionPendiente = { motivo: "reclamo", resumen: "cubreasiento roto" };
  const acciones = [{ herramienta: "derivar_a_humano", input: { motivo: "reclamo", resumen: "cubreasiento roto" }, resultado: { ok: true, pendiente: true } }];
  const out = armarRespuesta("Lamento mucho lo que pasó. Ya le aviso al equipo para que lo resuelva.", acciones, ctx);
  assert.ok(!out.texto.includes(AVISO_CUBREASIENTO_AL_EQUIPO));
  const d = derivadas(out.acciones);
  assert.equal(d.length, 1);
  assert.equal(d[0].input.motivo, "reclamo");
});

test("con CUBREASIENTOS_AL_EQUIPO=0 vuelve el flujo de antes", async () => {
  process.env.CUBREASIENTOS_AL_EQUIPO = "0";
  try {
    const ctx = ctxDe("precio de cubreasientos para hilux");
    const r = await ejecutarHerramienta("consultar_precio", { modelo: "cubreasiento hilux" }, ctx);
    assert.ok(!r.cubreasientoAlEquipo);
  } finally { delete process.env.CUBREASIENTOS_AL_EQUIPO; }
});

test("el teléfono fijo sale SOLO si el cliente lo pide (captura del Ford Falcon, 7 dic)", () => {
  const falcon = "Para el Ford Falcón no tenemos alfombras disponibles en este momento. Si querés, podés comunicarte directamente al 2901 5588 para consultar si podemos ayudarte con otra opción.";
  const a = armarRespuesta(falcon, [], ctxDe("Decime una cosa tenes alfombras para Ford Falcón"));
  assert.equal(a.texto, "Para el Ford Falcón no tenemos alfombras disponibles en este momento.");
  assert.equal(derivadas(a.acciones).length, 0, "no tenemos = se dice que no tenemos, sin derivar");
  for (const pide of ["me pasas un telefono para llamar?", "quiero hablar personalmente con alguien", "tienen un numero fijo?"]) {
    const r = telefonoSoloSiLoPide({ texto: "Claro, el fijo del local es el 2901 5588.", acciones: [] }, { _ultimoUsuario: pide });
    assert.match(r.texto, /2901 5588/, pide);
  }
});

test("preguntando por la alfombra no aparece el combo con cubreasiento", async () => {
  for (const auto of ["fiat strada", "toyota hilux"]) {
    for (const [tool, input] of [["consultar_precio", { modelo: `alfombra ${auto}` }], ["enviar_foto", { producto: `alfombra ${auto}` }]]) {
      const r = await ejecutarHerramienta(tool, input, ctxDe(`alfombra bandeja para ${auto} doble cabina, cuanto sale?`));
      const nombres = [...(r.resultados || []), ...(r.fotos || [])].map((x) => x.nombre);
      assert.ok(nombres.length, `${tool} ${auto}: ${JSON.stringify(r).slice(0, 300)}`);
      assert.ok(!nombres.some((n) => /asiento/i.test(n)), nombres.join(" | "));
    }
  }
});
