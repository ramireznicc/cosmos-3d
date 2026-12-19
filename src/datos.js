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
      lunas: 29, // S/2025 U1, anunciada por la NASA en agosto de 2025 (JWST)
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

// ---------- Secciones didácticas ----------
// Se agregan aparte para no tocar las fichas de arriba. Las dibuja ficha.js:
//   { clave, titulo, texto | items[] | filas[[k, v]] }
// Fuentes: NASA Science (páginas de cada planeta y misión), NASA NSSDCA,
// ESA (misiones Gaia, Cassini-Huygens, BepiColombo, JUICE). Las analogías
// están calculadas con los diámetros y distancias de este mismo archivo.

const T = {
  hecho: '¿De qué está hecho?',
  explo: 'Exploración',
  cielo: 'Cómo verlo en el cielo',
  idea: 'Una idea para entenderlo',
};

const SECCIONES = {
  sol: [
    {
      clave: 'composicion', titulo: T.hecho,
      texto: 'Es una bola de gas caliente: cerca de tres cuartas partes hidrógeno y casi un cuarto helio (en masa). Todo lo demás, como oxígeno, carbono o hierro, suma menos del 2 %.',
      items: [
        'Núcleo: ahí el hidrógeno se fusiona en helio a unos 15 millones de grados. Es la fuente de toda su energía.',
        'Zona radiativa y zona convectiva: la energía sube muy despacio, primero rebotando como luz y después en burbujas de gas que hierven, como el agua en una olla.',
        'Fotosfera: la "superficie" que vemos, a unos 5.500 °C. Las manchas solares son zonas un poco más frías.',
        'Corona: la atmósfera exterior, de más de un millón de grados. Solo se ve a simple vista durante un eclipse total.',
      ],
    },
    {
      clave: 'exploracion', titulo: T.explo,
      filas: [
        ['1990', 'Ulysses (ESA y NASA): la primera nave en pasar sobre los polos del Sol.'],
        ['1995', 'SOHO (ESA y NASA): lo vigila sin parar desde hace décadas y descubrió miles de cometas.'],
        ['2010', 'Solar Dynamics Observatory (NASA): filma el Sol en alta definición en muchas longitudes de onda.'],
        ['2018', 'Parker Solar Probe (NASA): atraviesa la corona. En diciembre de 2024 pasó a unos 6 millones de km de la superficie, el objeto hecho por humanos que más se le acercó.'],
        ['2020', 'Solar Orbiter (ESA y NASA): tomó las primeras imágenes de los polos del Sol.'],
      ],
    },
    {
      clave: 'cielo', titulo: T.cielo,
      items: [
        'Nunca lo mires directo, ni con binoculares ni con telescopio sin un filtro solar certificado: daña la vista en segundos.',
        'Forma segura: hacé un agujerito en un cartón y proyectá su imagen sobre una hoja (cámara estenopeica). Para eclipses, usá anteojos con norma ISO 12312-2.',
        'Desde Argentina, al mediodía el Sol nunca está justo arriba: siempre queda hacia el norte, más alto en verano y más bajo en invierno.',
      ],
    },
    {
      clave: 'idea', titulo: T.idea,
      texto: 'Si el Sol fuera una pelota de fútbol (22 cm), la Tierra sería una cabeza de alfiler de 2 mm a unos 24 metros, y Neptuno, una arveja a más de 700 metros. Casi todo el Sistema Solar es espacio vacío.',
    },
  ],

  mercurio: [
    {
      clave: 'composicion', titulo: T.hecho,
      texto: 'Es un planeta rocoso con un núcleo de hierro enorme: ocupa cerca del 85 % de su radio. Encima tiene un manto y una corteza delgados.',
      items: [
        'Casi no tiene atmósfera: solo una capa finísima de átomos (oxígeno, sodio, hidrógeno, helio y potasio) llamada exosfera.',
        'Su superficie está llena de cráteres. El más grande, la cuenca Caloris, mide unos 1.550 km de ancho.',
        'Sin aire que guarde el calor, pasa de unos 430 °C de día a cerca de −180 °C de noche.',
      ],
    },
    {
      clave: 'exploracion', titulo: T.explo,
      filas: [
        ['1974', 'Mariner 10 (NASA): la primera nave en visitarlo. Lo sobrevoló tres veces y fotografió casi la mitad de su superficie.'],
        ['2011', 'MESSENGER (NASA): la primera en orbitarlo. Lo mapeó completo y confirmó hielo en sus cráteres polares. Terminó en 2015 chocando contra el planeta.'],
        ['2018', 'BepiColombo (ESA y JAXA): lanzada para estudiarlo desde la órbita con dos naves a la vez.'],
      ],
    },
    {
      clave: 'cielo', titulo: T.cielo,
      items: [
        'Se ve a simple vista, pero cuesta: nunca se aleja mucho del Sol, así que aparece bajo, poco después del atardecer (al oeste) o poco antes del amanecer (al este).',
        'Desde el hemisferio sur, las mejores oportunidades suelen ser al anochecer en otoño y al amanecer en primavera, cuando sube más sobre el horizonte.',
        'Buscalo con un horizonte despejado, sin edificios ni árboles, y con binoculares solo después de que el Sol se haya puesto del todo.',
      ],
    },
    {
      clave: 'idea', titulo: T.idea,
      texto: 'Si Mercurio fuera una palta, el carozo ocuparía casi toda la fruta y la pulpa sería una capa finita. Así de grande es su núcleo de hierro.',
    },
  ],

  venus: [
    {
      clave: 'composicion', titulo: T.hecho,
      texto: 'Por dentro se parece a la Tierra: núcleo de hierro, manto de roca y corteza. La gran diferencia está afuera.',
      items: [
        'Su atmósfera es 96 % dióxido de carbono, y la presión en la superficie es unas 90 veces la de la Tierra.',
        'Está cubierto de nubes de ácido sulfúrico que reflejan mucha luz: por eso brilla tanto en el cielo.',
        'El dióxido de carbono atrapa el calor (un efecto invernadero desbocado) y lo mantiene a unos 464 °C de día y de noche.',
        'Tiene más volcanes que cualquier otro planeta.',
      ],
    },
    {
      clave: 'exploracion', titulo: T.explo,
      filas: [
        ['1962', 'Mariner 2 (NASA): el primer sobrevuelo exitoso de otro planeta.'],
        ['1970', 'Venera 7 (URSS): la primera nave en transmitir datos desde la superficie de otro planeta.'],
        ['1975', 'Venera 9 (URSS): las primeras fotos desde la superficie de Venus.'],
        ['1982', 'Venera 13 (URSS): fotos en color; aguantó 127 minutos antes de que el calor y la presión la destruyeran.'],
        ['1990', 'Magellan (NASA): con radar, atravesó las nubes y mapeó casi todo el planeta.'],
        ['2006', 'Venus Express (ESA): estudió su atmósfera durante ocho años.'],
      ],
    },
    {
      clave: 'cielo', titulo: T.cielo,
      items: [
        'Es fácil: después de la Luna, es lo más brillante del cielo nocturno. Por eso le dicen "lucero".',
        'Nunca se ve a medianoche: aparece al oeste después del atardecer ("estrella de la tarde") o al este antes del amanecer ("estrella de la mañana").',
        'Con binoculares firmes se ven sus fases, como las de la Luna. Galileo las observó en 1610 y fue una prueba de que los planetas giran alrededor del Sol.',
      ],
    },
    {
      clave: 'idea', titulo: T.idea,
      texto: 'Si la Tierra y Venus fueran dos naranjas, casi no podrías distinguirlas: Venus tiene el 95 % de su diámetro. Pero pararte en Venus sería como estar a unos 900 metros bajo el mar, adentro de un horno de pizza.',
    },
  ],

  tierra: [
    {
      clave: 'composicion', titulo: T.hecho,
      items: [
        'Corteza: la capa rocosa donde vivimos. Mide entre unos 5 km bajo los océanos y unos 70 km bajo las montañas más altas.',
        'Manto: roca caliente de casi 2.900 km de espesor que se mueve muy despacio y arrastra los continentes.',
        'Núcleo externo: hierro y níquel líquidos. Su movimiento genera el campo magnético que nos protege del viento solar y orienta las brújulas.',
        'Núcleo interno: una bola sólida de hierro y níquel, tan caliente como la superficie del Sol.',
        'Atmósfera: 78 % nitrógeno, 21 % oxígeno y un poco de argón, dióxido de carbono y vapor de agua.',
      ],
    },
    {
      clave: 'estaciones', titulo: '¿Por qué hay estaciones?',
      texto: 'No es porque la Tierra se acerque o se aleje del Sol: de hecho, está más cerca a principios de enero, en pleno verano del sur. Las estaciones existen porque el eje de la Tierra está inclinado unos 23,4°. Durante medio año, el hemisferio sur apunta hacia el Sol: los rayos llegan más de frente, los días son más largos y es verano. Medio año después le toca al norte, y acá es invierno.',
    },
    {
      clave: 'exploracion', titulo: 'Mirarla desde afuera',
      filas: [
        ['1957', 'Sputnik 1 (URSS): el primer satélite artificial.'],
        ['1958', 'Explorer 1 (EE. UU.): descubrió los cinturones de radiación de Van Allen.'],
        ['1968', 'Apolo 8: la foto "Salida de la Tierra", tomada desde la órbita de la Luna.'],
        ['1972', 'Apolo 17: "La canica azul", la Tierra entera iluminada. Ese año empezó también el programa Landsat.'],
        ['1990', 'Voyager 1: "Un punto azul pálido", la Tierra vista desde unos 6.000 millones de km.'],
        ['2000', 'Estación Espacial Internacional: habitada sin interrupción desde noviembre de 2000.'],
        ['2018', 'SAOCOM 1A (CONAE, Argentina): satélite de radar que mide la humedad del suelo; en 2020 se le sumó el 1B.'],
      ],
    },
    {
      clave: 'cielo', titulo: 'Cómo verla en el cielo',
      items: [
        'En un eclipse de Luna, la sombra que avanza sobre la Luna es la de la Tierra. Su borde siempre curvo fue una de las pruebas antiguas de que la Tierra es redonda (Aristóteles ya lo notó).',
        'Justo después del atardecer, mirando al este, la franja azul oscura sobre el horizonte es la sombra de la Tierra proyectada en el aire.',
      ],
    },
    {
      clave: 'idea', titulo: T.idea,
      texto: 'Si la Tierra fuera una manzana, la capa de aire donde se puede respirar sería más fina que su cáscara.',
    },
  ],

  luna: [
    {
      clave: 'composicion', titulo: T.hecho,
      texto: 'Es de roca, con un núcleo de hierro chico, un manto y una corteza. La idea más aceptada es que se formó hace unos 4.500 millones de años, cuando un cuerpo del tamaño de Marte chocó contra la Tierra joven.',
      items: [
        'Las manchas oscuras, los "mares", son llanuras de lava solidificada (basalto) de erupciones antiguas.',
        'Está cubierta de regolito: un polvo fino y filoso hecho por miles de millones de años de impactos.',
        'Casi no tiene atmósfera, por eso sus cráteres duran tanto y su cielo es negro incluso de día.',
      ],
    },
    {
      clave: 'exploracion', titulo: T.explo,
      filas: [
        ['1959', 'Luna 2 (URSS): el primer objeto humano en llegar a otro mundo. Ese año, Luna 3 fotografió por primera vez la cara oculta.'],
        ['1966', 'Luna 9 (URSS): el primer alunizaje suave.'],
        ['1969', 'Apolo 11 (NASA): Neil Armstrong y Buzz Aldrin, los primeros humanos en caminar sobre la Luna.'],
        ['1972', 'Apolo 17: la última vez que fueron personas. Entre todas las misiones Apolo trajeron 382 kg de rocas.'],
        ['2019', 'Chang\'e 4 (China): el primer alunizaje en la cara oculta.'],
        ['2023', 'Chandrayaan-3 (India): el primer alunizaje cerca del polo sur.'],
        ['2024', 'Chang\'e 6 (China): trajo las primeras muestras de la cara oculta.'],
      ],
    },
    {
      clave: 'cielo', titulo: T.cielo,
      items: [
        'Se ve a simple vista casi todos los días, a veces también de día. Sus fases repiten el ciclo cada unos 29,5 días.',
        'Desde el hemisferio sur la vemos "dada vuelta" respecto del norte: la Luna creciente tiene forma de C y la menguante, de D.',
        'Con binoculares, mirá la línea que separa la luz de la sombra: ahí los cráteres y las montañas proyectan sombras largas y se ven en relieve.',
      ],
    },
    {
      clave: 'idea', titulo: T.idea,
      texto: 'Si la Tierra fuera una pelota de básquet, la Luna sería una pelota de tenis a unos 7 metros.',
    },
  ],

  marte: [
    {
      clave: 'composicion', titulo: T.hecho,
      texto: 'Es rocoso: tiene un núcleo de hierro, níquel y azufre (la sonda InSight confirmó que está líquido), un manto y una corteza.',
      items: [
        'Su color viene del óxido de hierro del polvo que cubre todo: es herrumbre.',
        'La atmósfera es 95 % dióxido de carbono y muy fina: la presión es menos del 1 % de la de la Tierra.',
        'Tiene casquetes polares de hielo de agua, cubiertos en invierno por hielo de dióxido de carbono (hielo seco).',
        'Cauces secos, deltas y minerales que solo se forman con agua muestran que hace miles de millones de años tuvo ríos y lagos.',
      ],
    },
    {
      clave: 'exploracion', titulo: T.explo,
      filas: [
        ['1965', 'Mariner 4 (NASA): las primeras fotos de cerca de otro planeta.'],
        ['1971', 'Mariner 9 (NASA): la primera nave en orbitar otro planeta.'],
        ['1976', 'Viking 1 y 2 (NASA): aterrizaron y buscaron vida en el suelo.'],
        ['1997', 'Mars Pathfinder y Sojourner (NASA): el primer vehículo con ruedas en Marte.'],
        ['2004', 'Spirit y Opportunity (NASA): Opportunity iba a durar 90 días y funcionó hasta 2018.'],
        ['2012', 'Curiosity (NASA): en el cráter Gale, encontró que ahí hubo un lago donde podría haber existido vida.'],
        ['2021', 'Perseverance (NASA): junta muestras en el cráter Jezero. Su helicóptero Ingenuity hizo el primer vuelo con motor en otro planeta y llegó a volar 72 veces.'],
        ['2021', 'Tianwen-1 y Zhurong (China): orbitador y vehículo; China fue el segundo país en manejar un rover en Marte.'],
      ],
    },
    {
      clave: 'cielo', titulo: T.cielo,
      items: [
        'Se ve a simple vista como una "estrella" anaranjada que casi no titila.',
        'Brilla mucho más cada unos 26 meses, en la oposición: cuando la Tierra pasa entre el Sol y Marte. La próxima es en febrero de 2027.',
        'Su brillo cambia mucho: según dónde estén los dos planetas, puede estar a menos de 60 millones de km o a casi 400 millones.',
      ],
    },
    {
      clave: 'idea', titulo: T.idea,
      texto: 'Si la Tierra fuera una pelota de fútbol, Marte sería una naranja grande. Y un día marciano dura apenas unos 40 minutos más que el nuestro.',
    },
  ],

  jupiter: [
    {
      clave: 'composicion', titulo: T.hecho,
      texto: 'Está hecho casi todo de hidrógeno y helio, como una estrella, y no tiene superficie donde pararse: el gas se vuelve cada vez más denso hacia adentro.',
      items: [
        'Las franjas que vemos son nubes de amoníaco y agua, estiradas por vientos muy rápidos.',
        'En lo profundo, la presión es tan grande que el hidrógeno se vuelve un líquido que conduce la electricidad, como un metal. Eso genera el campo magnético más fuerte de todos los planetas.',
        'La sonda Juno mostró que su núcleo no es una bola compacta, sino "difuso": mezclado con el hidrógeno que lo rodea.',
      ],
    },
    {
      clave: 'exploracion', titulo: T.explo,
      filas: [
        ['1973', 'Pioneer 10 (NASA): la primera nave en cruzar el cinturón de asteroides y pasar por Júpiter.'],
        ['1979', 'Voyager 1 y 2 (NASA): descubrieron volcanes activos en Ío y unos anillos finos.'],
        ['1995', 'Galileo (NASA): la primera en orbitarlo; soltó una sonda que se hundió en su atmósfera.'],
        ['2016', 'Juno (NASA): en órbita sobre sus polos, estudia su interior y sus auroras.'],
        ['2023', 'JUICE (ESA): en viaje para estudiar sus lunas heladas, sobre todo Ganimedes.'],
        ['2024', 'Europa Clipper (NASA): en viaje para investigar si el océano bajo el hielo de Europa podría albergar vida.'],
      ],
    },
    {
      clave: 'cielo', titulo: T.cielo,
      items: [
        'Se ve a simple vista y brilla más que cualquier estrella. Solo Venus y la Luna le ganan.',
        'Con binoculares quietos (apoyalos en algo) se ven hasta cuatro puntitos en fila a sus costados: Ío, Europa, Ganimedes y Calisto, las lunas que descubrió Galileo en 1610.',
        'De una noche a la otra, esas lunas cambian de lugar: estás viendo sus órbitas.',
      ],
    },
    {
      clave: 'idea', titulo: T.idea,
      texto: 'Si la Tierra fuera una uva, Júpiter sería una pelota de fútbol.',
    },
  ],

  saturno: [
    {
      clave: 'composicion', titulo: T.hecho,
      texto: 'Como Júpiter, es casi todo hidrógeno y helio, con un núcleo de roca y hielo. Es tan liviano para su tamaño que tiene menos densidad que el agua.',
      items: [
        'Los anillos son miles de millones de trozos de hielo de agua con algo de roca y polvo, desde granos como de azúcar hasta bloques del tamaño de una casa.',
        'Se extienden cientos de miles de kilómetros, pero los anillos principales tienen, en general, solo unos 10 metros de espesor.',
        'Su luna Titán tiene atmósfera espesa y lagos de metano. Encélado lanza chorros de agua desde un océano bajo el hielo.',
      ],
    },
    {
      clave: 'exploracion', titulo: T.explo,
      filas: [
        ['1979', 'Pioneer 11 (NASA): el primer sobrevuelo.'],
        ['1980', 'Voyager 1 (NASA), y en 1981 Voyager 2: revelaron la estructura de los anillos.'],
        ['2004', 'Cassini (NASA, ESA y ASI): orbitó Saturno 13 años. En 2017 terminó su misión zambulléndose en el planeta.'],
        ['2005', 'Huygens (ESA): bajó en paracaídas a Titán, el aterrizaje más lejano de la historia.'],
      ],
    },
    {
      clave: 'cielo', titulo: T.cielo,
      items: [
        'A simple vista parece una estrella amarillenta que no titila.',
        'Para ver los anillos alcanza un telescopio chico (unos 25 aumentos). Verlos por primera vez es inolvidable.',
        'Galileo los vio en 1610 pero no entendió qué eran; Christiaan Huygens explicó en 1659 que era un anillo.',
        'Cada unos 15 años los anillos quedan de canto y casi desaparecen en el telescopio; la última vez fue en 2025.',
      ],
    },
    {
      clave: 'idea', titulo: T.idea,
      texto: 'Si achicaras los anillos principales hasta que midieran 100 metros de ancho, serían más finos que una hoja de papel.',
    },
  ],

  urano: [
    {
      clave: 'composicion', titulo: T.hecho,
      texto: 'Es un "gigante helado": debajo de una atmósfera de hidrógeno, helio y metano hay un manto espeso de agua, metano y amoníaco (los "hielos", aunque están calientes y comprimidos) alrededor de un núcleo de roca.',
      items: [
        'El metano absorbe la luz roja y refleja la azul y la verde: por eso se ve celeste.',
        'Tiene 13 anillos finos y oscuros; los primeros se descubrieron en 1977.',
        'Su eje está tan inclinado que rueda alrededor del Sol. Se cree que lo volteó un gran choque hace mucho tiempo.',
      ],
    },
    {
      clave: 'exploracion', titulo: T.explo,
      filas: [
        ['1781', 'William Herschel lo descubre con un telescopio: el primer planeta encontrado así.'],
        ['1986', 'Voyager 2 (NASA): la única nave que lo visitó. Descubrió 10 lunas y 2 anillos nuevos.'],
        ['2022', 'Una misión orbital a Urano fue elegida como prioridad para la próxima gran misión planetaria de la NASA.'],
      ],
    },
    {
      clave: 'cielo', titulo: T.cielo,
      items: [
        'Está en el límite de lo que ve el ojo: con un cielo muy oscuro y sabiendo dónde mirar, se puede distinguir como una estrellita débil.',
        'Con binoculares es más fácil: un punto de tono verdoso que no titila. Necesitás una carta del cielo para encontrarlo.',
      ],
    },
    {
      clave: 'idea', titulo: T.idea,
      texto: 'Imaginá un trompo que, en vez de girar parado, rueda acostado por el piso: así se mueve Urano alrededor del Sol.',
    },
  ],

  neptuno: [
    {
      clave: 'composicion', titulo: T.hecho,
      texto: 'Se parece mucho a Urano: atmósfera de hidrógeno, helio y metano, un manto de agua, amoníaco y metano comprimidos, y un núcleo de roca.',
      items: [
        'Emite más del doble de la energía que recibe del Sol: tiene una fuente de calor interna que todavía no se entiende del todo.',
        'Ese calor y su rotación impulsan los vientos más rápidos del Sistema Solar.',
        'Voyager 2 vio una Gran Mancha Oscura, una tormenta enorme que en 1994 el Hubble ya no encontró.',
      ],
    },
    {
      clave: 'exploracion', titulo: T.explo,
      filas: [
        ['1846', 'Johann Galle lo encuentra siguiendo los cálculos de Urbain Le Verrier, que había predicho dónde estaba por cómo tironeaba de Urano.'],
        ['1989', 'Voyager 2 (NASA): la única visita. Descubrió géiseres de nitrógeno en su luna Tritón.'],
        ['2022', 'El telescopio Webb mostró sus anillos con una claridad no vista desde la Voyager.'],
      ],
    },
    {
      clave: 'cielo', titulo: T.cielo,
      items: [
        'No se ve a simple vista. Hacen falta binoculares potentes con cielo oscuro o un telescopio, y una carta del cielo.',
        'Galileo lo dibujó en 1612 y 1613, pero lo tomó por una estrella.',
      ],
    },
    {
      clave: 'idea', titulo: T.idea,
      texto: 'Un auto que saliera del Sol a 100 km/h, sin frenar nunca, tardaría más de 5.000 años en llegar a Neptuno.',
    },
  ],

  // --- Galaxia ---
  centro: [
    {
      clave: 'composicion', titulo: '¿Qué es?',
      texto: 'Un agujero negro: tanta masa concentrada que ni la luz puede escapar. Sus 4 millones de soles caben en una esfera de unos 25 millones de km de diámetro, que entraría holgada dentro de la órbita de Mercurio.',
    },
    {
      clave: 'exploracion', titulo: T.explo,
      filas: [
        ['1974', 'Bruce Balick y Robert Brown detectan una fuente de radio compacta en el centro de la galaxia.'],
        ['1990s', 'Los equipos de Andrea Ghez y Reinhard Genzel empiezan a seguir las estrellas que giran a su alrededor. Una, S2, da la vuelta en unos 16 años.'],
        ['2022', 'El Event Horizon Telescope, una red de radiotelescopios del tamaño de la Tierra, publica la imagen de su sombra.'],
      ],
    },
    {
      clave: 'cielo', titulo: T.cielo,
      items: [
        'El agujero negro no se ve, pero sí la dirección: está en Sagitario, cerca de Escorpio, donde la Vía Láctea es más ancha y brillante.',
        'El hemisferio sur es el mejor lugar del mundo para mirar hacia ahí: en las noches de invierno, Sagitario y Escorpio pasan casi por encima de la cabeza.',
        'Las manchas oscuras que se ven en esa zona son nubes de polvo que tapan la luz del centro.',
      ],
    },
    {
      clave: 'idea', titulo: T.idea,
      texto: 'Imaginá 4 millones de soles apretados en un espacio menor que la órbita de Mercurio.',
    },
  ],

  brazo_orion: [
    {
      clave: 'idea', titulo: T.idea,
      texto: 'Si la Vía Láctea fuera tan grande como la Argentina de norte a sur (unos 3.700 km), todo el Sistema Solar hasta Neptuno mediría unos 3,5 cm: una moneda perdida en el país.',
    },
  ],

  nebulosa_orion: [
    {
      clave: 'composicion', titulo: T.hecho,
      texto: 'Es gas, sobre todo hidrógeno, y polvo. Brilla porque las estrellas jóvenes y muy calientes que nacieron adentro, como las cuatro del Trapecio en su centro, iluminan el gas con luz ultravioleta.',
    },
    {
      clave: 'exploracion', titulo: T.explo,
      filas: [
        ['1610', 'Nicolas-Claude Fabri de Peiresc hace la primera observación con telescopio que quedó registrada.'],
        ['1993', 'Hubble descubre discos de polvo y gas alrededor de estrellas recién nacidas: sistemas planetarios en formación.'],
        ['2022', 'El telescopio Webb la fotografía en infrarrojo, atravesando el polvo.'],
      ],
    },
    {
      clave: 'cielo', titulo: T.cielo,
      items: [
        'Es fácil de encontrar en las noches de verano del hemisferio sur (de diciembre a marzo): buscá las Tres Marías.',
        'Desde acá, la nebulosa queda arriba de las Tres Marías: es lo que en el hemisferio norte llaman "la espada de Orión".',
        'A simple vista es una mancha borrosa; con binoculares ya se ve como una nube.',
      ],
    },
    {
      clave: 'idea', titulo: T.idea,
      texto: 'La luz que ves esta noche salió de la nebulosa alrededor del año 700: estás mirando el pasado.',
    },
  ],

  via_lactea: [
    {
      clave: 'composicion', titulo: T.hecho,
      items: [
        'Estrellas, gas y polvo, en un disco plano con brazos espirales y una barra central.',
        'Alrededor del disco hay un halo con estrellas viejas y cúmulos globulares.',
        'La mayor parte de su masa es materia oscura: no se ve, pero se nota por cómo hace girar a las estrellas.',
      ],
    },
    {
      clave: 'exploracion', titulo: T.explo,
      filas: [
        ['1610', 'Galileo apunta su telescopio a la franja de luz y descubre que está hecha de muchísimas estrellas.'],
        ['1925', 'Edwin Hubble demuestra que Andrómeda es otra galaxia: la Vía Láctea no es todo el universo.'],
        ['2013', 'Gaia (ESA): midió la posición y el movimiento de casi 2.000 millones de estrellas hasta 2025, el mapa más preciso de nuestra galaxia.'],
      ],
    },
    {
      clave: 'cielo', titulo: T.cielo,
      items: [
        'Se ve a simple vista desde un lugar oscuro, lejos de las luces de la ciudad: una franja blanquecina que cruza el cielo.',
        'Desde el hemisferio sur se ve la parte más brillante, la del centro, en las noches de invierno.',
        'También desde el sur se ven las Nubes de Magallanes: dos galaxias chicas que acompañan a la nuestra y no se ven desde Europa.',
      ],
    },
    {
      clave: 'idea', titulo: T.idea,
      texto: 'Si contaras sus estrellas a una por segundo, sin parar nunca, tardarías más de 3.000 años. Y eso con la estimación más baja.',
    },
  ],
};

