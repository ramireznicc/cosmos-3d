// aprender.js — herramientas para aprender: comparador de planetas, viaje a la velocidad
// de la luz, desafío de 5 preguntas, tu edad en otros planetas y línea de tiempo.
// Se engancha a `app` (src/app.js) y crea su UI dentro de #slot-aprender. Estilos en src/aprender.css.
//
// Eventos: emite app "aprender" (true/false) al abrir y cerrar; escucha "aprender-abrir"
// (lo usa recorrido.js al terminar) y "recorrido" (si arranca, se cierra este panel).
import { app } from "./app.js";
import { CUERPOS, PLANETAS, HITOS, pesoEn, minutosLuz, formato } from "./datos.js";

const slot = document.querySelector("#slot-aprender");
const C_KM_S = 299792.458;

// ------------------------------------------------------------------ utilidades
function el(tag, attrs = {}, html = "") {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (html) n.innerHTML = html;
  return n;
}
const nombre = (id) => CUERPOS[id]?.nombre ?? id;
const ARTICULO = { sol: "el", luna: "la", tierra: "la" };
const art = (id) => (ARTICULO[id] ? `${ARTICULO[id]} ${nombre(id)}` : nombre(id));
const may = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const azar = (arr) => arr[Math.floor(Math.random() * arr.length)];
function mezclar(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const deA = (arr, n) => mezclar(arr).slice(0, n);

function tiempo(min) {
  if (min < 1) return `${formato(min * 60, 1)} segundos`;
  if (min < 120) return `${formato(min, 1)} minutos`;
  const h = Math.floor(min / 60), m = Math.round(min % 60);
  return `${h} h ${m} min`;
}
function reloj(seg) {
  const h = Math.floor(seg / 3600), m = Math.floor((seg % 3600) / 60), s = Math.floor(seg % 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
function anioTxt(dias) {
  return dias >= 730 ? `${formato(dias / 365.25, 1)} años terrestres` : `${formato(dias, 0)} días`;
}
function diaTxt(h) {
  if (h == null) return "—";
  return h >= 48 ? `${formato(h / 24, 1)} días terrestres` : `${formato(h, 1)} horas`;
}

// cuerpos con diámetro (incluye los extras que suma main.js: planetas enanos, lunas...)
function comparables() {
  const base = ["sol", ...PLANETAS, "luna"];
  const extra = Object.keys(CUERPOS).filter((id) => !base.includes(id) && CUERPOS[id].datos?.diametro_km);
  return [...base.filter((id) => CUERPOS[id]), ...extra];
}

// ------------------------------------------------------------------ armazón: botón y panel
const boton = el("button", { type: "button", class: "ap-boton ap-abrir", "aria-haspopup": "dialog", title: "Herramientas para aprender" },
  `<span class="ap-boton-marca" aria-hidden="true"></span>Aprender`);
slot?.appendChild(boton);

const HERRAMIENTAS = [
  { id: "comparar", nombre: "Comparar", titulo: "Comparador de planetas", armar: armarComparador },
  { id: "luz", nombre: "Velocidad de la luz", titulo: "Viaje a la velocidad de la luz", armar: armarLuz },
  { id: "desafio", nombre: "Desafío", titulo: "Desafío de 5 preguntas", armar: armarDesafio },
  { id: "edad", nombre: "Tu edad", titulo: "Tu edad en otros planetas", armar: armarEdad },
  { id: "historia", nombre: "Exploración", titulo: "Línea de tiempo de la exploración", armar: armarHistoria },
];

const modal = el("div", { class: "ap-modal", hidden: "" });
modal.innerHTML = `
  <div class="ap-fondo" data-cerrar></div>
  <section class="ap-hoja" role="dialog" aria-modal="true" aria-labelledby="ap-titulo">
    <header class="ap-cab">
      <div>
        <div class="ap-kicker">Aprender</div>
        <h2 id="ap-titulo" class="ap-titulo"></h2>
      </div>
      <button type="button" class="ap-cerrar" data-cerrar aria-label="Cerrar">Cerrar</button>
    </header>
    <nav class="ap-pestanas" role="tablist"></nav>
    <div class="ap-contenido"></div>
  </section>`;
document.body.appendChild(modal);
const pestanas = modal.querySelector(".ap-pestanas");
const contenido = modal.querySelector(".ap-contenido");
const titulo = modal.querySelector(".ap-titulo");

let actual = null;
let limpiar = null; // cada herramienta puede devolver una función para frenar animaciones

for (const h of HERRAMIENTAS) {
  const b = el("button", { type: "button", role: "tab", "data-h": h.id }, h.nombre);
  b.addEventListener("click", () => abrirHerramienta(h.id));
  pestanas.appendChild(b);
}

function abrirHerramienta(id) {
  const h = HERRAMIENTAS.find((x) => x.id === id) || HERRAMIENTAS[0];
  limpiar?.(); limpiar = null;
  actual = h.id;
  titulo.textContent = h.titulo;
  for (const b of pestanas.children) {
    const si = b.dataset.h === h.id;
    b.classList.toggle("activo", si);
    b.setAttribute("aria-selected", si);
  }
  contenido.innerHTML = "";
  contenido.scrollTop = 0;
  limpiar = h.armar(contenido) || null;
}

function abrir(id = actual) {
  modal.hidden = false;
  requestAnimationFrame(() => modal.classList.add("visible"));
  document.body.classList.add("en-aprender");
  boton.setAttribute("aria-expanded", "true");
  abrirHerramienta(id);
  app.emit("aprender", true);
}
function cerrar() {
  if (modal.hidden) return;
  limpiar?.(); limpiar = null;
  modal.classList.remove("visible");
  document.body.classList.remove("en-aprender");
  boton.setAttribute("aria-expanded", "false");
  setTimeout(() => { if (!modal.classList.contains("visible")) modal.hidden = true; }, 250);
  app.emit("aprender", false);
  boton.focus({ preventScroll: true });
}

boton.addEventListener("click", () => (modal.hidden ? abrir() : cerrar()));
modal.addEventListener("click", (e) => { if (e.target.closest("[data-cerrar]")) cerrar(); });
addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) { e.stopPropagation(); cerrar(); } }, true);
app.on("aprender-abrir", (id) => abrir(id));
app.on("recorrido", (on) => { if (on) cerrar(); });

