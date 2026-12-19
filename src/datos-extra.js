// datos-extra.js — fichas de cuerpos nuevos del Sistema Solar (lunas, cinturones, planetas enanos, cometa).
// main.js las suma a CUERPOS al arrancar, así ficha.js y los helpers de datos.js las ven igual que al resto.
// Mismo formato que CUERPOS en datos.js.
//
// Fuentes: NASA Science (páginas de cada luna, de Ceres, Plutón, el cinturón de asteroides,
// el de Kuiper y el cometa Halley), NASA Planetary Fact Sheets (Plutón) y JPL Small-Body Database.
// volumen_relativo = (diámetro / 12.742 km)³; gravedad_relativa = g / 9,81 m/s².
// Los valores orbitales en `secciones` son medios.

const lunaDe = (planeta) => ({ clave: "orbita", titulo: `Su órbita alrededor de ${planeta}` });

export const CUERPOS_EXTRA = {
  // ---------------------------------------------------------------- lunas de Júpiter
  io: {
    nombre: "Ío",
    tipo: "Luna de Júpiter",
    resumen:
      "El mundo con más actividad volcánica del Sistema Solar. La gravedad de Júpiter lo estira y lo aprieta en cada vuelta, y ese roce lo calienta por dentro hasta derretir roca.",
    datos: { diametro_km: 3643, temp_media_c: -130, gravedad_relativa: 0.183, volumen_relativo: 0.023 },
    curiosidades: [
      "Tiene más de 400 volcanes activos; algunos lanzan columnas de azufre a cientos de kilómetros de altura.",
      "Sus colores amarillos, naranjas y rojos vienen de distintos compuestos de azufre.",
      "Ío, Europa y Ganímedes están en resonancia: mientras Ganímedes da 1 vuelta, Europa da 2 e Ío da 4. Mirá cómo se alinean.",
      "Galileo Galilei descubrió las cuatro lunas grandes de Júpiter en enero de 1610: fue la primera prueba de que no todo gira alrededor de la Tierra.",
    ],
    secciones: [{ ...lunaDe("Júpiter"), filas: [["Distancia a Júpiter", "421.700 km"], ["Una vuelta", "1,77 días"]] }],
    color: "#D8BF55",
  },
  europa: {
    nombre: "Europa",
    tipo: "Luna de Júpiter",
    resumen:
      "Una luna cubierta de hielo con un océano de agua salada escondido debajo. Es uno de los lugares más prometedores para buscar vida fuera de la Tierra.",
    datos: { diametro_km: 3122, temp_media_c: -160, gravedad_relativa: 0.134, volumen_relativo: 0.015 },
    curiosidades: [
      "Su océano podría tener el doble de agua que todos los océanos de la Tierra juntos.",
      "Las líneas rojizas que la cruzan son grietas en la corteza de hielo.",
      "Es un poco más chica que nuestra Luna.",
      "La sonda Europa Clipper de NASA despegó en octubre de 2024 y llega a Júpiter en 2030 para estudiarla de cerca.",
    ],
    secciones: [{ ...lunaDe("Júpiter"), filas: [["Distancia a Júpiter", "671.100 km"], ["Una vuelta", "3,55 días"]] }],
    color: "#D9CCB2",
  },
  ganimedes: {
    nombre: "Ganímedes",
    tipo: "Luna de Júpiter",
    resumen:
      "La luna más grande del Sistema Solar: es más grande que el planeta Mercurio. Mezcla zonas oscuras y antiguas con otras más claras y surcadas.",
    datos: { diametro_km: 5268, temp_media_c: -160, gravedad_relativa: 0.146, volumen_relativo: 0.071 },
    curiosidades: [
      "Es la única luna conocida con campo magnético propio, y por eso tiene auroras.",
      "Bajo su superficie habría un océano de agua salada.",
      "La misión JUICE de la Agencia Espacial Europea, lanzada en 2023, va a quedar en órbita a su alrededor.",
    ],
    secciones: [{ ...lunaDe("Júpiter"), filas: [["Distancia a Júpiter", "1.070.400 km"], ["Una vuelta", "7,15 días"]] }],
    color: "#8A7E72",
  },
  calisto: {
    nombre: "Calisto",
    tipo: "Luna de Júpiter",
    resumen:
      "Una de las superficies con más cráteres del Sistema Solar. Casi no cambió en miles de millones de años: es como un registro de los impactos del pasado.",
    datos: { diametro_km: 4821, temp_media_c: -139, gravedad_relativa: 0.126, volumen_relativo: 0.054 },
    curiosidades: [
      "Es casi del tamaño de Mercurio.",
      "Los puntos claros son cráteres: los impactos dejaron al descubierto hielo limpio.",
      "Es la más lejana de las cuatro lunas galileanas y la única que no está en resonancia con las otras.",
    ],
    secciones: [{ ...lunaDe("Júpiter"), filas: [["Distancia a Júpiter", "1.882.700 km"], ["Una vuelta", "16,7 días"]] }],
    color: "#6C5E4F",
  },

  // ---------------------------------------------------------------- luna de Saturno
  titan: {
    nombre: "Titán",
    tipo: "Luna de Saturno",
    resumen:
      "La luna más grande de Saturno y la única del Sistema Solar con una atmósfera espesa. Tiene ríos, lagos y mares, pero de metano y etano líquidos.",
    datos: { diametro_km: 5150, temp_media_c: -179, gravedad_relativa: 0.138, volumen_relativo: 0.066 },
    curiosidades: [
      "Su atmósfera es sobre todo nitrógeno, como la nuestra, y la presión en la superficie es un 60 % mayor que en la Tierra.",
      "En 2005 la sonda Huygens bajó en paracaídas y se posó en su superficie: es el aterrizaje más lejano que se hizo.",
      "La misión Dragonfly de NASA va a mandar un dron que vuele de un lugar a otro de Titán.",
      "Es la segunda luna más grande del Sistema Solar, después de Ganímedes.",
    ],
    secciones: [{ ...lunaDe("Saturno"), filas: [["Distancia a Saturno", "1.221.870 km"], ["Una vuelta", "15,9 días"]] }],
    color: "#CF9644",
  },

  // ---------------------------------------------------------------- lunas de Marte
  fobos: {
    nombre: "Fobos",
    tipo: "Luna de Marte",
    resumen:
      "La más grande y cercana de las dos lunas de Marte: una roca oscura y llena de cráteres que gira a solo 6.000 km sobre la superficie marciana.",
    datos: { diametro_km: 22.2, volumen_relativo: 5.3e-9 },
    curiosidades: [
      "Da tres vueltas a Marte por día marciano: desde Marte se la ve salir por el oeste y ponerse por el este.",
      "Se acerca a Marte cerca de 1,8 metros por siglo. En unos 50 millones de años va a chocar o romperse en un anillo.",
      "Mide 27 × 22 × 18 km: no tiene gravedad suficiente para ser redonda.",
      "Su nombre significa \"miedo\" en griego; Deimos, \"terror\". Las descubrió Asaph Hall en 1877.",
    ],
    secciones: [{ ...lunaDe("Marte"), filas: [["Distancia al centro de Marte", "9.376 km"], ["Una vuelta", "7 h 39 min"]] }],
    color: "#7E746A",
  },
  deimos: {
    nombre: "Deimos",
    tipo: "Luna de Marte",
    resumen:
      "La más chica y lejana de las lunas de Marte. Como Fobos, sería un asteroide capturado o un pedazo de un gran impacto contra Marte.",
    datos: { diametro_km: 12.4, volumen_relativo: 9.4e-10 },
    curiosidades: [
      "Mide unos 15 × 12 × 11 km.",
      "Su superficie está cubierta de un polvo suelto que tapa la mayoría de sus cráteres.",
      "Tarda 30 horas en dar una vuelta a Marte, un poco más que el día marciano.",
    ],
    secciones: [{ ...lunaDe("Marte"), filas: [["Distancia al centro de Marte", "23.463 km"], ["Una vuelta", "30,3 h"]] }],
    color: "#8D8379",
  },

  // ---------------------------------------------------------------- planetas enanos
  ceres: {
    nombre: "Ceres",
    tipo: "Planeta enano",
    resumen:
      "El objeto más grande del cinturón de asteroides y el único planeta enano de la parte interna del Sistema Solar. Tiene hielo y sales, y quizás agua líquida bajo la superficie.",
    datos: {
      diametro_km: 940, distancia_sol_millones_km: 413.7, rotacion_horas: 9.07, anio_dias: 1680,
      temp_media_c: -105, gravedad_relativa: 0.029, volumen_relativo: 0.0004,
    },
    curiosidades: [
      "Lo descubrió Giuseppe Piazzi el 1 de enero de 1801: fue el primer asteroide encontrado.",
      "Tiene cerca de la cuarta parte de toda la masa del cinturón de asteroides.",
      "Las manchas brillantes del cráter Occator son sales que subieron desde adentro.",
      "La sonda Dawn de NASA lo estudió en órbita entre 2015 y 2018.",
    ],
    secciones: [{ clave: "orbita", titulo: "Su órbita", filas: [["Distancia media al Sol", "2,77 UA"], ["Excentricidad", "0,08"], ["Inclinación", "10,6°"]] }],
    color: "#8D8A86",
  },
  pluton: {
    nombre: "Plutón",
    tipo: "Planeta enano",
    resumen:
      "Fue el noveno planeta hasta 2006, cuando pasó a ser un planeta enano. Es un mundo helado del cinturón de Kuiper, con montañas de hielo de agua y glaciares de nitrógeno.",
    datos: {
      diametro_km: 2377, distancia_sol_millones_km: 5906.4, rotacion_horas: -153.3, anio_dias: 90560,
      temp_media_c: -225, lunas: 5, gravedad_relativa: 0.063, volumen_relativo: 0.0065,
    },
    curiosidades: [
      "La zona clara con forma de corazón se llama Tombaugh Regio, por Clyde Tombaugh, que descubrió Plutón en 1930.",
      "Su órbita está inclinada 17° y es tan estirada que entre 1979 y 1999 estuvo más cerca del Sol que Neptuno.",
      "Desde que lo descubrieron no llegó a dar ni media vuelta al Sol: su año dura 248 años terrestres.",
      "La sonda New Horizons pasó cerca el 14 de julio de 2015 y sacó las primeras fotos de su superficie.",
      "Su luna más grande, Caronte, mide la mitad que Plutón.",
    ],
    secciones: [{ clave: "orbita", titulo: "Su órbita", filas: [["Distancia media al Sol", "39,5 UA"], ["Más cerca (perihelio)", "29,7 UA"], ["Más lejos (afelio)", "49,3 UA"], ["Inclinación", "17,1°"]] }],
    color: "#C9A888",
  },

  // ---------------------------------------------------------------- cinturones
  cinturon: {
    nombre: "Cinturón de asteroides",
    tipo: "Región del Sistema Solar",
    resumen:
      "Una región entre Marte y Júpiter donde giran más de un millón de asteroides conocidos: rocas que sobraron de la formación de los planetas, hace unos 4.600 millones de años.",
    datos: { distancia_sol_millones_km: 400 },
    curiosidades: [
      "Si juntaras todos los asteroides del cinturón, tendrían menos masa que nuestra Luna.",
      "Aunque en las películas parece un enjambre, los asteroides están tan separados que las sondas lo cruzan sin problemas.",
      "La gravedad de Júpiter no dejó que estas rocas se juntaran para formar un planeta.",
      "Fijate que hay franjas casi vacías: son los huecos de Kirkwood, donde un asteroide daría justo 3, 5/2 o 2 vueltas por cada vuelta de Júpiter, y los empujones repetidos de Júpiter lo sacan de ahí.",
    ],
    secciones: [
      { clave: "datos", titulo: "En números", filas: [["Distancia al Sol", "de 2,2 a 3,2 UA"], ["Asteroides conocidos", "más de un millón"], ["El más grande", "Ceres, 940 km"]] },
      { clave: "kepler", titulo: "Más lento cuanto más lejos", texto: "Cada puntito gira a su propio ritmo: los de la parte interna dan la vuelta más rápido que los de afuera. Es la tercera ley de Kepler, la misma que hace que Mercurio corra y Neptuno se arrastre." },
    ],
    color: "#BFAE94",
  },
  kuiper: {
    nombre: "Cinturón de Kuiper",
    tipo: "Región del Sistema Solar",
    resumen:
      "Una región helada con forma de rosquilla, más allá de Neptuno, llena de cuerpos de hielo y roca. Ahí viven Plutón y otros planetas enanos, y de ahí vienen muchos cometas.",
    datos: { distancia_sol_millones_km: 6000 },
    curiosidades: [
      "Podría haber cientos de miles de objetos helados de más de 100 km.",
      "Además de Plutón, ahí están los planetas enanos Haumea, Makemake y Eris (este último, en la zona dispersa).",
      "El 1 de enero de 2019 New Horizons pasó junto a Arrokoth, el objeto más lejano visitado por una nave.",
      "Lleva el nombre de Gerard Kuiper, que en 1951 propuso que existía.",
    ],
    secciones: [
      { clave: "datos", titulo: "En números", filas: [["Distancia al Sol", "de 30 a 50 UA"], ["Objeto más conocido", "Plutón"]] },
    ],
    color: "#92A8CC",
  },

  // ---------------------------------------------------------------- cometa
  halley: {
    nombre: "Cometa Halley",
    tipo: "Cometa de período corto (1P/Halley)",
    resumen:
      "El cometa más famoso: vuelve cada 75 o 76 años y se puede ver a simple vista. Es una bola de hielo y polvo que, al acercarse al Sol, se calienta y suelta gas y polvo que forman su cabellera y sus colas.",
    datos: { anio_dias: 27510 },
    curiosidades: [
      "La cola no queda atrás del movimiento: siempre apunta en dirección contraria al Sol, porque la empujan el viento solar y la luz.",
      "Tiene dos colas: una azulada de gas (iones) bien recta y otra blanquecina de polvo, más ancha y curvada. Mirá las dos en la animación.",
      "Edmond Halley calculó que era el mismo cometa que volvía y predijo su regreso para 1758. Acertó, aunque no llegó a verlo.",
      "Su núcleo mide unos 15 × 8 km y es de los objetos más oscuros del Sistema Solar: refleja apenas el 4 % de la luz.",
      "Pasó por última vez en 1986, cuando la sonda Giotto lo fotografió de cerca. Vuelve en 2061. Probá el botón «Halley, 2061» del panel de capas.",
      "Los restos que deja forman dos lluvias de meteoros: las Eta Acuáridas (mayo) y las Oriónidas (octubre).",
    ],
    secciones: [
      { clave: "orbita", titulo: "Su órbita", filas: [["Más cerca del Sol", "0,59 UA (entre Mercurio y Venus)"], ["Más lejos del Sol", "35 UA (más allá de Neptuno)"], ["Excentricidad", "0,967"], ["Sentido", "Al revés que los planetas (retrógrado)"]] },
      { clave: "kepler", titulo: "La segunda ley de Kepler", texto: "En una órbita tan estirada se nota mucho: cerca del Sol el cometa pasa como una bala y lejos se arrastra durante décadas. Barre áreas iguales en tiempos iguales." },
    ],
    color: "#7FC4D8",
  },
};
