// Cosmos: de la Vía Láctea al Sistema Solar.
// Dos escenas que comparten cámara y renderer: la galaxia (partículas, galaxia.js)
// y el Sistema Solar (GLB exportado de Blender: guts/blender/cosmos/build_solar.py).
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { crearGalaxia, estrellasRecomendadas } from "./galaxia.js?v=1";
import { CUERPOS, GALAXIA, pesoEn, cuantasTierras, minutosLuz, formato } from "./datos.js?v=1";

const MODEL_URL = "public/models/sistema_solar.glb?v=1";
const BG_URL = "public/textures/2k_stars_milky_way.jpg";
const ORDEN = ["sol", "mercurio", "venus", "tierra", "luna", "marte", "jupiter", "saturno", "urano", "neptuno"];

// ------------------------------------------------------------------ base
const container = document.getElementById("viewer");
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
container.appendChild(renderer.domElement);

const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.05, 4000);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;

const $ = (s) => document.querySelector(s);
const labelsEl = $("#labels");
const panel = $("#panel");
const panelContenido = $("#panel-contenido");
let modo = "galaxia"; // "galaxia" | "sistema"
let velocidad = 1;

// ------------------------------------------------------------------ galaxia
const sceneG = new THREE.Scene();
sceneG.background = new THREE.Color(0x020308);
const galaxia = crearGalaxia({ estrellas: estrellasRecomendadas() });
sceneG.add(galaxia.grupo);

const VISTA_GALAXIA = { pos: new THREE.Vector3(0, 62, 78), target: new THREE.Vector3(0, 0, 0), min: 4, max: 260 };

// ------------------------------------------------------------------ sistema solar
const sceneS = new THREE.Scene();
const texLoader = new THREE.TextureLoader();
texLoader.load(BG_URL, (t) => {
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  sceneS.background = t;
  sceneS.backgroundIntensity = 0.35;
});
const luzSol = new THREE.PointLight(0xfff4e0, 3.2, 0, 0); // sin caída: los planetas lejanos también se ven
sceneS.add(luzSol);
sceneS.add(new THREE.AmbientLight(0x404a60, 0.18));

const VISTA_SISTEMA = { pos: new THREE.Vector3(0, 58, 104), target: new THREE.Vector3(0, 0, 0), min: 1.2, max: 400 };

const cuerpos = {};     // id -> Object3D (la malla del cuerpo)
const pivotes = [];     // { id, piv, radio, angulo, w }
const clickeables = []; // mallas que responden al clic
let lunaGrupo = null;
let nubes = null;

const loaderEl = $("#loader");
const progressEl = $("#progress");
const draco = new DRACOLoader().setDecoderPath("https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/gltf/");
new GLTFLoader().setDRACOLoader(draco).load(
  MODEL_URL,
  (gltf) => {
    const raiz = gltf.scene;
    sceneS.add(raiz);
    raiz.updateMatrixWorld(true);

    raiz.traverse((o) => {
      if (ORDEN.includes(o.name)) cuerpos[o.name] = o;
      if (!o.isMesh) return;
      const m = o.material;
      if (o.name.startsWith("orbita")) { o.visible = false; return; } // se reemplazan por líneas
      if (o.name === "sol") {
        o.material = new THREE.MeshBasicMaterial({ map: m.emissiveMap || m.map, color: 0xffffff });
        o.material.color.multiplyScalar(1.25);
      } else if (m) {
        m.roughness = 1; m.metalness = 0;
        if (m.transparent) { m.depthWrite = false; m.side = THREE.DoubleSide; }
      }
      if (o.name === "tierra_nubes") nubes = o;
      clickeables.push(o);
    });

    // pivotes de órbita: "<id>_sistema" (en glTF el plano de las órbitas es XZ)
    for (const id of ORDEN) {
      const piv = raiz.getObjectByName(`${id}_sistema`);
      if (!piv) continue;
      const p = piv.position;
      const anio = CUERPOS[id]?.datos.anio_dias ?? 365;
      const radio = Math.hypot(p.x, p.z);
      pivotes.push({ id, piv, radio, angulo: Math.atan2(p.z, p.x), w: (2 * Math.PI) / anio });
      sceneS.add(circulo(radio, 0x6f86b8, 0.45));
    }

    // la Luna (y su órbita) giran alrededor de la Tierra
    const pivT = raiz.getObjectByName("tierra_sistema");
    if (pivT && cuerpos.luna) {
      lunaGrupo = new THREE.Group();
      pivT.add(lunaGrupo);
      lunaGrupo.add(cuerpos.luna);
      lunaGrupo.add(circulo(cuerpos.luna.position.length(), 0x8899bb, 0.35));
    }

    // en la vista general los cuerpos chicos se ven más grandes (se achican al acercarse)
    for (const id of ORDEN) {
      const o = cuerpos[id];
      if (!o) continue;
      const r = radioDe(o);
      o.userData.escalaBase = o.scale.clone();
      o.userData.aumento = id === "sol" || id === "luna" ? 1 : THREE.MathUtils.clamp(2.6 / Math.pow(r, 0.55), 1.1, 3);
    }
    // la Luna y su órbita crecen junto con la Tierra (si no, quedaría pegada)
    if (lunaGrupo) lunaGrupo.userData.aumento = cuerpos.tierra.userData.aumento;
    aplicarAumento();

    halo(cuerpos.sol);
    crearEtiquetas();
    loaderEl.classList.add("done");
  },
  (e) => { if (e.total) progressEl.style.width = `${(e.loaded / e.total) * 100}%`; },
  (err) => { loaderEl.querySelector("span").textContent = "No se pudo cargar el Sistema Solar"; console.error(err); }
);