// ------------------------------------------------------------------ 1. comparador
function armarComparador(raiz) {
  const ids = comparables();
  const opciones = ids.map((id) => `<option value="${id}">${nombre(id)}</option>`).join("");
  raiz.innerHTML = `
    <p class="ap-intro">Elegí dos cuerpos y miralos lado a lado, en tamaño proporcional.</p>
    <div class="cmp-elegir">
      <label><span>Uno</span><select class="cmp-a">${opciones}</select></label>
      <button type="button" class="cmp-invertir" aria-label="Intercambiar">⇄</button>
      <label><span>Otro</span><select class="cmp-b">${opciones}</select></label>
    </div>
    <figure class="cmp-figura"><svg class="cmp-svg" viewBox="0 0 600 260" role="img"></svg><figcaption class="cmp-frase"></figcaption></figure>
    <table class="ap-tabla cmp-tabla"><thead><tr><th></th><th class="cmp-na"></th><th class="cmp-nb"></th></tr></thead><tbody></tbody></table>`;
  const selA = raiz.querySelector(".cmp-a"), selB = raiz.querySelector(".cmp-b");
  selA.value = "tierra"; selB.value = "marte";
  const dibujar = () => dibujarComparacion(raiz, selA.value, selB.value);
  selA.addEventListener("change", dibujar);
  selB.addEventListener("change", dibujar);
  raiz.querySelector(".cmp-invertir").addEventListener("click", () => { [selA.value, selB.value] = [selB.value, selA.value]; dibujar(); });
  dibujar();
}

