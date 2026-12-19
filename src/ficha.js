// ficha.js — el panel de información de cada cuerpo o lugar de la galaxia.
//
//   mostrarFicha(ficha, id?)   arma y abre el panel (ficha = CUERPOS[id] o GALAXIA[id])
//   cerrarFicha()
//   fichaAbierta() -> bool
// Al cerrar con la ✕ (o arrastrando la hoja hacia abajo en el celular) emite app "ficha-cerrada".
//
// Estructura (estilos en style.css): cabecera de lámina con glifo a escala, resumen con
// capitular, cifras destacadas, posición en el Sistema Solar, tabla de datos, comparaciones,
// curiosidades y `secciones` opcionales. Cada bloque lleva .rv y --i para la cascada de entrada.
import { app } from "./app.js";
import { CUERPOS, GALAXIA, pesoEn, cuantasTierras, minutosLuz, formato } from "./datos.js";

const $ = (s) => document.querySelector(s);
const panel = $("#panel");
const contenido = $("#panel-contenido");
const pocoMovimiento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

const grande = (v) => (v >= 1e9 ? `${formato(v / 1e6, 0)} millones` : formato(v, 0));
const ETIQUETAS_DATOS = {
  diametro_km: ["Diámetro", (v) => `${formato(v, 0)} km`],
  distancia_sol_millones_km: ["Distancia al Sol", (v) => `${formato(v, 1)} millones de km`],
  distancia_tierra_millones_km: ["Distancia a la Tierra", (v) => `${formato(v, 1)} millones de km`],
  distancia_tierra_km: ["Distancia a la Tierra", (v) => `${formato(v, 0)} km`],
  dia_horas: ["Un día dura", (v) => horas(v)],
  rotacion_horas: ["Gira sobre sí en", (v) => `${horas(Math.abs(v))}${v < 0 ? " (al revés)" : ""}`],
  rotacion_ecuador_dias: ["Gira sobre sí en", (v) => `${formato(v, 1)} días`],
  orbita_tierra_dias: ["Vuelta a la Tierra", (v) => `${formato(v, 1)} días`],
  anio_dias: ["Un año dura", (v) => (v >= 730 ? `${formato(v / 365.25, 1)} años terrestres` : `${formato(v, 1)} días`)],
  temp_media_c: ["Temperatura media", (v) => `${formato(v, 0)} °C`],
  temp_min_c: ["Temperatura mínima", (v) => `${formato(v, 0)} °C`],
  temp_max_c: ["Temperatura máxima", (v) => `${formato(v, 0)} °C`],
  temp_superficie_c: ["Superficie", (v) => `${formato(v, 0)} °C`],
  temp_nucleo_c: ["Núcleo", (v) => `${formato(v, 0)} °C`],
  lunas: ["Lunas", (v) => formato(v, 0)],
  planetas: ["Planetas", (v) => formato(v, 0)],
  gravedad_relativa: ["Gravedad", (v) => `${formato(v, 2)} × la Tierra`],
  masa_relativa: ["Masa", (v) => `${formato(v, 3)} × la Tierra`],
  masa_soles: ["Masa", (v) => `${grande(v)} de soles`],
  edad_millones_anios: ["Edad", (v) => (v >= 1000 ? `${formato(v / 1000, 1)} mil millones de años` : `${formato(v, 0)} millones de años`)],
  diametro_anios_luz: ["Diámetro", (v) => `${formato(v, 0)} años luz`],
  distancia_anios_luz: ["Distancia a nosotros", (v) => `${formato(v, 0)} años luz`],
  distancia_al_centro_anios_luz: ["Distancia al centro", (v) => `${formato(v, 0)} años luz`],
  estrellas_min: ["Estrellas (mínimo)", (v) => grande(v)],
  estrellas_max: ["Estrellas (máximo)", (v) => grande(v)],
  constelacion: ["Constelación", (v) => v],
  catalogo: ["Catálogo", (v) => v],
  entre: ["Entre", (v) => v],
  vuelta_del_sol_millones_anios: ["Una vuelta del Sol", (v) => `${formato(v, 0)} millones de años`],
  velocidad_del_sol_km_h: ["Velocidad del Sol", (v) => `${formato(v, 0)} km/h`],
  tipo: ["Tipo", (v) => v],
};
// cifras grandes de la cabecera, en orden de preferencia (se muestran hasta 3)
const DESTACAR = [
  ["diametro_km", "diametro_anios_luz"],
  ["distancia_sol_millones_km", "distancia_tierra_millones_km", "distancia_tierra_km", "distancia_anios_luz", "distancia_al_centro_anios_luz"],
  ["anio_dias", "orbita_tierra_dias", "edad_millones_anios"],
  ["temp_media_c", "temp_superficie_c", "lunas", "masa_soles"],
];
const OCULTOS = new Set(["volumen_relativo"]);

