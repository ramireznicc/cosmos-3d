// app.js — estado y API compartidos entre módulos (sin dependencias).
//
// main.js completa las funciones al arrancar. Los demás módulos (recorrido,
// aprender, etc.) importan `app` y usan esto en vez de tocar main.js:
//
//   app.modo            "galaxia" | "sistema"
//   app.focoId          id del cuerpo seleccionado (o null)
//   app.velocidad       multiplicador de tiempo (0 = pausa)
//   app.seleccionar(id) vuela al cuerpo/marcador y abre su ficha
//   app.entrarAlSistema() / app.salirALaGalaxia() / app.verTodo()
//   app.setVelocidad(n)
//   app.mostrarFicha(ficha, id) / app.cerrarFicha()
//   app.volar(posVector3, targetVector3, segundos, alFinal?)
//   app.three = { THREE, camera, controls, renderer }
//   app.sistema, app.galaxia   (cuando están listos)
//
// Eventos (app.on(nombre, cb)):
//   "listo"          el Sistema Solar terminó de cargar
//   "modo"    (m)    cambió de escena
//   "seleccion" (id) se seleccionó un cuerpo o marcador
//   "ficha-cerrada"
//   "frame"   (dt)   cada cuadro, después de actualizar la escena

const oyentes = {};

export const app = {
  modo: "galaxia",
  focoId: null,
  velocidad: 1,
  on(evento, cb) {
    (oyentes[evento] ||= []).push(cb);
    return () => { oyentes[evento] = oyentes[evento].filter((f) => f !== cb); };
  },
  emit(evento, ...args) {
    for (const cb of oyentes[evento] || []) {
      try { cb(...args); } catch (e) { console.error(`[app:${evento}]`, e); }
    }
  },
};