function dibujarComparacion(raiz, a, b) {
  const fa = CUERPOS[a], fb = CUERPOS[b];
  const da = fa.datos.diametro_km, db = fb.datos.diametro_km;
  const W = 600, H = 260, M = 24, gap = 40;
  // Saturno ocupa más de ancho por los anillos (borde exterior del anillo A ≈ 2,27 radios)
  const ancho = (id, d) => (id === "saturno" ? d * 2.27 : d);
  const k = Math.min((H - 70) / Math.max(da, db), (W - 2 * M - gap) / (ancho(a, da) + ancho(b, db)));
  const ra = (da * k) / 2, rb = (db * k) / 2;
  const wa = ancho(a, da) * k, wb = ancho(b, db) * k;
  const x0 = (W - (wa + wb + gap)) / 2;
  const cy = (H - 34) / 2 + 4;
  const ca = x0 + wa / 2, cb = x0 + wa + gap + wb / 2;

  const cuerpo = (id, f, cx, r, clave) => {
    const rr = Math.max(r, 0.9);
    // anillo: la mitad de atrás va antes del planeta y la de adelante, recortada, después
    const elipse = id === "saturno"
      ? `<ellipse cx="${cx}" cy="${cy}" rx="${r * 2.27}" ry="${r * 0.42}" fill="none" stroke="${f.color}" stroke-opacity=".6" stroke-width="${Math.max(r * 0.33, 0.6)}"/>`
      : "";
    return `
      <defs>
        <radialGradient id="cmp-s-${clave}" cx=".38" cy=".34" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>
        <clipPath id="cmp-c-${clave}"><rect x="0" y="${cy}" width="600" height="300"/></clipPath>
      </defs>
      <g transform="rotate(-12 ${cx} ${cy})">
        ${elipse}
        <circle cx="${cx}" cy="${cy}" r="${rr}" fill="${f.color}"/>
        <circle cx="${cx}" cy="${cy}" r="${rr}" fill="url(#cmp-s-${clave})"/>
        ${elipse ? `<g clip-path="url(#cmp-c-${clave})">${elipse}</g>` : ""}
      </g>
      ${r < 3 ? `<circle cx="${cx}" cy="${cy}" r="8" fill="none" stroke="currentColor" stroke-opacity=".5" stroke-dasharray="2 2"/>` : ""}
      <text x="${cx}" y="${H - 12}" text-anchor="middle" class="cmp-nombre">${f.nombre}</text>`;
  };
  const svg = raiz.querySelector(".cmp-svg");
  svg.setAttribute("aria-label", `${fa.nombre} y ${fb.nombre} en tamaño proporcional`);
  svg.innerHTML = `<line x1="${M}" y1="${cy}" x2="${W - M}" y2="${cy}" stroke="currentColor" stroke-opacity=".08"/>` +
    cuerpo(a, fa, ca, ra, "a") + cuerpo(b, fb, cb, rb, "b");

  // la frase
  let frase;
  if (a === b) frase = "Elegiste el mismo dos veces: son idénticos, claro.";
  else {
    const [gr, ch] = da >= db ? [a, b] : [b, a];
    const ratio = Math.max(da, db) / Math.min(da, db);
    // volumen: el de la NASA si está (los gigantes son achatados), si no, por el diámetro
    const vg = CUERPOS[gr].datos.volumen_relativo, vc = CUERPOS[ch].datos.volumen_relativo;
    const vol = vg && vc ? vg / vc : ratio ** 3;
    frase = ratio < 1.05
      ? `${may(art(a))} y ${art(b)} tienen casi el mismo tamaño.`
      : `${may(art(gr))} mide <b>${formato(ratio, ratio < 10 ? 1 : 0)} veces</b> el ancho de ${art(ch)}. Adentro entrarían unos <b>${formato(vol, vol < 10 ? 1 : 0)}</b> como ${art(ch)}.`;
    if (Math.min(ra, rb) < 3) frase += ` A esta escala, ${art(ch)} es apenas un punto (marcado con un círculo).`;
  }
  raiz.querySelector(".cmp-frase").innerHTML = frase;

  // la tabla
  const filas = [
    ["Diámetro", (f) => `${formato(f.datos.diametro_km, 0)} km`],
    ["Distancia al Sol", (f) => (f.datos.distancia_sol_millones_km != null ? `${formato(f.datos.distancia_sol_millones_km, 1)} millones de km` : f.datos.distancia_tierra_km ? `${formato(f.datos.distancia_tierra_km, 0)} km de la Tierra` : "—")],
    ["Un día dura", (f) => diaTxt(f.datos.dia_horas)],
    ["Un año dura", (f) => (f.datos.anio_dias ? anioTxt(f.datos.anio_dias) : "—")],
    ["Temperatura", (f) => (f.datos.temp_media_c != null ? `${formato(f.datos.temp_media_c, 0)} °C` : f.datos.temp_superficie_c != null ? `${formato(f.datos.temp_superficie_c, 0)} °C` : f.datos.temp_max_c != null ? `${formato(f.datos.temp_min_c, 0)} a ${formato(f.datos.temp_max_c, 0)} °C` : "—")],
    ["Gravedad", (f) => (f.datos.gravedad_relativa != null ? `${formato(f.datos.gravedad_relativa, 2)} × Tierra` : "—")],
    ["Lunas", (f) => (f.datos.lunas != null ? formato(f.datos.lunas, 0) : "—")],
  ];
  raiz.querySelector(".cmp-na").textContent = fa.nombre;
  raiz.querySelector(".cmp-nb").textContent = fb.nombre;
  raiz.querySelector(".cmp-tabla tbody").innerHTML = filas
    .map(([k, f]) => `<tr><th scope="row">${k}</th><td>${f(fa)}</td><td>${f(fb)}</td></tr>`).join("");
}

