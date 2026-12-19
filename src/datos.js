// Contenido educativo de Cosmos.
// Fuentes: NASA Planetary Fact Sheet (valores métricos y "Ratio to Earth"),
// NASA Sun Fact Sheet y Moon Fact Sheet, y páginas de NASA Science.
//
// Notas sobre los campos de `datos`:
// - dia_horas: día solar (de un mediodía al siguiente). En Mercurio y Venus es muy
//   distinto del período de rotación, por eso también va `rotacion_horas`
//   (negativo = gira al revés, rotación retrógrada).
// - temp_media_c: temperatura media según el Fact Sheet. Solo hay min/máx cuando
//   NASA las publica (Luna).
// - lunas: conteo confirmado; cambia seguido con nuevos descubrimientos.
// - gravedad_relativa y volumen_relativo: Tierra = 1.

export const CUERPOS = {
  sol: {
    nombre: 'Sol',
    tipo: 'Estrella enana amarilla',
    resumen:
      'La estrella en el centro de nuestro sistema. Su luz y su calor hacen posible la vida en la Tierra, y su gravedad mantiene a todos los planetas en órbita.',
    datos: {
      diametro_km: 1391400,
      distancia_tierra_millones_km: 149.6,
      rotacion_ecuador_dias: 25.4,
      temp_superficie_c: 5500,
      temp_nucleo_c: 15700000,
      edad_millones_anios: 4600,
      planetas: 8,
      gravedad_relativa: 27.9,
      volumen_relativo: 1304000,
      masa_relativa: 333000,
    },
    curiosidades: [
      'Concentra cerca del 99,8 % de toda la masa del Sistema Solar.',
      'Adentro del Sol entrarían alrededor de 1,3 millones de Tierras.',
      'Su luz tarda unos 8 minutos y 20 segundos en llegar a la Tierra: lo ves como era hace 8 minutos.',
      'No gira todo junto: el ecuador da una vuelta en unos 25 días y los polos tardan más de 30.',
    ],
    color: '#FDB813',
  },

  mercurio: {
    nombre: 'Mercurio',
    tipo: 'Planeta rocoso',
    resumen:
      'El planeta más chico y el más cercano al Sol. Es un mundo de cráteres, sin atmósfera que lo abrigue, con días abrasadores y noches heladas.',
    datos: {
      diametro_km: 4879,
      distancia_sol_millones_km: 57.9,
      dia_horas: 4222.6,
      rotacion_horas: 1407.6,
      anio_dias: 88,
      temp_media_c: 167,
      lunas: 0,
      gravedad_relativa: 0.378,
      volumen_relativo: 0.056,
    },
    curiosidades: [
      'Su año dura solo 88 días terrestres: es el planeta más rápido alrededor del Sol.',
      'Un día solar (de amanecer a amanecer) dura 176 días terrestres, o sea, dos de sus años.',
      'Aunque es el más cercano al Sol, no es el más caliente: Venus lo supera.',
      'Tiene hielo de agua en cráteres de sus polos donde nunca llega la luz del Sol.',
    ],
    color: '#9C9A97',
  },

  venus: {
    nombre: 'Venus',
    tipo: 'Planeta rocoso',
    resumen:
      'Parecido a la Tierra en tamaño, pero con una atmósfera espesa de dióxido de carbono que lo convierte en un horno. Es el planeta más caliente del Sistema Solar.',
    datos: {
      diametro_km: 12104,
      distancia_sol_millones_km: 108.2,
      dia_horas: 2802,
      rotacion_horas: -5832.5,
      anio_dias: 224.7,
      temp_media_c: 464,
      lunas: 0,
      gravedad_relativa: 0.907,
      volumen_relativo: 0.857,
    },
    curiosidades: [
      'Es más caliente que Mercurio: unos 464 °C, suficiente para derretir plomo.',
      'Gira al revés que casi todos los planetas: ahí el Sol sale por el oeste.',
      'Tarda más en girar sobre sí mismo (243 días) que en dar la vuelta al Sol (225 días).',
      'Después de la Luna, es el objeto natural más brillante del cielo nocturno.',
    ],
    color: '#E6C27A',
  },

  tierra: {
    nombre: 'Tierra',
    tipo: 'Planeta rocoso',
    resumen:
      'Nuestro hogar y el único lugar del universo donde sabemos que hay vida. Tiene agua líquida en su superficie y una atmósfera que nos protege.',
    datos: {
      diametro_km: 12756,
      distancia_sol_millones_km: 149.6,
      dia_horas: 24,
      rotacion_horas: 23.9,
      anio_dias: 365.2,
      temp_media_c: 15,
      lunas: 1,
      gravedad_relativa: 1,
      volumen_relativo: 1,
    },
    curiosidades: [
      'El agua cubre cerca del 71 % de su superficie.',
      'Es el planeta más denso del Sistema Solar.',
      'No es una esfera perfecta: es un poco más ancha en el ecuador que de polo a polo.',
      'El aire que respirás es 78 % nitrógeno y solo 21 % oxígeno.',
    ],
    color: '#3D7EDB',
  },

  luna: {
    nombre: 'Luna',
    tipo: 'Satélite natural',
    resumen:
      'La única luna de la Tierra y el único lugar fuera de nuestro planeta que pisaron personas. Su gravedad mueve las mareas de los océanos.',
    datos: {
      diametro_km: 3475,
      distancia_tierra_km: 384400,
      dia_horas: 708.7,
      orbita_tierra_dias: 27.3,
      temp_min_c: -173,
      temp_max_c: 117,
      gravedad_relativa: 0.166,
      volumen_relativo: 0.02,
    },
    curiosidades: [
      'Siempre nos muestra la misma cara: tarda lo mismo en girar sobre sí misma que en dar la vuelta a la Tierra.',
      'Se aleja de la Tierra unos 3,8 cm por año.',
      'Doce astronautas caminaron sobre ella, todos entre 1969 y 1972 con las misiones Apolo.',
      'Como no tiene viento, las huellas de los astronautas pueden durar millones de años.',
    ],
    color: '#C9C9C9',
  },

  marte: {
    nombre: 'Marte',
    tipo: 'Planeta rocoso',
    resumen:
      'El planeta rojo: un desierto frío con volcanes gigantes y cañones enormes. Hoy lo exploran robots que buscan señales de que alguna vez tuvo vida.',
    datos: {
      diametro_km: 6792,
      distancia_sol_millones_km: 228,
      dia_horas: 24.7,
      rotacion_horas: 24.6,
      anio_dias: 687,
      temp_media_c: -65,
      lunas: 2,
      gravedad_relativa: 0.377,
      volumen_relativo: 0.151,
    },
    curiosidades: [
      'Es rojo por el óxido de hierro de su suelo: literalmente, está oxidado.',
      'Ahí está el Monte Olimpo, el volcán más grande conocido del Sistema Solar.',
      'Sus atardeceres se ven azulados, al revés que en la Tierra.',
      'Tiene dos lunas chiquitas y con forma de papa: Fobos y Deimos.',
    ],
    color: '#C1440E',
  },

  jupiter: {
    nombre: 'Júpiter',
    tipo: 'Gigante gaseoso',
    resumen:
      'El planeta más grande del Sistema Solar, hecho sobre todo de hidrógeno y helio. Sus franjas de nubes y su Gran Mancha Roja lo hacen inconfundible.',
    datos: {
      diametro_km: 142984,
      distancia_sol_millones_km: 778.5,
      dia_horas: 9.9,
      rotacion_horas: 9.9,
      anio_dias: 4331,
      temp_media_c: -110,
      lunas: 95,
      gravedad_relativa: 2.36,
      volumen_relativo: 1321,
    },
    curiosidades: [
      'Adentro de Júpiter entrarían más de 1.300 Tierras.',
      'La Gran Mancha Roja es una tormenta más grande que toda la Tierra.',
      'Tiene el día más corto de todos los planetas: menos de 10 horas.',
      'Su luna Ganimedes es la más grande del Sistema Solar, más grande incluso que Mercurio.',
    ],
    color: '#D8A66E',
  },

  saturno: {
    nombre: 'Saturno',
    tipo: 'Gigante gaseoso',
    resumen:
      'El planeta de los anillos, formados por miles de millones de trozos de hielo y roca. Es el segundo más grande y el que más lunas tiene.',
    datos: {
      diametro_km: 120536,
      distancia_sol_millones_km: 1432,
      dia_horas: 10.7,
      rotacion_horas: 10.7,
      anio_dias: 10747,
      temp_media_c: -140,
      lunas: 274,
      gravedad_relativa: 0.916,
      volumen_relativo: 764,
    },
    curiosidades: [
      'Es menos denso que el agua: en una bañera gigante, flotaría.',
      'Sus anillos miden cientos de miles de kilómetros de ancho, pero en general tienen solo unos 10 metros de espesor.',
      'Su luna Titán tiene una atmósfera espesa y lagos de metano y etano líquidos.',
      'En su polo norte hay una tormenta con forma de hexágono.',
    ],
    color: '#E3CF8F',
  },

  urano: {
    nombre: 'Urano',
    tipo: 'Gigante helado',
    resumen:
      'Un gigante helado de color celeste que gira acostado, como si rodara alrededor del Sol. El metano de su atmósfera le da ese tono.',
    datos: {
      diametro_km: 51118,
      distancia_sol_millones_km: 2867,
      dia_horas: 17.2,
      rotacion_horas: -17.2,
      anio_dias: 30589,
      temp_media_c: -195,
      lunas: 28,
      gravedad_relativa: 0.889,
      volumen_relativo: 63.1,
    },
    curiosidades: [
      'Su eje está inclinado unos 98°: gira prácticamente de costado.',
      'Por esa inclinación, cada polo pasa unos 42 años de luz continua y otros 42 de oscuridad.',
      'Fue el primer planeta descubierto con telescopio, por William Herschel en 1781.',
      'Tiene la atmósfera más fría de todos los planetas: llegó a medirse cerca de -224 °C.',
    ],
    color: '#7FD6DB',
  },

  neptuno: {
    nombre: 'Neptuno',
    tipo: 'Gigante helado',
    resumen:
      'El planeta más lejano del Sol: un mundo azul, oscuro y helado, con los vientos más fuertes del Sistema Solar.',
    datos: {
      diametro_km: 49528,
      distancia_sol_millones_km: 4515,
      dia_horas: 16.1,
      rotacion_horas: 16.1,
      anio_dias: 59800,
      temp_media_c: -200,
      lunas: 16,
      gravedad_relativa: 1.12,
      volumen_relativo: 57.7,
    },
    curiosidades: [
      'Sus vientos superan los 2.000 km/h, los más rápidos del Sistema Solar.',
      'Fue el primer planeta encontrado gracias a cálculos matemáticos, antes de verlo, en 1846.',
      'Un año ahí dura unos 165 años terrestres: completó su primera vuelta desde que lo descubrimos recién en 2011.',
      'Su luna más grande, Tritón, gira en sentido contrario a la rotación del planeta.',
    ],
    color: '#3E66F9',
  },
};

