// datos-galaxia.js — fichas de los marcadores nuevos de la Vía Láctea.
// main.js las suma a GALAXIA al arrancar (Object.assign). Mismo formato que GALAXIA en datos.js:
//   { nombre, tipo, resumen, datos{}, curiosidades[], color, secciones?[] }
// Las posiciones en el mapa están en galaxia.js (DEF_MARCADORES), calculadas con la
// longitud y latitud galácticas reales de cada objeto y su distancia al Sol.
// Fuentes: páginas de NASA (science.nasa.gov, Hubble, Webb, Chandra) y ESA/Hubble.
// Donde las fuentes no coinciden, la ficha lo dice.

const MAPA = (texto) => ({ clave: 'mapa', titulo: 'En este mapa', texto });

export const GALAXIA_EXTRA = {
  nebulosa_quilla: {
    nombre: 'Nebulosa de la Quilla',
    tipo: 'Nebulosa de emisión',
    color: '#ff8a7a',
    resumen:
      'Una de las nubes de gas más grandes y brillantes de la Vía Láctea, en el brazo de Sagitario. Adentro nacen estrellas gigantes, y ahí vive Eta Carinae, una de las estrellas más masivas que se conocen.',
    datos: {
      catalogo: 'NGC 3372',
      distancia_anios_luz: 7500,
      constelacion: 'Carina (la Quilla)',
      tipo: 'Región de formación estelar',
    },
    curiosidades: [
      'Es cuatro veces más grande que la Nebulosa de Orión, aunque está mucho más lejos.',
      'Los "Acantilados Cósmicos" de una de las primeras imágenes del telescopio James Webb (2022) son un borde de esta nebulosa.',
      'Desde la Argentina se ve muy bien a simple vista, en la franja de la Vía Láctea del cielo austral.',
      'Eta Carinae tuvo una erupción enorme en la década de 1840 y llegó a ser una de las estrellas más brillantes del cielo.',
    ],
    secciones: [MAPA('Está en el brazo de Sagitario, el brazo que queda "hacia adentro" del Sol, a unos 7.500 años luz.')],
  },

  nebulosa_cangrejo: {
    nombre: 'Nebulosa del Cangrejo',
    tipo: 'Resto de supernova',
    color: '#9fd3ff',
    resumen:
      'Lo que quedó de una estrella que explotó. La explosión se vio desde la Tierra en el año 1054: astrónomos chinos la anotaron como una "estrella invitada" que se veía incluso de día.',
    datos: {
      catalogo: 'M1',
      distancia_anios_luz: 6500,
      diametro_anios_luz: 11,
      constelacion: 'Tauro',
      tipo: 'Resto de supernova con púlsar',
    },
    curiosidades: [
      'En el centro hay un púlsar: una estrella de neutrones del tamaño de una ciudad que gira unas 30 veces por segundo.',
      'La nube sigue creciendo: se expande a más de 1.500 km por segundo.',
      'Fue el primer objeto del catálogo de Charles Messier, por eso se llama M1.',
    ],
    secciones: [MAPA('Está hacia el anticentro galáctico (del lado opuesto al centro), en el brazo de Perseo.')],
  },

  pleyades: {
    nombre: 'Las Pléyades',
    tipo: 'Cúmulo abierto',
    color: '#a9c8ff',
    resumen:
      'Un grupo de estrellas jóvenes y azules que nacieron juntas. Es uno de los cúmulos más cercanos y fáciles de ver: en la Argentina se lo conoce como "las Siete Cabrillas".',
    datos: {
      catalogo: 'M45',
      distancia_anios_luz: 444,
      edad_millones_anios: 100,
      constelacion: 'Tauro',
      tipo: 'Cúmulo estelar abierto',
    },
    curiosidades: [
      'Tiene más de mil estrellas, pero a simple vista se distinguen unas seis o siete.',
      'Sus estrellas tienen unos 100 millones de años: cuando nacieron, en la Tierra todavía había dinosaurios.',
      'La nube azulada que se ve en las fotos es polvo que el cúmulo está atravesando, no los restos de su nacimiento.',
      'En japonés se llaman Subaru: el logo de esa marca de autos son las Pléyades.',
    ],
    secciones: [MAPA('Está a solo 444 años luz del Sol: con la galaxia entera a la vista, queda pegada al marcador del Sol. Acercate para separarlas.')],
  },

  omega_centauri: {
    nombre: 'Omega Centauri',
    tipo: 'Cúmulo globular',
    color: '#ffd9a0',
    resumen:
      'El cúmulo globular más grande y brillante de la Vía Láctea: una bola de unos 10 millones de estrellas muy viejas, que flota por encima del disco de la galaxia.',
    datos: {
      catalogo: 'NGC 5139',
      distancia_anios_luz: 17000,
      diametro_anios_luz: 150,
      constelacion: 'Centauro',
      tipo: 'Cúmulo globular',
    },
    curiosidades: [
      'Se ve a simple vista desde el hemisferio sur, como una estrella borrosa.',
      'Tiene tantas estrellas y tan variadas que podría ser el núcleo de una galaxia chica que la Vía Láctea se "comió".',
      'En 2024, el telescopio Hubble encontró en su centro señales de un agujero negro de masa intermedia.',
    ],
    secciones: [
      MAPA('Está fuera del plano del disco, en el halo: el marcador queda por arriba de las estrellas del disco.'),
      { clave: 'fuentes', titulo: 'Sobre la distancia', texto: 'Las páginas de NASA dan entre 15.000 y 18.000 años luz según la medición; acá usamos 17.000.' },
    ],
  },

  cygnus_x1: {
    nombre: 'Cygnus X-1',
    tipo: 'Agujero negro estelar',
    color: '#c7a4ff',
    resumen:
      'Uno de los primeros agujeros negros descubiertos. Le roba gas a una estrella supergigante azul que gira a su alrededor, y ese gas, al caer, brilla en rayos X.',
    datos: {
      distancia_anios_luz: 7200,
      constelacion: 'El Cisne',
      tipo: 'Sistema binario con agujero negro',
    },
    curiosidades: [
      'Se descubrió como fuente de rayos X en 1964, con instrumentos llevados en cohetes.',
      'Stephen Hawking le apostó a Kip Thorne que no era un agujero negro, y en 1990 reconoció que había perdido.',
      'Su compañera es una estrella supergigante que tarda 5,6 días en dar una vuelta alrededor del agujero negro.',
    ],
    secciones: [
      { clave: 'masa', titulo: 'Masa', filas: [['Agujero negro', 'unas 21 masas solares'], ['Estrella compañera', 'unas 40 masas solares']] },
      { clave: 'fuentes', titulo: 'Sobre los números', texto: 'Una medición de 2021 con radiotelescopios lo ubicó a unos 7.200 años luz y con 21 masas solares. Páginas más viejas de NASA dan unos 6.000 años luz y 15 masas solares.' },
    ],
  },

  betelgeuse: {
    nombre: 'Betelgeuse',
    tipo: 'Supergigante roja',
    color: '#ff9a5c',
    resumen:
      'La estrella rojiza del "hombro" de Orión. Es una supergigante roja tan grande que, puesta en lugar del Sol, llegaría más allá de la órbita de Marte. Algún día va a explotar como supernova.',
    datos: {
      distancia_anios_luz: 550,
      constelacion: 'Orión',
      tipo: 'Estrella supergigante roja',
    },
    curiosidades: [
      'Entre 2019 y 2020 se oscureció mucho: el Hubble mostró que había expulsado una nube de polvo que tapó parte de su luz.',
      'Fue la primera estrella, después del Sol, de la que se obtuvo una imagen de su superficie (Hubble, 1995).',
      'Cuando explote se va a ver muy brillante en el cielo durante semanas, pero estamos lo bastante lejos como para no correr peligro.',
      'Desde el hemisferio sur, Orión se ve "dado vuelta" y Betelgeuse queda abajo de las Tres Marías.',
    ],
    secciones: [
      { clave: 'fuentes', titulo: 'Sobre la distancia', texto: 'Es difícil de medir: las fuentes de NASA y ESA dan entre 550 y 750 años luz. Acá usamos la más reciente de NASA, unos 550.' },
    ],
  },

  nebulosa_aguila: {
    nombre: 'Nebulosa del Águila',
    tipo: 'Nebulosa de emisión',
    color: '#ffb36b',
    resumen:
      'Una nube de gas y polvo donde nacen estrellas. Adentro están los famosos Pilares de la Creación, columnas de gas fotografiadas por el Hubble en 1995 y por el James Webb en 2022.',
    datos: {
      catalogo: 'M16',
      distancia_anios_luz: 6500,
      constelacion: 'Serpiente',
      tipo: 'Región de formación estelar',
    },
    curiosidades: [
      'El pilar más alto mide unos 4 años luz: casi la distancia del Sol a la estrella más cercana.',
      'Dentro de los pilares hay estrellas naciendo, escondidas por el polvo; el Webb las ve con luz infrarroja.',
      'Las estrellas jóvenes y calientes de alrededor van "erosionando" los pilares con su radiación.',
    ],
    secciones: [MAPA('Está hacia el centro galáctico, en el brazo de Sagitario.')],
  },

  nube_grande_magallanes: {
    nombre: 'Gran Nube de Magallanes',
    tipo: 'Galaxia satélite',
    color: '#bfe3ff',
    resumen:
      'Una galaxia chica que gira alrededor de la Vía Láctea. Desde el hemisferio sur se ve a simple vista como una nube de luz separada de la franja de la Vía Láctea: desde la Argentina se ve en noches oscuras casi todo el año.',
    datos: {
      distancia_anios_luz: 160000,
      diametro_anios_luz: 14000,
      constelacion: 'Dorado y Mesa',
      tipo: 'Galaxia enana irregular',
    },
    curiosidades: [
      'Es la galaxia más fácil de ver a simple vista desde la Argentina.',
      'En 1987 explotó ahí la supernova 1987A, la más cercana vista desde la invención del telescopio.',
      'Contiene la Nebulosa de la Tarántula, la región de formación de estrellas más activa del Grupo Local.',
      'Los pueblos del sur la conocían mucho antes que Magallanes: el nombre viene de los cronistas de su viaje de 1519.',
    ],
    secciones: [MAPA('Está fuera del disco, a 160.000 años luz, del lado sur del plano galáctico. Alejá la cámara para verla.')],
  },

  nube_pequena_magallanes: {
    nombre: 'Pequeña Nube de Magallanes',
    tipo: 'Galaxia satélite',
    color: '#d6e8ff',
    resumen:
      'La hermana menor de la Gran Nube: otra galaxia enana que acompaña a la Vía Láctea. Se ve a simple vista desde el hemisferio sur, cerca de la Gran Nube.',
    datos: {
      distancia_anios_luz: 200000,
      diametro_anios_luz: 7000,
      constelacion: 'Tucán',
      tipo: 'Galaxia enana irregular',
    },
    curiosidades: [
      'Las dos Nubes están unidas por un puente de gas, el Puente Magallánico.',
      'Estudiando estrellas variables de esta galaxia, Henrietta Leavitt encontró en 1912 una forma de medir distancias en el universo.',
      'Al lado, en el cielo, se ve 47 Tucanae, un gran cúmulo globular que en realidad pertenece a la Vía Láctea.',
    ],
    secciones: [MAPA('Está fuera del disco, a unos 200.000 años luz, más al sur que la Gran Nube.')],
  },

  andromeda: {
    nombre: 'Galaxia de Andrómeda',
    tipo: 'Galaxia espiral',
    color: '#f3d9b0',
    resumen:
      'La galaxia grande más cercana a la nuestra: una espiral parecida a la Vía Láctea, a 2,5 millones de años luz. Es de lo más lejano que se puede ver a simple vista.',
    datos: {
      catalogo: 'M31',
      distancia_anios_luz: 2500000,
      constelacion: 'Andrómeda',
      tipo: 'Galaxia espiral',
    },
    curiosidades: [
      'La luz que ves hoy salió de Andrómeda hace 2,5 millones de años, cuando en la Tierra recién aparecían los primeros humanos.',
      'Se acerca a la Vía Láctea a unos 110 km por segundo; dentro de unos miles de millones de años las dos podrían chocar y fusionarse.',
      'En 1923, Edwin Hubble estudió sus estrellas variables y demostró que era otra galaxia, no una nube dentro de la nuestra.',
      'Desde la Argentina se ve baja sobre el horizonte norte, en noches de primavera.',
    ],
    secciones: [MAPA('Está en la dirección correcta pero no a escala: a su distancia real quedaría más de diez veces más lejos que el lugar donde la dibujamos.')],
  },
};
