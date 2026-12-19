// sistema.js — el Sistema Solar 3D (GLB de Blender + todo lo que se anima en la web).
//
//   const sistema = await crearSistema({ renderer, camera, onProgress });
//   sistema.escena, sistema.cuerpos[id], sistema.clickeables, sistema.etiquetables
//   sistema.actualizar(dt, { velocidad, focoId })   // en cada cuadro
//   sistema.render()                                // con bloom
//   sistema.idDesde(objeto3D) -> id | null
//   sistema.radioReal(obj)  radio sin el aumento de la vista general
//   sistema.setModoReal(bool) / sistema.modoReal / sistema.notaReal()
//   sistema.setSize(w, h)
// Extras (opcionales, para otros módulos):
//   sistema.fecha            Date simulada (lectura)
//   sistema.irAFecha(Date)   salta la simulación a esa fecha
//   sistema.capas            { orbitas, estelas, lunas, cinturones, enanos, cometa } (copia)
//   sistema.setCapa(nombre, bool)
//
// etiquetables: [{ id, obj, padre? }]. Si tiene `padre`, la etiqueta solo se
// muestra cuando el foco está en el padre o en el propio cuerpo (ej.: la Luna).
//
// Órbitas: elementos orbitales reales (JPL, J2000) y la ecuación de Kepler, así que
// cada planeta está donde está de verdad en la fecha simulada (que arranca hoy) y va
// más rápido cerca del Sol. La escala es visual: el semieje de cada planeta es el radio
// de su pivote en el GLB (8 + 14·√UA) y la forma de la elipse es la real. Plutón y el
// cometa usan r_visual = 8 + 14·√r_UA punto a punto, para que sus órbitas tan estiradas
// entren sin meterse en el Sol.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { CUERPOS, formato } from "./datos.js";
import { CUERPOS_EXTRA } from "./datos-extra.js";
import { app } from "./app.js";

for (const [k, v] of Object.entries(CUERPOS_EXTRA)) CUERPOS[k] ??= v; // main.js ya las suma; por las dudas

const MODEL_URL = "public/models/sistema_solar.glb?v=1";
const BG_URL = "public/textures/2k_stars_milky_way.jpg";
const NOCHE_URL = "public/textures/2k_earth_nightmap.jpg";
export const ORDEN = ["sol", "mercurio", "venus", "tierra", "luna", "marte", "jupiter", "saturno", "urano", "neptuno"];

// tiempo de la simulación: a velocidad ×1 pasan 4 días por segundo (la Tierra da la vuelta al Sol en ~90 s)
export const DIAS_POR_SEGUNDO = 4;
// el giro sobre su eje no puede ir a la misma escala (la Tierra giraría 4 veces por segundo):
// a ×1 la Tierra da una vuelta cada ~24 s; los demás, proporcional a su día real
const SEGUNDOS_POR_VUELTA_TIERRA = 24;
// las lunas cercanas tampoco (Ío daría 2 vueltas por segundo): cada sistema se frena para que
// su luna más rápida tarde ~6 s por vuelta a ×1, sin cambiar la proporción entre ellas
const SEGUNDOS_LUNA_RAPIDA = 6;

const J2000 = Date.UTC(2000, 0, 1, 12);
const diasDesdeJ2000 = (fecha) => (fecha.getTime() - J2000) / 864e5;
const RAD = Math.PI / 180;
export const radioVisual = (ua) => 8 + 14 * Math.sqrt(ua); // misma escala que el GLB

// Elementos orbitales J2000 (JPL, "Approximate Positions of the Planets", Standish):
// a [UA], e, i [°], L longitud media [°], varpi long. del perihelio [°], Om nodo [°], Ldot [°/siglo]
const ELEMENTOS = {
  mercurio: { a: 0.38709927, e: 0.20563593, i: 7.00497902, L: 252.2503235, varpi: 77.45779628, Om: 48.33076593, Ldot: 149472.67411175 },
  venus: { a: 0.72333566, e: 0.00677672, i: 3.39467605, L: 181.9790995, varpi: 131.60246718, Om: 76.67984255, Ldot: 58517.81538729 },
  tierra: { a: 1.00000261, e: 0.01671123, i: -0.00001531, L: 100.46457166, varpi: 102.93768193, Om: 0, Ldot: 35999.37244981 },
  marte: { a: 1.52371034, e: 0.0933941, i: 1.84969142, L: -4.55343205, varpi: -23.94362959, Om: 49.55953891, Ldot: 19140.30268499 },
  jupiter: { a: 5.202887, e: 0.04838624, i: 1.30439695, L: 34.39644051, varpi: 14.72847983, Om: 100.47390909, Ldot: 3034.74612775 },
  saturno: { a: 9.53667594, e: 0.05386179, i: 2.48599187, L: 49.95424423, varpi: 92.59887831, Om: 113.66242448, Ldot: 1222.49362201 },
  urano: { a: 19.18916464, e: 0.04725744, i: 0.77263783, L: 313.23810451, varpi: 170.9542763, Om: 74.01692503, Ldot: 428.48202785 },
  neptuno: { a: 30.06992276, e: 0.00859048, i: 1.77004347, L: -55.12002969, varpi: 44.96476227, Om: 131.78422574, Ldot: 218.45945325 },
  pluton: { a: 39.48211675, e: 0.2488273, i: 17.14001206, L: 238.92903833, varpi: 224.06891629, Om: 110.30393684, Ldot: 145.20780515, mapa: "raiz" },
  // Ceres (JPL SBDB, redondeado; la fecha del perihelio es aproximada)
  ceres: { a: 2.7675, e: 0.0785, i: 10.59, Om: 80.27, w: 73.6, perihelio: Date.UTC(2022, 11, 7), periodo: 1680.5 },
  // cometa 1P/Halley: perihelio el 9 feb 1986, órbita retrógrada (i > 90°)
  halley: { a: 17.834, e: 0.96714, i: 162.26, Om: 58.42, w: 111.33, perihelio: Date.UTC(1986, 1, 9), periodo: 27509, mapa: "raiz" },
};