// ------------------------------------------------------------------ 2. velocidad de la luz
function armarLuz(raiz) {
  const ids = PLANETAS.filter((id) => CUERPOS[id]);
  const dist = Object.fromEntries(ids.map((id) => [id, CUERPOS[id].datos.distancia_sol_millones_km]));
  const max = dist.neptuno, maxCerca = dist.marte * 1.06;
  const llega = Object.fromEntries(ids.map((id) => [id, minutosLuz(id) * 60])); // segundos

  const pista = (clase, tope, lista) => `
    <div class="luz-pista ${clase}">
      <div class="luz-sol" title="Sol"></div>
      <div class="luz-linea"></div>
      ${clase === "luz-lejos" ? `<div class="luz-grupo">Rocosos (ver la lupa)</div>` : ""}
      ${lista.map((id, n) => `<div class="luz-planeta ${n % 2 && clase !== "luz-lejos" ? "abajo" : ""} ${clase === "luz-lejos" && n < 4 ? "rocoso" : ""}" data-id="${id}" style="left:${(dist[id] / tope) * 100}%; --c:${CUERPOS[id].color}"><i></i><span>${nombre(id)}</span></div>`).join("")}
      <div class="luz-foton"></div>
    </div>`;

  raiz.innerHTML = `
    <p class="ap-intro">La luz viaja a <b>299.792 km por segundo</b>: en un segundo daría unas 7,5 vueltas a la Tierra. Aun así, el Sistema Solar es tan grande que la luz del Sol tarda horas en cruzarlo. Las distancias están a escala.</p>
    <div class="luz-reloj"><span class="luz-reloj-k">Tiempo desde que la luz salió del Sol</span><span class="luz-reloj-v">00:00:00</span><span class="luz-km"></span></div>
    <div class="luz-escena">
      <div class="luz-etq">Todo el sistema, hasta Neptuno</div>
      ${pista("luz-lejos", max * 1.02, ids)}
      <div class="luz-etq">Con lupa: los cuatro planetas rocosos</div>
      ${pista("luz-cerca", maxCerca, ids.slice(0, 4))}
    </div>
    <div class="luz-controles">
      <button type="button" class="luz-play ap-primario">Lanzar la luz</button>
      <button type="button" class="luz-reset">Reiniciar</button>
      <div class="ap-segmento" role="group" aria-label="Velocidad de la animación">
        <button type="button" data-x="1" title="La luz avanza a su velocidad real">Tiempo real</button>
        <button type="button" data-x="60" class="activo" title="1 segundo de animación = 1 minuto">×60</button>
        <button type="button" data-x="600" title="1 segundo de animación = 10 minutos">×600</button>
      </div>
    </div>
    <table class="ap-tabla luz-tabla"><thead><tr><th>Planeta</th><th>Distancia</th><th>La luz tarda</th></tr></thead><tbody>
      ${ids.map((id) => `<tr data-id="${id}"><th scope="row"><i class="punto" style="--c:${CUERPOS[id].color}"></i>${nombre(id)}</th><td>${formato(dist[id], 0)} millones de km</td><td>${tiempo(llega[id] / 60)}</td></tr>`).join("")}
    </tbody></table>`;

  const $ = (s) => raiz.querySelector(s);
  const fotones = raiz.querySelectorAll(".luz-foton");
  let t = 0, x = 60, corriendo = false, raf = 0, antes = 0;

  function pintar() {
    const km = t * C_KM_S;
    const mkm = km / 1e6;
    $(".luz-reloj-v").textContent = reloj(t);
    $(".luz-km").textContent = `${formato(mkm, mkm < 10 ? 1 : 0)} millones de km recorridos`;
    fotones[0].style.left = `${Math.min(mkm / (max * 1.02), 1) * 100}%`;
    fotones[1].style.left = `${Math.min(mkm / maxCerca, 1) * 100}%`;
    fotones[1].classList.toggle("fuera", mkm > maxCerca);
    for (const id of ids) {
      const ok = t >= llega[id];
      raiz.querySelectorAll(`[data-id="${id}"]`).forEach((n) => n.classList.toggle("alcanzado", ok));
    }
  }
  function cuadro(ahora) {
    const dt = Math.min((ahora - antes) / 1000, 0.1);
    antes = ahora;
    t += dt * x;
    if (t >= llega.neptuno) { t = llega.neptuno; parar(); $(".luz-play").textContent = "Otra vez"; }
    pintar();
    if (corriendo) raf = requestAnimationFrame(cuadro);
  }
  function parar() { corriendo = false; cancelAnimationFrame(raf); $(".luz-play").textContent = "Seguir"; }
  $(".luz-play").addEventListener("click", () => {
    if (corriendo) return parar();
    if (t >= llega.neptuno) t = 0;
    corriendo = true; antes = performance.now();
    $(".luz-play").textContent = "Pausa";
    raf = requestAnimationFrame(cuadro);
  });
  $(".luz-reset").addEventListener("click", () => { parar(); t = 0; $(".luz-play").textContent = "Lanzar la luz"; pintar(); });
  raiz.querySelectorAll("[data-x]").forEach((b) => b.addEventListener("click", () => {
    x = Number(b.dataset.x);
    raiz.querySelectorAll("[data-x]").forEach((o) => o.classList.toggle("activo", o === b));
  }));
  pintar();
  return () => cancelAnimationFrame(raf);
}

