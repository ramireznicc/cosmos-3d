// recorrido.js — recorrido guiado narrado: de la galaxia al Sistema Solar, planeta
// por planeta, las órbitas, las estaciones y la escala real.
// Usa solo la API de `app` (src/app.js). UI dentro de #slot-aprender; estilos en aprender.css.
import { app } from "./app.js";
import { CUERPOS, formato } from "./datos.js";

const slot = document.querySelector("#slot-aprender");
const celular = matchMedia("(max-width: 760px)");
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

function el(tag, attrs = {}, html = "") {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (html) n.innerHTML = html;
  return n;
}

// ------------------------------------------------------------------ esperas
function esperar(evento, cumple = () => true) {
  return new Promise((res) => {
    const off = app.on(evento, (...a) => { if (cumple(...a)) { off(); res(); } });
  });
}
const esperarListo = () => (app.sistema ? Promise.resolve() : esperar("listo"));

// una sola transición a la vez: si se avanza mientras la cámara viaja, se reusa la misma
let transicion = null;
function irAModo(m) {
  if (transicion?.m === m) return transicion.p;
  if (app.modo === m && !transicion) return Promise.resolve();
  const p = (async () => {
    if (transicion) await transicion.p.catch(() => {});
    if (app.modo !== m) {
      if (m === "sistema") {
        await esperarListo();
        app.entrarAlSistema();
      } else {
        app.salirALaGalaxia();
      }
      await esperar("modo", (x) => x === m);
      await pausa(1600); // dejar que avance el vuelo de llegada
    }
  })();
  const t = { m, p };
  transicion = t;
  p.finally(() => { if (transicion === t) transicion = null; });
  return p;
}

// ------------------------------------------------------------------ acciones de cámara
function vistaGalaxia() {
  const { THREE } = app.three;
  app.cerrarFicha();
  app.volar(new THREE.Vector3(0, 62, 78), new THREE.Vector3(), 1.8);
}

function volarAEstasAqui() {
  const { THREE } = app.three;
  const m = app.galaxia?.marcadores.find((x) => x.userData.id === "brazo_orion");
  if (!m) return;
  app.cerrarFicha();
  const c = m.getWorldPosition(new THREE.Vector3());
  // acercarse desde arriba y desde afuera del disco, con el centro de la galaxia de fondo
  const haciaAfuera = c.clone().setY(0).normalize();
  const pos = c.clone().addScaledVector(haciaAfuera, 9).add(new THREE.Vector3(0, 11, 0));
  if (Number.isFinite(pos.x)) app.volar(pos, c, 2.2);
}

// abre la ficha en escritorio; en el celular la cierra para que no tape la tarjeta
function mirar(id) {
  app.seleccionar(id);
  if (celular.matches) setTimeout(() => app.cerrarFicha(), 30);
}

function estacionDelSur(fecha = new Date()) {
  const md = (fecha.getMonth() + 1) * 100 + fecha.getDate();
  if (md >= 1221 || md < 320) return "verano";
  if (md < 621) return "otoño";
  if (md < 923) return "invierno";
  return "primavera";
}

// La Tierra en junio y en diciembre: el eje no cambia de dirección (el polo sur
// apunta al Sol en diciembre). La mitad de noche es la opuesta al Sol.
const SVG_ESTACIONES = `
<svg class="rc-svg" viewBox="0 0 320 124" role="img" aria-label="La Tierra a los dos lados de su órbita, con el eje siempre inclinado hacia el mismo lado">
  <defs><radialGradient id="rc-sol"><stop offset="0" stop-color="#ffe7a3"/><stop offset="1" stop-color="#f5a623"/></radialGradient></defs>
  <text x="160" y="14" text-anchor="middle" class="rc-svg-s">el eje apunta siempre al mismo lado (23,4°)</text>
  <ellipse cx="160" cy="62" rx="120" ry="28" fill="none" stroke="currentColor" stroke-opacity=".3" stroke-dasharray="3 4"/>
  <circle cx="160" cy="62" r="14" fill="url(#rc-sol)"/>
  <g transform="translate(40 62)">
    <circle r="11" fill="#3d7edb"/>
    <path d="M0 -11a11 11 0 0 0 0 22z" fill="#000" fill-opacity=".5"/>
    <line x1="-5" y1="17" x2="5" y2="-17" stroke="currentColor" stroke-width="1.4"/>
    <text y="34" text-anchor="middle">junio</text><text y="46" text-anchor="middle" class="rc-svg-s">invierno en el sur</text>
  </g>
  <g transform="translate(280 62)">
    <circle r="11" fill="#3d7edb"/>
    <path d="M0 -11a11 11 0 0 1 0 22z" fill="#000" fill-opacity=".5"/>
    <line x1="-5" y1="17" x2="5" y2="-17" stroke="currentColor" stroke-width="1.4"/>
    <text y="34" text-anchor="middle">diciembre</text><text y="46" text-anchor="middle" class="rc-svg-s">verano en el sur</text>
  </g>
</svg>`;

