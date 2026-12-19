// galaxia.js — Vía Láctea como nube de partículas (three.js, sin build).
//
// Uso:
//   import { crearGalaxia, animacionEntrada } from './src/galaxia.js';
//   const galaxia = crearGalaxia({ estrellas: 150000 });
//   scene.add(galaxia.grupo);
//   // en el loop: galaxia.actualizar(dt)
//   // galaxia.marcadores: Sprites clickeables con userData.id
//
// API de la galaxia (lo que devuelve crearGalaxia):
//   grupo, marcadores, actualizar(dt), marcador(id), velocidad, dispose()
//   setAyudas({ anillos, brazos, radio })   prende/apaga las ayudas de escala (cualquier
//                                           subconjunto; las que no pasás no cambian):
//       anillos  círculos cada 10.000 años luz desde el centro, con rótulo, y la órbita del Sol
//       brazos   nombres de los brazos escritos sobre el plano; se desvanecen al acercarte
//       radio    burbuja de ~100 años luz alrededor del Sol: hasta dónde llegaron
//                nuestras señales de radio (solo se ve con la cámara muy cerca del Sol)
//   ayudas                                  estado actual, { anillos, brazos, radio } (solo lectura)
//   setHover(id | null)                     resalta un marcador (agranda y acelera su onda)
//   setFoco(id | null)                      fuerza visible un marcador aunque la cámara esté lejos
//   intro                                   0..1, aparición de la galaxia (1 = completa)
//
// Marcadores con nivel de detalle: los que están muy cerca del Sol (Pléyades, Betelgeuse,
// Orión) se ocultan con la cámara lejos, para no taparse con "Estás aquí". Un marcador oculto
// tiene visible = false (main.js ya oculta su etiqueta) y no responde al raycast.
// userData de cada marcador: { id, nombre, descripcion, verDesde, vista }; `vista` es la
// distancia de cámara sugerida para acercarse a ese marcador.
//
// animacionEntrada(camera, controls, { hasta, objetivo, duracion })  → Promise
//   Entrada cinematográfica: la galaxia se arma desde el centro mientras la cámara baja
//   girando hasta la vista general. Usa la última galaxia creada. La promesa se resuelve
//   al terminar; tiene .cancelar(). Un clic o arrastre del usuario la corta.
//
// Escala: 1 unidad = 1.000 años luz. El disco ocupa el plano XZ (Y es "arriba", el norte galáctico).
// El disco visible mide ~100.000 al de diámetro; el Sol está a 26 unidades del centro.
// Coordenadas galácticas: l = 0° apunta del Sol al centro y l = 90° hacia donde gira el disco.

import * as THREE from 'three';

export const ESTRELLAS_PC = 150000;
export const ESTRELLAS_MOVIL = 45000;

/** Cantidad de estrellas sugerida según el dispositivo. */
export function estrellasRecomendadas() {
  const tactil = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const angosta = typeof innerWidth === 'number' && innerWidth < 820;
  return tactil || angosta ? ESTRELLAS_MOVIL : ESTRELLAS_PC;
}

// ---------------------------------------------------------------------------
// Geometría de la galaxia
// ---------------------------------------------------------------------------

const R0 = 10;                                // radio donde nacen los brazos (extremos de la barra)
const R_MAX = 50;                             // borde del disco
const R_SOL = 26;                             // 26.000 años luz
const ANG_BARRA_SOL = THREE.MathUtils.degToRad(27); // la barra forma ~27° con la línea Sol–centro

// Paso de los brazos (r = R0 · e^(B·θ)) elegido para que, con Perseo naciendo en un
// extremo de la barra, el Sol quede justo entre Sagitario (r≈22) y Perseo (r≈30)
// y la barra mire a 27° del Sol. Da un ángulo de paso de ~11°, como el real.
const B = Math.log(R_SOL / R0) / (2 * Math.PI - ANG_BARRA_SOL - Math.PI / 4);
const ANG_SOL = Math.PI / 2;
const R_PERSEO_EN_SOL = R_SOL * Math.exp((B * Math.PI) / 4);
const PSI0 = ANG_SOL - Math.log(R_PERSEO_EN_SOL / R0) / B; // offset del brazo de Perseo

// Brazos: los mayores nacen en los extremos de la barra, los menores en el medio.
const BRAZOS = [
  { nombre: 'Perseo', offset: PSI0, peso: 1.25, rInicio: R0 },
  { nombre: 'Sagitario', offset: PSI0 + Math.PI / 2, peso: 0.75, rInicio: 12 },
  { nombre: 'Escudo-Centauro', offset: PSI0 + Math.PI, peso: 1.25, rInicio: R0 },
  { nombre: 'Norma', offset: PSI0 + (3 * Math.PI) / 2, peso: 0.75, rInicio: 12 },
];
const ANG_BARRA = PSI0; // la barra une los arranques de Perseo y Escudo-Centauro

// Velocidad angular (rad por unidad de tiempo). El centro gira más rápido;
// el disco casi rígido para que los brazos no se enrollen en pocos minutos.
const OMEGA0 = 0.0105; // una vuelta del disco ≈ 10 min a velocidad 1
export function omega(r) {
  return OMEGA0 * (1 + 1.8 * Math.exp(-((r / 2.5) ** 2)) + 0.06 * Math.exp(-r / 12));
}
const OMEGA_BARRA = omega(R0); // la barra gira como un cuerpo rígido

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------

function crearRandom(semilla) {
  let a = semilla >>> 0;
  const rnd = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  rnd.gauss = () => {
    let u = 0;
    while (u === 0) u = rnd();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd());
  };
  return rnd;
}

function mezclar(c1, c2, t) {
  return [c1[0] + (c2[0] - c1[0]) * t, c1[1] + (c2[1] - c1[1]) * t, c1[2] + (c2[2] - c1[2]) * t];
}

const COL = {
  bulboCentro: [1.0, 0.82, 0.55],
  bulboBorde: [1.0, 0.9, 0.72],
  viejas: [1.0, 0.9, 0.78],
  disco: [0.95, 0.9, 0.85],
  jovenes: [0.62, 0.76, 1.0],
  jovenesBlancas: [0.85, 0.9, 1.0],
  hii: [1.0, 0.42, 0.58],
  halo: [1.0, 0.88, 0.75],
};

