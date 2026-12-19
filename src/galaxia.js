// galaxia.js — Vía Láctea como nube de partículas (three.js, sin build).
//
// Uso:
//   import { crearGalaxia } from './src/galaxia.js';
//   const galaxia = crearGalaxia({ estrellas: 150000 });
//   scene.add(galaxia.grupo);
//   // en el loop: galaxia.actualizar(dt)
//   // galaxia.marcadores: Sprites clickeables con userData.id
//
// Escala: 1 unidad = 1.000 años luz. El disco ocupa el plano XZ (Y es "arriba").
// El disco visible mide ~100.000 al de diámetro; el Sol está a 26 unidades del centro.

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
  varying vec3 vColor;
  varying float vBrillo;

  vec3 rotar(vec3 p) {
    float a = -uTiempo * aOmega;        // rotación horaria vista desde +Y: brazos "a la zaga"
    float c = cos(a), s = sin(a);
    return vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c);
  }

  void calcular() {
    vec4 mv = modelViewMatrix * vec4(rotar(position), 1.0);
    gl_Position = projectionMatrix * mv;
    float px = aTam * uEscala / max(-mv.z, 0.001);
    float brillo = 1.0;
    // Puntos más chicos que un píxel: se apagan en vez de parpadear.
    if (px < 1.5) { brillo = px / 1.5; px = 1.5; }
    if (px > uTamMax) { brillo *= sqrt(uTamMax / px); px = uTamMax; }
    gl_PointSize = px;
    float tw = 1.0 + uTitileo * sin(uReloj * (0.6 + 2.4 * fract(aFase * 7.31)) + aFase * 6.2831);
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

function materialPuntos({ frag, blending, titileo = 0.12, tamMax = 14, extra = {} }) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTiempo: { value: 0 },
      uReloj: { value: 0 },
      uEscala: { value: 800 },
      uTamMax: { value: tamMax },
      uTitileo: { value: titileo },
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
// Marcadores
// ---------------------------------------------------------------------------

function texturaAnillo() {
  const s = 128;
  const cv = document.createElement('canvas');
  cv.width = cv.height = s;
  const ctx = cv.getContext('2d');
  const c = s / 2;
  const glow = ctx.createRadialGradient(c, c, 0, c, c, c);
  glow.addColorStop(0, 'rgba(255,255,255,0.9)');
  glow.addColorStop(0.12, 'rgba(255,255,255,0.55)');
  glow.addColorStop(0.3, 'rgba(255,255,255,0.08)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, s, s);
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(c, c, s * 0.38, 0, Math.PI * 2);
  ctx.stroke();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const DEF_MARCADORES = [
  {
    id: 'centro',
    nombre: 'Sagitario A*',
    descripcion: 'Agujero negro supermasivo en el centro de la Vía Láctea',
    pos: [0, 0, 0],
    color: 0xffb066,
    escala: 0.05,
  },
  {
    id: 'brazo_orion',
    nombre: 'Sistema Solar',
    descripcion: 'Brazo de Orión, a ~26.000 años luz del centro, entre Sagitario y Perseo',
    pos: [R_SOL * Math.cos(ANG_SOL), 0.06, R_SOL * Math.sin(ANG_SOL)],
    color: 0x7fe3ff,
    escala: 0.05,
  },
  {
    id: 'nebulosa_orion',
    nombre: 'Nebulosa de Orión',
    descripcion: 'Región de formación estelar a ~1.344 años luz del Sol',
    // Hacia el anticentro y algo "adelante", a 1,35 unidades del Sol.
    pos: [
      R_SOL * Math.cos(ANG_SOL) + 1.35 * Math.cos(ANG_SOL + 0.5),
      -0.13,
      R_SOL * Math.sin(ANG_SOL) + 1.35 * Math.sin(ANG_SOL + 0.5),
    ],
    color: 0xff7fb0,
    escala: 0.035,
  },
];

function crearMarcadores() {
  const tex = texturaAnillo();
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
    const base = new THREE.Vector3(...d.pos);
    s.position.copy(base);
    s.userData = {
      id: d.id,
      nombre: d.nombre,
      descripcion: d.descripcion,
      base,
      omega: omega(Math.hypot(base.x, base.z)),
      escala: d.escala,
      fase: i * 1.7,
    };
    s.name = `marcador_${d.id}`;
    return s;
  });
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

  const matPolvo = materialPuntos({
    frag: FRAG_POLVO,
    blending: THREE.SubtractiveBlending,
    titileo: 0,
    tamMax: 60,
    extra: { uFuerza: { value: 0.45 } },
  });
  const nubePolvo = new THREE.Points(polvo.geometria(), matPolvo);
  nubePolvo.name = 'galaxia_polvo';
  nubePolvo.frustumCulled = false;
  nubePolvo.userData.tamMax = 60;
  nubePolvo.renderOrder = 1;
  ajustarEscala(nubePolvo);
  grupo.add(nubePolvo);

  const marcadores = crearMarcadores();
  for (const m of marcadores) grupo.add(m);

  let tiempo = 0;
  let reloj = 0;
  const api = {
    grupo,
    marcadores,
    /** Multiplicador de la rotación (0 = quieta). */
    velocidad: 1,
    /** Devuelve el marcador con ese id. */
    marcador(id) {
      return marcadores.find((m) => m.userData.id === id) || null;
    },
    actualizar(dt) {
      const paso = Math.min(dt, 0.1);
      tiempo += paso * api.velocidad;
      reloj += paso;
      matEst.uniforms.uReloj.value = reloj;
      matEst.uniforms.uTiempo.value = tiempo;
      matPolvo.uniforms.uTiempo.value = tiempo;
      for (const m of marcadores) {
        const { base, omega: om, escala, fase } = m.userData;
        const a = -tiempo * om;
        const c = Math.cos(a), s = Math.sin(a);
        m.position.set(base.x * c - base.z * s, base.y, base.x * s + base.z * c);
        const pulso = 0.5 + 0.5 * Math.sin(reloj * 3 + fase);
        m.scale.setScalar(escala * (0.85 + 0.3 * pulso));
        m.material.opacity = 0.7 + 0.3 * pulso;
      }
    },
    dispose() {
      puntos.geometry.dispose();
      matEst.dispose();
      nubePolvo.geometry.dispose();
      matPolvo.dispose();
      marcadores[0]?.material.map?.dispose();
      for (const m of marcadores) m.material.dispose();
    },
  };
  api.actualizar(0);
  return api;
}