export const GALAXIA = {
  centro: {
    nombre: 'Sagitario A*',
    resumen:
      'El agujero negro supermasivo que está en el centro de la Vía Láctea. No se ve a simple vista, pero las estrellas que giran a su alrededor delatan su enorme masa.',
    datos: {
      masa_soles: 4000000,
      distancia_anios_luz: 26000,
      constelacion: 'Sagitario',
    },
    curiosidades: [
      'Tiene una masa de unos 4 millones de soles.',
      'En 2022, el Event Horizon Telescope publicó la primera imagen de su entorno.',
      'Su luz, en ondas de radio, tarda unos 26.000 años en llegar hasta nosotros.',
      'Medir las estrellas que lo orbitan les valió el Premio Nobel de Física 2020 a Andrea Ghez y Reinhard Genzel.',
    ],
  },

  brazo_orion: {
    nombre: 'Brazo de Orión — Estás aquí',
    resumen:
      'Un brazo menor de la Vía Láctea, entre los brazos de Sagitario y de Perseo. Ahí, a mitad de camino entre el centro y el borde, está el Sol con todos sus planetas.',
    datos: {
      distancia_al_centro_anios_luz: 26000,
      tipo: 'Brazo menor (también llamado Brazo Local)',
      entre: ['Brazo de Sagitario', 'Brazo de Perseo'],
    },
    curiosidades: [
      'Se llama así porque ahí están muchas de las estrellas de la constelación de Orión.',
      'El Sol tarda unos 230 millones de años en dar una vuelta completa a la galaxia.',
      'No existe ninguna foto de la Vía Láctea vista desde afuera: todas las imágenes son ilustraciones.',
      'Casi todas las estrellas que ves a simple vista de noche están en nuestro rincón de la galaxia.',
    ],
  },

  nebulosa_orion: {
    nombre: 'Nebulosa de Orión',
    resumen:
      'Una nube enorme de gas y polvo donde están naciendo estrellas. Es la gran región de formación estelar más cercana a la Tierra.',
    datos: {
      catalogo: 'M42',
      distancia_anios_luz: 1344,
      diametro_anios_luz: 24,
      constelacion: 'Orión',
    },
    curiosidades: [
      'Se ve a simple vista como una mancha difusa cerca de las Tres Marías.',
      'Su luz que ves esta noche salió hace unos 1.300 años.',
      'El telescopio Hubble encontró ahí discos de polvo alrededor de estrellas jóvenes: posibles sistemas planetarios en formación.',
      'Desde el hemisferio sur, Orión se ve "dado vuelta": la nebulosa aparece arriba de las Tres Marías.',
    ],
  },

  via_lactea: {
    nombre: 'Vía Láctea',
    resumen:
      'Nuestra galaxia: una espiral barrada con cientos de miles de millones de estrellas, entre ellas el Sol. Desde un cielo oscuro se ve como una franja de luz que cruza la noche.',
    datos: {
      diametro_anios_luz: 100000,
      edad_millones_anios: 13600,
      estrellas_min: 100000000000,
      estrellas_max: 400000000000,
      vuelta_del_sol_millones_anios: 230,
      velocidad_del_sol_km_h: 828000,
      tipo: 'Galaxia espiral barrada',
    },
    curiosidades: [
      'Mide unos 100.000 años luz de punta a punta.',
      'Tiene entre 100.000 y 400.000 millones de estrellas.',
      'El Sol viaja alrededor del centro a unos 828.000 km/h, y aun así tarda unos 230 millones de años en dar una vuelta.',
      'Algunas de sus estrellas tienen más de 13.000 millones de años, casi tanto como el universo.',
    ],
  },
};