export function crearSistema({ renderer, camera, onProgress } = {}) {
  const escena = new THREE.Scene();
  new THREE.TextureLoader().load(BG_URL, (t) => {
    t.mapping = THREE.EquirectangularReflectionMapping;
    t.colorSpace = THREE.SRGBColorSpace;
    escena.background = t;
    escena.backgroundIntensity = 0.35;
  });
  escena.add(new THREE.PointLight(0xfff4e0, 3.2, 0, 0)); // sin caída: los planetas lejanos también se ven
  escena.add(new THREE.AmbientLight(0x404a60, 0.18));

  // bloom: solo lo más brillante (el Sol) resplandece
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  composer.addPass(new RenderPass(escena, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.5, 0.35, 1.0));
  composer.addPass(new OutputPass());

  const liviano = matchMedia("(pointer: coarse)").matches || innerWidth < 820 || (navigator.hardwareConcurrency || 8) <= 4;

  const cuerpos = {};
  const pivotes = [];     // { id, piv, radio, orbita }
  const clickeables = [];
  const etiquetables = [];
  const pickables = [];   // todos los clickeables posibles; `clickeables` es el subconjunto visible
  const escalables = [];  // mallas con userData.escalaBase/aumento/real
  const grupos = [];      // grupos de lunas: se escalan con su planeta
  const orbitas = [];     // { orbita, linea, marcas, capa, base }
  const sistemasLunas = []; // { k, lunas: [{ obj, d, w, ang }], lineas }
  const giran = [];       // cuerpos extra que giran sobre su eje: { obj, rotH }
  const uniSol = { t: { value: 0 } };
  let lunaGrupo = null, lunaLinea = null, nubes = null, halo = null, anillos = null;
  let cinturonPts = null, kuiperPts = null, cometa = null;
  let tDias = diasDesdeJ2000(new Date());
  let tRefPuntos = tDias;
  let tReloj = 0;

  const capas = { orbitas: true, estelas: true, lunas: true, cinturones: true, enanos: true, cometa: true };
  try { Object.assign(capas, JSON.parse(localStorage.getItem("cosmos.capas") || "{}")); } catch {}
  const deCapa = {}; // capa -> objetos que se prenden/apagan
  const enCapa = (capa, ...objs) => { (deCapa[capa] ||= []).push(...objs); };

  // aumento de la vista general: 1 = agrandado, 0 = tamaño del modelo; realK: tamaños reales
  let aumentoK = 1, realK = 0, modoReal = false;
  const factor = (o) => {
    const a = 1 + ((o.userData.aumento ?? 1) - 1) * aumentoK;
    return a + ((o.userData.real ?? 1) - a) * realK;
  };
  const aplicarAumento = () => {
    for (const o of escalables) o.scale.copy(o.userData.escalaBase).multiplyScalar(factor(o));
    for (const g of grupos) g.scale.setScalar(factor(g));
  };

  const visibleDeVerdad = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  function refrescarClickeables() {
    clickeables.length = 0;
    for (const o of pickables) if (visibleDeVerdad(o)) clickeables.push(o);
  }

  function aplicarCapas() {
    for (const [capa, objs] of Object.entries(deCapa)) for (const o of objs) o.visible = !!capas[capa];
    for (const o of orbitas) {
      const dueno = o.capa ? capas[o.capa] : true;
      o.linea.visible = dueno && (capas.orbitas || capas.estelas);
      o.linea.material.uniforms.base.value = capas.orbitas ? o.base : 0;
      o.linea.material.uniforms.estela.value = capas.estelas ? 1 : 0;
      if (o.marcas) o.marcas.visible = dueno && capas.orbitas;
    }
    for (const s of sistemasLunas) for (const l of s.lineas) l.visible = capas.lunas && capas.orbitas;
    if (lunaLinea) lunaLinea.visible = capas.lunas && capas.orbitas;
    refrescarClickeables();
    // si el cuerpo en foco quedó oculto, volver a la vista general
    const f = app.focoId && cuerpos[app.focoId];
    if (f && !visibleDeVerdad(f)) { app.cerrarFicha?.(); app.verTodo?.(); }
  }

  const sistema = {
    escena, composer, cuerpos, clickeables, etiquetables, pivotes, ORDEN,
    get modoReal() { return modoReal; },
    setModoReal(on) { modoReal = on; },
    get fecha() { return new Date(J2000 + tDias * 864e5); },
    irAFecha(fecha) { tDias = diasDesdeJ2000(fecha); posicionar(); actualizarFecha(); },
    get capas() { return { ...capas }; },
    setCapa(nombre, on) {
      if (!(nombre in capas)) return;
      capas[nombre] = !!on;
      try { localStorage.setItem("cosmos.capas", JSON.stringify(capas)); } catch {}
      aplicarCapas();
      const inp = document.querySelector(`#slot-capas [data-capa="${nombre}"]`);
      if (inp) inp.checked = !!on;
    },
    radioDe,
    radioReal(obj) {
      if (obj.userData.radioBase != null) return obj.userData.radioBase;
      const fT = obj.name === "luna" && lunaGrupo ? factor(lunaGrupo) : 1;
      return radioDe(obj) / factor(obj) / fT;
    },
    idDesde(obj) {
      for (let o = obj; o; o = o.parent) {
        if (o.name === "tierra_nubes") return "tierra";
        if (o.name === "saturno_anillos") return "saturno";
        if (CUERPOS[o.name]) return o.name;
        if (o.userData?.id) return o.userData.id;
      }
      return null;
    },
    notaReal() {
      const solR = radioDe(cuerpos.sol);
      const veces = (id, ua) => {
        const p = pivotes.find((x) => x.id === id);
        return p ? formato((ua * 215.03 * solR) / p.radio, 0) : "?";
      };
      return `<b>Tamaños reales.</b> Así de chicos son los planetas al lado del Sol: entran 109 Tierras en su diámetro.
        Y si las distancias también fueran reales, la Tierra estaría <b>${veces("tierra", 1)} veces</b> más lejos y Neptuno
        <b>${veces("neptuno", 30.07)} veces</b> más lejos de lo que ves acá.`;
    },
    actualizar(dt, { velocidad = 1, focoId = null } = {}) {
      tReloj += dt;
      const dias = dt * DIAS_POR_SEGUNDO * velocidad;
      tDias += dias;
      posicionar();

      // giro sobre el eje (rotacion_horas < 0 = retrógrado: Venus, Urano)
      const seg = dt * Math.min(velocidad, 10); // a ×100 el giro no se acelera más (sería un borrón)
      for (const id of ORDEN) {
        const o = cuerpos[id];
        if (!o || id === "luna") continue;
        const rotH = CUERPOS[id]?.datos.rotacion_horas ?? (id === "sol" ? 25.4 * 24 : 24);
        o.rotateY(Math.sign(rotH) * 2 * Math.PI * vueltasPorSeg(rotH) * seg);
      }
      for (const g of giran) g.obj.rotateY(Math.sign(g.rotH) * 2 * Math.PI * vueltasPorSeg(g.rotH) * seg);
      if (nubes) nubes.rotateY(0.01 * seg);
      if (lunaGrupo) lunaGrupo.rotation.y -= ((2 * Math.PI) / 27.3) * dias;

      // lunas: frenadas por sistema (ver SEGUNDOS_LUNA_RAPIDA) y con el mismo tope que el giro
      const diasL = dt * DIAS_POR_SEGUNDO * Math.min(velocidad, 10);
      for (const s of sistemasLunas) for (const l of s.lunas) {
        l.ang += l.w * s.k * diasL;
        l.obj.position.set(Math.cos(l.ang) * l.d, 0, -Math.sin(l.ang) * l.d);
        l.obj.rotation.y = l.ang + Math.PI; // rotación sincrónica: siempre la misma cara al planeta
      }

      // Sol: granulado y corona que late
      uniSol.t.value = tReloj;
      if (halo) {
        const p = 1 + 0.035 * Math.sin(tReloj * 0.9) + 0.015 * Math.sin(tReloj * 2.3);
        halo.scale.setScalar(22 * p);
        halo.material.opacity = 0.42 + 0.05 * Math.sin(tReloj * 0.9 + 0.6);
      }
      if (anillos) {
        cuerpos.saturno.getWorldPosition(anillos.uniforms.centroPlaneta.value);
        anillos.uniforms.radioPlaneta.value = radioDe(cuerpos.saturno);
      }
      const tc = tDias - tRefPuntos;
      if (cinturonPts) cinturonPts.material.uniforms.t.value = tc;
      if (kuiperPts) kuiperPts.material.uniforms.t.value = tc;
      if (cometa) {
        actualizarCometa();
        cometa.etiqueta.visible = capas.cometa && (!focoId || focoId === "halley" || cometa.act > 0.05);
      }

      const objetivoK = focoId ? 0 : 1;
      const objetivoR = modoReal ? 1 : 0;
      if (Math.abs(aumentoK - objetivoK) > 0.001 || Math.abs(realK - objetivoR) > 0.001) {
        aumentoK += (objetivoK - aumentoK) * Math.min(1, dt * 2.5);
        realK += (objetivoR - realK) * Math.min(1, dt * 2);
        aplicarAumento();
      }
      actualizarFecha();
    },
    render() { composer.render(); },
    setSize(w, h) {
      composer.setSize(w, h);
      const px = h * Math.min(window.devicePixelRatio, 2) * 0.5;
      for (const p of [cinturonPts, kuiperPts]) if (p) p.material.uniforms.escalaPx.value = px;
    },
  };

  function posicionar() {
    for (const p of pivotes) p.orbita.pos(tDias, p.piv.position);
    for (const o of orbitas) o.linea.material.uniforms.faseAct.value = o.orbita.fase(tDias);
  }

  // ---------------------------------------------------------------- cometa
  const _pos = new THREE.Vector3(), _ant = new THREE.Vector3(), _vel = new THREE.Vector3(), _dir = new THREE.Vector3();
  const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _cam = new THREE.Vector3(), _m = new THREE.Matrix4();
  // la cola es un plano a lo largo de `dir` que gira sobre ese eje para mirar a la cámara
  function orientarCola(cola, dir, largo, ancho) {
    _y.copy(dir).normalize();
    _cam.copy(camera.position).sub(cola.parent.position).normalize();
    _x.crossVectors(_y, _cam);
    if (_x.lengthSq() < 1e-6) _x.set(1, 0, 0);
    _x.normalize();
    _z.crossVectors(_x, _y);
    _m.makeBasis(_x, _y, _z);
    cola.quaternion.setFromRotationMatrix(_m);
    cola.scale.set(ancho, largo, 1);
  }
  function actualizarCometa() {
    const c = cometa;
    const r = c.orbita.pos(tDias, _pos);              // distancia al Sol en UA
    c.orbita.pos(tDias - 2, _ant);
    _vel.subVectors(_pos, _ant).normalize();          // hacia dónde se mueve
    const act = Math.pow(THREE.MathUtils.clamp((4.5 - r) / 3.9, 0, 1), 0.75); // se enciende a menos de ~4,5 UA
    c.act = act;
    c.r = r;
    _dir.copy(_pos).normalize();                      // lejos del Sol
    c.ion.visible = c.polvo.visible = act > 0.01;
    if (act > 0.01) {
      const li = 2 + 26 * act, lp = 1.5 + 17 * act;
      orientarCola(c.ion, _dir, li, li * 0.07);
      c.ion.material.uniforms.alfa.value = act;
      // la cola de polvo queda un poco rezagada respecto de la de iones: se abre hacia atrás de la órbita
      _x.copy(_dir).addScaledVector(_vel, -0.42);
      orientarCola(c.polvo, _x, lp, lp * 0.24);
      c.polvo.material.uniforms.alfa.value = act * 0.85;
    }
    c.coma.scale.setScalar(0.5 + 2.6 * act);
    c.coma.material.opacity = 0.35 + 0.65 * act;
  }

  // ---------------------------------------------------------------- capas (UI)
  let ultimaFecha = "";
  const fmtFecha = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  function actualizarFecha() {
    const el = document.getElementById("capas-fecha");
    if (!el) return;
    const txt = fmtFecha.format(sistema.fecha);
    if (txt !== ultimaFecha) { el.textContent = txt; ultimaFecha = txt; }
  }
  function montarCapas() {
    const slot = document.getElementById("slot-capas");
    if (!slot) return;
    const LISTA = [
      ["orbitas", "Órbitas", "Elipses reales; el punto cálido es el perihelio y el frío, el afelio"],
      ["estelas", "Estelas", "El tramo de órbita recorrido hace poco"],
      ["lunas", "Lunas", "La Luna, las galileanas, Titán, Fobos y Deimos"],
      ["enanos", "Planetas enanos", "Ceres y Plutón"],
      ["cinturones", "Cinturones", "De asteroides y de Kuiper"],
      ["cometa", "Cometa Halley", "Con sus dos colas"],
    ];
    slot.innerHTML = `
      <details class="capas"${innerWidth > 760 ? " open" : ""}>
        <summary>Capas</summary>
        <div class="capas-lista">
          ${LISTA.map(([k, n, d]) => `
            <label class="capa" title="${d}">
              <input type="checkbox" data-capa="${k}"${capas[k] ? " checked" : ""}>
              <span class="capa-interruptor" aria-hidden="true"></span>
              <span class="capa-nombre">${n}</span>
            </label>`).join("")}
        </div>
        <div class="capas-fecha">
          <span class="capas-k">Fecha simulada</span>
          <span class="capas-v" id="capas-fecha"></span>
        </div>
        <div class="capas-acciones">
          <button type="button" data-ir="hoy" title="Volver a la fecha de hoy">Hoy</button>
          <button type="button" data-ir="halley" title="Mediados de 2061: el Halley vuelve a pasar cerca del Sol">Halley, 2061</button>
        </div>
      </details>`;
    slot.addEventListener("change", (e) => {
      const k = e.target?.dataset?.capa;
      if (k) sistema.setCapa(k, e.target.checked);
    });
    slot.addEventListener("click", (e) => {
      const ir = e.target?.closest?.("[data-ir]")?.dataset.ir;
      if (ir === "hoy") sistema.irAFecha(new Date());
      if (ir === "halley") {
        const el = ELEMENTOS.halley;
        sistema.irAFecha(new Date(el.perihelio + (el.periodo - 150) * 864e5)); // unos meses antes del perihelio
        if (!capas.cometa) sistema.setCapa("cometa", true);
      }
    });
    actualizarFecha();
  }

  // ---------------------------------------------------------------- carga
  const draco = new DRACOLoader().setDecoderPath("https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/gltf/");
  return new Promise((resolve, reject) => {
    new GLTFLoader().setDRACOLoader(draco).load(
      MODEL_URL,
      (gltf) => {
        const raiz = gltf.scene;
        escena.add(raiz);
        raiz.updateMatrixWorld(true);

        raiz.traverse((o) => {
          if (ORDEN.includes(o.name)) cuerpos[o.name] = o;
          if (!o.isMesh) return;
          // GLTFLoader arma la esfera envolvente desde la caja (radio × 1,73): recalcular la real
          o.geometry.computeBoundingSphere();
          const m = o.material;
          if (o.name.startsWith("orbita")) { o.visible = false; return; } // se reemplazan por líneas
          if (o.name === "sol") {
            o.material = materialSol(m.emissiveMap || m.map, uniSol);
          } else if (m) {
            m.roughness = 1; m.metalness = 0;
            // las nubes, solo de frente: la cara interna del lado iluminado se veía como un aro claro en el lado de noche
            if (m.transparent) { m.depthWrite = false; m.side = o.name === "tierra_nubes" ? THREE.FrontSide : THREE.DoubleSide; }
          }
          if (o.name === "tierra_nubes") nubes = o;
          pickables.push(o);
        });

        // pivotes de órbita: "<id>_sistema" (en glTF el plano de las órbitas es XZ)
        for (const id of ORDEN) {
          const piv = raiz.getObjectByName(`${id}_sistema`);
          const el = ELEMENTOS[id];
          if (!piv || !el) continue;
          const radio = Math.hypot(piv.position.x, piv.position.z); // radio medio del GLB = semieje visual
          const orbita = crearOrbita(el, radio);
          pivotes.push({ id, piv, radio, orbita });
          agregarOrbita(orbita, { color: 0x6f86b8, base: 0.4 });
        }

        // la Luna (y su órbita) giran alrededor de la Tierra; su órbita está inclinada ~5°
        const pivT = raiz.getObjectByName("tierra_sistema");
        if (pivT && cuerpos.luna) {
          const incl = new THREE.Group();
          incl.rotation.z = 5.14 * RAD;
          pivT.add(incl);
          lunaGrupo = new THREE.Group();
          incl.add(lunaGrupo);
          lunaGrupo.add(cuerpos.luna);
          lunaLinea = circulo(cuerpos.luna.position.length(), 0x8899bb, 0.35);
          lunaGrupo.add(lunaLinea);
          enCapa("lunas", cuerpos.luna);
        }

        // en la vista general los cuerpos chicos se ven más grandes (se achican al acercarse)
        const solR = radioDe(cuerpos.sol);
        for (const id of ORDEN) {
          const o = cuerpos[id];
          if (!o) continue;
          const r = radioDe(o);
          o.userData.escalaBase = o.scale.clone();
          o.userData.aumento = id === "sol" || id === "luna" ? 1 : aumentoPara(r);
          const dk = CUERPOS[id]?.datos.diametro_km;
          o.userData.real = dk ? (solR * dk) / CUERPOS.sol.datos.diametro_km / r : 1;
          escalables.push(o);
          etiquetables.push(id === "luna" ? { id, obj: o, padre: "tierra" } : { id, obj: o });
        }
        if (lunaGrupo) { lunaGrupo.userData.aumento = 1 + (cuerpos.tierra.userData.aumento - 1) * 0.55; lunaGrupo.userData.real = 1; grupos.push(lunaGrupo); }

        // ---- cuerpos nuevos
        crearLunas(raiz);
        crearEnano("ceres", { km: 469.7, rotH: 9.07, tex: { base: "#7e7b77", manchas: ["#6a6763", "#96938e"], n: 60, brillos: [[0.62, 0.42, "#f4f2ea", 0.012], [0.64, 0.44, "#e8e6dc", 0.006]] } }, solR);
        crearEnano("pluton", { km: 1188.3, rotH: -153.3, tex: { base: "#b89474", manchas: ["#6e4a32", "#d8c2a6", "#8a6448"], n: 50, corazon: true } }, solR);
        crearCinturones();
        crearCometa(solR);

        // ---- efectos
        halo = crearHalo(cuerpos.sol);
        if (cuerpos.tierra) lucesNocturnas(cuerpos.tierra.material);
        const anillosObj = escena.getObjectByName("saturno_anillos");
        if (anillosObj?.material) anillos = sombraEnAnillos(anillosObj.material);
        atmosfera(cuerpos.tierra, 0x5fa8ff, 1.035);
        atmosfera(cuerpos.venus, 0xffd9a0, 1.03);
        atmosfera(cuerpos.marte, 0xff9a6a, 1.025, 0.5);
        atmosfera(cuerpos.neptuno, 0x7fa6ff, 1.03, 0.7);
        atmosfera(cuerpos.urano, 0xa8f0ff, 1.03, 0.7);
        atmosfera(cuerpos.titan, 0xffb060, 1.08, 0.9);
        atmosfera(cuerpos.pluton, 0x9fc4ff, 1.04, 0.35);

        aplicarAumento();
        posicionar();
        aplicarCapas();
        sistema.setSize(innerWidth, innerHeight);
        montarCapas();
        resolve(sistema);
      },
      (e) => { if (e.total && onProgress) onProgress(e.loaded / e.total); },
      reject
    );
  });

  // ================================================================ constructores
  function agregarOrbita(orbita, { color, base = 0.4, capa = null, largo = 0.14, n = 384, marcas = true }) {
    const linea = lineaOrbita(orbita, color, base, largo, n);
    escena.add(linea);
    let m = null;
    if (marcas) { m = marcasOrbita(orbita); escena.add(m); }
    orbitas.push({ orbita, linea, marcas: m, capa, base });
    return linea;
  }

  function registrarCuerpo(id, obj, { padre, aumento, real, radioBase, capa }) {
    obj.name = id;
    obj.userData.id = id;
    obj.userData.radioBase = radioBase;
    obj.userData.escalaBase = obj.scale.clone();
    obj.userData.aumento = aumento;
    obj.userData.real = real;
    escalables.push(obj);
    pickables.push(obj);
    cuerpos[id] = obj;
    etiquetables.push(padre ? { id, obj, padre } : { id, obj });
    if (capa) enCapa(capa, obj);
  }

  function crearLunas(raiz) {
    // d = distancia al centro en radios del planeta (escala comprimida, como la Luna: 2,8 radios terrestres)
    const SISTEMAS = {
      jupiter: [
        { id: "io", km: 1821.6, d: 1.85, P: 1.769, tex: { base: "#d8bf55", manchas: ["#b8662a", "#f1df7c", "#4e3418", "#e6a23a", "#fff1a8"], n: 110 } },
        { id: "europa", km: 1560.8, d: 2.3, P: 3.551, tex: { base: "#d9ccb2", manchas: ["#c4ad86", "#efe7d8"], n: 30, lineas: "#8a5536" } },
        { id: "ganimedes", km: 2634.1, d: 2.9, P: 7.155, tex: { base: "#8a7e72", manchas: ["#bdb3a6", "#5d534a", "#a79c90"], n: 80 } },
        { id: "calisto", km: 2410.3, d: 3.7, P: 16.689, tex: { base: "#54483c", manchas: ["#3e342b", "#6c5e4f"], n: 40, crateres: "#d4cbbd" } },
      ],
      saturno: [
        { id: "titan", km: 2574.7, d: 3.9, P: 15.945, tex: { base: "#cf9644", manchas: ["#bb8533", "#ddab5a"], n: 24 } },
      ],
      marte: [
        { id: "fobos", km: 11.27, d: 1.9, P: 0.319, irregular: [1, 0.8, 0.66], tex: { base: "#6a6058", manchas: ["#4f4740", "#7e746a"], n: 40, crateres: "#8c8276" } },
        { id: "deimos", km: 6.2, d: 2.9, P: 1.263, irregular: [1, 0.84, 0.72], tex: { base: "#7a7066", manchas: ["#665d54", "#8d8379"], n: 30 } },
      ],
    };
    const rnd = rng(7);
    for (const [padreId, lista] of Object.entries(SISTEMAS)) {
      const planeta = cuerpos[padreId];
      const piv = raiz.getObjectByName(`${padreId}_sistema`);
      if (!planeta || !piv) continue;
      const Rp = planeta.geometry.boundingSphere.radius * planeta.userData.escalaBase.x;
      const g = new THREE.Group();
      g.quaternion.copy(planeta.quaternion); // plano del ecuador del planeta (Titán, en el plano de los anillos)
      g.userData.aumento = 1 + (planeta.userData.aumento - 1) * 0.55;
      g.userData.real = planeta.userData.real;
      piv.add(g);
      grupos.push(g);
      enCapa("lunas", g);
      const pMin = Math.min(...lista.map((l) => l.P));
      const sis = { k: Math.min(1, pMin / (SEGUNDOS_LUNA_RAPIDA * DIAS_POR_SEGUNDO)), lunas: [], lineas: [] };
      for (const L of lista) {
        const rv = Math.max(0.07, 0.9 * Math.pow(L.km / 6371, 0.6));
        let geo;
        if (L.irregular) {
          geo = new THREE.IcosahedronGeometry(1, 4);
          deformar(geo, rng(L.km * 100), 0.22);
          geo.scale(rv * L.irregular[0], rv * L.irregular[1], rv * L.irregular[2]);
        } else geo = new THREE.SphereGeometry(rv, 48, 24);
        geo.computeBoundingSphere();
        const mat = new THREE.MeshStandardMaterial({ map: texturaProcedural(L.tex, L.km), roughness: 1, metalness: 0 });
        const m = new THREE.Mesh(geo, mat);
        const d = Rp * L.d;
        registrarCuerpo(L.id, m, { padre: padreId, aumento: L.irregular ? 2.2 : 1.5, real: 1, radioBase: rv, capa: "lunas" });
        g.add(m);
        const linea = circulo(d, 0x8899bb, 0.3);
        g.add(linea);
        sis.lineas.push(linea);
        sis.lunas.push({ obj: m, d, w: (2 * Math.PI) / L.P, ang: rnd() * Math.PI * 2 });
      }
      sistemasLunas.push(sis);
    }
  }

  function crearEnano(id, { km, tex, rotH }, solR) {
    const el = ELEMENTOS[id];
    const radio = radioVisual(el.a);
    const orbita = crearOrbita(el, radio);
    const piv = new THREE.Object3D();
    piv.name = `${id}_sistema`;
    escena.add(piv);
    pivotes.push({ id, piv, radio, orbita });
    agregarOrbita(orbita, { color: 0x9c8f78, base: 0.32, capa: "enanos" });
    const rv = 0.9 * Math.pow(km / 6371, 0.6);
    const m = new THREE.Mesh(new THREE.SphereGeometry(rv, 48, 24),
      new THREE.MeshStandardMaterial({ map: texturaProcedural(tex, km), roughness: 1, metalness: 0 }));
    m.geometry.computeBoundingSphere();
    piv.add(m);
    registrarCuerpo(id, m, { aumento: aumentoPara(rv), real: (solR * km * 2) / CUERPOS.sol.datos.diametro_km / rv, radioBase: rv, capa: "enanos" });
    giran.push({ obj: m, rotH });
  }

  function crearCinturones() {
    tRefPuntos = tDias;
    const rnd = rng(42);
    const gauss = () => { let s = 0; for (let i = 0; i < 4; i++) s += rnd(); return (s - 2) / 0.577; };
    // cinturón principal: 2,1–3,3 UA, con los huecos de Kirkwood (resonancias con Júpiter: 3:1, 5:2, 7:3, 2:1)
    const HUECOS = [[2.5, 0.035], [2.82, 0.025], [2.955, 0.02], [3.27, 0.04]];
    cinturonPts = puntosOrbitando(liviano ? 2600 : 6500, () => {
      let a;
      do { a = 2.1 + rnd() * 1.2; } while (rnd() > Math.exp(-Math.pow((a - 2.7) / 0.38, 2)) || HUECOS.some(([c, w]) => Math.abs(a - c) < w * (0.6 + rnd() * 0.6)));
      return { a, e: rnd() * 0.14, i: Math.abs(gauss()) * 6.5 * RAD };
    }, rnd, { color: 0xbfae94, opacidad: 0.8, tam: 0.22 });
    // cinturón de Kuiper: 30–50 UA, más disperso; el núcleo "frío" (órbitas casi circulares) ronda las 42–47 UA
    kuiperPts = puntosOrbitando(liviano ? 1500 : 3600, () => {
      const frio = rnd() < 0.55;
      const a = frio ? 42 + rnd() * 5 : 30 + rnd() * 20;
      return { a, e: frio ? rnd() * 0.08 : rnd() * 0.25, i: Math.abs(gauss()) * (frio ? 3 : 12) * RAD };
    }, rnd, { color: 0x92a8cc, opacidad: 0.5, tam: 0.42 });
    escena.add(cinturonPts, kuiperPts);
    enCapa("cinturones", cinturonPts, kuiperPts);

    // zonas clickeables invisibles (un anillo plano) y un ancla para la cámara y la etiqueta
    zonaCinturon("cinturon", radioVisual(2.1), radioVisual(3.3), radioVisual(2.7), -118, 3.4);
    zonaCinturon("kuiper", radioVisual(32), radioVisual(50), radioVisual(44), 62, 7);
  }

  function zonaCinturon(id, r0, r1, rAncla, angDeg, radioFoco) {
    const geo = new THREE.RingGeometry(r0, r1, 128, 1).rotateX(-Math.PI / 2);
    const zona = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }));
    zona.userData.id = id;
    // el anillo cubre mucho cielo: solo gana el clic si no hay otro cuerpo debajo del puntero
    zona.raycast = function (ray, hits) {
      const n = hits.length;
      THREE.Mesh.prototype.raycast.call(this, ray, hits);
      for (let i = n; i < hits.length; i++) hits[i].distance += 1e5;
    };
    escena.add(zona);
    pickables.push(zona);
    const ancla = new THREE.Object3D();
    const a = angDeg * RAD;
    ancla.position.set(Math.cos(a) * rAncla, 0, -Math.sin(a) * rAncla);
    ancla.name = id;
    ancla.userData.id = id;
    ancla.userData.radioBase = radioFoco;
    escena.add(ancla);
    cuerpos[id] = ancla;
    etiquetables.push({ id, obj: ancla });
    enCapa("cinturones", zona, ancla);
  }

  function crearCometa(solR) {
    const el = ELEMENTOS.halley;
    const orbita = crearOrbita(el, radioVisual(el.a));
    agregarOrbita(orbita, { color: 0x7fc4d8, base: 0.28, capa: "cometa", largo: 0.035, n: 1400 });
    const piv = new THREE.Object3D();
    piv.name = "halley_sistema";
    escena.add(piv);
    pivotes.push({ id: "halley", piv, radio: radioVisual(el.a), orbita });

    const rv = 0.08;
    const geo = new THREE.IcosahedronGeometry(1, 3);
    deformar(geo, rng(1986), 0.3);
    geo.scale(rv, rv * 0.6, rv * 0.55); // el núcleo del Halley es alargado, como un maní
    geo.computeBoundingSphere();
    const nucleo = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x3a3632, roughness: 1, metalness: 0 }));
    piv.add(nucleo);
    registrarCuerpo("halley", nucleo, { aumento: 3, real: (solR * 11 * 2) / CUERPOS.sol.datos.diametro_km / rv, radioBase: rv, capa: "cometa" });
    // la etiqueta va en un ancla propia: así se puede esconder cuando el cometa está apagado y lejos
    // mientras miramos otro cuerpo (si no, aparece encima de cualquier planeta en foco)
    const etiqueta = new THREE.Object3D();
    piv.add(etiqueta);
    etiquetables.find((e) => e.id === "halley").obj = etiqueta;
    giran.push({ obj: nucleo, rotH: 52.8 });

    const coma = new THREE.Sprite(new THREE.SpriteMaterial({
      map: texturaResplandor([[0, "rgba(220,240,255,1)"], [0.18, "rgba(150,210,255,0.45)"], [1, "rgba(120,190,255,0)"]]),
      blending: THREE.AdditiveBlending, depthWrite: false, transparent: true,
    }));
    coma.raycast = () => {};
    piv.add(coma);
    const ion = colaCometa(new THREE.Color(0.45, 0.7, 1.0));
    const polvo = colaCometa(new THREE.Color(1.0, 0.92, 0.75));
    piv.add(ion, polvo);
    cometa = { orbita, piv, nucleo, coma, ion, polvo, etiqueta, act: 0, r: 0 };
    sistema.cometa = cometa;
    enCapa("cometa", piv);
  }

  function crearOrbita(el, R0) {
    const { a, e } = el;
    const w = el.w != null ? el.w : el.varpi - el.Om; // argumento del perihelio
    const i = el.i * RAD, Om = el.Om * RAD, wr = w * RAD;
    const cO = Math.cos(Om), sO = Math.sin(Om), cw = Math.cos(wr), sw = Math.sin(wr), ci = Math.cos(i), si = Math.sin(i);
    // vectores P (hacia el perihelio) y Q en coordenadas eclípticas, pasados a three: (x, z, -y)
    const P = new THREE.Vector3(cO * cw - sO * sw * ci, sw * si, -(sO * cw + cO * sw * ci));
    const Q = new THREE.Vector3(-cO * sw - sO * cw * ci, cw * si, -(-sO * sw + cO * cw * ci));
    const b = a * Math.sqrt(1 - e * e);
    const escala = el.mapa === "raiz" ? (r) => radioVisual(r) / r : () => R0 / a;
    let M0, n;
    if (el.Ldot != null) { M0 = (el.L - el.varpi) * RAD; n = (el.Ldot * RAD) / 36525; }
    else { n = (2 * Math.PI) / el.periodo; M0 = -n * diasDesdeJ2000(new Date(el.perihelio)); }
    const M = (t) => M0 + n * t;
    const enE = (E, out) => {
      const x = a * (Math.cos(E) - e), y = b * Math.sin(E), r = a * (1 - e * Math.cos(E));
      const s = escala(r);
      out.copy(P).multiplyScalar(x * s).addScaledVector(Q, y * s);
      return r;
    };
    return {
      el, e, enE,
      periodo: (2 * Math.PI) / n,
      pos: (t, out) => enE(kepler(M(t), e), out), // devuelve la distancia al Sol en UA
      fase: (t) => { const f = M(t) / (2 * Math.PI); return f - Math.floor(f); },
    };
  }
}

