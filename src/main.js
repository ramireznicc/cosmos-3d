// Cosmos: de la Vía Láctea al Sistema Solar.
// main.js coordina: renderer, cámara, cambio de escena, selección, etiquetas y el loop.
// El contenido vive en módulos:
//   sistema.js  Sistema Solar 3D (GLB de Blender: blender/build_solar.py)
//   galaxia.js  Vía Láctea de partículas
//   ficha.js    panel de información
//   app.js      estado y eventos compartidos (para módulos nuevos)
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { app } from "./app.js";
import { crearGalaxia, estrellasRecomendadas, animacionEntrada } from "./galaxia.js";
import { crearSistema } from "./sistema.js";
import { mostrarFicha, cerrarFicha, fichaAbierta } from "./ficha.js";
import { CUERPOS, GALAXIA } from "./datos.js";
import { CUERPOS_EXTRA } from "./datos-extra.js";
import { GALAXIA_EXTRA } from "./datos-galaxia.js";

Object.assign(CUERPOS, CUERPOS_EXTRA);
Object.assign(GALAXIA, GALAXIA_EXTRA);

// ------------------------------------------------------------------ base
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.getElementById("viewer").appendChild(renderer.domElement);

const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.05, 4000);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;

const $ = (s) => document.querySelector(s);
app.three = { THREE, camera, controls, renderer };

// ------------------------------------------------------------------ escenas
const sceneG = new THREE.Scene();
sceneG.background = new THREE.Color(0x020308);
const galaxia = crearGalaxia({ estrellas: estrellasRecomendadas() });
sceneG.add(galaxia.grupo);
app.galaxia = galaxia;

const VISTA_GALAXIA = { pos: new THREE.Vector3(0, 62, 78), target: new THREE.Vector3(), min: 0.5, max: 260 };
const VISTA_SISTEMA = { pos: new THREE.Vector3(0, 58, 104), target: new THREE.Vector3(), min: 1.2, max: 400 };

let sistema = null;
crearSistema({
  renderer, camera,
  onProgress: (k) => { const p = $("#progress"); if (p) p.style.width = `${k * 100}%`; },
}).then((s) => {
  sistema = s;
  app.sistema = s;
  window.cosmos = { sceneS: s.escena, cuerpos: s.cuerpos, camera, app }; // para depurar desde la consola
  for (const e of s.etiquetables) etiqueta(CUERPOS[e.id]?.nombre ?? e.id, e.obj, "sistema", e.id, "", e.padre);
  $("#loader")?.classList.add("done");
  app.emit("listo");
}).catch((err) => {
  const t = $("#loader span"); if (t) t.textContent = "No se pudo cargar el Sistema Solar";
  console.error(err);
});

// ------------------------------------------------------------------ etiquetas
const etiquetas = []; // { el, obj, modo, id, padre }
function etiqueta(texto, obj, modoE, id, clase = "", padre = null) {
  const el = document.createElement("div");
  el.className = `label ${clase}`;
  el.textContent = texto;
  el.dataset.id = id;
  el.addEventListener("click", (ev) => { ev.stopPropagation(); seleccionar(id); });
  $("#labels").appendChild(el);
  etiquetas.push({ el, obj, modo: modoE, id, padre });
}
for (const m of galaxia.marcadores) {
  const id = m.userData.id;
  const nombre = id === "brazo_orion" ? "Estás aquí" : GALAXIA[id]?.nombre ?? id;
  etiqueta(nombre, m, "galaxia", id, id === "brazo_orion" ? "aqui" : id === "nebulosa_orion" ? "abajo" : "");
}

