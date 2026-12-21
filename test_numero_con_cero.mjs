// Caso real del 21 de diciembre de 2026: un cliente pidió "bandejas plásticas para el
// piso del ORA 5" y después "Alfombra bandeja ora 5". Max le contestó dos veces que no
// había. La publicación estaba ACTIVA: "Set Alfombra Gwm Ora 05 2026 Bandejas Mas
// Alfombra Baul Negro". El título dice "05" y el cliente "5": el número del modelo es
// obligatorio y no coincidía, así que la búsqueda daba cero.
//
// Corre con: node test_numero_con_cero.mjs   (sin red y sin IA: solo la búsqueda)
process.env.CATALOGO_SIN_DISCO = "1";
import { buscarPrecio, piezaAlfombra, filtrarJuegoAlfombras, AVISO_ALFOMBRA_SOLO_SET, notaPiezasMostradas, marcarOra, sinNotasDelSistema } from "./src/cerebro.js";

let ok = 0, mal = 0;
function caso(nombre, pasa, detalle = "") {
  console.log(pasa ? `✅ ${nombre}` : `❌ ${nombre}${detalle ? ` — ${detalle}` : ""}`);
  pasa ? ok++ : mal++;
}

const ORA = "Set Alfombra Gwm Ora 05 2026 Bandejas Mas Alfombra Baul Negro";
const lista = [
  { id: "A", n: ORA, p: 5990 },
  { id: "B", n: "Alfombra Tiggo 2 Bandeja Antiderame 3d Negro", p: 3900 },
  { id: "C", n: "Alfombra Great Wall Wingle 5/7/3 Bandeja Negro", p: 3900 },
  { id: "D", n: "Cubreasiento Toyota Hilux 05-15 Eco Cuero Impermeable Negro", p: 9900 },
];
const nombres = (q) => buscarPrecio(q, lista).map((x) => x.nombre);

for (const q of [
  "bandejas plasticas para el piso del ora 5",
  "Alfombra bandeja ora 5",
  "alfombra gwm ora 5",
  "alfombra ora 05",
  "alfombras para el ORA 5",
]) {
  const r = nombres(q);
  caso(`"${q}" encuentra la del Ora 05`, r.length === 1 && r[0] === ORA, JSON.stringify(r));
}

// El Ora 03 es OTRO auto: no se le ofrece la alfombra del 05.
for (const q of ["alfombra ora 03", "alfombra gwm ora 3"]) {
  const r = nombres(q);
  caso(`"${q}" NO trae la del Ora 05`, r.length === 0, JSON.stringify(r));
}

// "piso" y "plásticas" son la forma de pedir la bandeja, no un dato del auto: no se
// exigen en el título (casi ninguno las trae). La de BAÚL sí se sigue exigiendo.
caso("\"alfombra de piso tiggo 2\" encuentra la del Tiggo 2", nombres("alfombra de piso tiggo 2")[0]?.includes("Tiggo 2"));
caso("\"bandejas plasticas tiggo 2\" también", nombres("bandejas plasticas tiggo 2").some((n) => n.includes("Tiggo 2")));
caso("\"alfombra baul tiggo 2\" no trae la de piso", nombres("alfombra baul tiggo 2").length === 0);

// "Bandejas" sin decir "alfombra" es un pedido de alfombras: no salen cubreasientos.
{
  const r = nombres("bandejas plasticas hilux");
  caso("\"bandejas plasticas hilux\" no trae cubreasientos", !r.some((n) => /^cubreasiento/i.test(n)), JSON.stringify(r));
}

// Lo que ya andaba sigue andando.
caso("Tiggo 2 sigue saliendo", nombres("alfombra tiggo 2")[0]?.includes("Tiggo 2"));
caso("Tiggo 02 también", nombres("alfombra tiggo 02")[0]?.includes("Tiggo 2"));
caso("el Ora 5 no trae la Wingle 5", !nombres("alfombra ora 5").some((n) => /wingle/i.test(n)));
caso("Hilux sigue saliendo", nombres("cubreasiento hilux")[0]?.includes("Hilux"));
caso("Hilux 2010 sigue saliendo", nombres("cubreasiento hilux 2010")[0]?.includes("Hilux"));