function horas(h) {
  if (h >= 48) return `${formato(h / 24, 1)} días terrestres`;
  const hh = Math.floor(h), mm = Math.round((h - hh) * 60);
  return mm ? `${hh} h ${mm} min` : `${hh} h`;
}
function etiqueta(k, v) {
  const [nom, fmt] = ETIQUETAS_DATOS[k] || [k.charAt(0).toUpperCase() + k.slice(1).replace(/_/g, " "), (x) => (typeof x === "number" ? formato(x) : x)];
  const txt = Array.isArray(v) ? v.join(" · ") : fmt(v);
  return [nom, txt];
}
// "108,2 millones de km" -> ["108,2", "millones de km"]
function partir(txt) {
  const m = String(txt).match(/^(-?[\d.,]+)\s*(.*)$/);
  return m ? [m[1], m[2]] : [txt, ""];
}
function romano(n) {
  const t = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let s = "";
  for (const [v, r] of t) while (n >= v) { s += r; n -= v; }
  return s;
}

const ico = (nombre) => `<svg class="ico"><use href="#i-${nombre}"/></svg>`;

// glifo de cabecera: el cuerpo y la Tierra dibujados a la misma escala
function glifo(id, f, esCuerpo) {
  const dT = CUERPOS.tierra?.datos.diametro_km;
  const d = f.datos?.diametro_km;
  if (esCuerpo && d && dT) {
    const k = d / dT, R = 38;
    const esTierra = id === "tierra";
    let dibujo;
    if (esTierra) {
      dibujo = `<circle class="g-tierra" cx="50" cy="50" r="${R}"/>`;
    } else if (k >= 1) {
      // el cuerpo ocupa el glifo; la Tierra, chiquita al costado
      const rT = Math.max(R / k, 0.8), off = (R + rT + 3) * 0.707;
      dibujo = `<circle class="g-cuerpo" cx="50" cy="50" r="${R}"/>
        <circle class="g-tierra" cx="${(50 + off).toFixed(2)}" cy="${(50 + off).toFixed(2)}" r="${rT.toFixed(2)}"/>`;
    } else {
      // la Tierra es el contorno punteado; el cuerpo, adentro
      dibujo = `<circle class="g-tierra" cx="50" cy="50" r="${R}" style="fill:none;stroke-dasharray:2 2"/>
        <circle class="g-cuerpo" cx="50" cy="50" r="${Math.max(R * k, 2).toFixed(2)}"/>`;
    }
    const nota = esTierra ? "" : k >= 1 ? "Tierra a escala" : "Contorno: Tierra";
    return `<div class="glifo rv" style="--i:1" title="${esTierra ? "La Tierra" : `${f.nombre} y la Tierra, a la misma escala`}">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <g class="g-giro"><circle class="g-linea" cx="50" cy="50" r="48" stroke-dasharray="1 5"/></g>
        <path class="g-linea" d="M50 0v6M50 94v6M0 50h6M94 50h6"/>
        ${dibujo}
        ${nota ? `<text class="g-txt" x="50" y="${k >= 1 ? 7 : 99.5}" text-anchor="middle">${nota}</text>` : ""}
      </svg></div>`;
  }
  return `<div class="glifo rv" style="--i:1"><svg viewBox="0 0 100 100" aria-hidden="true">
      <g class="g-giro"><circle class="g-linea" cx="50" cy="50" r="48" stroke-dasharray="1 5"/></g>
      <path class="g-linea" d="M50 0v6M50 94v6M0 50h6M94 50h6"/>
      <g class="g-icono"><use href="#i-${id === "via_lactea" || id === "brazo_orion" ? "galaxia" : "reticula"}" x="22" y="22" width="56" height="56"/></g>
    </svg></div>`;
}

// regla con la distancia al Sol de todos los cuerpos que la tienen (escala raíz cuadrada)
function posicion(id, f) {
  const d = f.datos?.distancia_sol_millones_km;
  if (d == null) return "";
  const todos = Object.entries(CUERPOS).filter(([, c]) => c.datos?.distancia_sol_millones_km != null);
  const max = Math.max(...todos.map(([, c]) => c.datos.distancia_sol_millones_km));
  const x = (v) => `${(Math.sqrt(v / max) * 100).toFixed(2)}%`;
  const puntos = todos.map(([k, c]) => k === id
    ? `<i class="p yo" style="--x:${x(c.datos.distancia_sol_millones_km)}"><span>${c.nombre}</span></i>`
    : `<i class="p" style="--x:${x(c.datos.distancia_sol_millones_km)}" title="${c.nombre}"></i>`).join("");
  return `<div class="posicion rv" style="--i:5"><div class="pista"><i class="sol" title="Sol"></i>${puntos}</div>
    <div class="pie"><span>Sol</span><span>Distancia al Sol · escala comprimida</span></div></div>`;
}