// ------------------------------------------------------------------ pasos
// Cada paso deja la escena lista por su cuenta, así Anterior y Siguiente funcionan desde cualquier lado.
const PLANETA = (id, n, texto) => ({
  titulo: CUERPOS[id].nombre,
  kicker: `${n}.º planeta desde el Sol`,
  modo: "sistema",
  texto,
  dato: () => {
    const d = CUERPOS[id].datos;
    const anio = d.anio_dias >= 730 ? `${formato(d.anio_dias / 365.25, 1)} años terrestres` : `${formato(d.anio_dias, 0)} días`;
    return `A ${formato(d.distancia_sol_millones_km, 0)} millones de km del Sol · un año dura ${anio}`;
  },
  ir: () => mirar(id),
  ficha: id,
});

const PASOS = [
  {
    titulo: "La Vía Láctea", kicker: "Nuestra galaxia", modo: "galaxia",
    texto: "Todo empieza acá. Esta espiral es la Vía Láctea: mide unos 100.000 años luz de punta a punta y tiene entre 100.000 y 400.000 millones de estrellas. Un año luz es la distancia que recorre la luz en un año: unos 9,5 billones de kilómetros.",
    ir: vistaGalaxia,
  },
  {
    titulo: "El centro", kicker: "Sagitario A*", modo: "galaxia",
    texto: "En el medio hay un agujero negro gigante, con la masa de unos 4 millones de soles. Todas las estrellas de la galaxia, el Sol incluido, giran a su alrededor.",
    ir: () => mirar("centro"), ficha: "centro",
  },
  {
    titulo: "Estás aquí", kicker: "Brazo de Orión", modo: "galaxia",
    texto: "A unos 26.000 años luz del centro, en un brazo menor, hay una estrella común y corriente: el Sol. Tarda unos 230 millones de años en dar una vuelta a la galaxia. La última vez que pasó por este lugar, en la Tierra aparecían los primeros dinosaurios.",
    ir: volarAEstasAqui,
  },
  {
    titulo: "El Sistema Solar", kicker: "Entramos", modo: "sistema",
    texto: "El Sistema Solar es el Sol y todo lo que gira a su alrededor: ocho planetas con sus lunas, planetas enanos, asteroides y cometas. Ojo: acá los tamaños y las distancias están cambiados para que entre todo en la pantalla. Al final vas a ver la escala real.",
    ir: () => app.verTodo(),
  },
  {
    titulo: "El Sol", kicker: "Nuestra estrella", modo: "sistema",
    texto: "Una estrella mediana que concentra el 99,8 % de la masa de todo el sistema. Su gravedad mantiene a los planetas en órbita, y su luz es la energía de casi toda la vida en la Tierra. En su núcleo, el hidrógeno se fusiona en helio a unos 15 millones de grados.",
    ir: () => mirar("sol"), ficha: "sol",
  },
  PLANETA("mercurio", 1, "El más chico y el más rápido: da una vuelta al Sol cada 88 días. Casi no tiene atmósfera que guarde el calor, así que sus días son abrasadores y sus noches, heladas."),
  PLANETA("venus", 2, "Casi del mismo tamaño que la Tierra, pero envuelto en dióxido de carbono y nubes de ácido. El efecto invernadero lo convierte en el planeta más caliente, aunque Mercurio esté más cerca del Sol."),
  PLANETA("tierra", 3, "Nuestro planeta está a la distancia justa para que el agua sea líquida en la superficie. Es el único lugar donde sabemos que hay vida."),
  {
    titulo: "La Luna", kicker: "Nuestro satélite", modo: "sistema", solo: () => !!app.sistema?.cuerpos?.luna,
    texto: "Tarda lo mismo en girar sobre sí misma que en dar la vuelta a la Tierra, por eso siempre nos muestra la misma cara. Es el único otro mundo que pisaron personas: doce astronautas, entre 1969 y 1972.",
    ir: () => mirar("luna"), ficha: "luna",
  },
  PLANETA("marte", 4, "Un desierto frío, rojo por el óxido de hierro. Hace miles de millones de años tuvo ríos y lagos; hoy lo recorren robots que buscan rastros de vida antigua."),
  PLANETA("jupiter", 5, "Pasamos el cinturón de asteroides y llegamos a los gigantes. Júpiter es el más grande: adentro entrarían más de 1.300 Tierras. No tiene superficie, es casi todo hidrógeno y helio."),
  PLANETA("saturno", 6, "Sus anillos son miles de millones de pedazos de hielo y roca. Miden cientos de miles de kilómetros de ancho, pero solo unos metros de espesor."),
  PLANETA("urano", 7, "Un gigante helado que gira acostado, con el eje inclinado unos 98°. Solo una nave lo visitó: la Voyager 2, en 1986."),
  PLANETA("neptuno", 8, "El más lejano, con los vientos más rápidos del Sistema Solar. La luz del Sol tarda más de 4 horas en llegar hasta acá."),
  {
    titulo: "Las órbitas", kicker: "Cómo se mueve todo", modo: "sistema",
    texto: "Pusimos el tiempo a ×100. Mirá cómo los planetas de adentro van mucho más rápido que los de afuera. Cuanto más lejos del Sol, más largo es el camino y más débil la gravedad que los sostiene, así que tardan mucho más en dar la vuelta. Johannes Kepler descubrió esta regla hace unos 400 años.",
    extra: `<dl class="rc-filas"><dt>Mercurio</dt><dd>88 días</dd><dt>Tierra</dt><dd>1 año</dd><dt>Júpiter</dt><dd>casi 12 años</dd><dt>Neptuno</dt><dd>unos 165 años</dd></dl>`,
    velocidad: 100,
    ir: () => app.verTodo(),
  },
  {
    titulo: "Las estaciones", kicker: "La inclinación de la Tierra", modo: "sistema",
    texto: "Las estaciones no pasan porque la Tierra se acerque o se aleje del Sol: a principios de enero, en pleno verano del sur, está más cerca que nunca. Pasan porque su eje está inclinado unos 23,4° y apunta siempre hacia el mismo lado. Cuando el hemisferio sur mira hacia el Sol, los rayos llegan más de frente y los días son más largos: es verano.",
    extra: () => `${SVG_ESTACIONES}<p class="rc-nota">Hoy, en la Argentina, es ${estacionDelSur()}.</p>`,
    velocidad: 10,
    ir: () => { app.seleccionar("tierra"); setTimeout(() => app.cerrarFicha(), 30); },
    ficha: "tierra",
  },
  {
    titulo: "La escala real", kicker: "Los tamaños de verdad", modo: "sistema",
    texto: "Ahora sí, los tamaños reales comparados con el Sol. Si el Sol fuera una pelota de fútbol, la Tierra sería una cabeza de alfiler a unos 24 metros, Júpiter una bolita de 2 cm a unos 120 metros, y Neptuno una arveja a más de 700 metros. Casi todo es espacio vacío.",
    extra: () => (app.sistema?.notaReal ? `<p class="rc-nota">${app.sistema.notaReal()}</p>` : ""),
    real: true,
    ir: () => app.ponerModoReal(true),
  },
  {
    titulo: "Seguí explorando", kicker: "Fin del recorrido", modo: "sistema",
    texto: "Ya fuiste del centro de la galaxia hasta el último planeta. Ahora tocá cualquier planeta para ver su ficha completa: de qué está hecho, qué misiones lo visitaron y cómo encontrarlo en el cielo. En <b>Aprender</b> podés comparar planetas, viajar a la velocidad de la luz o probar el desafío.",
    final: true,
    ir: () => app.verTodo(),
  },
];