class Buffer {
  constructor(n) {
    this.pos = new Float32Array(n * 3);
    this.col = new Float32Array(n * 3);
    this.tam = new Float32Array(n);
    this.fase = new Float32Array(n);
    this.omega = new Float32Array(n);
    this.i = 0;
    this.n = n;
  }
  push(x, y, z, c, brillo, tam, fase, om) {
    if (this.i >= this.n) return;
    const i = this.i++;
    this.pos[i * 3] = x;
    this.pos[i * 3 + 1] = y;
    this.pos[i * 3 + 2] = z;
    this.col[i * 3] = c[0] * brillo;
    this.col[i * 3 + 1] = c[1] * brillo;
    this.col[i * 3 + 2] = c[2] * brillo;
    this.tam[i] = tam;
    this.fase[i] = fase;
    this.omega[i] = om ?? omega(Math.hypot(x, z));
  }
  geometria() {
    const g = new THREE.BufferGeometry();
    const n = this.i;
    g.setAttribute('position', new THREE.BufferAttribute(this.pos.subarray(0, n * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col.subarray(0, n * 3), 3));
    g.setAttribute('aTam', new THREE.BufferAttribute(this.tam.subarray(0, n), 1));
    g.setAttribute('aFase', new THREE.BufferAttribute(this.fase.subarray(0, n), 1));
    g.setAttribute('aOmega', new THREE.BufferAttribute(this.omega.subarray(0, n), 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), R_MAX * 1.3);
    return g;
  }
}

// Punto de un brazo a radio r, con dispersión gaussiana perpendicular.
function puntoBrazo(rnd, brazo, r, dispersion, grosor, desplazamiento = 0) {
  const theta = brazo.offset + Math.log(r / R0) / B;
  const rr = r + desplazamiento;
  const x = rr * Math.cos(theta) + rnd.gauss() * dispersion;
  const z = rr * Math.sin(theta) + rnd.gauss() * dispersion;
  const y = rnd.gauss() * grosor;
  return [x, y, z];
}

function elegirBrazo(rnd) {
  const total = BRAZOS.reduce((s, b) => s + b.peso, 0);
  let u = rnd() * total;
  for (const b of BRAZOS) {
    if ((u -= b.peso) <= 0) return b;
  }
  return BRAZOS[0];
}

function radioBrazo(rnd, brazo, escala = 13) {
  for (;;) {
    const r = brazo.rInicio + -Math.log(1 - rnd()) * escala;
    if (r < R_MAX) return r;
  }
}

// ---------------------------------------------------------------------------
// Shaders
// ---------------------------------------------------------------------------

const VERT_COMUN = /* glsl */ `
  attribute float aTam;
  attribute float aFase;
  attribute float aOmega;
  uniform float uTiempo;
  uniform float uReloj;      // segundos reales (titileo)
  uniform float uEscala;     // px por unidad de mundo a distancia 1
  uniform float uTamMax;
  uniform float uTitileo;
  uniform float uFrec;       // multiplica la frecuencia del titileo (nebulosas: lento)
  uniform float uIntro;      // 0..1: la galaxia se arma desde el centro hacia afuera
  uniform float uDeriva;     // amplitud del vaivén lento (polvo)
  varying vec3 vColor;
  varying float vBrillo;

  vec3 rotar(vec3 p, float extra) {
    float a = -uTiempo * aOmega - extra; // rotación horaria vista desde +Y: brazos "a la zaga"
    float c = cos(a), s = sin(a);
    return vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c);
  }

  void calcular() {
    vec3 p = position;
    float r = length(p.xz);
    // Aparición: cada radio aparece un poco después que el anterior, girando.
    float ap = clamp((uIntro * 1.7 - min(r, 70.0) / 70.0) / 0.7, 0.0, 1.0);
    ap = ap * ap * (3.0 - 2.0 * ap);
    float giro = (1.0 - ap) * (1.0 - ap) * 2.2;
    p.xz *= 0.55 + 0.45 * ap;
    p.xz += vec2(sin(uReloj * 0.11 + aFase * 53.0), cos(uReloj * 0.083 + aFase * 37.0)) * uDeriva;
    vec4 mv = modelViewMatrix * vec4(rotar(p, giro), 1.0);
    gl_Position = projectionMatrix * mv;
    float px = aTam * uEscala / max(-mv.z, 0.001);
    float brillo = ap;
    // Puntos más chicos que un píxel: se apagan en vez de parpadear.
    if (px < 1.5) { brillo = px / 1.5; px = 1.5; }
    if (px > uTamMax) { brillo *= sqrt(uTamMax / px); px = uTamMax; }
    gl_PointSize = px;
    float tw = 1.0 + uTitileo * sin(uReloj * uFrec * (0.6 + 2.4 * fract(aFase * 7.31)) + aFase * 6.2831);
    vBrillo = brillo * tw;
    vColor = color;
  }
`;

const VERT = /* glsl */ `
  ${VERT_COMUN}
  void main() { calcular(); }
`;

const FRAG_ESTRELLAS = /* glsl */ `
  varying vec3 vColor;
  varying float vBrillo;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    float a = exp(-d * d * 7.0) + 0.18 * exp(-d * d * 2.0);
    a *= 1.0 - d;
    gl_FragColor = vec4(vColor, a * vBrillo);
  }
`;

// Polvo: blending sustractivo (destino · (1 − src)). Más rojo pasa → enrojecimiento.
const FRAG_POLVO = /* glsl */ `
  varying vec3 vColor;
  varying float vBrillo;
  uniform float uFuerza;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    float a = (1.0 - d * d);
    a *= a * uFuerza * min(vBrillo, 1.0);
    gl_FragColor = vec4(vColor * a, 1.0);
  }
`;

// Glow suave de nebulosas (aditivo).
const FRAG_NEBULOSA = /* glsl */ `
  varying vec3 vColor;
  varying float vBrillo;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    float a = exp(-d * d * 3.5) * (1.0 - d);
    gl_FragColor = vec4(vColor, a * vBrillo);
  }
`;

function materialPuntos({ frag, blending, titileo = 0.12, tamMax = 14, frec = 1, deriva = 0, extra = {} }) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTiempo: { value: 0 },
      uReloj: { value: 0 },
      uEscala: { value: 800 },
      uTamMax: { value: tamMax },
      uTitileo: { value: titileo },
      uFrec: { value: frec },
      uIntro: { value: 1 },
      uDeriva: { value: deriva },
      ...extra,
    },
    vertexShader: VERT,
    fragmentShader: frag,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending,
  });
}

// Antes de dibujar, ajusta la escala de píxeles a la cámara y al tamaño de pantalla.
const _tamDB = new THREE.Vector2();
function ajustarEscala(points) {
  points.onBeforeRender = (renderer, _scene, camera) => {
    const u = points.material.uniforms;
    renderer.getDrawingBufferSize(_tamDB);
    const fov = camera.isPerspectiveCamera ? THREE.MathUtils.degToRad(camera.fov) : Math.PI / 3;
    u.uEscala.value = _tamDB.y / (2 * Math.tan(fov / 2));
    u.uTamMax.value = points.userData.tamMax * renderer.getPixelRatio();
  };
}

// ---------------------------------------------------------------------------
// Coordenadas galácticas
// ---------------------------------------------------------------------------

const SOL = new THREE.Vector3(R_SOL * Math.cos(ANG_SOL), 0, R_SOL * Math.sin(ANG_SOL));
const DEG = Math.PI / 180;

/**
 * Posición en la escena de un objeto con longitud l y latitud b galácticas (en grados)
 * a `dist` mil años luz del Sol. l = 0 apunta al centro; l = 90 hacia donde gira el disco.
 */
export function posicionGalactica(l, b, dist) {
  const ux = Math.cos(ANG_SOL), uz = Math.sin(ANG_SOL); // del centro al Sol
  const vx = Math.sin(ANG_SOL), vz = -Math.cos(ANG_SOL); // sentido de giro en el Sol
  const cl = Math.cos(l * DEG), sl = Math.sin(l * DEG), cb = Math.cos(b * DEG), sb = Math.sin(b * DEG);
  const h = dist * cb;
  return new THREE.Vector3(SOL.x + h * (-cl * ux + sl * vx), dist * sb, SOL.z + h * (-cl * uz + sl * vz));
}

// ---------------------------------------------------------------------------
// Texto en canvas (serif de atlas)
// ---------------------------------------------------------------------------

function familiaSerif() {
  try {
    const v = getComputedStyle(document.documentElement).getPropertyValue('--serif').trim();
    if (v) return v;
  } catch { /* sin DOM */ }
  return 'Georgia, "Times New Roman", serif';
}

// Texturas de texto que se redibujan cuando cargan las tipografías web.
const _textos = new Set();
let _escuchaFuentes = false;
function escucharFuentes() {
  if (_escuchaFuentes || typeof document === 'undefined' || !document.fonts) return;
  _escuchaFuentes = true;
  const redibujar = () => { for (const t of _textos) t.redibujar(); };
  document.fonts.ready.then(redibujar);
  document.fonts.addEventListener?.('loadingdone', redibujar);
}

/**
 * Textura con una línea de texto. opciones: { px, italica, espaciado (em), color, mayus }.
 * Devuelve { textura, aspecto } (aspecto = ancho / alto del canvas).
 */
