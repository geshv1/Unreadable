"""Antique brass clock on a dark marble table — built and rendered in Blender (Cycles), no external assets.

Run with a Python that has the `bpy` module (Blender 4.2 as a Python module):
    python clock_scene.py OUT_DIR FONT.ttf FRAMES.json [--samples 48] [--res 1440x1080]
FRAMES.json is a list of {"name": "...", "seconds": float, "jump": float, "cam": 0..1, "key": 0..1}
  seconds : clock time shown, in seconds after 10:09:00 (hands are placed from this)
  jump    : extra second-hand rotation in seconds (tick overshoot)
  cam     : camera move progress (0 = wide, 1 = close)
  key     : key-light level (1 = full; lower = the room dims)

Everything is made in code: case, bezel, aged enamel dial with craquelure, Roman numerals,
blued-steel hands, domed glass, marble table and wall. Materials are physically based
(metallic brass with wear and scratches, glass with real refraction), lit by area lights
so the metal reflects real light sources. Depth of field comes from the camera lens.
"""
import bpy, bmesh, json, math, sys
from mathutils import Vector

argv = sys.argv[1:]
OUT, FONT, FRAMES = argv[0], argv[1], json.load(open(argv[2]))
SAMPLES = int(argv[argv.index("--samples") + 1]) if "--samples" in argv else 48
RES = tuple(int(v) for v in (argv[argv.index("--res") + 1] if "--res" in argv else "1440x1080").split("x"))

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = SAMPLES
sc.cycles.use_adaptive_sampling = True
sc.cycles.use_denoising = True
sc.cycles.denoiser = "OPENIMAGEDENOISE"
sc.cycles.max_bounces = 8; sc.cycles.glossy_bounces = 4; sc.cycles.transmission_bounces = 6
sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False
sc.cycles.blur_glossy = 1.0
sc.render.resolution_x, sc.render.resolution_y = RES
sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_depth = "16"
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.view_settings.exposure = -0.6
sc.render.film_transparent = False

# ---------- helpers ----------
def node_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    return m, nt, out

def N(nt, kind, **kw):
    n = nt.nodes.new(kind)
    for k, v in kw.items():
        if k in n.inputs: n.inputs[k].default_value = v
        else: setattr(n, k, v)
    return n

def L(nt, a, b): nt.links.new(a, b)

def link_obj(ob, parent=None):
    bpy.context.collection.objects.link(ob)
    if parent: ob.parent = parent
    return ob

def mesh_obj(name, bm, parent=None, mat=None, smooth=True):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    if smooth:
        for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    if mat: me.materials.append(mat)
    return link_obj(ob, parent)