// ------------------------------------------------------------------ UI
const boton = el("button", { type: "button", class: "ap-boton rc-abrir", title: "Un paseo narrado de la galaxia al último planeta" },
  `<span class="ap-boton-marca" aria-hidden="true"></span>Recorrido guiado`);
slot?.appendChild(boton);

const tarjeta = el("section", { class: "rc-tarjeta", role: "dialog", "aria-label": "Recorrido guiado", hidden: "" });
tarjeta.innerHTML = `
  <div class="rc-progreso" aria-hidden="true"><div class="rc-progreso-barra"></div></div>
  <header class="rc-cab">
    <span class="rc-kicker"></span>
    <span class="rc-cuenta"></span>
    <button type="button" class="rc-salir">Salir</button>
  </header>
  <div class="rc-cuerpo" aria-live="polite">
    <h2 class="rc-titulo"></h2>
    <p class="rc-texto"></p>
    <p class="rc-dato"></p>
    <div class="rc-extra"></div>
  </div>
  <div class="rc-acciones">
    <button type="button" class="rc-ant">Anterior</button>
    <button type="button" class="rc-ficha">Ver ficha</button>
    <button type="button" class="rc-sig ap-primario">Siguiente</button>
  </div>`;
document.body.appendChild(tarjeta);
const q = (s) => tarjeta.querySelector(s);