for (const [id, secciones] of Object.entries(SECCIONES)) {
  const ficha = CUERPOS[id] || GALAXIA[id];
  if (ficha) ficha.secciones = secciones;
}

// Orden de los planetas desde el Sol (para recorridos, comparador y desafío).
export const PLANETAS = ['mercurio', 'venus', 'tierra', 'marte', 'jupiter', 'saturno', 'urano', 'neptuno'];

/** Hitos de la exploración espacial para la línea de tiempo de aprender.js. */
export const HITOS = [
  [1957, 'Sputnik 1', 'El primer satélite artificial (URSS).'],
  [1961, 'Yuri Gagarin', 'El primer ser humano en el espacio, a bordo de Vostok 1.'],
  [1962, 'Mariner 2', 'El primer sobrevuelo exitoso de otro planeta: Venus.'],
  [1965, 'Mariner 4', 'Las primeras fotos de cerca de Marte.'],
  [1969, 'Apolo 11', 'Neil Armstrong y Buzz Aldrin caminan sobre la Luna.'],
  [1970, 'Venera 7', 'La primera nave en transmitir desde la superficie de otro planeta: Venus.'],
  [1971, 'Mariner 9', 'La primera nave en orbitar otro planeta: Marte.'],
  [1974, 'Mariner 10', 'La primera visita a Mercurio.'],
  [1977, 'Voyager 1 y 2', 'Despegan las dos naves que recorrerían los planetas gigantes.'],
  [1986, 'Voyager 2 en Urano', 'La única visita que tuvo Urano.'],
  [1989, 'Voyager 2 en Neptuno', 'La única visita que tuvo Neptuno.'],
  [1990, 'Hubble', 'El telescopio espacial empieza a observar.'],
  [1995, 'Galileo', 'La primera nave en orbitar Júpiter.'],
  [1997, 'Sojourner', 'El primer vehículo con ruedas en Marte.'],
  [2004, 'Cassini', 'Entra en órbita de Saturno; en 2005 su sonda Huygens baja a Titán.'],
  [2011, 'MESSENGER', 'La primera nave en orbitar Mercurio.'],
  [2012, 'Voyager 1', 'El primer objeto humano en salir al espacio interestelar.'],
  [2015, 'New Horizons', 'El primer sobrevuelo de Plutón.'],
  [2016, 'Juno', 'Llega a Júpiter para estudiar su interior.'],
  [2019, "Chang'e 4", 'El primer alunizaje en la cara oculta de la Luna.'],
  [2021, 'Perseverance e Ingenuity', 'Rover en Marte y el primer vuelo con motor en otro planeta.'],
  [2021, 'Telescopio Webb', 'Despega el telescopio espacial más grande de la historia.'],
  [2022, 'DART', 'Una nave choca contra un asteroide y cambia su órbita a propósito.'],
  [2024, "Chang'e 6", 'Trae las primeras muestras de la cara oculta de la Luna.'],
];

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