def lathe(name, profile, segs=128, parent=None, mat=None):
    """Revolve a (r, z) profile around Z."""
    bm = bmesh.new(); rings = []
    for i in range(segs):
        a = 2 * math.pi * i / segs
        rings.append([bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for r, z in profile])
    for i in range(segs):
        A, B = rings[i], rings[(i + 1) % segs]
        for j in range(len(profile) - 1):
            bm.faces.new((A[j], B[j], B[j + 1], A[j + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return mesh_obj(name, bm, parent, mat)

def prism(name, outline, depth, z0, parent=None, mat=None, bevel=0.0):
    bm = bmesh.new()
    bot = [bm.verts.new((x, y, z0)) for x, y in outline]
    top = [bm.verts.new((x, y, z0 + depth)) for x, y in outline]
    bm.faces.new(top); bm.faces.new(list(reversed(bot)))
    n = len(outline)
    for i in range(n):
        bm.faces.new((bot[i], bot[(i + 1) % n], top[(i + 1) % n], top[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = mesh_obj(name, bm, parent, mat, smooth=False)
    if bevel:
        md = ob.modifiers.new("bev", "BEVEL"); md.width = bevel; md.segments = 2; md.limit_method = "ANGLE"
    return ob

# ---------- materials ----------
def brass(name="brass", wear=1.0):
    m, nt, out = node_mat(name)
    tc = N(nt, "ShaderNodeTexCoord")
    bsdf = N(nt, "ShaderNodeBsdfPrincipled", **{"Metallic": 1.0})
    # colour: warm brass, darker tarnish in the noise valleys
    noise = N(nt, "ShaderNodeTexNoise", **{"Scale": 2.2, "Detail": 5.0, "Roughness": 0.55}); L(nt, tc.outputs["Object"], noise.inputs["Vector"])
    ramp = N(nt, "ShaderNodeValToRGB"); L(nt, noise.outputs["Fac"], ramp.inputs["Fac"])
    ramp.color_ramp.elements[0].position = 0.15; ramp.color_ramp.elements[0].color = (0.50 - 0.10 * (wear - 1), 0.34 - 0.07 * (wear - 1), 0.13 - 0.03 * (wear - 1), 1)
    ramp.color_ramp.elements[1].position = 0.85; ramp.color_ramp.elements[1].color = (0.80, 0.58, 0.29, 1)
    L(nt, ramp.outputs["Color"], bsdf.inputs["Base Color"])
    # roughness: polished with patches of wear
    rn = N(nt, "ShaderNodeTexNoise", **{"Scale": 14.0, "Detail": 6.0}); L(nt, tc.outputs["Object"], rn.inputs["Vector"])
    rmap = N(nt, "ShaderNodeMapRange", **{"From Min": 0.3, "From Max": 0.75, "To Min": 0.20, "To Max": 0.20 + 0.06 * wear}); L(nt, rn.outputs["Fac"], rmap.inputs["Value"])
    L(nt, rmap.outputs["Result"], bsdf.inputs["Roughness"])
    # fine scratches: stretched noise as bump
    mp = N(nt, "ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1.0, 90.0, 1.0); mp.inputs["Rotation"].default_value = (0, 0, 0.6)
    L(nt, tc.outputs["Object"], mp.inputs["Vector"])
    sn = N(nt, "ShaderNodeTexNoise", **{"Scale": 30.0, "Detail": 2.0}); L(nt, mp.outputs["Vector"], sn.inputs["Vector"])
    bump = N(nt, "ShaderNodeBump", **{"Strength": 0.06 * wear, "Distance": 0.002}); L(nt, sn.outputs["Fac"], bump.inputs["Height"])
    L(nt, bump.outputs["Normal"], bsdf.inputs["Normal"])
    L(nt, bsdf.outputs[0], out.inputs["Surface"])
    return m

def enamel():
    """Aged ivory enamel dial: faint yellowing, dirt at the edge, fine craquelure."""
    m, nt, out = node_mat("enamel")
    tc = N(nt, "ShaderNodeTexCoord")
    bsdf = N(nt, "ShaderNodeBsdfPrincipled", **{"Roughness": 0.22, "Coat Weight": 0.6, "Coat Roughness": 0.08})
    vor = N(nt, "ShaderNodeTexVoronoi", feature="DISTANCE_TO_EDGE", **{"Scale": 38.0, "Randomness": 1.0}); L(nt, tc.outputs["Object"], vor.inputs["Vector"])
    crack = N(nt, "ShaderNodeMapRange", **{"From Min": 0.0, "From Max": 0.025, "To Min": 1.0, "To Max": 0.0}); L(nt, vor.outputs["Distance"], crack.inputs["Value"])
    nz = N(nt, "ShaderNodeTexNoise", **{"Scale": 3.0, "Detail": 6.0}); L(nt, tc.outputs["Object"], nz.inputs["Vector"])
    base = N(nt, "ShaderNodeValToRGB"); L(nt, nz.outputs["Fac"], base.inputs["Fac"])
    base.color_ramp.elements[0].color = (0.62, 0.55, 0.42, 1); base.color_ramp.elements[1].color = (0.80, 0.75, 0.64, 1)
    # edge grime: darker toward the rim (radial gradient in object space)
    grad = N(nt, "ShaderNodeTexGradient", gradient_type="SPHERICAL"); L(nt, tc.outputs["Object"], grad.inputs["Vector"])
    gm = N(nt, "ShaderNodeMapRange", **{"From Min": 0.0, "From Max": 0.25, "To Min": 0.55, "To Max": 1.0}); L(nt, grad.outputs["Fac"], gm.inputs["Value"])
    mix1 = N(nt, "ShaderNodeMix", data_type="RGBA", blend_type="MULTIPLY"); mix1.inputs["Factor"].default_value = 1.0
    L(nt, base.outputs["Color"], mix1.inputs[6]); L(nt, gm.outputs["Result"], mix1.inputs[7])
    mix2 = N(nt, "ShaderNodeMix", data_type="RGBA", blend_type="MIX"); mix2.inputs[7].default_value = (0.25, 0.20, 0.13, 1)
    cf = N(nt, "ShaderNodeMath", operation="MULTIPLY", **{}); cf.inputs[1].default_value = 0.55; L(nt, crack.outputs["Result"], cf.inputs[0])
    L(nt, cf.outputs[0], mix2.inputs["Factor"]); L(nt, mix1.outputs[2], mix2.inputs[6])
    L(nt, mix2.outputs[2], bsdf.inputs["Base Color"])
    bump = N(nt, "ShaderNodeBump", **{"Strength": 0.25, "Distance": 0.001, "invert": True}); L(nt, crack.outputs["Result"], bump.inputs["Height"])
    L(nt, bump.outputs["Normal"], bsdf.inputs["Normal"]); L(nt, bump.outputs["Normal"], bsdf.inputs["Coat Normal"])
    L(nt, bsdf.outputs[0], out.inputs["Surface"])
    return m

def paint():
    m, nt, out = node_mat("black_paint")
    b = N(nt, "ShaderNodeBsdfPrincipled", **{"Base Color": (0.018, 0.016, 0.014, 1), "Roughness": 0.45})
    L(nt, b.outputs[0], out.inputs["Surface"]); return m

def blued_steel():
    m, nt, out = node_mat("blued_steel")
    tc = N(nt, "ShaderNodeTexCoord")
    lw = N(nt, "ShaderNodeLayerWeight", **{"Blend": 0.35})
    ramp = N(nt, "ShaderNodeValToRGB"); L(nt, lw.outputs["Facing"], ramp.inputs["Fac"])
    ramp.color_ramp.elements[0].color = (0.03, 0.05, 0.16, 1); ramp.color_ramp.elements[1].color = (0.10, 0.20, 0.45, 1)
    b = N(nt, "ShaderNodeBsdfPrincipled", **{"Metallic": 1.0, "Roughness": 0.18})
    L(nt, ramp.outputs["Color"], b.inputs["Base Color"])
    L(nt, b.outputs[0], out.inputs["Surface"]); return m

def glass():
    """Real refractive glass for the camera; lets light through for shadows (no fake black disc)."""
    m, nt, out = node_mat("glass")
    tc = N(nt, "ShaderNodeTexCoord")
    g = N(nt, "ShaderNodeBsdfPrincipled", **{"Transmission Weight": 1.0, "Roughness": 0.0, "IOR": 1.5, "Base Color": (1, 1, 1, 1)})
    dn = N(nt, "ShaderNodeTexNoise", **{"Scale": 60.0, "Detail": 4.0}); L(nt, tc.outputs["Object"], dn.inputs["Vector"])
    dr = N(nt, "ShaderNodeMapRange", **{"From Min": 0.6, "From Max": 0.8, "To Min": 0.0, "To Max": 0.10}); L(nt, dn.outputs["Fac"], dr.inputs["Value"])
    L(nt, dr.outputs["Result"], g.inputs["Roughness"])                     # faint dust / smudges
    lp = N(nt, "ShaderNodeLightPath"); tr = N(nt, "ShaderNodeBsdfTransparent")
    mx = N(nt, "ShaderNodeMixShader"); L(nt, lp.outputs["Is Shadow Ray"], mx.inputs["Fac"])
    L(nt, g.outputs[0], mx.inputs[1]); L(nt, tr.outputs[0], mx.inputs[2])
    L(nt, mx.outputs[0], out.inputs["Surface"]); return m

def marble():
    """Dark veined marble, polished (reflects the clock), with faint wear."""
    m, nt, out = node_mat("marble")
    tc = N(nt, "ShaderNodeTexCoord")
    mp = N(nt, "ShaderNodeMapping"); mp.inputs["Scale"].default_value = (3, 3, 3); L(nt, tc.outputs["Object"], mp.inputs["Vector"])
    wn = N(nt, "ShaderNodeTexNoise", **{"Scale": 1.4, "Detail": 10.0, "Roughness": 0.65, "Distortion": 2.5}); L(nt, mp.outputs["Vector"], wn.inputs["Vector"])
    wave = N(nt, "ShaderNodeTexWave", **{"Scale": 2.0, "Distortion": 12.0, "Detail": 6.0}); L(nt, wn.outputs["Color"], wave.inputs["Vector"])
    vr = N(nt, "ShaderNodeValToRGB"); L(nt, wave.outputs["Fac"], vr.inputs["Fac"])
    vr.color_ramp.elements[0].position = 0.0; vr.color_ramp.elements[0].color = (0.11, 0.105, 0.10, 1)
    vr.color_ramp.elements[1].position = 0.035; vr.color_ramp.elements[1].color = (0.008, 0.008, 0.009, 1)
    b = N(nt, "ShaderNodeBsdfPrincipled", **{"Coat Weight": 0.0})
    L(nt, vr.outputs["Color"], b.inputs["Base Color"])
    rn = N(nt, "ShaderNodeTexNoise", **{"Scale": 9.0, "Detail": 8.0}); L(nt, tc.outputs["Object"], rn.inputs["Vector"])
    rr = N(nt, "ShaderNodeMapRange", **{"From Min": 0.35, "From Max": 0.7, "To Min": 0.14, "To Max": 0.30}); L(nt, rn.outputs["Fac"], rr.inputs["Value"])
    L(nt, rr.outputs["Result"], b.inputs["Roughness"])
    L(nt, b.outputs[0], out.inputs["Surface"]); return m

def wall():
    m, nt, out = node_mat("plaster")
    tc = N(nt, "ShaderNodeTexCoord")
    nz = N(nt, "ShaderNodeTexNoise", **{"Scale": 1.5, "Detail": 2.0}); L(nt, tc.outputs["Object"], nz.inputs["Vector"])
    cr = N(nt, "ShaderNodeValToRGB"); L(nt, nz.outputs["Fac"], cr.inputs["Fac"])
    cr.color_ramp.elements[0].color = (0.020, 0.015, 0.012, 1); cr.color_ramp.elements[1].color = (0.050, 0.037, 0.028, 1)
    b = N(nt, "ShaderNodeBsdfPrincipled", **{"Roughness": 0.9})
    L(nt, cr.outputs["Color"], b.inputs["Base Color"])
    L(nt, b.outputs[0], out.inputs["Surface"]); return m

M_BRASS, M_BRASS_DARK, M_EN, M_PAINT, M_BLUE, M_GLASS = brass(), brass("brass_worn", 1.4), enamel(), paint(), blued_steel(), glass()

# ---------- the clock (built at dial radius 1, scaled to 11 cm) ----------
root = link_obj(bpy.data.objects.new("clock", None))
root.rotation_euler = (math.radians(90), 0, math.radians(-14))      # face toward the camera, slight three-quarter turn
S = 0.11; root.scale = (S, S, S); root.location = (0, 0, 1.45 * S)

# case: back drum + rounded bezel (lathed profiles)
lathe("case", [(0.0, -0.42), (1.10, -0.42), (1.16, -0.38), (1.18, -0.30), (1.18, -0.06), (1.14, -0.02)], parent=root, mat=M_BRASS_DARK)
bez = [(1.00, 0.035)]
for i in range(13):                                                   # half-round bezel moulding
    a = math.pi * i / 12; bez.append((1.105 - 0.095 * math.cos(a), 0.035 + 0.085 * math.sin(a)))
bez += [(1.20, 0.035), (1.20, -0.03), (1.14, -0.03)]
lathe("bezel", bez, parent=root, mat=M_BRASS)
lathe("bezel_inner", [(0.985, 0.0), (0.985, 0.045), (1.012, 0.05)], parent=root, mat=M_BRASS)

# dial: slightly sunk disc
dial = lathe("dial", [(0.0, 0.0), (0.99, 0.0)], parent=root, mat=M_EN)

def annulus(name, r0, r1, z, mat):
    return lathe(name, [(r0, z), (r1, z)], parent=root, mat=mat)
annulus("ring_a", 0.86, 0.868, 0.0008, M_PAINT); annulus("ring_b", 0.935, 0.942, 0.0008, M_PAINT)
annulus("ring_c", 0.55, 0.555, 0.0008, M_PAINT)

for i in range(60):                                                   # minute track
    a = 2 * math.pi * i / 60; w = 0.010 if i % 5 else 0.022
    l0, l1 = (0.868, 0.935)
    c, s = math.cos(a), math.sin(a); px, py = -s, c
    pts = [(c * l0 + px * w / 2, s * l0 + py * w / 2), (c * l1 + px * w / 2, s * l1 + py * w / 2),
           (c * l1 - px * w / 2, s * l1 - py * w / 2), (c * l0 - px * w / 2, s * l0 - py * w / 2)]
    prism(f"tick{i}", list(reversed(pts)), 0.001, 0.0002, parent=root, mat=M_PAINT)

fnt = bpy.data.fonts.load(FONT)
ROMAN = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"]
for i, rn in enumerate(ROMAN):
    th = 2 * math.pi * i / 12
    cu = bpy.data.curves.new(f"num{i}", "FONT"); cu.body = rn; cu.font = fnt
    cu.size = 0.21; cu.align_x = "CENTER"; cu.align_y = "CENTER"; cu.extrude = 0.0006; cu.space_character = 0.9
    ob = bpy.data.objects.new(f"num{i}", cu); link_obj(ob, root); cu.materials.append(M_PAINT)
    r = 0.715
    ob.location = (r * math.sin(th), r * math.cos(th), 0.0015)
    ob.rotation_euler = (0, 0, -th)


def hand(name, length, width, tail, z, mat, tip="spade"):
    """Flat hand outline with a spade (or needle) tip and a counterweight tail."""
    w = width / 2
    if tip == "spade":
        pts = [(-w, -tail), (-w * 0.6, length * 0.62), (-w * 2.6, length * 0.78), (0, length), (w * 2.6, length * 0.78), (w * 0.6, length * 0.62), (w, -tail)]
    else:
        pts = [(-w, -tail), (-w * 0.35, length * 0.9), (0, length), (w * 0.35, length * 0.9), (w, -tail)]
    pivot = link_obj(bpy.data.objects.new(name + "_pivot", None), root); pivot.location = (0, 0, z)
    prism(name, list(reversed(pts)), 0.012, 0.0, parent=pivot, mat=mat, bevel=0.003)
    boss = lathe(name + "_boss", [(0.0, 0.012), (0.045, 0.012), (0.05, 0.0)], segs=48, parent=pivot, mat=mat)
    return pivot

H_HOUR = hand("hour", 0.50, 0.045, 0.10, 0.012, M_BLUE)
H_MIN = hand("minute", 0.80, 0.032, 0.12, 0.028, M_BLUE)
H_SEC = hand("second", 0.88, 0.012, 0.22, 0.044, M_BLUE, tip="needle")
lathe("cap", [(0.0, 0.074), (0.022, 0.072), (0.03, 0.06), (0.03, 0.044)], segs=48, parent=root, mat=M_BRASS)

# domed glass
prof = [(0.0, 0.135)]
for i in range(1, 17):
    r = 1.01 * i / 16; prof.append((r, 0.135 - 0.09 * (r / 1.01) ** 2))
prof += [(1.01, 0.04)]
lathe("glass", prof, parent=root, mat=M_GLASS)

# brass plinth under the clock
plinth = link_obj(bpy.data.objects.new("plinth_root", None)); plinth.rotation_euler = (0, 0, math.radians(-14))
prism("plinth", [(-0.075, -0.035), (0.075, -0.035), (0.075, 0.035), (-0.075, 0.035)], 0.018, 0.0, parent=plinth, mat=M_BRASS_DARK, bevel=0.003)
prism("plinth_top", [(-0.06, -0.03), (0.06, -0.03), (0.06, 0.03), (-0.06, 0.03)], 0.012, 0.018, parent=plinth, mat=M_BRASS, bevel=0.002)
root.location = (0, 0, 0.030 + 1.20 * S)

# ---------- environment ----------
bpy.ops.mesh.primitive_plane_add(size=6, location=(0, 0, 0)); table = bpy.context.object; table.data.materials.append(marble())
bpy.ops.mesh.primitive_plane_add(size=6, location=(0, 1.1, 1.5), rotation=(math.radians(90), 0, 0)); bpy.context.object.data.materials.append(wall())

world = bpy.data.worlds.new("w"); sc.world = world; world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.0015, 0.0013, 0.0012, 1)

def area(name, loc, rot, size, energy, color, shape="RECTANGLE", sy=None):
    ld = bpy.data.lights.new(name, "AREA"); ld.energy = energy; ld.color = color; ld.shape = shape
    ld.size = size; ld.size_y = sy or size
    ob = bpy.data.objects.new(name, ld); ob.location = loc; ob.rotation_euler = rot; link_obj(ob)
    return ob

def aim(ob, target=(0, 0, 0.16)):
    d = Vector(target) - ob.location; ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()

KEY = area("key", (-0.70, -0.40, 0.62), (0, 0, 0), 0.30, 30.0, (1.0, 0.80, 0.58)); aim(KEY)
RIM = area("rim", (0.45, 0.45, 0.45), (0, 0, 0), 0.25, 14.0, (0.85, 0.88, 1.0)); aim(RIM)
# the dim room behind the camera: a large warm surface the metal and glass can reflect
bpy.ops.mesh.primitive_plane_add(size=3, location=(0, -2.2, 0.8), rotation=(math.radians(90), 0, 0)); room = bpy.context.object
rm, rnt, rout = node_mat("room"); em = N(rnt, "ShaderNodeEmission", **{"Color": (0.9, 0.7, 0.5, 1), "Strength": 0.35}); L(rnt, em.outputs[0], rout.inputs["Surface"])
room.data.materials.append(rm); room.visible_camera = False; room.visible_shadow = False
POOL = area("pool", (-0.2, 0.6, 1.2), (0, 0, 0), 0.5, 2.5, (1.0, 0.72, 0.45), shape="DISK"); aim(POOL, (0, 1.1, 0.45))  # warm pool on the wall
KEY_E = KEY.data.energy; POOL_E = POOL.data.energy

cam_d = bpy.data.cameras.new("cam"); cam = bpy.data.objects.new("cam", cam_d); link_obj(cam); sc.camera = cam
cam_d.lens = 85; cam_d.sensor_width = 36
cam_d.dof.use_dof = True; cam_d.dof.aperture_fstop = 2.8
FOCUS = Vector((0, 0, root.location.z))

def place_camera(p):
    p = 3 * p * p - 2 * p * p * p
    dist = 1.40 - 0.10 * p                                            # slow dolly in
    yaw = math.radians(-8 + 6 * p); pitch = math.radians(6 - 2 * p)
    cam.location = FOCUS + Vector((dist * math.sin(yaw) * math.cos(pitch), -dist * math.cos(yaw) * math.cos(pitch), dist * math.sin(pitch)))
    cam.rotation_euler = (FOCUS + Vector((0.0, 0, -0.045)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam_d.dof.focus_distance = (FOCUS - cam.location).length

def set_time(sec, jump=0.0):
    s = sec + jump
    total = 9 * 60 + s                                                # 10:09:00 + s
    secs = s % 60
    H_SEC.rotation_euler = (0, 0, -2 * math.pi * secs / 60)
    H_MIN.rotation_euler = (0, 0, -2 * math.pi * (total / 60) / 60)
    H_HOUR.rotation_euler = (0, 0, -2 * math.pi * ((10 * 60 + total / 60) / 720))

for fr in FRAMES:
    set_time(fr["seconds"], fr.get("jump", 0.0))
    place_camera(fr.get("cam", 0.0))
    KEY.data.energy = KEY_E * fr.get("key", 1.0); POOL.data.energy = POOL_E * fr.get("key", 1.0)
    sc.render.filepath = f"{OUT}/{fr['name']}.png"
    bpy.ops.render.render(write_still=True)
    print("rendered", fr["name"], flush=True)