function circulo(r, color, opacity) {
  const pts = [];
  for (let i = 0; i < 256; i++) { const a = (i / 256) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)); }
  const line = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
  line.raycast = () => {};
  return line;
}

// resplandor suave alrededor del Sol (sprite con gradiente)
function halo(sol) {
  if (!sol) return;
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, "rgba(255,220,150,0.9)");
  grd.addColorStop(0.25, "rgba(255,170,60,0.35)");
  grd.addColorStop(1, "rgba(255,140,40,0)");
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  s.scale.setScalar(26);
  s.raycast = () => {};
  sol.add(s);
}

// ------------------------------------------------------------------ etiquetas
const etiquetas = []; // { el, obj, modo, offsetY }
function etiqueta(texto, obj, modoE, id, clase = "") {
  const el = document.createElement("div");
  el.className = `label ${clase}`;
  el.textContent = texto;
  el.addEventListener("click", (ev) => { ev.stopPropagation(); seleccionar(id); });
  labelsEl.appendChild(el);
  etiquetas.push({ el, obj, modo: modoE, id });
}
function crearEtiquetas() {
  for (const id of ORDEN) if (cuerpos[id]) etiqueta(CUERPOS[id].nombre, cuerpos[id], "sistema", id);
}
for (const m of galaxia.marcadores) {
  const id = m.userData.id;
  const nombre = id === "brazo_orion" ? "☀ Estás aquí" : GALAXIA[id]?.nombre ?? id;
  etiqueta(nombre, m, "galaxia", id, id === "brazo_orion" ? "aqui" : "");
}

const _v = new THREE.Vector3();
const _box = new THREE.Box3();
function actualizarEtiquetas() {
  for (const e of etiquetas) {
    const lunaOculta = e.id === "luna" && focoId !== "tierra" && focoId !== "luna";
    if (e.modo !== modo || (focoId && e.id === focoId) || lunaOculta) { e.el.classList.add("oculto"); continue; }
    e.obj.getWorldPosition(_v);
    let r = 0;
    if (e.modo === "sistema" && e.obj.geometry) {
      if (!e.obj.geometry.boundingSphere) e.obj.geometry.computeBoundingSphere();
      r = e.obj.geometry.boundingSphere.radius * e.obj.getWorldScale(new THREE.Vector3()).x;
    }
    _v.y += 0; // la etiqueta va debajo del cuerpo
    const centro = _v.clone().project(camera);
    if (centro.z > 1) { e.el.classList.add("oculto"); continue; }
    // desplazamiento en pantalla = radio proyectado
    const borde = _v.clone().addScaledVector(camera.up, -r).project(camera);
    const x = (centro.x * 0.5 + 0.5) * innerWidth;
    const y = (-borde.y * 0.5 + 0.5) * innerHeight + 4;
    e.el.style.left = `${x}px`;
    e.el.style.top = `${y}px`;
    e.el.classList.remove("oculto");
  }
}

// ------------------------------------------------------------------ cámara: vuelos y seguimiento
let vuelo = null;   // { desdePos, desdeTgt, haciaPos, haciaTgt, t, dur, alFinal }
let focoId = null;  // cuerpo que la cámara sigue
let focoUltimo = new THREE.Vector3();

