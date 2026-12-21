// Caso real del 21 de diciembre de 2026: un cliente pidió "bandejas plásticas para el
// piso del ORA 5" y después "Alfombra bandeja ora 5". Max le contestó dos veces que no
// había. La publicación estaba ACTIVA: "Set Alfombra Gwm Ora 05 2026 Bandejas Mas
// Alfombra Baul Negro". El título dice "05" y el cliente "5": el número del modelo es
// obligatorio y no coincidía, así que la búsqueda daba cero.
//
// Corre con: node test_numero_con_cero.mjs   (sin red y sin IA: solo la búsqueda)
process.env.CATALOGO_SIN_DISCO = "1";
import { buscarPrecio } from "./src/cerebro.js";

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

console.log(`\n${ok} bien, ${mal} mal`);
process.exit(mal ? 1 : 0);
