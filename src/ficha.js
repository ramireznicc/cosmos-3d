// ficha.js — el panel de información de cada cuerpo o lugar de la galaxia.
//
//   mostrarFicha(ficha, id?)   arma y abre el panel (ficha = CUERPOS[id] o GALAXIA[id])
//   cerrarFicha()
//   fichaAbierta() -> bool
// Al cerrar con la ✕ emite app "ficha-cerrada".
import { app } from "./app.js";
import { CUERPOS, pesoEn, cuantasTierras, minutosLuz, formato } from "./datos.js";

const $ = (s) => document.querySelector(s);
const panel = $("#panel");
const contenido = $("#panel-contenido");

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
  edad_millones_anios: ["Edad", (v) => (v >= 1000 ? `${formato(v / 1000, 1)} mil millones de años` : `${formato(v, 0)} millones de años`)],
  diametro_anios_luz: ["Diámetro", (v) => `${formato(v, 0)} años luz`],
  distancia_anios_luz: ["Distancia a nosotros", (v) => `${formato(v, 0)} años luz`],
  constelacion: ["Constelación", (v) => v],
  vuelta_del_sol_millones_anios: ["Una vuelta del Sol", (v) => `${formato(v, 0)} millones de años`],
  velocidad_del_sol_km_h: ["Velocidad del Sol", (v) => `${formato(v, 0)} km/h`],
  tipo: ["Tipo", (v) => v],
};
function horas(h) {
  if (h >= 48) return `${formato(h / 24, 1)} días terrestres`;
  const hh = Math.floor(h), mm = Math.round((h - hh) * 60);
  return mm ? `${hh} h ${mm} min` : `${hh} h`;
}

let pesoUsuario = Number(localStorage.getItem("cosmos.peso")) || 70;

export function mostrarFicha(f, id) {
  if (!f) return;
  id ??= Object.keys(CUERPOS).find((k) => CUERPOS[k] === f);
  const esCuerpo = id && CUERPOS[id] === f;
  const datos = Object.entries(f.datos || {})
    .filter(([k, v]) => v != null && k !== "volumen_relativo" && (k !== "gravedad_relativa" || id === "sol"))
    .map(([k, v]) => {
      const [nom, fmt] = ETIQUETAS_DATOS[k] || [k.replace(/_/g, " "), (x) => (typeof x === "number" ? formato(x) : x)];
      return `<div class="dato"><div class="k">${nom}</div><div class="v">${fmt(v)}</div></div>`;
    })
    .join("");

  let comp = "";
  if (esCuerpo) {
    const g = f.datos.gravedad_relativa;
    if (g != null && id !== "tierra") {
      comp += `<div class="comparacion"><div class="ico">⚖️</div><div class="t">Si pesás <input id="peso" type="number" min="1" max="400" value="${pesoUsuario}"> kg,
        acá la balanza marcaría <b id="peso-res">${formato(pesoEn(id, pesoUsuario), 1)} kg</b>.</div></div>`;
    }
    const n = cuantasTierras(id);
    if (n != null && id !== "tierra") {
      comp += n >= 1
        ? `<div class="comparacion"><div class="ico">🌍</div><div class="t">Adentro entrarían <b>${formato(n, 0)} Tierras</b>.</div></div>`
        : `<div class="comparacion"><div class="ico">🌍</div><div class="t">Harían falta <b>${formato(1 / n, 0)}</b> como este para llenar una Tierra.</div></div>`;
    }
    const min = minutosLuz(id);
    if (min != null) {
      const txt = min < 1 ? `${formato(min * 60, 1)} segundos` : min < 120 ? `${formato(min, 1)} minutos` : `${formato(min / 60, 1)} horas`;
      const desde = id === "luna" ? "desde la Tierra" : id === "sol" ? "hasta la Tierra" : "desde el Sol";
      comp += `<div class="comparacion"><div class="ico">💡</div><div class="t">La luz tarda <b>${txt}</b> en llegar ${desde}.</div></div>`;
    }
  }

  contenido.innerHTML = `
    <article class="ficha" style="--c:${f.color || "var(--acento)"}">
      ${f.tipo ? `<div class="ficha-tipo">${f.tipo}</div>` : ""}
      <h2>${f.nombre}</h2>
      <p class="resumen">${f.resumen}</p>
      ${datos ? `<h3>Datos</h3><div class="datos">${datos}</div>` : ""}
      ${comp ? `<h3>Para comparar</h3>${comp}` : ""}
      ${f.curiosidades?.length ? `<h3>Curiosidades</h3><ul class="curiosidades">${f.curiosidades.map((c) => `<li>${c}</li>`).join("")}</ul>` : ""}
      ${(f.secciones || []).map(seccion).join("")}
    </article>`;
  panel.scrollTop = 0;
  const inp = $("#peso");
  if (inp) inp.addEventListener("input", () => {
    const kg = Number(inp.value);
    if (!kg) return;
    pesoUsuario = kg; localStorage.setItem("cosmos.peso", kg);
    $("#peso-res").textContent = `${formato(pesoEn(id, kg), 1)} kg`;
  });
  panel.classList.add("abierto");
  panel.setAttribute("aria-hidden", "false");
}

// secciones opcionales de una ficha (las agrega el contenido de datos.js):
//   { titulo, texto }                         párrafo
//   { titulo, items: ["...", ...] }           lista
//   { titulo, filas: [["clave", "valor"]] }   tabla corta
function seccion(s) {
  let cuerpo = "";
  if (s.texto) cuerpo += `<p class="seccion-texto">${s.texto}</p>`;
  if (s.items?.length) cuerpo += `<ul class="seccion-lista">${s.items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
  if (s.filas?.length) cuerpo += `<dl class="seccion-filas">${s.filas.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>`;
  return `<section class="seccion" data-clave="${s.clave || ""}"><h3>${s.titulo}</h3>${cuerpo}</section>`;
}

export function cerrarFicha() {
  panel.classList.remove("abierto");
  panel.setAttribute("aria-hidden", "true");
}

export function fichaAbierta() {
  return panel.classList.contains("abierto");
}

$("#cerrar").addEventListener("click", () => {
  cerrarFicha();
  app.emit("ficha-cerrada");
});