const _v = new THREE.Vector3();
const _s = new THREE.Vector3();
function actualizarEtiquetas() {
  for (const e of etiquetas) {
    const oculta = e.modo !== app.modo || (app.focoId && e.id === app.focoId)
      || (e.padre && app.focoId !== e.padre && app.focoId !== e.id) || !e.obj.visible;
    if (oculta) { e.el.classList.add("oculto"); continue; }
    e.obj.getWorldPosition(_v);
    let r = 0;
    if (e.modo === "sistema" && e.obj.geometry?.boundingSphere) r = e.obj.geometry.boundingSphere.radius * e.obj.getWorldScale(_s).x;
    const centro = _v.clone().project(camera);
    if (centro.z > 1) { e.el.classList.add("oculto"); continue; }
    const borde = _v.clone().addScaledVector(camera.up, -r).project(camera);
    e.el.style.left = `${(centro.x * 0.5 + 0.5) * innerWidth}px`;
    e.el.style.top = `${(-borde.y * 0.5 + 0.5) * innerHeight + 4}px`;
    e.el.classList.remove("oculto");
  }
}

// ------------------------------------------------------------------ cámara: vuelos y seguimiento
let vuelo = null;
const focoUltimo = new THREE.Vector3();
function volar(pos, tgt, dur = 1.6, alFinal) {
  vuelo = { desdePos: camera.position.clone(), desdeTgt: controls.target.clone(), haciaPos: pos.clone(), haciaTgt: tgt.clone(), t: 0, dur, alFinal };
}
function aplicarVista(v) { controls.minDistance = v.min; controls.maxDistance = v.max; }
controls.addEventListener("start", () => { if (vuelo && !vuelo.alFinal) vuelo = null; });

// ------------------------------------------------------------------ selección
function seleccionar(id) {
  if (!id) return;
  $("#ayuda")?.classList.add("oculto");
  if (app.modo === "sistema" && sistema?.cuerpos[id]) {
    if (sistema.modoReal) ponerModoReal(false);
    const obj = sistema.cuerpos[id];
    const r = sistema.radioReal(obj);
    const c = obj.getWorldPosition(new THREE.Vector3());
    // mirar el lado iluminado: la cámara entre el Sol y el planeta, un poco de costado y arriba
    const haciaSol = id === "sol" ? new THREE.Vector3(0.4, 0.3, 1) : c.clone().negate().normalize();
    const lado = new THREE.Vector3().crossVectors(haciaSol, new THREE.Vector3(0, 1, 0)).normalize();
    const dir = haciaSol.multiplyScalar(0.8).addScaledVector(lado, 0.6).add(new THREE.Vector3(0, 0.3, 0)).normalize();
    const vertical = camera.aspect < 1 ? 1 / Math.pow(camera.aspect, 0.6) : 1; // pantalla de celular
    const dist = (id === "saturno" ? r * 7 : id === "sol" ? r * 4.5 : r * 4.2) * vertical;
    app.focoId = id;
    focoUltimo.copy(c);
    controls.minDistance = r * 1.4;
    // si algo tapa la parte de abajo (tarjeta del recorrido en celular), mirar un poco más abajo
    // del planeta para que quede más arriba en pantalla
    const tgt = c.clone();
    const margen = app.margenInferior || 0;
    if (margen > 0) {
      const visible = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      tgt.y -= (margen / innerHeight) * visible * 0.5;
    }
    volar(c.clone().addScaledVector(dir, dist), tgt, 1.8);
    mostrarFicha(CUERPOS[id], id);
    app.emit("seleccion", id);
  } else if (app.modo === "galaxia") {
    if (id === "brazo_orion") { entrarAlSistema(); return; }
    const m = galaxia.marcadores.find((x) => x.userData.id === id);
    if (m) {
      galaxia.setFoco?.(id); // que no se oculte al acercarnos (los cercanos al Sol tienen nivel de detalle)
      const c = m.getWorldPosition(new THREE.Vector3());
      const dir = camera.position.clone().sub(c).normalize();
      volar(c.clone().addScaledVector(dir, m.userData.vista ?? 22), c, 1.6);
    }
    if (GALAXIA[id]) mostrarFicha(GALAXIA[id], id);
    app.emit("seleccion", id);
  }
}