// ================================================================ utilidades

const vueltasPorSeg = (rotH) => (23.93 / Math.abs(rotH)) / SEGUNDOS_POR_VUELTA_TIERRA;
const aumentoPara = (r) => THREE.MathUtils.clamp(2.2 / Math.pow(r, 0.55), 1.1, 2.6);

// ecuación de Kepler: M = E − e·sen E (Newton-Raphson)
function kepler(M, e) {
  M -= 2 * Math.PI * Math.floor((M + Math.PI) / (2 * Math.PI));
  let E = e < 0.8 ? M : Math.PI * Math.sign(M || 1);
  for (let k = 0; k < 30; k++) {
    const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= d;
    if (Math.abs(d) < 1e-10) break;
  }
  return E;
}

function rng(semilla) {
  let s = Math.floor(semilla) >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function radioDe(obj) {
  if (!obj.geometry) return obj.userData?.radioBase ?? 1;
  if (!obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere();
  return obj.geometry.boundingSphere.radius * obj.getWorldScale(new THREE.Vector3()).x;
}

function circulo(r, color, opacity) {
  const pts = [];
  for (let i = 0; i < 128; i++) { const a = (i / 128) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)); }
  const line = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
  line.raycast = () => {};
  return line;
}

// línea de órbita + estela en un solo trazo: el shader ilumina el tramo recién recorrido
function lineaOrbita(orbita, color, base, largo, n) {
  const pos = new Float32Array(n * 3), fase = new Float32Array(n);
  const v = new THREE.Vector3();
  for (let k = 0; k < n; k++) {
    const E = (k / n) * Math.PI * 2;
    orbita.enE(E, v);
    v.toArray(pos, k * 3);
    fase[k] = (E - orbita.e * Math.sin(E)) / (Math.PI * 2); // anomalía media: la estela dura lo mismo en tiempo
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("fase", new THREE.BufferAttribute(fase, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(color) }, base: { value: base }, estela: { value: 1 }, faseAct: { value: 0 }, largo: { value: largo } },
    vertexShader: `
      attribute float fase; uniform float faseAct, largo; varying float vD;
      void main() { vD = fract(faseAct - fase) / largo; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform vec3 color; uniform float base, estela; varying float vD;
      void main() {
        float tr = vD < 1.0 ? estela * pow(1.0 - vD, 1.8) : 0.0;
        gl_FragColor = vec4(mix(color, vec3(0.9, 0.94, 1.0), tr * 0.6), base + tr * 0.75);
      }`,
    transparent: true, depthWrite: false,
  });
  const line = new THREE.LineLoop(geo, mat);
  line.raycast = () => {};
  line.frustumCulled = false;
  return line;
}