function texturaTexto(texto, { px = 64, italica = false, espaciado = 0.08, color = '#dfe8f5', mayus = false, peso = 400 } = {}) {
  const cv = document.createElement('canvas');
  const ctx = cv.getContext('2d');
  const tx = mayus ? texto.toUpperCase() : texto;
  const textura = new THREE.CanvasTexture(cv);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 4;
  const obj = { textura, aspecto: 1 };
  obj.redibujar = () => {
    const fuente = `${italica ? 'italic ' : ''}${peso} ${px}px ${familiaSerif()}`;
    ctx.font = fuente;
    const esp = espaciado * px;
    const chars = [...tx];
    const anchos = chars.map((c) => ctx.measureText(c).width);
    const ancho = anchos.reduce((s, w) => s + w, 0) + esp * Math.max(0, chars.length - 1);
    const pad = Math.ceil(px * 0.35);
    const w = Math.ceil(ancho + pad * 2), h = Math.ceil(px * 1.5);
    // Mantener el tamaño del canvas si ya existe (una textura no cambia de tamaño en WebGL).
    if (!obj.w) { cv.width = w; cv.height = h; obj.w = w; obj.h = h; }
    ctx.clearRect(0, 0, cv.width, cv.height);
    const k = Math.min(1, (cv.width - pad * 2) / Math.max(1, ancho));
    ctx.save();
    ctx.translate(pad, cv.height / 2);
    ctx.scale(k, 1);
    ctx.font = fuente;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = px * 0.12;
    let x = 0;
    chars.forEach((c, i) => { ctx.fillText(c, x, 0); x += anchos[i] + esp; });
    ctx.restore();
    obj.aspecto = cv.width / cv.height;
    textura.needsUpdate = true;
  };
  obj.redibujar();
  _textos.add(obj);
  escucharFuentes();
  return obj;
}

/** Sprite de texto de tamaño fijo en pantalla. `alto` ≈ fracción de la altura de la vista. */
function spriteTexto(texto, alto, opciones = {}) {
  const t = texturaTexto(texto, opciones);
  const mat = new THREE.SpriteMaterial({ map: t.textura, transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false });
  const s = new THREE.Sprite(mat);
  s.scale.set(alto * t.aspecto, alto, 1);
  s.center.set(0, 0.5);
  s.renderOrder = 12;
  s.userData.texto = t;
  return s;
}

// ---------------------------------------------------------------------------
// Texturas de marcadores
// ---------------------------------------------------------------------------

function canvasCuadrado(s, dibujar) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = s;
  dibujar(cv.getContext('2d'), s / 2, s);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Punto central, halo suave y anillo fino.
function texturaMarcador() {
  return canvasCuadrado(128, (ctx, c, s) => {
    const glow = ctx.createRadialGradient(c, c, 0, c, c, c);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.07, 'rgba(255,255,255,0.9)');
    glow.addColorStop(0.16, 'rgba(255,255,255,0.25)');
    glow.addColorStop(0.45, 'rgba(255,255,255,0.05)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(c, c, s * 0.36, 0, Math.PI * 2);
    ctx.stroke();
  });
}

// Anillo fino para la onda que se expande.
function texturaOnda() {
  return canvasCuadrado(128, (ctx, c, s) => {
    ctx.strokeStyle = 'rgba(255,255,255,1)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(c, c, s * 0.45, 0, Math.PI * 2);
    ctx.stroke();
  });
}

// Retícula de "Estás aquí": círculo partido con cuatro marcas, como en una carta.
function texturaReticula() {
  return canvasCuadrado(256, (ctx, c, s) => {
    ctx.strokeStyle = 'rgba(255,255,255,1)';
    ctx.lineWidth = 4;
    const r = s * 0.36;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.arc(c, c, r, a + 0.22, a + Math.PI / 2 - 0.22);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * (r - s * 0.06), c + Math.sin(a) * (r - s * 0.06));
      ctx.lineTo(c + Math.cos(a) * (r + s * 0.1), c + Math.sin(a) * (r + s * 0.1));
      ctx.stroke();
    }
  });
}