let pesoUsuario = Number(localStorage.getItem("cosmos.peso")) || 70;

export function mostrarFicha(f, id) {
  if (!f) return;
  id ??= Object.keys(CUERPOS).find((k) => CUERPOS[k] === f) ?? Object.keys(GALAXIA).find((k) => GALAXIA[k] === f);
  const esCuerpo = !!id && CUERPOS[id] === f;
  let i = 0; // orden de la cascada
  let nSec = 0;
  const h3 = (t) => `<h3 class="rv" style="--i:${i++}"><span class="num">§ ${String(++nSec).padStart(2, "0")}</span>${t}</h3>`;

  const entradas = Object.entries(f.datos || {})
    .filter(([k, v]) => v != null && !OCULTOS.has(k) && (k !== "gravedad_relativa" || id === "sol"));

  // destacados
  const usados = new Set();
  const dest = [];
  for (const grupo of DESTACAR) {
    if (dest.length >= 3) break;
    const k = grupo.find((g) => typeof f.datos?.[g] === "number");
    if (!k) continue;
    usados.add(k);
    const [nom, txt] = etiqueta(k, f.datos[k]);
    const [num, uni] = partir(txt);
    dest.push(`<div class="dest"><div class="k">${nom}</div><div class="n" data-n="${num}">${num}</div><div class="u">${uni || "&nbsp;"}</div></div>`);
  }

  const lam = Object.keys(esCuerpo ? CUERPOS : GALAXIA).indexOf(id) + 1;
  i = 0;
  const cab = `<header class="ficha-cab">
      <div class="ficha-lam rv" style="--i:${i++}">Lám. ${lam > 0 ? romano(lam) : "—"} · ${esCuerpo ? "Sistema Solar" : "Vía Láctea"}</div>
      <div class="ficha-tipo rv" style="--i:${i++}">${f.tipo || (esCuerpo ? "Cuerpo celeste" : "Lugar de la galaxia")}</div>
      <h2>${f.nombre}</h2>
      ${glifo(id, f, esCuerpo)}
    </header>`;
  i = 3;
  const resumen = f.resumen ? `<p class="resumen rv" style="--i:${i++}">${f.resumen}</p>` : "";
  const destacados = dest.length
    ? `<div class="destacados rv" style="--i:${i++};grid-template-columns:repeat(${dest.length},minmax(0,1fr))">${dest.join("")}</div>` : "";
  const pos = posicion(id, f); if (pos) i++;

  const filas = entradas.filter(([k]) => !usados.has(k)).map(([k, v]) => {
    const [nom, txt] = etiqueta(k, v);
    return `<div class="dato rv" style="--i:${i++}"><div class="k">${nom}</div><div class="v">${txt}</div></div>`;
  });
  const datos = filas.length ? h3("Datos") + `<div class="datos">${filas.join("")}</div>` : "";

  let comp = "";
  if (esCuerpo) {
    const items = [];
    const g = f.datos.gravedad_relativa;
    if (g != null && id !== "tierra") {
      items.push(["escala", `Si pesás <input id="peso" type="number" inputmode="decimal" min="1" max="400" value="${pesoUsuario}" aria-label="Tu peso en kilos"> kg,
        acá la balanza marcaría <b id="peso-res">${formato(pesoEn(id, pesoUsuario), 1)} kg</b>.`]);
    }
    const n = cuantasTierras(id);
    if (n != null && id !== "tierra") {
      items.push(["globo", n >= 1
        ? `Adentro entrarían <b>${formato(n, 0)} Tierras</b>.`
        : `Harían falta <b>${formato(1 / n, 0)}</b> como este para llenar una Tierra.`]);
    }
    const min = minutosLuz(id);
    if (min != null) {
      const txt = min < 1 ? `${formato(min * 60, 1)} segundos` : min < 120 ? `${formato(min, 1)} minutos` : `${formato(min / 60, 1)} horas`;
      const desde = id === "luna" ? "desde la Tierra" : id === "sol" ? "hasta la Tierra" : "desde el Sol";
      items.push(["luz", `La luz tarda <b>${txt}</b> en llegar ${desde}.`]);
    }
    if (items.length) {
      comp = h3("Para comparar") + items.map(([icono, t]) => `<div class="comparacion rv" style="--i:${i++}">${ico(icono)}<div class="t">${t}</div></div>`).join("");
    }
  }

  const cur = f.curiosidades?.length
    ? h3("Curiosidades") + `<ul class="curiosidades">${f.curiosidades.map((c) => `<li class="rv" style="--i:${i++}">${c}</li>`).join("")}</ul>` : "";

  // secciones opcionales (las agrega el contenido de datos.js):
  //   { clave, titulo, texto }                         párrafo
  //   { clave, titulo, items: ["...", ...] }           lista
  //   { clave, titulo, filas: [["clave", "valor"]] }   tabla corta (con valores largos: .prosa, tipo cronología)
  const secciones = (f.secciones || []).map((s) => {
    let cuerpo = "";
    if (s.texto) cuerpo += `<p class="seccion-texto rv" style="--i:${i++}">${s.texto}</p>`;
    if (s.items?.length) cuerpo += `<ul class="seccion-lista">${s.items.map((x) => `<li class="rv" style="--i:${i++}">${x}</li>`).join("")}</ul>`;
    const prosa = s.filas?.some(([, v]) => String(v).length > 26) ? " prosa" : "";
    if (s.filas?.length) cuerpo += `<dl class="seccion-filas${prosa} rv" style="--i:${i++}">${s.filas.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>`;
    return `<section class="seccion" data-clave="${s.clave || ""}">${h3(s.titulo || "")}${cuerpo}</section>`;
  }).join("");

  contenido.innerHTML = `
    <article class="ficha" style="--c:${f.color || "var(--acento)"}">
      ${cab}${resumen}${destacados}${pos}${datos}${comp}${cur}${secciones}
      <footer class="ficha-pie rv" style="--i:${i++}"><span>Fuente: NASA / ESA</span><span>Cosmos</span></footer>
    </article>`;
  panel.scrollTop = 0;

  const inp = $("#peso");
  if (inp) inp.addEventListener("input", () => {
    const kg = Number(inp.value);
    if (!kg || kg < 0) return;
    pesoUsuario = kg; localStorage.setItem("cosmos.peso", kg);
    const res = $("#peso-res");
    res.textContent = `${formato(pesoEn(id, kg), 1)} kg`;
    res.classList.remove("tic"); void res.offsetWidth; res.classList.add("tic");
  });

  panel.classList.remove("arrastrando");
  panel.style.transform = "";
  panel.classList.add("abierto");
  panel.setAttribute("aria-hidden", "false");
  contar();
}