// perihelio (cálido) y afelio (frío): dos puntitos sutiles sobre la órbita
let _disco = null;
function marcasOrbita(orbita) {
  _disco ||= texturaResplandor([[0, "rgba(255,255,255,1)"], [0.55, "rgba(255,255,255,0.9)"], [1, "rgba(255,255,255,0)"]], 32);
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  orbita.enE(0, a); orbita.enE(Math.PI, b);
  const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
  geo.setAttribute("color", new THREE.Float32BufferAttribute([1, 0.7, 0.42, 0.55, 0.68, 0.95], 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 5, sizeAttenuation: false, vertexColors: true, map: _disco, transparent: true, opacity: 0.75, depthWrite: false }));
  pts.raycast = () => {};
  return pts;
}

// miles de puntos que giran en el shader, cada uno con su velocidad de Kepler (los de adentro, más rápido)
function puntosOrbitando(n, muestra, rnd, { color, opacidad, tam }) {
  const radio = new Float32Array(n), fase = new Float32Array(n), vel = new Float32Array(n), incl = new Float32Array(n), nodo = new Float32Array(n), brillo = new Float32Array(n);
  for (let k = 0; k < n; k++) {
    const { a, e, i } = muestra();
    const r = a * (1 + e * (rnd() * 2 - 1)); // dónde cae dentro de su órbita
    radio[k] = radioVisual(r);
    fase[k] = rnd() * Math.PI * 2;
    vel[k] = (2 * Math.PI) / (365.25 * Math.pow(a, 1.5)); // tercera ley de Kepler
    incl[k] = Math.tan(i);
    nodo[k] = rnd() * Math.PI * 2;
    brillo[k] = 0.45 + rnd() * 0.75;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); // la calcula el shader
  for (const [k, arr] of Object.entries({ radio, fase, vel, incl, nodo, brillo })) geo.setAttribute(k, new THREE.BufferAttribute(arr, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), radioVisual(60));
  const mat = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, escalaPx: { value: 500 }, tam: { value: tam }, color: { value: new THREE.Color(color) }, opacidad: { value: opacidad } },
    vertexShader: `
      attribute float radio, fase, vel, incl, nodo, brillo;
      uniform float t, escalaPx, tam; varying float vB;
      void main() {
        float th = fase + vel * t;
        vec3 p = vec3(cos(th) * radio, sin(th - nodo) * incl * radio, -sin(th) * radio);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(tam * escalaPx / -mv.z, 1.0, 3.5);
        vB = brillo;
      }`,
    fragmentShader: `
      uniform vec3 color; uniform float opacidad; varying float vB;
      void main() {
        vec2 c = gl_PointCoord - 0.5; float d = dot(c, c);
        if (d > 0.25) discard;
        gl_FragColor = vec4(color * vB, opacidad * (1.0 - d * 3.0));
      }`,
    transparent: true, depthWrite: false,
  });
  const p = new THREE.Points(geo, mat);
  p.raycast = () => {};
  return p;
}