// ------------------------------------------------------------------ 3. desafío
// (no se pregunta "el más frío": por temperatura media gana Neptuno, pero la atmósfera
// más fría medida es la de Urano, y la ficha de Urano dice eso)
const PROPIEDADES = [
  { k: "diametro_km", mas: "es el más grande", menos: "es el más chico", fmt: (v) => `${formato(v, 0)} km` },
  { k: "temp_media_c", mas: "es el más caliente", menos: null, fmt: (v) => `${formato(v, 0)} °C` },
  { k: "anio_dias", mas: "tiene el año más largo", menos: "tiene el año más corto", fmt: anioTxt },
  { k: "lunas", mas: "tiene más lunas", fmt: (v) => `${formato(v, 0)} ${v === 1 ? "luna" : "lunas"}` },
  { k: "distancia_sol_millones_km", mas: "está más lejos del Sol", menos: "está más cerca del Sol", fmt: (v) => `${formato(v, 0)} millones de km` },
  { k: "dia_horas", mas: null, menos: "tiene el día más corto", fmt: diaTxt },
  { k: "gravedad_relativa", mas: "tiene la gravedad más fuerte", menos: null, fmt: (v) => `${formato(v, 2)} × la de la Tierra` },
];
const V = (id, k) => CUERPOS[id].datos[k];