// Andrómeda: espiral vista de costado, dibujada a mano en canvas.
function texturaAndromeda() {
  return canvasCuadrado(256, (ctx, c, s) => {
    ctx.save();
    ctx.translate(c, c);
    ctx.scale(1, 0.32);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, c);
    g.addColorStop(0, 'rgba(255,240,215,1)');
    g.addColorStop(0.08, 'rgba(255,225,185,0.85)');
    g.addColorStop(0.35, 'rgba(200,190,200,0.28)');
    g.addColorStop(0.7, 'rgba(150,170,210,0.1)');
    g.addColorStop(1, 'rgba(150,170,210,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, c, 0, Math.PI * 2);
    ctx.fill();
    // Franjas de polvo
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 5;
    for (const k of [0.45, 0.62]) {
      ctx.beginPath();
      ctx.ellipse(0, c * 0.06, c * k, c * k * 0.82, 0, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
    }
    ctx.restore();
  });
}

// ---------------------------------------------------------------------------
// Marcadores
// ---------------------------------------------------------------------------

// Cerca del Sol los marcadores se tapan: se muestran solo si la cámara está a menos de
// `verDesde` unidades. ~27 × la distancia al Sol deja unos 40 px entre ellos.
const verDesde = (p) => Math.max(10, p.distanceTo(SOL) * 27);

// rota: 'disco' (gira con su radio), 'sol' (rígido con el Sol: fuera del disco).
const DEF_MARCADORES = [
  {
    id: 'centro',
    descripcion: 'Agujero negro supermasivo en el centro de la Vía Láctea',
    pos: new THREE.Vector3(0, 0, 0),
    color: 0xffb066,
    escala: 0.05,
  },
  {
    id: 'brazo_orion',
    descripcion: 'Brazo de Orión, a ~26.000 años luz del centro, entre Sagitario y Perseo',
    pos: new THREE.Vector3(SOL.x, 0.06, SOL.z),
    color: 0x7fe3ff,
    escala: 0.06,
    sol: true,
  },
  {
    id: 'nebulosa_orion',
    descripcion: 'Región de formación estelar a ~1.344 años luz del Sol',
    pos: posicionGalactica(209.0, -19.4, 1.344),
    color: 0xff7fb0,
    escala: 0.035,
    vista: 6,
  },
  { id: 'pleyades', descripcion: 'Cúmulo abierto a 444 años luz', pos: posicionGalactica(166.6, -23.5, 0.444), color: 0xa9c8ff, escala: 0.032, vista: 4.5 },
  { id: 'betelgeuse', descripcion: 'Supergigante roja de Orión', pos: posicionGalactica(199.8, -9.0, 0.55), color: 0xff9a5c, escala: 0.032, vista: 4.5 },
  { id: 'nebulosa_quilla', descripcion: 'Nebulosa de la Quilla, en el brazo de Sagitario', pos: posicionGalactica(287.6, -0.6, 7.5), color: 0xff8a7a, escala: 0.038, vista: 16 },
  { id: 'nebulosa_aguila', descripcion: 'Nebulosa del Águila y los Pilares de la Creación', pos: posicionGalactica(17.0, 0.8, 6.5), color: 0xffb36b, escala: 0.036, vista: 16 },
  { id: 'nebulosa_cangrejo', descripcion: 'Resto de la supernova de 1054', pos: posicionGalactica(184.6, -5.8, 6.5), color: 0x9fd3ff, escala: 0.034, vista: 16 },
  { id: 'cygnus_x1', descripcion: 'Agujero negro estelar en el Cisne', pos: posicionGalactica(71.3, 3.1, 7.2), color: 0xc7a4ff, escala: 0.034, vista: 16 },
  { id: 'omega_centauri', descripcion: 'El mayor cúmulo globular de la galaxia, en el halo', pos: posicionGalactica(309.1, 15.0, 17), color: 0xffd9a0, escala: 0.036, vista: 22 },
  { id: 'nube_grande_magallanes', descripcion: 'Galaxia satélite a 160.000 años luz', pos: posicionGalactica(280.5, -32.9, 160), color: 0xbfe3ff, escala: 0.042, rota: 'sol', vista: 45 },
  { id: 'nube_pequena_magallanes', descripcion: 'Galaxia satélite a 200.000 años luz', pos: posicionGalactica(302.8, -44.3, 200), color: 0xd6e8ff, escala: 0.038, rota: 'sol', vista: 35 },
  // Andrómeda está a 2.500 unidades: la ponemos en su dirección real, pero mucho más cerca.
  { id: 'andromeda', descripcion: 'Galaxia de Andrómeda (dirección real, distancia no a escala)', pos: posicionGalactica(121.17, -21.57, 190), color: 0xf3d9b0, escala: 0.04, rota: 'sol', vista: 40 },
];
// Nombres de respaldo (las etiquetas usan GALAXIA[id].nombre de datos.js / datos-galaxia.js).
const NOMBRES = {
  centro: 'Sagitario A*', brazo_orion: 'Sistema Solar', nebulosa_orion: 'Nebulosa de Orión',
  pleyades: 'Las Pléyades', betelgeuse: 'Betelgeuse', nebulosa_quilla: 'Nebulosa de la Quilla',
  nebulosa_aguila: 'Nebulosa del Águila', nebulosa_cangrejo: 'Nebulosa del Cangrejo', cygnus_x1: 'Cygnus X-1',
  omega_centauri: 'Omega Centauri', nube_grande_magallanes: 'Gran Nube de Magallanes',
  nube_pequena_magallanes: 'Pequeña Nube de Magallanes', andromeda: 'Galaxia de Andrómeda',
};
for (const d of DEF_MARCADORES) {
  d.nombre = NOMBRES[d.id];
  if (d.sol || d.id === 'centro' || d.rota === 'sol') d.verDesde = Infinity;
  else d.verDesde = d.id === 'omega_centauri' ? Infinity : verDesde(d.pos);
}

function crearMarcadores() {
  const tex = texturaMarcador();
  return DEF_MARCADORES.map((d, i) => {
    const mat = new THREE.SpriteMaterial({
      map: tex,
      color: d.color,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      sizeAttenuation: false,
      blending: THREE.AdditiveBlending,
    });
    const s = new THREE.Sprite(mat);
    s.renderOrder = 10;
    s.scale.setScalar(d.escala);
    const base = d.pos.clone();
    s.position.copy(base);
    s.userData = {
      id: d.id,
      nombre: d.nombre ?? d.id,
      descripcion: d.descripcion,
      base,
      omega: d.rota === 'sol' ? omega(R_SOL) : omega(Math.hypot(base.x, base.z)),
      escala: d.escala,
      fase: i * 1.7,
      color: d.color,
      sol: !!d.sol,
      verDesde: d.verDesde,
      vista: d.vista ?? 22,
      hover: 0,
      ver: 1,
    };
    s.name = `marcador_${d.id}`;
    return s;
  });
}

// Rota un punto del plano como lo hace el shader.
function rotarY(v, a, salida) {
  const c = Math.cos(a), s = Math.sin(a);
  return salida.set(v.x * c - v.z * s, v.y, v.x * s + v.z * c);
}

const suave = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// ---------------------------------------------------------------------------
// Ayudas de escala
// ---------------------------------------------------------------------------

function crearAnillos() {
  const g = new THREE.Group();
  g.name = 'ayuda_anillos';
  const lineas = [];
  const rotulos = [];
  const SEG = 256;
  const circulo = (r) => {
    const pts = new Float32Array(SEG * 3);
    for (let i = 0; i < SEG; i++) {
      const a = (i / SEG) * Math.PI * 2;
      pts[i * 3] = r * Math.cos(a);
      pts[i * 3 + 2] = r * Math.sin(a);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    return geo;
  };
  const ANG_ROT = ANG_SOL + 1.0; // rótulos sobre una diagonal que no pisa al Sol
  for (let r = 10; r <= 50; r += 10) {
    const mat = new THREE.LineBasicMaterial({ color: 0x9fbcdc, transparent: true, opacity: 0.16, depthTest: false, depthWrite: false });
    const l = new THREE.LineLoop(circulo(r), mat);
    l.renderOrder = 5;
    l.userData.opacidad = 0.16;
    g.add(l);
    lineas.push(l);
    const s = spriteTexto(`${(r * 1000).toLocaleString('es-AR')} años luz`, 0.024, { px: 56, italica: true, color: '#b9cde4' });
    s.position.set(r * Math.cos(ANG_ROT), 0, r * Math.sin(ANG_ROT));
    s.center.set(0.5, -0.25);
    s.userData.opacidad = 0.75;
    g.add(s);
    rotulos.push(s);
  }
  // Órbita del Sol, punteada.
  const geoSol = circulo(R_SOL);
  const matSol = new THREE.LineDashedMaterial({ color: 0x7fe3ff, transparent: true, opacity: 0.28, dashSize: 0.6, gapSize: 0.5, depthTest: false, depthWrite: false });
  const orbita = new THREE.LineLoop(geoSol, matSol);
  orbita.computeLineDistances();
  orbita.renderOrder = 5;
  orbita.userData.opacidad = 0.28;
  g.add(orbita);
  lineas.push(orbita);
  const sOrb = spriteTexto('órbita del Sol · una vuelta cada 230 millones de años', 0.021, { px: 52, italica: true, color: '#9fe8ff' });
  const aOrb = ANG_SOL - 0.5;
  sOrb.position.set(R_SOL * Math.cos(aOrb), 0, R_SOL * Math.sin(aOrb));
  sOrb.center.set(0, -0.3);
  sOrb.userData.opacidad = 0.7;
  g.add(sOrb);
  rotulos.push(sOrb);
  return { grupo: g, lineas, rotulos };
}

// Nombre de un brazo escrito a lo largo de la espiral, como en un atlas.
function cintaBrazo(texto, brazo, rMedio, alto, separacion = 0) {
  const t = texturaTexto(texto, { px: 96, italica: true, espaciado: 0.32, mayus: true, color: '#e4ecf8', peso: 600 });
  const largo = alto * t.aspecto;
  // Recorre la espiral desde rMedio hacia los dos lados hasta cubrir `largo`.
  const punto = (r) => {
    const th = brazo.offset + Math.log(r / R0) / B;
    const rr = r + separacion;
    return new THREE.Vector3(rr * Math.cos(th), 0, rr * Math.sin(th));
  };
  const dsdr = Math.sqrt(1 + 1 / (B * B)); // largo de arco por unidad de radio
  const dr = largo / dsdr;
  let r1 = rMedio - dr / 2, r2 = rMedio + dr / 2;
  // Leer de izquierda a derecha desde la vista general (cámara en +Z mirando hacia -Z).
  const m = punto(rMedio), m2 = punto(rMedio + 0.01);
  if (m2.x - m.x < 0) [r1, r2] = [r2, r1];
  const N = 48;
  const pos = new Float32Array((N + 1) * 2 * 3);
  const uv = new Float32Array((N + 1) * 2 * 2);
  const idx = [];
  for (let i = 0; i <= N; i++) {
    const k = i / N;
    const r = r1 + (r2 - r1) * k;
    const p = punto(r);
    const q = punto(r + (r2 - r1) * 0.01);
    const tx = q.x - p.x, tz = q.z - p.z;
    const n = Math.hypot(tx, tz) || 1;
    const ux = tz / n, uz = -tx / n; // "arriba" del texto, sin espejar visto desde +Y
    for (let j = 0; j < 2; j++) {
      const sgn = j === 0 ? -0.5 : 0.5;
      const o = (i * 2 + j);
      pos[o * 3] = p.x + ux * alto * sgn;
      pos[o * 3 + 1] = 0;
      pos[o * 3 + 2] = p.z + uz * alto * sgn;
      uv[o * 2] = k;
      uv[o * 2 + 1] = j;
    }
    if (i < N) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const mat = new THREE.MeshBasicMaterial({ map: t.textura, transparent: true, opacity: 0, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 6;
  mesh.frustumCulled = false;
  const pivote = new THREE.Group();
  pivote.add(mesh);
  pivote.userData = { omega: omega(rMedio), centro: punto(rMedio), opacidad: 0.8 };
  return pivote;
}

function cintaOrion(alto) {
  // El espolón de Orión es corto: una cinta recta a lo largo del arco, del lado de afuera del Sol.
  const t = texturaTexto('Brazo de Orión', { px: 96, italica: true, espaciado: 0.22, mayus: true, color: '#bff3ff' });
  const largo = alto * t.aspecto;
  const r = R_SOL + 1.6;
  const a0 = ANG_SOL + 0.05;
  const geo = new THREE.BufferGeometry();
  const N = 24;
  const pos = new Float32Array((N + 1) * 6), uv = new Float32Array((N + 1) * 4), idx = [];
  for (let i = 0; i <= N; i++) {
    const k = i / N;
    // Con a decreciendo, el texto avanza hacia +X (izquierda a derecha en la vista general).
    const a = a0 + (largo / r) * (0.5 - k) + 0.12;
    const px = r * Math.cos(a), pz = r * Math.sin(a);
    const ux = Math.cos(a), uz = Math.sin(a);
    // tangente hacia a decreciente: (sin a, -cos a); "arriba" sin espejar = (tz, -tx) = (-cos a, -sin a)
    for (let j = 0; j < 2; j++) {
      const sgn = j === 0 ? -0.5 : 0.5;
      const o = i * 2 + j;
      pos[o * 3] = px - ux * alto * sgn;
      pos[o * 3 + 2] = pz - uz * alto * sgn;
      uv[o * 2] = k;
      uv[o * 2 + 1] = j;
    }
    if (i < N) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const mat = new THREE.MeshBasicMaterial({ map: t.textura, transparent: true, opacity: 0, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 6;
  mesh.frustumCulled = false;
  const pivote = new THREE.Group();
  pivote.add(mesh);
  pivote.userData = { omega: omega(R_SOL), centro: new THREE.Vector3(r * Math.cos(a0 + 0.12), 0, r * Math.sin(a0 + 0.12)), opacidad: 0.55, cerca: true };
  return pivote;
}

function crearBrazos() {
  const g = new THREE.Group();
  g.name = 'ayuda_brazos';
  const porNombre = Object.fromEntries(BRAZOS.map((b) => [b.nombre, b]));
  const cintas = [
    cintaBrazo('Brazo de Perseo', porNombre['Perseo'], 37, 2.4, 1.8),
    cintaBrazo('Brazo de Sagitario', porNombre['Sagitario'], 19.5, 2.0, -1.6),
    cintaBrazo('Brazo de Escudo-Centauro', porNombre['Escudo-Centauro'], 30, 2.4, 1.8),
    cintaBrazo('Brazo de Norma', porNombre['Norma'], 30, 2.0, 1.6),
    cintaOrion(0.75),
  ];
  for (const c of cintas) g.add(c);
  return { grupo: g, cintas };
}

// Burbuja de radio: hasta dónde llegaron las primeras transmisiones (~100 años luz).
function crearBurbujaRadio() {
  const g = new THREE.Group();
  g.name = 'ayuda_radio';
  const R = 0.1;
  const mat = new THREE.ShaderMaterial({
    uniforms: { uOpacidad: { value: 1 }, uColor: { value: new THREE.Color(0x7fe3ff) } },
    vertexShader: /* glsl */ `
      varying float vBorde;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vec3 n = normalize(normalMatrix * normal);
        vBorde = 1.0 - abs(dot(n, normalize(-mv.xyz)));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uOpacidad;
      uniform vec3 uColor;
      varying float vBorde;
      void main() {
        float a = (0.04 + 0.55 * pow(vBorde, 3.0)) * uOpacidad;
        gl_FragColor = vec4(uColor, a);
      }`,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const esfera = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 20), mat);
  esfera.renderOrder = 7;
  g.add(esfera);
  const pts = [];
  for (let i = 0; i < 96; i++) { const a = (i / 96) * Math.PI * 2; pts.push(new THREE.Vector3(R * Math.cos(a), 0, R * Math.sin(a))); }
  const anillo = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: 0x7fe3ff, transparent: true, opacity: 0.6, depthTest: false, depthWrite: false }));
  anillo.renderOrder = 7;
  g.add(anillo);
  const rotulo = spriteTexto('señales de radio humanas · unos 100 años luz', 0.022, { px: 52, italica: true, color: '#bff3ff' });
  rotulo.position.set(R * 0.75, 0, R * 0.75);
  rotulo.center.set(0, 1.2);
  g.add(rotulo);
  return { grupo: g, esfera, anillo, rotulo };
}

// ---------------------------------------------------------------------------
// crearGalaxia
// ---------------------------------------------------------------------------

export function crearGalaxia({ estrellas = ESTRELLAS_PC, semilla = 1977 } = {}) {
  const N = Math.max(5000, Math.floor(estrellas));
  const rnd = crearRandom(semilla);
  const est = new Buffer(N);

  // Reparto de la población
  const nBulbo = Math.floor(N * 0.13);
  const nBarra = Math.floor(N * 0.1);
  const nDisco = Math.floor(N * 0.24);
  const nViejas = Math.floor(N * 0.17);
  const nJovenes = Math.floor(N * 0.22);
  const nEspolon = Math.floor(N * 0.015);
  const nHII = Math.floor(N * 0.012);
  const nNube = Math.floor(N * 0.045); // brillo difuso de estrellas no resueltas
  const nHalo = N - (nBulbo + nBarra + nDisco + nViejas + nJovenes + nEspolon + nHII + nNube);

  // Bulbo: elipsoide denso, amarillento.
  for (let i = 0; i < nBulbo; i++) {
    const r = Math.abs(rnd.gauss()) * 2.6 * (0.35 + rnd() * 0.65);
    const u = rnd() * 2 - 1;
    const ph = rnd() * Math.PI * 2;
    const sxz = Math.sqrt(1 - u * u);
    const x = r * sxz * Math.cos(ph);
    const z = r * sxz * Math.sin(ph);
    const y = r * u * 0.62;
    const c = mezclar(COL.bulboCentro, COL.bulboBorde, Math.min(1, r / 5));
    est.push(x, y, z, c, 0.12 + rnd() * 0.14, 0.2 + rnd() * 0.16, rnd());
  }

  // Barra: elongada, gira rígida.
  const cb = Math.cos(ANG_BARRA), sb = Math.sin(ANG_BARRA);
  for (let i = 0; i < nBarra; i++) {
    // Densa en el medio, se afina hacia los extremos (en r ≈ R0).
    const l = (rnd() * 2 - 1) * R0 * (0.25 + 0.75 * Math.sqrt(rnd()));
    const w = rnd.gauss() * (1.4 - 0.8 * Math.abs(l) / R0);
    const y = rnd.gauss() * 0.4;
    const x = l * cb - w * sb;
    const z = l * sb + w * cb;
    est.push(x, y, z, mezclar(COL.bulboCentro, COL.viejas, rnd()), 0.45 + rnd() * 0.4, 0.22 + rnd() * 0.16, rnd(), OMEGA_BARRA);
  }

  // Disco suave exponencial (estrellas viejas entre brazos).
  for (let i = 0; i < nDisco; i++) {
    let r;
    do r = 3 + -Math.log(1 - rnd()) * 13; while (r > R_MAX * 1.05);
    const th = rnd() * Math.PI * 2;
    const y = rnd.gauss() * (0.25 + r * 0.008);
    est.push(r * Math.cos(th), y, r * Math.sin(th), COL.disco, 0.2 + rnd() * 0.22, 0.15 + rnd() * 0.15, rnd());
  }

  // Brazos: población vieja (ancha) y joven azulada (angosta, más brillante).
  for (let i = 0; i < nViejas; i++) {
    const b = elegirBrazo(rnd);
    const r = radioBrazo(rnd, b, 16);
    const [x, y, z] = puntoBrazo(rnd, b, r, 1.0 + r * 0.04, 0.22 + r * 0.004);
    est.push(x, y, z, mezclar(COL.viejas, COL.disco, rnd()), 0.22 + rnd() * 0.25, 0.16 + rnd() * 0.16, rnd());
  }
  for (let i = 0; i < nJovenes; i++) {
    const b = elegirBrazo(rnd);
    const r = radioBrazo(rnd, b, 17);
    const [x, y, z] = puntoBrazo(rnd, b, r, 0.4 + r * 0.02, 0.1, 0.3);
    const c = mezclar(COL.jovenes, COL.jovenesBlancas, rnd() ** 2);
    const brillante = rnd() < 0.04;
    est.push(x, y, z, c, brillante ? 1.1 : 0.3 + rnd() * 0.35, brillante ? 0.45 : 0.16 + rnd() * 0.16, rnd());
  }

  // Espolón de Orión: puente corto de estrellas jóvenes donde vive el Sol.
  for (let i = 0; i < nEspolon; i++) {
    const t = rnd() * 2 - 1; // -1..1 a lo largo del espolón
    const ang = ANG_SOL + t * 0.32;
    const r = R_SOL + t * 2.4 + rnd.gauss() * 0.7;
    const y = rnd.gauss() * 0.12;
    est.push(r * Math.cos(ang), y, r * Math.sin(ang), mezclar(COL.jovenes, COL.jovenesBlancas, rnd()), 0.3 + rnd() * 0.3, 0.15 + rnd() * 0.14, rnd());
  }

  // Regiones HII: cúmulos rosados sobre los brazos.
  let restantes = nHII;
  while (restantes > 0) {
    const b = elegirBrazo(rnd);
    const r = R0 + 2 + rnd() * 32;
    const [cx, , cz] = puntoBrazo(rnd, b, r, 0.25 + r * 0.01, 0, 0.2);
    const k = Math.min(restantes, 6 + Math.floor(rnd() * 18));
    const rad = 0.08 + rnd() * 0.22;
    for (let j = 0; j < k; j++) {
      est.push(cx + rnd.gauss() * rad, rnd.gauss() * 0.06, cz + rnd.gauss() * rad, COL.hii, 0.18 + rnd() * 0.22, 0.16 + rnd() * 0.16, rnd());
    }
    restantes -= k;
  }

  // Nube difusa: puntos grandes y tenues que rellenan bulbo y brazos.
  for (let i = 0; i < nNube; i++) {
    const q = rnd();
    if (q < 0.12) {
      const l = (rnd() * 2 - 1) * R0 * 0.85;
      const w = rnd.gauss() * 1.0;
      est.push(l * cb - w * sb, rnd.gauss() * 0.4, l * sb + w * cb, COL.bulboBorde, 0.05, 2.4 + rnd() * 1.6, rnd(), OMEGA_BARRA);
    } else if (q < 0.32) {
      const r = Math.abs(rnd.gauss()) * 3.6;
      const th = rnd() * Math.PI * 2;
      est.push(r * Math.cos(th), rnd.gauss() * 0.9, r * Math.sin(th), COL.bulboCentro, 0.035, 2.2 + rnd() * 1.6, rnd());
    } else if (rnd() < 0.7) {
      const b = elegirBrazo(rnd);
      const r = radioBrazo(rnd, b, 16);
      const [x, y, z] = puntoBrazo(rnd, b, r, 0.9 + r * 0.035, 0.15);
      est.push(x, y, z, mezclar(COL.jovenes, COL.disco, 0.4 + rnd() * 0.6), 0.05 + rnd() * 0.03, 1.8 + rnd() * 1.6, rnd());
    } else {
      let r;
      do r = 4 + -Math.log(1 - rnd()) * 12; while (r > R_MAX);
      const th = rnd() * Math.PI * 2;
      est.push(r * Math.cos(th), rnd.gauss() * 0.3, r * Math.sin(th), COL.viejas, 0.035, 2.2 + rnd() * 1.6, rnd());
    }
  }

  // Halo: esfera tenue y extendida.
  for (let i = 0; i < nHalo; i++) {
    const r = 3 + Math.pow(rnd(), 0.7) * 62;
    const u = rnd() * 2 - 1;
    const ph = rnd() * Math.PI * 2;
    const sxz = Math.sqrt(1 - u * u);
    est.push(r * sxz * Math.cos(ph), r * u * 0.8, r * sxz * Math.sin(ph), COL.halo, 0.12 + rnd() * 0.12, 0.13 + rnd() * 0.1, rnd(), OMEGA0 * 0.5);
  }

  // --- Polvo: franjas oscuras en el borde interno de los brazos + capa fina del disco.
  const nPolvo = Math.floor(N * 0.1);
  const polvo = new Buffer(nPolvo);
  const colPolvo = [0.75, 0.82, 0.9]; // absorbe más el azul → el rojo pasa
  for (let i = 0; i < nPolvo; i++) {
    const q = rnd();
    if (q < 0.68) {
      const b = elegirBrazo(rnd);
      const r = radioBrazo(rnd, b, 16);
      const [x, y, z] = puntoBrazo(rnd, b, r, 0.3 + r * 0.016, 0.07, -0.9 - r * 0.025);
      polvo.push(x, y, z, colPolvo, 1, 0.9 + rnd() * 0.9, rnd());
    } else if (q < 0.73) {
      // Franjas de polvo en los bordes delanteros de la barra.
      const l = (rnd() < 0.5 ? -1 : 1) * (2.8 + rnd() * (R0 * 0.9 - 2.8));
      const lado = l > 0 ? 1 : -1;
      const w = lado * (1.1 + 0.1 * Math.abs(l)) + rnd.gauss() * 0.3;
      const x = l * cb - w * sb, z = l * sb + w * cb;
      polvo.push(x, rnd.gauss() * 0.06, z, colPolvo, 0.35, 0.7 + rnd() * 0.5, rnd(), OMEGA_BARRA);
    } else {
      let r;
      do r = 3 + -Math.log(1 - rnd()) * 10; while (r > R_MAX);
      const th = rnd() * Math.PI * 2;
      polvo.push(r * Math.cos(th), rnd.gauss() * 0.08, r * Math.sin(th), colPolvo, 0.45, 1.2 + rnd() * 1.2, rnd());
    }
  }

  // --- Capas nuevas con su propio generador, para no alterar el dibujo de arriba.
  const rnd2 = crearRandom(semilla + 7);
  const ligero = N < 100000;

  // Nubes de Magallanes: galaxias enanas irregulares, rígidas con el Sol.
  const nGrande = Math.floor(N * 0.028);
  const nChica = Math.floor(N * 0.012);
  const ext = new Buffer(nGrande + nChica);
  const omSol = omega(R_SOL);
  const nube = (centro, n, radio, achate, inclinacion) => {
    const ci = Math.cos(inclinacion), si = Math.sin(inclinacion);
    for (let i = 0; i < n; i++) {
      let x, y, z;
      if (rnd2() < 0.3) { // barra
        x = rnd2.gauss() * radio * 0.9; y = rnd2.gauss() * radio * 0.18; z = rnd2.gauss() * radio * 0.25;
      } else {
        x = rnd2.gauss() * radio; y = rnd2.gauss() * radio * achate; z = rnd2.gauss() * radio * 0.8;
      }
      // inclinación respecto del plano
      const yy = y * ci - z * si, zz = y * si + z * ci;
      const difusa = rnd2() < 0.1;
      const c = mezclar(COL.jovenes, COL.disco, rnd2());
      ext.push(centro.x + x, centro.y + yy, centro.z + zz, c,
        difusa ? 0.05 : 0.22 + rnd2() * 0.3, difusa ? 2.6 + rnd2() * 2 : 0.4 + rnd2() * 0.3, rnd2(), omSol);
    }
  };
  const posGrande = DEF_MARCADORES.find((d) => d.id === 'nube_grande_magallanes').pos;
  const posChica = DEF_MARCADORES.find((d) => d.id === 'nube_pequena_magallanes').pos;
  nube(posGrande, nGrande, 2.6, 0.5, 0.6);
  nube(posChica, nChica, 1.5, 0.6, -0.4);

  // Nebulosas: brillos rosados sobre los brazos que "respiran" despacio.
  const nNeb = Math.floor(N / (ligero ? 1200 : 800));
  const neb = new Buffer(nNeb * 2 + 12);
  const COL_NEB = [1.0, 0.36, 0.52];
  for (let i = 0; i < nNeb; i++) {
    const b = elegirBrazo(rnd2);
    const r = R0 + 2 + rnd2() * 32;
    const [x, , z] = puntoBrazo(rnd2, b, r, 0.25 + r * 0.01, 0, 0.2);
    neb.push(x, rnd2.gauss() * 0.05, z, COL_NEB, 0.05 + rnd2() * 0.04, 0.9 + rnd2() * 1.3, rnd2());
    neb.push(x + rnd2.gauss() * 0.3, 0, z + rnd2.gauss() * 0.3, mezclar(COL_NEB, [1, 0.7, 0.75], 0.4), 0.07, 0.4 + rnd2() * 0.4, rnd2());
  }
  // Las nebulosas con nombre brillan un poco más.
  for (const [id, col, tam] of [['nebulosa_quilla', COL_NEB, 1.6], ['nebulosa_aguila', [1, 0.55, 0.4], 1.2], ['nebulosa_orion', COL_NEB, 0.5], ['nebulosa_cangrejo', [0.55, 0.75, 1], 0.35]]) {
    const p = DEF_MARCADORES.find((d) => d.id === id).pos;
    neb.push(p.x, p.y, p.z, col, 0.14, tam, rnd2());
    neb.push(p.x, p.y, p.z, col, 0.1, tam * 2.2, rnd2());
  }

  // --- Objetos three
  const grupo = new THREE.Group();
  grupo.name = 'galaxia';

  const matEst = materialPuntos({ frag: FRAG_ESTRELLAS, blending: THREE.AdditiveBlending, titileo: 0.12, tamMax: 16 });
  const puntos = new THREE.Points(est.geometria(), matEst);
  puntos.name = 'galaxia_estrellas';
  puntos.frustumCulled = false;
  puntos.userData.tamMax = 16;
  puntos.renderOrder = 0;
  ajustarEscala(puntos);
  grupo.add(puntos);

  // Posición y dirección de la cámara del último cuadro (para nivel de detalle y fundidos).
  const camPos = new THREE.Vector3(0, 62, 78);
  const camDir = new THREE.Vector3(0, -0.62, -0.78);
  const _mInv = new THREE.Matrix4();
  const ajusteEst = puntos.onBeforeRender;
  puntos.onBeforeRender = (renderer, scene, camera, ...resto) => {
    ajusteEst(renderer, scene, camera, ...resto);
    _mInv.copy(grupo.matrixWorld).invert();
    camPos.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(_mInv);
    camera.getWorldDirection(camDir);
  };

  const matExt = matEst; // las Nubes de Magallanes comparten material con las estrellas
  const puntosExt = new THREE.Points(ext.geometria(), matExt);
  puntosExt.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 400);
  puntosExt.name = 'galaxia_magallanes';
  puntosExt.frustumCulled = false;
  puntosExt.renderOrder = 0;
  grupo.add(puntosExt);

  const matPolvo = materialPuntos({
    frag: FRAG_POLVO,
    blending: THREE.SubtractiveBlending,
    titileo: 0,
    tamMax: 60,
    deriva: 0.12,
    extra: { uFuerza: { value: 0.45 } },
  });
  const nubePolvo = new THREE.Points(polvo.geometria(), matPolvo);
  nubePolvo.name = 'galaxia_polvo';
  nubePolvo.frustumCulled = false;
  nubePolvo.userData.tamMax = 60;
  nubePolvo.renderOrder = 1;
  ajustarEscala(nubePolvo);
  grupo.add(nubePolvo);

  const matNeb = materialPuntos({ frag: FRAG_NEBULOSA, blending: THREE.AdditiveBlending, titileo: 0.35, frec: 0.18, tamMax: 90, deriva: 0.04 });
  const nebulosas = new THREE.Points(neb.geometria(), matNeb);
  nebulosas.name = 'galaxia_nebulosas';
  nebulosas.frustumCulled = false;
  nebulosas.userData.tamMax = 90;
  nebulosas.renderOrder = 2;
  ajustarEscala(nebulosas);
  grupo.add(nebulosas);
  const materiales = [matEst, matPolvo, matNeb];

  // Andrómeda: un sprite lejano en su dirección real.
  const matAnd = new THREE.SpriteMaterial({ map: texturaAndromeda(), transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85 });
  matAnd.rotation = 0.65;
  const spriteAnd = new THREE.Sprite(matAnd);
  spriteAnd.scale.set(26, 26, 1);
  spriteAnd.renderOrder = 3;
  spriteAnd.name = 'galaxia_andromeda';
  grupo.add(spriteAnd);

  // --- Marcadores y sus adornos (ondas, retícula); los adornos no son clickeables.
  const marcadores = crearMarcadores();
  const texOnda = texturaOnda();
  const texRet = texturaReticula();
  const adornos = new THREE.Group();
  adornos.name = 'galaxia_adornos';
  const nuevoAdorno = (tex, color, opacidad = 1) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, opacity: opacidad, depthTest: false, depthWrite: false, sizeAttenuation: false, blending: THREE.AdditiveBlending }));
    s.renderOrder = 9;
    adornos.add(s);
    return s;
  };
  for (const m of marcadores) {
    const ud = m.userData;
    ud.ondas = ud.sol ? [nuevoAdorno(texOnda, ud.color), nuevoAdorno(texOnda, ud.color)] : [nuevoAdorno(texOnda, ud.color)];
    if (ud.sol) {
      ud.reticula = nuevoAdorno(texRet, 0xbff6ff);
      m.renderOrder = 11;
    }
    grupo.add(m);
  }
  grupo.add(adornos);
  const marcAnd = marcadores.find((m) => m.userData.id === 'andromeda');
  const marcSol = marcadores.find((m) => m.userData.sol);

  // --- Ayudas de escala
  const anillos = crearAnillos();
  const brazos = crearBrazos();
  const radio = crearBurbujaRadio();
  grupo.add(anillos.grupo, brazos.grupo, radio.grupo);
  const ayudas = { anillos: true, brazos: true, radio: true };
  const fundido = { anillos: 1, brazos: 1, radio: 1 };

  let tiempo = 0;
  let reloj = 0;
  let hoverId = null;
  let focoId = null;
  const _p = new THREE.Vector3();
  const api = {
    grupo,
    marcadores,
    /** Multiplicador de la rotación (0 = quieta). */
    velocidad: 1,
    /** Aparición de la galaxia, 0..1 (la maneja animacionEntrada). */
    intro: 1,
    /** Devuelve el marcador con ese id. */
    marcador(id) {
      return marcadores.find((m) => m.userData.id === id) || null;
    },
    /** Prende o apaga ayudas: setAyudas({ anillos, brazos, radio }). */
    setAyudas(op = {}) {
      for (const k of Object.keys(ayudas)) if (typeof op[k] === 'boolean') ayudas[k] = op[k];
      return { ...ayudas };
    },
    get ayudas() {
      return { ...ayudas };
    },
    /** Resalta un marcador (o ninguno con null). */
    setHover(id) {
      hoverId = id ?? null;
    },
    /** Mantiene visible un marcador aunque la cámara esté lejos (p. ej. el seleccionado). */
    setFoco(id) {
      focoId = id ?? null;
    },
    actualizar(dt) {
      const paso = Math.min(dt, 0.1);
      tiempo += paso * api.velocidad;
      reloj += paso;
      for (const mat of materiales) {
        mat.uniforms.uReloj.value = reloj;
        mat.uniforms.uTiempo.value = tiempo;
        mat.uniforms.uIntro.value = api.intro;
      }
      const fIntro = suave(0.7, 1, api.intro);
      const kFade = Math.min(1, paso * 6);

      for (const m of marcadores) {
        const ud = m.userData;
        const a = -tiempo * ud.omega;
        rotarY(ud.base, a, m.position);
        ud.hover += ((hoverId === ud.id ? 1 : 0) - ud.hover) * Math.min(1, paso * 10);
        const cerca = camPos.distanceTo(m.position) < ud.verDesde;
        const objetivo = (cerca || focoId === ud.id || hoverId === ud.id ? 1 : 0) * fIntro;
        ud.ver += (objetivo - ud.ver) * kFade;
        if (paso === 0) ud.ver = objetivo;
        const vis = ud.ver > 0.02;
        if (m.visible !== vis) {
          m.visible = vis;
          m.layers.set(vis ? 0 : 31); // oculto: tampoco responde al raycast
        }
        const pulso = 0.5 + 0.5 * Math.sin(reloj * 2.4 + ud.fase);
        const h = ud.hover;
        const grande = ud.sol ? 1.1 : 1;
        m.scale.setScalar(ud.escala * grande * (0.92 + 0.14 * pulso) * (1 + 0.55 * h));
        m.material.opacity = ud.ver * Math.min(1, 0.72 + 0.28 * pulso + h);
        ud.ondas.forEach((o, j) => {
          const ciclo = (reloj * (ud.sol ? 0.34 : 0.4) * (1 + 0.8 * h) + ud.fase * 0.13 + j / ud.ondas.length) % 1;
          o.position.copy(m.position);
          o.visible = vis;
          o.scale.setScalar(ud.escala * (ud.sol ? 0.9 + 2.3 * ciclo : 0.8 + 1.8 * ciclo) * (1 + 0.3 * h));
          o.material.opacity = ud.ver * (1 - ciclo) ** 2 * (ud.sol ? 0.65 : 0.4 + 0.4 * h);
        });
        if (ud.reticula) {
          const r = ud.reticula;
          r.position.copy(m.position);
          r.visible = vis;
          r.material.rotation -= paso * 0.35;
          r.scale.setScalar(ud.escala * 1.5 * (1 + 0.04 * Math.sin(reloj * 1.3)) * (1 + 0.2 * h));
          r.material.opacity = ud.ver * 0.9;
        }
      }
      spriteAnd.position.copy(marcAnd.position);
      matAnd.opacity = 0.85 * fIntro;

      // Ayudas
      for (const k of Object.keys(fundido)) {
        fundido[k] += ((ayudas[k] ? 1 : 0) - fundido[k]) * kFade;
        if (paso === 0) fundido[k] = ayudas[k] ? 1 : 0;
      }
      const fA = fundido.anillos * fIntro;
      anillos.grupo.visible = fA > 0.01;
      if (anillos.grupo.visible) {
        for (const l of anillos.lineas) l.material.opacity = l.userData.opacidad * fA;
        for (const s of anillos.rotulos) s.material.opacity = s.userData.opacidad * fA;
      }
      const fB = fundido.brazos * fIntro * suave(0.12, 0.42, Math.abs(camDir.y));
      brazos.grupo.visible = fB > 0.01;
      if (brazos.grupo.visible) {
        for (const c of brazos.cintas) {
          const om = c.userData.omega;
          c.rotation.y = tiempo * om;
          const d = camPos.distanceTo(rotarY(c.userData.centro, -tiempo * om, _p));
          const zoom = c.userData.cerca
            ? suave(3, 7, d) * (1 - suave(50, 90, d))
            : suave(12, 32, d) * (1 - suave(250, 330, d));
          c.children[0].material.opacity = c.userData.opacidad * fB * zoom;
        }
      }
      const dSol = camPos.distanceTo(marcSol.position);
      const fR = fundido.radio * fIntro * (1 - suave(5, 10, dSol));
      radio.grupo.visible = fR > 0.01;
      if (radio.grupo.visible) {
        radio.grupo.position.copy(marcSol.position);
        radio.esfera.material.uniforms.uOpacidad.value = fR;
        radio.anillo.material.opacity = 0.6 * fR;
        radio.rotulo.material.opacity = 0.9 * fR;
      }
    },
    dispose() {
      for (const o of [puntos, puntosExt, nubePolvo, nebulosas]) o.geometry.dispose();
      for (const mat of materiales) mat.dispose();
      grupo.traverse((o) => {
        if (o === puntos || o === puntosExt || o === nubePolvo || o === nebulosas) return;
        o.geometry?.dispose?.();
        if (o.material) {
          if (o.material.map) { o.material.map.dispose(); }
          o.material.dispose();
        }
        if (o.userData?.texto) _textos.delete(o.userData.texto);
      });
      if (_ultima === api) _ultima = null;
    },
  };
  api.actualizar(0);
  _ultima = api;
  return api;
}