// ---------- Helpers ----------

const C_KM_S = 299792.458; // velocidad de la luz en km/s

/** Peso aparente (en "kg de balanza") de alguien que pesa `kg` en la Tierra. */
export function pesoEn(id, kg) {
  const g = CUERPOS[id]?.datos.gravedad_relativa;
  if (g == null || !Number.isFinite(kg)) return null;
  return Math.round(kg * g * 10) / 10;
}

/** Cuántas Tierras entran en el cuerpo, por volumen (valores < 1 = más chico que la Tierra). */
export function cuantasTierras(id) {
  return CUERPOS[id]?.datos.volumen_relativo ?? null;
}

/**
 * Minutos que tarda la luz del Sol en llegar al cuerpo (distancia media).
 * Para la Luna, desde la Tierra. Para el Sol, desde el Sol hasta la Tierra.
 */
export function minutosLuz(id) {
  const d = CUERPOS[id]?.datos;
  if (!d) return null;
  let km;
  if (d.distancia_sol_millones_km != null) km = d.distancia_sol_millones_km * 1e6;
  else if (d.distancia_tierra_millones_km != null) km = d.distancia_tierra_millones_km * 1e6;
  else if (d.distancia_tierra_km != null) km = d.distancia_tierra_km;
  else return null;
  return km / C_KM_S / 60;
}

/** Número con separadores es-AR (1.391.400; 0,378). */
export function formato(n, decimales = 2) {
  if (n == null || !Number.isFinite(n)) return '—';
  return new Intl.NumberFormat('es-AR', { maximumFractionDigits: decimales }).format(n);
}