const PREGUNTAS = {
  extremo() {
    const p = azar(PROPIEDADES);
    const sentidos = [p.mas && "mas", p.menos && "menos"].filter(Boolean);
    const s = azar(sentidos);
    const ops = deA(PLANETAS, 4);
    const orden = [...ops].sort((x, y) => (s === "mas" ? V(y, p.k) - V(x, p.k) : V(x, p.k) - V(y, p.k)));
    if (V(orden[0], p.k) === V(orden[1], p.k)) return PREGUNTAS.extremo(); // empate: otra
    return {
      pregunta: `De estos cuatro, ¿cuál ${s === "mas" ? p.mas : p.menos}?`,
      opciones: ops.map(nombre), correcta: ops.indexOf(orden[0]),
      explicacion: `${orden.map((id) => `${nombre(id)}: ${p.fmt(V(id, p.k))}`).join(" · ")}.` +
        (p.k === "temp_media_c" && ops.includes("venus") && ops.includes("mercurio") ? " Venus le gana a Mercurio porque su atmósfera atrapa el calor." : ""),
    };
  },
  peso() {
    const id = azar(PLANETAS.filter((x) => x !== "tierra"));
    const kg = azar([40, 50, 60, 70, 80]);
    // opciones bien distintas entre sí (Venus, Saturno y Urano tienen gravedades muy parecidas)
    const elegidos = [id];
    for (const x of mezclar(PLANETAS)) {
      if (elegidos.length === 4) break;
      if (elegidos.every((y) => Math.abs(V(x, "gravedad_relativa") - V(y, "gravedad_relativa")) > 0.08)) elegidos.push(x);
    }
    const ops = mezclar(elegidos);
    return {
      pregunta: `Si en la Tierra la balanza marca ${kg} kg, ¿cuánto marcaría en ${nombre(id)}?`,
      opciones: ops.map((x) => `${formato(pesoEn(x, kg), 1)} kg`), correcta: ops.indexOf(id),
      explicacion: `La gravedad de ${nombre(id)} es ${formato(V(id, "gravedad_relativa"), 2)} veces la de la Tierra, así que la balanza marcaría ${formato(pesoEn(id, kg), 1)} kg. Tu masa es la misma: lo que cambia es cuánto te atrae el planeta.`,
    };
  },
  luz() {
    const ops = deA(PLANETAS, 4);
    const id = azar(ops);
    return {
      pregunta: `¿Cuánto tarda la luz del Sol en llegar a ${art(id)}?`,
      opciones: ops.map((x) => tiempo(minutosLuz(x))), correcta: ops.indexOf(id),
      explicacion: `${may(art(id))} está a ${formato(V(id, "distancia_sol_millones_km"), 0)} millones de km. A 299.792 km por segundo, la luz tarda ${tiempo(minutosLuz(id))}. Cuando lo mirás, lo ves como era hace ese tiempo.`,
    };
  },
  tierras() {
    const gigantes = ["jupiter", "saturno", "urano", "neptuno"].filter((x) => CUERPOS[x]);
    const id = azar(gigantes);
    const ops = mezclar(gigantes);
    return {
      pregunta: `¿Cuántas Tierras entrarían adentro de ${nombre(id)}?`,
      opciones: ops.map((x) => `Unas ${formato(V(x, "volumen_relativo"), 0)}`), correcta: ops.indexOf(id),
      explicacion: `Por volumen, en ${nombre(id)} entran unas ${formato(V(id, "volumen_relativo"), 0)} Tierras. Júpiter es el campeón: más de 1.300.`,
    };
  },
  rotacion() {
    const res = PLANETAS.find((x) => Math.abs(V(x, "rotacion_horas")) / 24 > V(x, "anio_dias"));
    const ops = mezclar([res, ...deA(PLANETAS.filter((x) => x !== res), 3)]);
    return {
      pregunta: "¿En qué planeta tarda más una vuelta sobre sí mismo que una vuelta entera al Sol?",
      opciones: ops.map(nombre), correcta: ops.indexOf(res),
      explicacion: `${nombre(res)} tarda ${formato(Math.abs(V(res, "rotacion_horas")) / 24, 0)} días en girar sobre sí mismo y ${formato(V(res, "anio_dias"), 0)} en dar la vuelta al Sol. Y encima gira al revés.`,
    };
  },
  orden() {
    const n = 1 + Math.floor(Math.random() * (PLANETAS.length - 2));
    const id = PLANETAS[n];
    const ops = mezclar([id, ...deA(PLANETAS.filter((x, j) => x !== id && Math.abs(j - n) !== 1), 3)]);
    return {
      pregunta: `Contando desde el Sol, ¿qué planeta está entre ${nombre(PLANETAS[n - 1])} y ${nombre(PLANETAS[n + 1])}?`,
      opciones: ops.map(nombre), correcta: ops.indexOf(id),
      explicacion: `El orden es ${PLANETAS.map(nombre).join(", ")}. Una frase para recordarlo: «Mi Vieja Tía Marta Jamás Supo Usar Navaja».`,
    };
  },
};

