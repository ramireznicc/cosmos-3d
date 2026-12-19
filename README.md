# Cosmos

De la Vía Láctea al Sistema Solar, en 3D e interactivo. Tocá cada planeta para aprender sobre él.

**👉 Probalo acá: https://ramireznicc.github.io/cosmos-3d/**

- **Galaxia:** partículas generadas en `src/galaxia.js` (escala 1 unidad = 1.000 años luz).
- **Sistema Solar:** modelado en Blender (`blender/build_solar.py`; en Blender: `exec(open(ruta).read()); build_all(); exportar()`) y exportado a `public/models/sistema_solar.glb`.
- **Fichas:** `src/datos.js` (datos de la NASA, en español).

## Correrlo

Cualquier servidor estático sirve, por ejemplo:

```
python -m http.server 8002
```

y abrir http://localhost:8002

## Créditos

- Texturas de planetas: [Solar System Scope](https://www.solarsystemscope.com/textures/) (CC BY 4.0)
- Datos: NASA Planetary Fact Sheet
- three.js