// clic en el canvas (ignora arrastres)
const ray = new THREE.Raycaster();
const puntero = new THREE.Vector2();
let abajo = null;
const objetivos = () => (app.modo === "sistema" ? sistema?.clickeables ?? [] : galaxia.marcadores);
const idDe = (obj) => (app.modo === "sistema" ? sistema.idDesde(obj) : obj.userData?.id);
renderer.domElement.addEventListener("pointerdown", (e) => { abajo = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener("pointerup", (e) => {
  if (!abajo || Math.hypot(e.clientX - abajo[0], e.clientY - abajo[1]) > 6) return;
  puntero.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(puntero, camera);
  const hit = ray.intersectObjects(objetivos(), false)[0];
  if (hit) seleccionar(idDe(hit.object));
});
renderer.domElement.addEventListener("pointermove", (e) => {
  puntero.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(puntero, camera);
  const hit = ray.intersectObjects(objetivos(), false)[0];
  renderer.domElement.style.cursor = hit ? "pointer" : "";
  if (app.modo === "galaxia") galaxia.setHover?.(hit ? hit.object.userData?.id ?? null : null);
});

// ------------------------------------------------------------------ cambio de escena
function fundido(cb) {
  const f = $("#fade");
  f.classList.add("on");
  setTimeout(() => { cb(); requestAnimationFrame(() => f.classList.remove("on")); }, 560);
}

function setModo(m) {
  app.modo = m;
  document.body.dataset.modo = m;
  $("#subtitulo").textContent = m === "sistema" ? "El Sistema Solar" : "La Vía Láctea";
  $("#grupo-sistema").hidden = m !== "sistema";
  $("#grupo-galaxia").hidden = m !== "galaxia";
  const ayuda = $("#ayuda");
  if (ayuda) {
    ayuda.textContent = m === "sistema" ? "Tocá un planeta para aprender sobre él" : "Tocá un punto brillante para explorar";
    ayuda.classList.remove("oculto");
  }
  app.emit("modo", m);
}

function entrarAlSistema() {
  if (!sistema) return;
  cerrarFicha();
  const m = galaxia.marcadores.find((x) => x.userData.id === "brazo_orion");
  const c = m ? m.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3();
  const dir = camera.position.clone().sub(c).normalize();
  controls.minDistance = 0.1;
  volar(c.clone().addScaledVector(dir, 1.2), c, 1.9, () => fundido(() => {
    app.focoId = null;
    setModo("sistema");
    aplicarVista(VISTA_SISTEMA);
    camera.position.set(0, 260, 420);
    controls.target.set(0, 0, 0);
    volar(VISTA_SISTEMA.pos, VISTA_SISTEMA.target, 2.6);
  }));
}

function salirALaGalaxia() {
  cerrarFicha();
  ponerModoReal(false);
  app.focoId = null;
  volar(new THREE.Vector3(0, 300, 480), new THREE.Vector3(), 1.4, () => fundido(() => {
    setModo("galaxia");
    aplicarVista(VISTA_GALAXIA);
    const m = galaxia.marcadores.find((x) => x.userData.id === "brazo_orion");
    const c = m ? m.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3();
    camera.position.copy(c).add(new THREE.Vector3(0, 0.6, 1));
    controls.target.copy(c);
    volar(VISTA_GALAXIA.pos, VISTA_GALAXIA.target, 2.6);
  }));
}

function verTodo() {
  app.focoId = null;
  cerrarFicha();
  controls.minDistance = VISTA_SISTEMA.min;
  volar(VISTA_SISTEMA.pos, VISTA_SISTEMA.target, 1.6);
}

function ponerModoReal(on) {
  if (!sistema) return;
  sistema.setModoReal(on);
  $("#btn-real")?.classList.toggle("activo", on);
  const nota = $("#nota-real");
  if (on) {
    if (app.focoId) verTodo();
    if (nota) nota.innerHTML = sistema.notaReal();
  }
  nota?.classList.toggle("visible", on);
}

function setVelocidad(n) {
  app.velocidad = n;
  document.querySelectorAll("[data-vel]").forEach((x) => x.classList.toggle("activo", Number(x.dataset.vel) === n));
}

// API para otros módulos
Object.assign(app, {
  seleccionar, entrarAlSistema, salirALaGalaxia, verTodo, setVelocidad, volar, ponerModoReal,
  mostrarFicha, cerrarFicha,
});

$("#btn-entrar")?.addEventListener("click", entrarAlSistema);
$("#btn-galaxia")?.addEventListener("click", salirALaGalaxia);
$("#btn-vista")?.addEventListener("click", verTodo);
$("#btn-real")?.addEventListener("click", () => ponerModoReal(!sistema?.modoReal));
$("#btn-info-galaxia")?.addEventListener("click", () => mostrarFicha(GALAXIA.via_lactea, "via_lactea"));
document.querySelectorAll("[data-vel]").forEach((b) => b.addEventListener("click", () => setVelocidad(Number(b.dataset.vel))));
app.on("ficha-cerrada", () => {
  galaxia.setFoco?.(null);
  if (document.body.classList.contains("en-recorrido")) return; // el recorrido maneja la cámara
  if (app.modo === "sistema" && app.focoId) verTodo();
});
$("#btn-ayudas")?.addEventListener("click", (e) => {
  const on = !(galaxia.ayudas?.anillos ?? true);
  galaxia.setAyudas?.({ anillos: on, brazos: on, radio: on });
  e.currentTarget.classList.toggle("activo", on);
});
addEventListener("keydown", (e) => {
  if (e.key === "Escape") { cerrarFicha(); if (app.modo === "sistema") verTodo(); }
});

// módulos opcionales: cada uno se engancha a `app`; si uno falla, el resto sigue andando
for (const m of ["./aprender.js", "./recorrido.js"]) import(m).catch((e) => console.error(`No se pudo cargar ${m}`, e));

// ------------------------------------------------------------------ inicio
setModo("galaxia");
aplicarVista(VISTA_GALAXIA);
camera.position.set(0, 140, 190);
if (animacionEntrada && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  // entrada cinematográfica: la galaxia se arma mientras la cámara baja girando
  animacionEntrada(camera, controls, { hasta: VISTA_GALAXIA.pos, objetivo: VISTA_GALAXIA.target });
} else {
  volar(VISTA_GALAXIA.pos, VISTA_GALAXIA.target, 3.2);
}

// ------------------------------------------------------------------ loop
const clock = new THREE.Clock();
const _pos = new THREE.Vector3();
let vistaOff = 0, vistaOffY = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1);

  if (app.modo === "galaxia") {
    galaxia.actualizar(dt);
  } else if (sistema) {
    sistema.actualizar(dt, { velocidad: app.velocidad, focoId: app.focoId });
    // la cámara acompaña al cuerpo seleccionado
    const obj = app.focoId && sistema.cuerpos[app.focoId];
    if (obj) {
      obj.getWorldPosition(_pos);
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

  // con la ficha abierta, correr la escena: a la izquierda del panel (escritorio)
  // o hacia arriba de la hoja inferior (celular)
  const panel = $("#panel");
  const abierto = fichaAbierta();
  const movil = innerWidth <= 760;
  const objX = abierto && !movil ? Math.min(panel.offsetWidth + 14, innerWidth * 0.5) / 2 : 0;
  const objY = abierto && movil ? Math.min(panel.offsetHeight + 8, innerHeight * 0.62) / 2 : 0;
  vistaOff += (objX - vistaOff) * Math.min(1, dt * 5);
  vistaOffY += (objY - vistaOffY) * Math.min(1, dt * 5);
  if (Math.abs(vistaOff) > 0.5 || Math.abs(vistaOffY) > 0.5) camera.setViewOffset(innerWidth, innerHeight, vistaOff, vistaOffY, innerWidth, innerHeight);
  else if (camera.view?.enabled) camera.clearViewOffset();

  controls.update();
  if (app.modo === "galaxia" || !sistema) renderer.render(sceneG, camera);
  else sistema.render();
  actualizarEtiquetas();
  app.emit("frame", dt);
});

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  sistema?.setSize(innerWidth, innerHeight);
});
