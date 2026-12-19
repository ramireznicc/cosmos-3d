"""Sistema Solar para el proyecto Cosmos.

Uso en Blender:  exec(open(r"D:/Nico/Documentos/guts/blender/cosmos/build_solar.py").read()); build_all()
Re-ejecutable: borra y reconstruye la coleccion "SistemaSolar".

Escala visual (no real):
  radio  = 0.9 * (R / R_tierra) ** 0.6     (Sol fijo en 5)
  orbita = 8 + 14 * sqrt(UA)
Nombres de objeto = id de la web (sol, mercurio, ..., luna). Las orbitas las anima la web.
"""
import bpy, bmesh, math
import numpy as np

TEX = "D:/Nico/Documentos/dev/cosmos-3d/public/textures/"
OUT_GLB = "D:/Nico/Documentos/dev/cosmos-3d/public/models/sistema_solar.glb"
BLEND = "D:/Nico/Documentos/guts/blender/cosmos/sistema_solar.blend"
COL = "SistemaSolar"

SOL_R = 5.0
# id, radio (Tierra=1), UA, inclinacion axial (grados), textura, angulo inicial en la orbita (grados)
PLANETAS = [
    ("mercurio", 0.383, 0.387,   0.03, "2k_mercury.jpg",            20),
    ("venus",    0.949, 0.723, 177.4,  "2k_venus_atmosphere.jpg",  130),
    ("tierra",   1.000, 1.000,  23.44, "2k_earth_daymap.jpg",      245),
    ("marte",    0.532, 1.524,  25.19, "2k_mars.jpg",               330),
    ("jupiter", 11.21,  5.203,   3.13, "2k_jupiter.jpg",            60),
    ("saturno",  9.45,  9.537,  26.73, "2k_saturn.jpg",            165),
    ("urano",    4.01, 19.19,   97.77, "2k_uranus.jpg",            285),
    ("neptuno",  3.88, 30.07,   28.32, "2k_neptune.jpg",            15),
]


def radio(r_tierra):
    return 0.9 * r_tierra ** 0.6


def dist(ua):
    return 8 + 14 * math.sqrt(ua)


# ---------------------------------------------------------------- utilidades
def _coleccion():
    col = bpy.data.collections.get(COL)
    if col:
        for o in list(col.all_objects):
            bpy.data.objects.remove(o, do_unlink=True)
    else:
        col = bpy.data.collections.new(COL)
        bpy.context.scene.collection.children.link(col)
    for m in list(bpy.data.meshes):
        if m.users == 0:
            bpy.data.meshes.remove(m)
    return col


def _img(name):
    return bpy.data.images.load(TEX + name, check_existing=True)


def _clouds_png():
    """Las nubes vienen en JPG sin alfa: generamos un PNG con alfa = brillo."""
    out = TEX + "2k_earth_clouds_alpha.png"
    src = _img("2k_earth_clouds.jpg")
    w, h = src.size
    px = np.empty(w * h * 4, dtype=np.float32)
    src.pixels.foreach_get(px)
    px = px.reshape(-1, 4)
    lum = px[:, :3].mean(axis=1)
    rgba = np.ones_like(px)
    rgba[:, 3] = np.clip(lum * 1.15, 0, 1)
    name = "2k_earth_clouds_alpha.png"
    im = bpy.data.images.get(name) or bpy.data.images.new(name, w, h, alpha=True)
    im.scale(w, h)
    im.pixels.foreach_set(rgba.ravel())
    im.filepath_raw = out
    im.file_format = "PNG"
    im.save()
    return im


def _mat(name, image, emissive=False, alpha=False, rough=0.9, emit_strength=1.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = image
    nt.links.new(bsdf.outputs[0], out.inputs[0])
    if emissive:
        bsdf.inputs["Base Color"].default_value = (0, 0, 0, 1)
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = emit_strength
    else:
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    if alpha:
        nt.links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
        try:
            m.surface_render_method = "BLENDED"
        except Exception:
            pass
        m.blend_method = "BLEND" if hasattr(m, "blend_method") else None
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = 0.0
    return m


def _esfera(name, r, col, mat, segs=96, rings=48):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bm.loops.layers.uv.new("UVMap")   # sin esta capa, calc_uvs no genera UVs
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=r, calc_uvs=True)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    col.objects.link(ob)
    me.materials.append(mat)
    return ob