let pasos = [];
let i = 0;
let activo = false;
let turno = 0; // descarta pasos viejos si se avanza rápido

function ponerDato(t) {
  q(".rc-dato").textContent = t;
  q(".rc-dato").hidden = !t;
}

async function mostrar(n) {
  if (!activo) return;
  i = Math.max(0, Math.min(pasos.length - 1, n));
  const p = pasos[i];
  const mio = ++turno;

  q(".rc-kicker").textContent = p.kicker || "";
  q(".rc-cuenta").textContent = `${i + 1} de ${pasos.length}`;
  q(".rc-titulo").textContent = p.titulo;
  q(".rc-texto").innerHTML = p.texto;
  const dato = typeof p.dato === "function" ? p.dato() : p.dato || "";
  ponerDato(dato);
  q(".rc-extra").innerHTML = "";
  q(".rc-progreso-barra").style.width = `${((i + 1) / pasos.length) * 100}%`;
  q(".rc-ant").disabled = i === 0;
  q(".rc-sig").textContent = p.final ? "Terminar" : "Siguiente";
  q(".rc-ficha").hidden = !p.ficha;
  q(".rc-cuerpo").scrollTop = 0;
  tarjeta.classList.remove("rc-viajando");

  // la escena
  if (app.modo !== p.modo || transicion) {
    tarjeta.classList.add("rc-viajando");
    ponerDato(p.modo === "sistema" && !app.sistema ? "Cargando el Sistema Solar…" : "Viajando…");
    await irAModo(p.modo);
    if (mio !== turno) return;
    tarjeta.classList.remove("rc-viajando");
    ponerDato(dato);
  }
  if (p.modo === "sistema") {
    if (!p.real && app.sistema?.modoReal) app.ponerModoReal(false);
    app.setVelocidad(p.velocidad ?? 1);
  }
  p.ir?.();
  if (p.extra) {
    if (p.real) await pausa(60); // la nota de escala real la arma sistema.js después de cambiar de modo
    if (mio !== turno) return;
    q(".rc-extra").innerHTML = typeof p.extra === "function" ? p.extra() : p.extra;
  }
}

function empezar() {
  pasos = PASOS.filter((p) => !p.solo || p.solo());
  activo = true;
  document.body.classList.add("en-recorrido");
  tarjeta.hidden = false;
  boton.setAttribute("aria-pressed", "true");
  app.emit("recorrido", true);
  mostrar(0);
  q(".rc-sig").focus({ preventScroll: true });
}

function salir() {
  if (!activo) return;
  activo = false;
  turno++;
  tarjeta.hidden = true;
  tarjeta.classList.remove("rc-viajando");
  document.body.classList.remove("en-recorrido");
  boton.removeAttribute("aria-pressed");
  if (app.sistema?.modoReal) app.ponerModoReal(false);
  if (app.modo === "sistema") app.setVelocidad(1);
  app.emit("recorrido", false);
}

boton.addEventListener("click", () => (activo ? salir() : empezar()));
q(".rc-salir").addEventListener("click", salir);
q(".rc-ant").addEventListener("click", () => mostrar(i - 1));
q(".rc-sig").addEventListener("click", () => {
  if (pasos[i].final) { salir(); app.emit("aprender-abrir"); return; }
  mostrar(i + 1);
});
q(".rc-ficha").addEventListener("click", () => {
  const id = pasos[i].ficha;
  if (CUERPOS[id]) app.mostrarFicha(CUERPOS[id], id);
  else app.seleccionar(id);
});
addEventListener("keydown", (e) => {
  if (!activo || e.target.closest?.("input, select, textarea")) return;
  if (e.key === "ArrowRight") mostrar(i + 1);
  else if (e.key === "ArrowLeft") mostrar(i - 1);
});
// si se abre una herramienta de Aprender, el recorrido se cierra
app.on("aprender", (abierto) => { if (abierto) salir(); });

export const recorrido = { empezar, salir, get activo() { return activo; } };