// SEGUNDA PARTE del mismo caso: ya la encontraba, pero la leía como "solo la del baúl"
// y le decía al cliente que de piso no había. El título une las dos piezas con "Mas"
// escrito con letras en vez de "+": vale lo mismo.
for (const [titulo, pieza] of [
  [ORA, "piso+baul"],
  ["Alfombra Changan Cs55 Bandeja 3d Mas Alfombra Baul Bandeja Negro", "piso+baul"],
  ["Alfombra Deepal S7  Bandeja 4d Antiderrame Mas Bandeja Baúl Negro", "piso+baul"],
  ["Alfombra Hb20 Sedan 3d + Alfombra Bual 3d", "piso+baul"],
  ["Alfombra Baul Onix Hatch Bandeja 3d Negro", "baul"],
  ["Alfombra Baul Onix Hatch Engomadas Mas Resistencia Negro", "baul"],
  ["Alfombra Tiggo 2 Bandeja Antiderame 3d Negro", "piso"],
  ["Alfombra Onix Sedan 2022 En Adel, Engomado Max Resitencia Negro", "piso"],
  ["Alfombra De Caja Toyota Hilux ,max Resistencia, Tira Empuja Negro", "caja"],
]) caso(`"${titulo}" es ${pieza}`, piezaAlfombra(titulo) === pieza, String(piezaAlfombra(titulo)));

// TERCERA PARTE: del Ora 5 se vende SOLO el set. A "¿y la de piso sola?" Max contestó
// "sí, la de piso sola la tenemos también" con un precio inventado ($4.990).
{
  const nota = (n) => `alfombra [Contexto interno — opciones que le coticé sin foto: 1) ${n} - $ 5.990.${notaPiezasMostradas([n])}]`;
  const f = (t, n = ORA) => filtrarJuegoAlfombras(t, [], nota(n));
  caso("la nota del set dice que no hay piezas sueltas", /SOLO se vende el set/.test(notaPiezasMostradas([ORA])));
  caso("\"la de piso sola la tenemos\" → texto fijo", f("Sí, la de piso sola la tenemos también. ¿Cuál de las dos te conviene más?") === AVISO_ALFOMBRA_SOLO_SET);
  caso("precio inventado de la de baúl sola → texto fijo", f("La de baúl sola sale $2.990.") === AVISO_ALFOMBRA_SOLO_SET);
  const verdad = "No, la de piso sola no la tenemos: viene en set con la del baúl.";
  caso("si dice la verdad no se toca", f(verdad) === verdad);
  const set = "Es un set que trae la alfombra de piso y la del baúl, sale $5.990. ¿Te interesa?";
  caso("presentar el set no se toca", f(set) === set);
  const otro = "Sí, la de piso sola la tenemos.";
  caso("otro auto (solo piso) no recibe el texto del set", f(otro, "Alfombra Tiggo 2 Bandeja Antiderame 3d Negro") === otro);
}

// CUARTA PARTE: "ora5" pegado. El modelo no lo reconocía como auto y pedía confirmar.
for (const q of ["Alfombra ora5", "alfombra ORA 5", "tenes para el ora-5?", "bandejas ora 05", "alfombra ora 03"]) {
  const t = marcarOra(q);
  caso(`"${q}" lleva la nota del GWM Ora`, /GWM Ora [35]/.test(t) && sinNotasDelSistema(t).trim() === q, t);
}
for (const q of ["ahora 5 minutos", "alfombra corolla 5 puertas", "a que hora 3 cierran", "hola"]) caso(`"${q}" no se toca`, marcarOra(q) === q);
caso("\"alfombra ora5\" encuentra la del Ora 05", nombres("alfombra ora5")[0] === ORA);

console.log(`\n${ok} bien, ${mal} mal`);
process.exit(mal ? 1 : 0);
