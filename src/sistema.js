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
//
// etiquetables: [{ id, obj, padre? }]. Si tiene `padre`, la etiqueta solo se
// muestra cuando el foco está en el padre o en el propio cuerpo (ej.: la Luna).
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { CUERPOS, formato } from "./datos.js";

const MODEL_URL = "public/models/sistema_solar.glb?v=1";
const BG_URL = "public/textures/2k_stars_milky_way.jpg";
export const ORDEN = ["sol", "mercurio", "venus", "tierra", "luna", "marte", "jupiter", "saturno", "urano", "neptuno"];

// tiempo de la simulación: a velocidad ×1 pasan 4 días por segundo (la Tierra da la vuelta al Sol en ~90 s)
export const DIAS_POR_SEGUNDO = 4;
// el giro sobre su eje no puede ir a la misma escala (la Tierra giraría 4 veces por segundo):
// a ×1 la Tierra da una vuelta cada ~24 s; los demás, proporcional a su día real
const SEGUNDOS_POR_VUELTA_TIERRA = 24;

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

  const cuerpos = {};
  const pivotes = [];     // { id, piv, radio, angulo, w }
  const clickeables = [];
  const etiquetables = [];
  let lunaGrupo = null;
  let nubes = null;

  // aumento de la vista general: 1 = agrandado, 0 = tamaño del modelo; realK: tamaños reales
  let aumentoK = 1, realK = 0, modoReal = false;
  const factor = (o) => {
    const a = 1 + ((o.userData.aumento ?? 1) - 1) * aumentoK;
    return a + ((o.userData.real ?? 1) - a) * realK;
  };
  const aplicarAumento = () => {
    for (const id of ORDEN) {
      const o = cuerpos[id];
      if (o?.userData.escalaBase) o.scale.copy(o.userData.escalaBase).multiplyScalar(factor(o));
    }
    if (lunaGrupo) lunaGrupo.scale.setScalar(factor(lunaGrupo));
  };

  const sistema = {
    escena, composer, cuerpos, clickeables, etiquetables, pivotes, ORDEN,
    get modoReal() { return modoReal; },
    setModoReal(on) { modoReal = on; },
    radioDe,
    radioReal(obj) {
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
      const dias = dt * DIAS_POR_SEGUNDO * velocidad;
      for (const p of pivotes) {
        p.angulo -= p.w * dias;
        p.piv.position.set(Math.cos(p.angulo) * p.radio, p.piv.position.y, Math.sin(p.angulo) * p.radio);
      }
      // giro sobre el eje (rotacion_horas < 0 = retrógrado: Venus, Urano)
      const seg = dt * Math.min(velocidad, 10); // a ×100 el giro no se acelera más (sería un borrón)
      for (const id of ORDEN) {
        const o = cuerpos[id];
        if (!o || id === "luna") continue;
        const rotH = CUERPOS[id]?.datos.rotacion_horas ?? (id === "sol" ? 25.4 * 24 : 24);
        const vueltasPorSeg = (23.93 / Math.abs(rotH)) / SEGUNDOS_POR_VUELTA_TIERRA;
        o.rotateY(Math.sign(rotH) * 2 * Math.PI * vueltasPorSeg * seg);
      }
      if (nubes) nubes.rotateY(0.01 * seg);
      if (lunaGrupo) lunaGrupo.rotation.y -= ((2 * Math.PI) / 27.3) * dias;

      const objetivoK = focoId ? 0 : 1;
      const objetivoR = modoReal ? 1 : 0;
      if (Math.abs(aumentoK - objetivoK) > 0.001 || Math.abs(realK - objetivoR) > 0.001) {
        aumentoK += (objetivoK - aumentoK) * Math.min(1, dt * 2.5);
        realK += (objetivoR - realK) * Math.min(1, dt * 2);
        aplicarAumento();
      }
    },
    render() { composer.render(); },
    setSize(w, h) { composer.setSize(w, h); },
  };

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
            o.material = new THREE.MeshBasicMaterial({ map: m.emissiveMap || m.map, color: 0xffffff });
            o.material.color.multiplyScalar(2.0);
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
          escena.add(circulo(radio, 0x6f86b8, 0.45));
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
          o.userData.aumento = id === "sol" || id === "luna" ? 1 : THREE.MathUtils.clamp(2.2 / Math.pow(r, 0.55), 1.1, 2.6);
          const dk = CUERPOS[id]?.datos.diametro_km;
          o.userData.real = dk ? (radioDe(cuerpos.sol) * dk) / CUERPOS.sol.datos.diametro_km / r : 1;
          etiquetables.push(id === "luna" ? { id, obj: o, padre: "tierra" } : { id, obj: o });
        }
        if (lunaGrupo) { lunaGrupo.userData.aumento = 1 + (cuerpos.tierra.userData.aumento - 1) * 0.55; lunaGrupo.userData.real = 1; }
        aplicarAumento();

        halo(cuerpos.sol);
        atmosfera(cuerpos.tierra, 0x5fa8ff, 1.035);
        atmosfera(cuerpos.venus, 0xffd9a0, 1.03);
        atmosfera(cuerpos.marte, 0xff9a6a, 1.025, 0.5);
        atmosfera(cuerpos.neptuno, 0x7fa6ff, 1.03, 0.7);
        atmosfera(cuerpos.urano, 0xa8f0ff, 1.03, 0.7);
        resolve(sistema);
      },
      (e) => { if (e.total && onProgress) onProgress(e.loaded / e.total); },
      reject
    );
  });
}

function radioDe(obj) {
  if (!obj.geometry) return 1;
  if (!obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere();
  return obj.geometry.boundingSphere.radius * obj.getWorldScale(new THREE.Vector3()).x;
}

function circulo(r, color, opacity) {
  const pts = [];
  for (let i = 0; i < 256; i++) { const a = (i / 256) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)); }
  const line = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
  line.raycast = () => {};
  return line;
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
  s.scale.setScalar(22);
  s.material.opacity = 0.45;
  s.raycast = () => {};
  sol.add(s);
}