function colaCometa(color) {
  const geo = new THREE.PlaneGeometry(1, 1, 1, 8).translate(0, 0.5, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: { color: { value: color }, alfa: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform vec3 color; uniform float alfa; varying vec2 vUv;
      void main() {
        float v = vUv.y;
        float ancho = mix(0.18, 1.0, pow(v, 0.55));
        float u = abs(vUv.x - 0.5) * 2.0 / ancho;
        float a = (1.0 - smoothstep(0.1, 1.0, u)) * pow(1.0 - v, 1.5) * smoothstep(0.0, 0.03, v);
        gl_FragColor = vec4(color, a * alfa * 0.8);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const m = new THREE.Mesh(geo, mat);
  m.raycast = () => {};
  m.frustumCulled = false;
  return m;
}

function deformar(geo, rnd, k) {
  const p = geo.attributes.position, v = new THREE.Vector3();
  const bultos = Array.from({ length: 9 }, () => [new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).normalize(), (rnd() * 2 - 1) * k]);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let s = 1;
    for (const [c, h] of bultos) s += h * Math.exp(-v.distanceToSquared(c) * 3);
    v.multiplyScalar(s);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
}

// textura simple dibujada en un canvas: manchas, grietas, cráteres
function texturaProcedural({ base, manchas = [], n = 40, lineas, crateres, brillos, corazon }, semilla) {
  const W = 512, H = 256, rnd = rng(semilla * 13 + 5);
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d");
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  const mancha = (x, y, r, col, alfa) => {
    for (const dx of [-W, 0, W]) {
      const grd = g.createRadialGradient(x + dx, y, 0, x + dx, y, r);
      grd.addColorStop(0, col); grd.addColorStop(1, "rgba(0,0,0,0)");
      g.globalAlpha = alfa; g.fillStyle = grd;
      g.beginPath(); g.ellipse(x + dx, y, r, r * 0.7, 0, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
  };
  for (let i = 0; i < n; i++) mancha(rnd() * W, H * (0.08 + rnd() * 0.84), 4 + rnd() * rnd() * 46, manchas[i % manchas.length] || base, 0.35 + rnd() * 0.5);
  if (lineas) {
    g.strokeStyle = lineas; g.lineCap = "round";
    for (let i = 0; i < 46; i++) {
      g.globalAlpha = 0.25 + rnd() * 0.45; g.lineWidth = 0.6 + rnd() * 1.8;
      let x = rnd() * W, y = H * (0.1 + rnd() * 0.8);
      g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 4; s++) { x += (rnd() - 0.3) * 90; y += (rnd() - 0.5) * 40; g.lineTo(x, y); }
      g.stroke();
    }
    g.globalAlpha = 1;
  }
  if (crateres) for (let i = 0; i < 160; i++) mancha(rnd() * W, H * (0.06 + rnd() * 0.88), 1 + rnd() * rnd() * 5, crateres, 0.4 + rnd() * 0.5);
  if (brillos) for (const [x, y, col, r] of brillos) mancha(x * W, y * H, r * W, col, 1); // Ceres: las sales del cráter Occator
  if (corazon) { // Plutón: Tombaugh Regio, el "corazón"
    mancha(W * 0.47, H * 0.5, 34, "#f3ece2", 0.95);
    mancha(W * 0.535, H * 0.53, 28, "#efe6da", 0.9);
    mancha(W * 0.5, H * 0.6, 22, "#f1e9de", 0.9);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function texturaResplandor(paradas, tam = 128) {
  const c = document.createElement("canvas"); c.width = c.height = tam;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(tam / 2, tam / 2, 0, tam / 2, tam / 2, tam / 2);
  for (const [p, col] of paradas) grd.addColorStop(p, col);
  g.fillStyle = grd; g.fillRect(0, 0, tam, tam);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// superficie del Sol: la textura + granulado que hierve despacio + oscurecimiento hacia el borde
const RUIDO_GLSL = `
  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float ruido(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }`;
function materialSol(mapa, uniSol) {
  return new THREE.ShaderMaterial({
    uniforms: { mapa: { value: mapa }, t: uniSol.t },
    vertexShader: `
      varying vec2 vUv; varying vec3 vQ; varying vec3 vN; varying vec3 vV;
      void main() {
        vUv = uv; vQ = normalize(position);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform sampler2D mapa; uniform float t;
      varying vec2 vUv; varying vec3 vQ; varying vec3 vN; varying vec3 vV;
      ${RUIDO_GLSL}
      void main() {
        float n1 = ruido(vQ * 9.0 + vec3(0.0, t * 0.05, t * 0.03));
        float n2 = ruido(vQ * 38.0 + vec3(t * 0.12, 0.0, -t * 0.1));
        vec2 uv = vUv + (vec2(n1, n2) - 0.5) * 0.006;
        vec3 c = texture2D(mapa, uv).rgb;
        float gran = 0.82 + 0.22 * n2 + 0.12 * n1;
        float limbo = pow(max(dot(vN, vV), 0.0), 0.45);
        gl_FragColor = vec4(c * gran * (0.6 + 0.55 * limbo) * 2.0, 1.0);
      }`,
  });
}

// la Tierra de noche: luces de las ciudades del lado oscuro, con un terminador suave y un borde anaranjado
function lucesNocturnas(mat) {
  if (!mat?.isMeshStandardMaterial || !mat.map) return;
  const noche = new THREE.TextureLoader().load(NOCHE_URL);
  noche.colorSpace = THREE.SRGBColorSpace;
  noche.anisotropy = 4;
  mat.customProgramCacheKey = () => "tierra-noche";
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.mapaNoche = { value: noche };
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D mapaNoche;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        {
          vec3 solV = (viewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          float luz = dot(normal, normalize(solV + vViewPosition));
          float noche = 1.0 - smoothstep(-0.18, 0.08, luz);
          vec3 ciudades = texture2D(mapaNoche, vMapUv).rgb;
          totalEmissiveRadiance += pow(ciudades, vec3(1.6)) * vec3(4.2, 3.4, 2.3) * noche;
          totalEmissiveRadiance += vec3(0.9, 0.38, 0.12) * 0.05 * (1.0 - smoothstep(0.0, 0.16, abs(luz - 0.02))) * diffuseColor.rgb;
        }`);
  };
  mat.needsUpdate = true;
}

// sombra del planeta sobre los anillos de Saturno
function sombraEnAnillos(mat) {
  const uniforms = { centroPlaneta: { value: new THREE.Vector3() }, radioPlaneta: { value: 1 } };
  mat.customProgramCacheKey = () => "anillos-sombra";
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vPosMundo;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvPosMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vPosMundo;\nuniform vec3 centroPlaneta;\nuniform float radioPlaneta;")
      .replace("#include <opaque_fragment>", `
        {
          vec3 L = normalize(-vPosMundo);
          vec3 d = centroPlaneta - vPosMundo;
          float tt = dot(d, L);
          float dist = length(d - L * tt);
          float sombra = tt > 0.0 ? smoothstep(radioPlaneta * 0.96, radioPlaneta * 1.04, dist) : 1.0;
          // el anillo es polvo y hielo: se ilumina casi parejo, sin depender del ángulo de la luz (si no, queda negro)
          outgoingLight = diffuseColor.rgb * 0.95 * mix(0.06, 1.0, sombra);
        }
        #include <opaque_fragment>`);
  };
  mat.needsUpdate = true;
  return { uniforms };
}

// atmósfera: borde brillante (fresnel), solo del lado que mira al Sol
function atmosfera(planeta, color, escala = 1.03, intensidad = 1) {
  if (!planeta?.geometry) return;
  const r = planeta.geometry.boundingSphere.radius * escala;
  const mat = new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(color) }, intensidad: { value: intensidad } },
    vertexShader: `
      varying vec3 vN; varying vec3 vV; varying vec3 vWN; varying vec3 vWP;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        vWN = normalize(mat3(modelMatrix) * normal);
        vWP = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 color; uniform float intensidad;
      varying vec3 vN; varying vec3 vV; varying vec3 vWN; varying vec3 vWP;
      void main() {
        float f = pow(1.0 - max(dot(vN, vV), 0.0), 2.6);
        float sol = smoothstep(-0.25, 0.6, dot(vWN, normalize(-vWP)));
        gl_FragColor = vec4(color * f * sol * 0.9 * intensidad, 1.0);
      }`,
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 32), mat);
  m.raycast = () => {};
  planeta.add(m);
}

// resplandor suave alrededor del Sol (sprite con gradiente); su escala late en actualizar()
function crearHalo(sol) {
  if (!sol) return null;
  const t = texturaResplandor([[0, "rgba(255,220,150,0.9)"], [0.25, "rgba(255,170,60,0.35)"], [1, "rgba(255,140,40,0)"]], 256);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  s.scale.setScalar(22);
  s.material.opacity = 0.45;
  s.raycast = () => {};
  sol.add(s);
  return s;
}