// ---------------------------------------------------------------------------
// Entrada cinematográfica
// ---------------------------------------------------------------------------

let _ultima = null;

const easeOutQuart = (t) => 1 - (1 - t) ** 4;
const easeOutCubic = (t) => 1 - (1 - t) ** 3;
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * La galaxia se arma desde el centro mientras la cámara llega de costado y baja girando
 * hasta la vista general. Devuelve una promesa (true si terminó, false si el usuario la
 * cortó) con un método .cancelar(). Durante la entrada los controles quedan desactivados.
 *   hasta     posición final de la cámara (por defecto la vista general de main.js)
 *   objetivo  punto al que mira (por defecto el centro galáctico)
 *   duracion  en segundos (por defecto 7)
 */
export function animacionEntrada(camera, controls, { hasta = new THREE.Vector3(0, 62, 78), objetivo = new THREE.Vector3(), duracion = 7 } = {}) {
  const gal = _ultima;
  const fin = new THREE.Spherical().setFromVector3(hasta.clone().sub(objetivo));
  const rMax = controls?.maxDistance && Number.isFinite(controls.maxDistance) ? controls.maxDistance * 0.98 : Infinity;
  const ini = new THREE.Spherical(Math.min(fin.radius * 1.75, rMax), 1.4, fin.theta + 2.3);
  const sph = new THREE.Spherical();
  const habia = controls ? controls.enabled : true;
  if (controls) controls.enabled = false;
  if (gal) gal.intro = 0;
  const dom = controls?.domElement;
  let t = 0, raf = 0, ultimo = null, listo = false, resolver;
  const promesa = new Promise((r) => { resolver = r; });
  const terminar = (completa) => {
    if (listo) return;
    listo = true;
    cancelAnimationFrame(raf);
    dom?.removeEventListener('pointerdown', cortar);
    dom?.removeEventListener('wheel', cortar);
    if (controls) controls.enabled = habia;
    if (gal) gal.intro = 1;
    resolver(completa);
  };
  const cortar = () => terminar(false);
  dom?.addEventListener('pointerdown', cortar);
  dom?.addEventListener('wheel', cortar, { passive: true });
  const cuadro = (ahora) => {
    const dt = ultimo == null ? 0 : Math.min(0.1, (ahora - ultimo) / 1000);
    ultimo = ahora;
    t = Math.min(1, t + dt / duracion);
    sph.radius = ini.radius + (fin.radius - ini.radius) * easeOutQuart(t);
    sph.phi = ini.phi + (fin.phi - ini.phi) * easeInOutCubic(t);
    sph.theta = ini.theta + (fin.theta - ini.theta) * easeOutCubic(t);
    camera.position.setFromSpherical(sph).add(objetivo);
    if (controls) controls.target.copy(objetivo);
    camera.lookAt(objetivo);
    if (gal) gal.intro = Math.min(1, t / 0.8);
    if (t >= 1) terminar(true);
    else raf = requestAnimationFrame(cuadro);
  };
  cuadro(performance.now());
  promesa.cancelar = cortar;
  return promesa;
}