function volar(pos, tgt, dur = 1.6, alFinal) {
  vuelo = { desdePos: camera.position.clone(), desdeTgt: controls.target.clone(), haciaPos: pos.clone(), haciaTgt: tgt.clone(), t: 0, dur, alFinal };
}
function aplicarVista(v) {
  controls.minDistance = v.min; controls.maxDistance = v.max;
}
controls.addEventListener("start", () => { if (vuelo && !vuelo.alFinal) vuelo = null; });

function radioDe(obj) {
  if (!obj.geometry) return 1;
  if (!obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere();
  return obj.geometry.boundingSphere.radius * obj.getWorldScale(new THREE.Vector3()).x;
}
// aumento de la vista general: 1 = todo agrandado, 0 = tamaño real del modelo
let aumentoK = 1;
function factor(o) { return 1 + ((o.userData.aumento ?? 1) - 1) * aumentoK; }
function aplicarAumento() {
  for (const id of ORDEN) {
    const o = cuerpos[id];
    if (o?.userData.escalaBase) o.scale.copy(o.userData.escalaBase).multiplyScalar(factor(o));
  }
  if (lunaGrupo) lunaGrupo.scale.setScalar(factor(lunaGrupo));
}
function radioReal(obj) {
  const fT = obj.name === "luna" && lunaGrupo ? factor(lunaGrupo) : 1;
  return radioDe(obj) / factor(obj) / fT;
}

// ------------------------------------------------------------------ selección
function idDesde(obj) {
  for (let o = obj; o; o = o.parent) {
    if (o.name === "tierra_nubes") return "tierra";
    if (o.name === "saturno_anillos") return "saturno";
    if (CUERPOS[o.name]) return o.name;
    if (o.userData?.id) return o.userData.id;
  }
  return null;
}

function seleccionar(id) {
  if (!id) return;
  $("#ayuda").classList.add("oculto");
  if (modo === "sistema" && cuerpos[id]) {
    const obj = cuerpos[id];
    const r = radioReal(obj);
    const c = obj.getWorldPosition(new THREE.Vector3());
    // mirar el lado iluminado: la cámara entre el Sol y el planeta, un poco de costado y arriba
    const haciaSol = id === "sol" ? new THREE.Vector3(0.4, 0.3, 1) : c.clone().negate().normalize();
    const lado = new THREE.Vector3().crossVectors(haciaSol, new THREE.Vector3(0, 1, 0)).normalize();
    const dir = haciaSol.multiplyScalar(0.8).addScaledVector(lado, 0.6).add(new THREE.Vector3(0, 0.3, 0)).normalize();
    const dist = id === "saturno" ? r * 7 : id === "sol" ? r * 4.5 : r * 4.2;
    focoId = id;
    focoUltimo.copy(c);
    controls.minDistance = r * 1.4;
    volar(c.clone().addScaledVector(dir, dist), c, 1.8);
    mostrarFicha(CUERPOS[id]);
  } else if (modo === "galaxia") {
    if (id === "brazo_orion" || id === "sol_galaxia") { entrarAlSistema(); return; }
    const m = galaxia.marcadores.find((x) => x.userData.id === id);
    if (m) {
      const c = m.getWorldPosition(new THREE.Vector3());
      const dir = camera.position.clone().sub(c).normalize();
      volar(c.clone().addScaledVector(dir, 22), c, 1.6);
    }
    if (GALAXIA[id]) mostrarFicha(GALAXIA[id]);
  }
}

// clic en el canvas (ignora arrastres)
const ray = new THREE.Raycaster();
const puntero = new THREE.Vector2();
let abajo = null;
renderer.domElement.addEventListener("pointerdown", (e) => { abajo = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener("pointerup", (e) => {
  if (!abajo || Math.hypot(e.clientX - abajo[0], e.clientY - abajo[1]) > 6) return;
  puntero.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(puntero, camera);
  const lista = modo === "sistema" ? clickeables : galaxia.marcadores;
  const hit = ray.intersectObjects(lista, false)[0];
  if (hit) seleccionar(idDesde(hit.object));
});
renderer.domElement.addEventListener("pointermove", (e) => {
  puntero.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(puntero, camera);
  const lista = modo === "sistema" ? clickeables : galaxia.marcadores;
  renderer.domElement.style.cursor = ray.intersectObjects(lista, false).length ? "pointer" : "";
});

// ------------------------------------------------------------------ ficha
const ETIQUETAS_DATOS = {
  diametro_km: ["Diámetro", (v) => `${formato(v, 0)} km`],
  distancia_sol_millones_km: ["Distancia al Sol", (v) => `${formato(v, 1)} millones de km`],
  distancia_tierra_millones_km: ["Distancia a la Tierra", (v) => `${formato(v, 1)} millones de km`],
  distancia_tierra_km: ["Distancia a la Tierra", (v) => `${formato(v, 0)} km`],
  dia_horas: ["Un día dura", (v) => horas(v)],
  rotacion_horas: ["Gira sobre sí en", (v) => `${horas(Math.abs(v))}${v < 0 ? " (al revés)" : ""}`],
  rotacion_ecuador_dias: ["Gira sobre sí en", (v) => `${formato(v, 1)} días`],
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

function mostrarFicha(f) {
  if (!f) return;
  const id = Object.keys(CUERPOS).find((k) => CUERPOS[k] === f);
  const datos = Object.entries(f.datos || {})
    .filter(([k, v]) => v != null && k !== "volumen_relativo" && k !== "gravedad_relativa" || (k === "gravedad_relativa" && id === "sol"))
    .map(([k, v]) => {
      const [nom, fmt] = ETIQUETAS_DATOS[k] || [k.replace(/_/g, " "), (x) => (typeof x === "number" ? formato(x) : x)];
      return `<div class="dato"><div class="k">${nom}</div><div class="v">${fmt(v)}</div></div>`;
    })
    .join("");

  let comp = "";
  if (id) {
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

  panelContenido.innerHTML = `
    <article class="ficha" style="--c:${f.color || "var(--acento)"}">
      ${f.tipo ? `<div class="ficha-tipo">${f.tipo}</div>` : ""}
      <h2>${f.nombre}</h2>
      <p class="resumen">${f.resumen}</p>
      ${datos ? `<h3>Datos</h3><div class="datos">${datos}</div>` : ""}
      ${comp ? `<h3>Para comparar</h3>${comp}` : ""}
      ${f.curiosidades?.length ? `<h3>Curiosidades</h3><ul class="curiosidades">${f.curiosidades.map((c) => `<li>${c}</li>`).join("")}</ul>` : ""}
    </article>`;
  panelContenido.parentElement.scrollTop = 0;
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
function cerrarFicha() {
  panel.classList.remove("abierto");
  panel.setAttribute("aria-hidden", "true");
}
$("#cerrar").addEventListener("click", () => {
  cerrarFicha();
  if (modo === "sistema" && focoId) verTodo();
});

// ------------------------------------------------------------------ cambio de escena
function fundido(cb) {
  const f = $("#fade");
  f.classList.add("on");
  setTimeout(() => { cb(); requestAnimationFrame(() => f.classList.remove("on")); }, 560);
}

function entrarAlSistema() {
  cerrarFicha();
  const m = galaxia.marcadores.find((x) => x.userData.id === "brazo_orion");
  const c = m ? m.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3();
  const dir = camera.position.clone().sub(c).normalize();
  controls.minDistance = 0.1;
  volar(c.clone().addScaledVector(dir, 1.2), c, 1.9, () => fundido(() => {
    modo = "sistema";
    focoId = null;
    $("#subtitulo").textContent = "El Sistema Solar";
    $("#grupo-sistema").hidden = false;
    $("#grupo-galaxia").hidden = true;
    $("#ayuda").textContent = "Tocá un planeta para aprender sobre él";
    $("#ayuda").classList.remove("oculto");
    aplicarVista(VISTA_SISTEMA);
    camera.position.set(0, 260, 420);
    controls.target.set(0, 0, 0);
    volar(VISTA_SISTEMA.pos, VISTA_SISTEMA.target, 2.6);
  }));
}

function salirALaGalaxia() {
  cerrarFicha();
  focoId = null;
  volar(new THREE.Vector3(0, 300, 480), new THREE.Vector3(), 1.4, () => fundido(() => {
    modo = "galaxia";
    $("#subtitulo").textContent = "La Vía Láctea";
    $("#grupo-sistema").hidden = true;
    $("#grupo-galaxia").hidden = false;
    $("#ayuda").textContent = "Tocá un punto brillante para explorar";
    aplicarVista(VISTA_GALAXIA);
    const m = galaxia.marcadores.find((x) => x.userData.id === "brazo_orion");
    const c = m ? m.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3();
    camera.position.copy(c).add(new THREE.Vector3(0, 0.6, 1));
    controls.target.copy(c);
    volar(VISTA_GALAXIA.pos, VISTA_GALAXIA.target, 2.6);
  }));
}

function verTodo() {
  focoId = null;
  cerrarFicha();
  controls.minDistance = VISTA_SISTEMA.min;
  volar(VISTA_SISTEMA.pos, VISTA_SISTEMA.target, 1.6);
}

$("#btn-entrar").addEventListener("click", entrarAlSistema);
$("#btn-galaxia").addEventListener("click", salirALaGalaxia);
$("#btn-vista").addEventListener("click", verTodo);
$("#btn-info-galaxia").addEventListener("click", () => mostrarFicha(GALAXIA.via_lactea));
document.querySelectorAll("[data-vel]").forEach((b) => b.addEventListener("click", () => {
  velocidad = Number(b.dataset.vel);
  document.querySelectorAll("[data-vel]").forEach((x) => x.classList.toggle("activo", x === b));
}));
addEventListener("keydown", (e) => {
  if (e.key === "Escape") { cerrarFicha(); if (modo === "sistema") verTodo(); }
});

// ------------------------------------------------------------------ inicio
aplicarVista(VISTA_GALAXIA);
camera.position.set(0, 140, 190);
controls.target.set(0, 0, 0);
volar(VISTA_GALAXIA.pos, VISTA_GALAXIA.target, 3.2);

// ------------------------------------------------------------------ loop
const DIAS_POR_SEGUNDO = 4; // a velocidad ×1, la Tierra da una vuelta en ~90 s
const clock = new THREE.Clock();
const _pos = new THREE.Vector3();
let vistaOff = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1);

  if (modo === "galaxia") {
    galaxia.actualizar(dt);
  } else {
    const dias = dt * DIAS_POR_SEGUNDO * velocidad;
    for (const p of pivotes) {
      p.angulo -= p.w * dias;
      p.piv.position.set(Math.cos(p.angulo) * p.radio, p.piv.position.y, Math.sin(p.angulo) * p.radio);
    }
    for (const id of ORDEN) {
      const o = cuerpos[id];
      if (!o || id === "luna") continue;
      const rot = CUERPOS[id]?.datos.rotacion_horas ?? (id === "sol" ? 25.4 * 24 : 24);
      o.rotateY(((2 * Math.PI) / (rot / 24)) * dias * 0.25);
    }
    if (nubes) nubes.rotateY(0.02 * dias);
    const objetivoK = focoId ? 0 : 1;
    if (Math.abs(aumentoK - objetivoK) > 0.001) {
      aumentoK += (objetivoK - aumentoK) * Math.min(1, dt * 2.5);
      aplicarAumento();
    }
    if (lunaGrupo) lunaGrupo.rotation.y -= ((2 * Math.PI) / 27.3) * dias;

    // la cámara acompaña al cuerpo seleccionado
    if (focoId && cuerpos[focoId]) {
      cuerpos[focoId].getWorldPosition(_pos);
      const d = _pos.clone().sub(focoUltimo);
      camera.position.add(d);
      controls.target.add(d);
      if (vuelo) { vuelo.haciaPos.add(d); vuelo.haciaTgt.add(d); vuelo.desdePos.add(d); vuelo.desdeTgt.add(d); }
      focoUltimo.copy(_pos);
    }
  }

  if (vuelo) {
    vuelo.t = Math.min(1, vuelo.t + dt / vuelo.dur);
    const k = vuelo.t < 0.5 ? 4 * vuelo.t ** 3 : 1 - Math.pow(-2 * vuelo.t + 2, 3) / 2;
    camera.position.lerpVectors(vuelo.desdePos, vuelo.haciaPos, k);
    controls.target.lerpVectors(vuelo.desdeTgt, vuelo.haciaTgt, k);
    if (vuelo.t >= 1) { const cb = vuelo.alFinal; vuelo = null; cb && cb(); }
  }

  // con la ficha abierta (escritorio), correr la escena a la izquierda del panel
  const abierto = panel.classList.contains("abierto") && innerWidth > 760;
  const objetivoOff = abierto ? Math.min(panel.offsetWidth + 14, innerWidth * 0.5) / 2 : 0;
  vistaOff += (objetivoOff - vistaOff) * Math.min(1, dt * 5);
  if (Math.abs(vistaOff) > 0.5) camera.setViewOffset(innerWidth, innerHeight, vistaOff, 0, innerWidth, innerHeight);
  else if (camera.view?.enabled) camera.clearViewOffset();

  controls.update();
  renderer.render(modo === "galaxia" ? sceneG : sceneS, camera);
  actualizarEtiquetas();
});

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