// las cifras destacadas cuentan desde cero al abrir
let cuenta = 0;
function contar() {
  const els = [...contenido.querySelectorAll(".dest .n")];
  const yo = ++cuenta;
  if (pocoMovimiento()) return;
  const metas = els.map((el) => {
    const s = el.dataset.n;
    const dec = s.includes(",") ? s.split(",")[1].length : 0;
    const v = Number(s.replace(/\./g, "").replace(",", "."));
    return { el, v, dec, s };
  }).filter((m) => Number.isFinite(m.v));
  metas.forEach((m) => (m.el.textContent = formato(0, m.dec)));
  const t0 = performance.now() + 300, dur = 1100;
  const paso = (t) => {
    if (yo !== cuenta) return;
    const k = Math.min(1, Math.max(0, (t - t0) / dur));
    const e = 1 - Math.pow(1 - k, 4);
    for (const m of metas) m.el.textContent = k >= 1 ? m.s : formato(m.v * e, m.dec);
    if (k < 1) requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
}

export function cerrarFicha() {
  panel.classList.remove("abierto", "arrastrando");
  panel.style.transform = "";
  panel.setAttribute("aria-hidden", "true");
}

export function fichaAbierta() {
  return panel.classList.contains("abierto");
}

function cerrarYAvisar() {
  cerrarFicha();
  app.emit("ficha-cerrada");
}
$("#cerrar").addEventListener("click", cerrarYAvisar);

// celular: arrastrar la hoja hacia abajo para cerrarla
const asa = panel.querySelector(".asa");
if (asa) {
  let y0 = null, dy = 0;
  asa.addEventListener("pointerdown", (e) => {
    y0 = e.clientY; dy = 0;
    asa.setPointerCapture(e.pointerId);
    panel.classList.add("arrastrando");
  });
  asa.addEventListener("pointermove", (e) => {
    if (y0 == null) return;
    dy = Math.max(0, e.clientY - y0);
    panel.style.transform = `translateY(${dy}px)`;
  });
  const soltar = () => {
    if (y0 == null) return;
    y0 = null;
    panel.classList.remove("arrastrando");
    panel.style.transform = "";
    if (dy > 80) cerrarYAvisar();
  };
  asa.addEventListener("pointerup", soltar);
  asa.addEventListener("pointercancel", soltar);
}