def _anillo(name, r_in, r_out, col, mat=None, segs=256, color=None):
    """Corona plana en XY. UV: u = radial (0 adentro, 1 afuera), v = angulo."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    inner, outer = [], []
    for i in range(segs):
        a = 2 * math.pi * i / segs
        c, s = math.cos(a), math.sin(a)
        inner.append(bm.verts.new((r_in * c, r_in * s, 0)))
        outer.append(bm.verts.new((r_out * c, r_out * s, 0)))
    for i in range(segs):
        j = (i + 1) % segs
        f = bm.faces.new((inner[i], outer[i], outer[j], inner[j]))
        v0, v1 = i / segs, (i + 1) / segs
        for loop, (u, v) in zip(f.loops, ((0, v0), (1, v0), (1, v1), (0, v1))):
            loop[uv].uv = (u, v)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    col.objects.link(ob)
    if mat:
        me.materials.append(mat)
    return ob


def _mat_color(name, rgb, strength=1.0, alpha=1.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (0, 0, 0, 1)
    b.inputs["Emission Color"].default_value = (*rgb, 1)
    b.inputs["Emission Strength"].default_value = strength
    b.inputs["Alpha"].default_value = alpha
    if alpha < 1:
        try:
            m.surface_render_method = "BLENDED"
        except Exception:
            pass
    return m


# ---------------------------------------------------------------- escena
def build_all():
    col = _coleccion()
    raiz = bpy.data.objects.new("SistemaSolar", None)
    col.objects.link(raiz)

    # Sol
    sol = _esfera("sol", SOL_R, col, _mat("M_sol", _img("2k_sun.jpg"), emissive=True, emit_strength=2.5), 128, 64)
    sol.parent = raiz
    sol.visible_shadow = False   # la luz puntual esta adentro del Sol

    mat_orbita = _mat_color("M_orbita", (0.35, 0.45, 0.65), strength=0.6, alpha=0.35)

    for pid, r_t, ua, tilt, tex, ang in PLANETAS:
        r = radio(r_t)
        d = dist(ua)
        a = math.radians(ang)
        # pivote = centro del planeta (sin inclinacion), la web lo mueve en la orbita
        piv = bpy.data.objects.new(pid + "_sistema", None)
        col.objects.link(piv)
        piv.parent = raiz
        piv.location = (d * math.cos(a), d * math.sin(a), 0)
        piv.empty_display_size = r * 1.5

        p = _esfera(pid, r, col, _mat("M_" + pid, _img(tex), rough=0.95 if pid != "venus" else 0.7))
        p.parent = piv
        p.rotation_euler = (math.radians(tilt), 0, 0)

        orb = _anillo("orbita_" + pid, d - 0.02, d + 0.02, col, mat_orbita, segs=256)
        orb.parent = raiz

        if pid == "tierra":
            nub = _esfera("tierra_nubes", r * 1.012, col,
                          _mat("M_nubes", _clouds_png(), alpha=True, rough=1.0))
            nub.parent = p
            luna = _esfera("luna", radio(0.273), col, _mat("M_luna", _img("2k_moon.jpg")))
            luna.parent = piv
            luna.location = (2.5, 0, 0.0)
            _anillo("orbita_luna", 2.49, 2.51, col, mat_orbita, segs=128).parent = piv

        if pid == "saturno":
            ring = _anillo("saturno_anillos", r * 1.24, r * 2.27, col,
                           _mat("M_anillos", _img("2k_saturn_ring_alpha.png"), alpha=True, rough=1.0))
            ring.parent = p   # hereda la inclinacion de Saturno

    _luces_y_mundo()
    _camara()
    return col


def _luces_y_mundo():
    sc = bpy.context.scene
    for o in [o for o in bpy.data.objects if o.type == "LIGHT" and o.name.startswith("Luz_Sol")]:
        bpy.data.objects.remove(o, do_unlink=True)
    ld = bpy.data.lights.new("Luz_Sol", "POINT")
    ld.energy = 1.0e5
    ld.shadow_soft_size = SOL_R
    luz = bpy.data.objects.new("Luz_Sol", ld)
    sc.collection.objects.link(luz)

    w = sc.world or bpy.data.worlds.new("World")
    sc.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    env = nt.nodes.new("ShaderNodeTexEnvironment")
    env.image = _img("2k_stars_milky_way.jpg")
    bg.inputs["Strength"].default_value = 0.35
    nt.links.new(env.outputs[0], bg.inputs[0])
    nt.links.new(bg.outputs[0], out.inputs[0])

    # quitar objetos del archivo por defecto
    for n in ("Cube", "Light"):
        o = bpy.data.objects.get(n)
        if o:
            bpy.data.objects.remove(o, do_unlink=True)


def _camara():
    sc = bpy.context.scene
    cam = bpy.data.objects.get("Camera")
    if not cam:
        cam = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera"))
        sc.collection.objects.link(cam)
    cam.data.lens = 28
    cam.data.clip_end = 1000
    cam.location = (0, -125, 70)
    cam.rotation_euler = (math.radians(61), 0, 0)
    sc.camera = cam
    sc.render.resolution_x, sc.render.resolution_y = 1600, 900
    try:
        sc.view_settings.view_transform = "AgX"
    except TypeError:
        pass


def camara_a(pid, dist_f=4.0):
    """Encuadra un cuerpo (para revisar de cerca)."""
    sc = bpy.context.scene
    bpy.context.view_layer.update()
    ob = bpy.data.objects[pid]
    c = ob.matrix_world.translation
    r = max(ob.dimensions) / 2
    cam = sc.camera
    from mathutils import Vector
    from mathutils import Matrix
    hacia_sol = (-c).normalized() if c.length > 0.01 else Vector((0, -1, 0))
    off = (Matrix.Rotation(math.radians(40), 3, "Z") @ hacia_sol + Vector((0, 0, 0.3))).normalized() * r * dist_f
    cam.location = c + off
    cam.rotation_euler = (c - cam.location).to_track_quat("-Z", "Y").to_euler()


def exportar():
    bpy.ops.object.select_all(action="DESELECT")
    for o in bpy.data.collections[COL].all_objects:
        o.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB, export_format="GLB", use_selection=True,
        export_apply=True, export_image_format="WEBP", export_image_quality=85,
        export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6,
        export_lights=False, export_cameras=False, export_extras=True,
    )
    import os
    return os.path.getsize(OUT_GLB)