function armarDesafio(raiz, directo = false) {
  const tipos = mezclar(["extremo", "extremo", "peso", "luz", "tierras", "rotacion", "orden"]).slice(0, 5);
  const preguntas = tipos.map((t) => PREGUNTAS[t]());
  let n = 0, aciertos = 0;

  function mostrarPregunta() {
    const p = preguntas[n];
    raiz.innerHTML = `
      <div class="des-cab"><span>Pregunta ${n + 1} de ${preguntas.length}</span><span class="des-puntos">${aciertos} ${aciertos === 1 ? "acierto" : "aciertos"}</span></div>
      <div class="ap-barra"><div style="width:${(n / preguntas.length) * 100}%"></div></div>
      <h3 class="des-pregunta">${p.pregunta}</h3>
      <div class="des-opciones">${p.opciones.map((o, j) => `<button type="button" data-j="${j}">${o}</button>`).join("")}</div>
      <div class="des-explica" hidden></div>`;
    raiz.querySelectorAll("[data-j]").forEach((b) => b.addEventListener("click", () => responder(Number(b.dataset.j))));
  }
  function responder(j) {
    const p = preguntas[n];
    const ok = j === p.correcta;
    if (ok) aciertos++;
    raiz.querySelectorAll("[data-j]").forEach((b) => {
      const k = Number(b.dataset.j);
      b.disabled = true;
      if (k === p.correcta) b.classList.add("correcta");
      else if (k === j) b.classList.add("incorrecta");
    });
    raiz.querySelector(".des-puntos").textContent = `${aciertos} ${aciertos === 1 ? "acierto" : "aciertos"}`;
    const ex = raiz.querySelector(".des-explica");
    ex.hidden = false;
    ex.innerHTML = `<p class="des-veredicto ${ok ? "si" : "no"}">${ok ? azar(["¡Bien!", "¡Exacto!", "¡Eso!"]) : "No era esa. La respuesta es " + p.opciones[p.correcta] + "."}</p>
      <p>${p.explicacion}</p>
      <button type="button" class="des-sig ap-primario">${n + 1 < preguntas.length ? "Siguiente" : "Ver resultado"}</button>`;
    const sig = ex.querySelector(".des-sig");
    sig.addEventListener("click", () => { n++; n < preguntas.length ? mostrarPregunta() : final(); });
    sig.focus({ preventScroll: true });
    ex.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  function final() {
    const msj = aciertos === 5 ? "¡Perfecto! Sabés un montón del Sistema Solar."
      : aciertos >= 3 ? "¡Muy bien! Ya tenés el Sistema Solar bastante claro."
      : "Buen comienzo. Cada respuesta que viste es algo nuevo que ya sabés.";
    raiz.innerHTML = `
      <div class="des-final">
        <div class="des-nota"><b>${aciertos}</b><span>de ${preguntas.length}</span></div>
        <p>${msj}</p>
        <p class="ap-suave">Las preguntas salen de los datos de la NASA que usa esta web, así que cada ronda es distinta.</p>
        <button type="button" class="des-otra ap-primario">Otra ronda</button>
      </div>`;
    raiz.querySelector(".des-otra").addEventListener("click", () => armarDesafio(raiz, true));
  }
  if (directo) return mostrarPregunta();
  raiz.innerHTML = `
    <div class="des-inicio">
      <p class="ap-intro">Cinco preguntas rápidas, con la respuesta explicada después de cada una. No es un examen: equivocarse también enseña.</p>
      <button type="button" class="des-empezar ap-primario">Empezar</button>
    </div>`;
  raiz.querySelector(".des-empezar").addEventListener("click", mostrarPregunta);
}

// ------------------------------------------------------------------ 4. tu edad en otros planetas
function armarEdad(raiz) {
  const hoy = new Date();
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  raiz.innerHTML = `
    <p class="ap-intro">Un año es lo que tarda un planeta en dar una vuelta al Sol. Como cada uno tarda distinto, tu edad cambia según dónde la cuentes.</p>
    <label class="edad-campo"><span>Tu fecha de nacimiento</span><input type="date" class="edad-fecha" max="${iso(hoy)}" min="1900-01-01"></label>
    <p class="ap-suave">La fecha no se guarda ni se envía a ningún lado.</p>
    <div class="edad-res"></div>`;
  const inp = raiz.querySelector(".edad-fecha");
  const res = raiz.querySelector(".edad-res");
  const fechaLarga = (d) => d.toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" });

  function calcular() {
    const nac = new Date(`${inp.value}T00:00:00`);
    if (!inp.value || Number.isNaN(nac.getTime()) || nac > hoy) { res.innerHTML = ""; return; }
    const dias = (hoy - nac) / 86400000;
    const filas = PLANETAS.map((id) => {
      const anio = V(id, "anio_dias");
      const edad = dias / anio;
      let proximo = new Date(hoy.getTime() + (Math.floor(edad) + 1 - edad) * anio * 86400000);
      let cumple = Math.floor(edad) + 1;
      if (id === "tierra") { // en la Tierra, con el calendario de verdad
        proximo = new Date(hoy.getFullYear(), nac.getMonth(), nac.getDate());
        if (proximo <= hoy) proximo.setFullYear(proximo.getFullYear() + 1);
        cumple = proximo.getFullYear() - nac.getFullYear();
      }
      const truncado = Math.floor(edad * 10) / 10; // sin redondear para arriba: 31,96 sigue siendo 31,9
      const edadTxt = edad < 1 ? `${Math.floor(edad * 100)} % de un año` : `${formato(truncado, 1)} años`;
      const prox = `cumplís ${cumple} el ${fechaLarga(proximo)}`;
      return `<tr${id === "tierra" ? ' class="es-tierra"' : ""}><th scope="row"><i class="punto" style="--c:${CUERPOS[id].color}"></i>${nombre(id)}</th><td class="edad-v">${edadTxt}</td><td>${prox}</td></tr>`;
    }).join("");
    const merc = Math.floor(dias / V("mercurio", "anio_dias"));
    res.innerHTML = `
      <p class="edad-frase">Llevás <b>${formato(dias, 0)} días</b> en la Tierra. En Mercurio ya habrías festejado <b>${formato(merc, 0)} cumpleaños</b>.</p>
      <table class="ap-tabla edad-tabla"><thead><tr><th>Planeta</th><th>Tu edad</th><th>Próximo cumpleaños</th></tr></thead><tbody>${filas}</tbody></table>`;
  }
  inp.addEventListener("input", calcular);
  inp.addEventListener("change", calcular);
}

// ------------------------------------------------------------------ 5. línea de tiempo
function armarHistoria(raiz) {
  raiz.innerHTML = `
    <p class="ap-intro">En menos de 70 años pasamos del primer satélite a mandar naves a todos los planetas. Estos son algunos de los pasos.</p>
    <ol class="hist-lista">
      ${HITOS.map(([anio, quien, que]) => `<li><span class="hist-anio">${anio}</span><div><b>${quien}</b><p>${que}</p></div></li>`).join("")}
    </ol>
    <p class="ap-suave">Tocá un planeta en el Sistema Solar y mirá la sección «Exploración» de su ficha para ver todas sus misiones.</p>`;
}

export const aprender = { abrir, cerrar };
