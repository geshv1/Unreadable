"""Shared helpers for the code-built Blender scenes: render setup, node materials, lathe/prism modelling, lights, camera."""
import bpy, bmesh, math, os
from mathutils import Vector

def setup(res=None, samples=48, exposure=-0.6):
    res = res or tuple(int(v) for v in os.environ.get("RES", "1440x1080").split("x"))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = samples
    sc.cycles.use_adaptive_sampling = True; sc.cycles.use_denoising = True; sc.cycles.denoiser = "OPENIMAGEDENOISE"
    sc.cycles.max_bounces = 8; sc.cycles.glossy_bounces = 4; sc.cycles.transmission_bounces = 4; sc.cycles.volume_bounces = 1
    sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False; sc.cycles.blur_glossy = 1.0
    sc.render.resolution_x, sc.render.resolution_y = res; sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_depth = "16"
    sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"; sc.view_settings.exposure = exposure
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
    w.node_tree.nodes["Background"].inputs["Color"].default_value = (0.0012, 0.0011, 0.001, 1)
    return sc

def node_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    return m, nt, nt.nodes.new("ShaderNodeOutputMaterial")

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
    bm = bmesh.new(); rings = []
    for i in range(segs):
        a = 2 * math.pi * i / segs
        rings.append([bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for r, z in profile])
    for i in range(segs):
        A, B = rings[i], rings[(i + 1) % segs]
        for j in range(len(profile) - 1): bm.faces.new((A[j], B[j], B[j + 1], A[j + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return mesh_obj(name, bm, parent, mat)

def smooth_profile(pts, n=6):
    """Catmull-Rom through (r, z) points: turned-wood curves instead of facets."""
    out = []
    P = [pts[0]] + pts + [pts[-1]]
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(n):
            t = k / n; t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in range(2)))
    out.append(pts[-1]); return out

def box(name, size, loc, mat=None, bevel=0.0, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); ob = bpy.context.object; ob.name = name
    ob.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if mat: ob.data.materials.append(mat)
    if bevel:
        md = ob.modifiers.new("bev", "BEVEL"); md.width = bevel; md.segments = 3; md.limit_method = "ANGLE"
        for p in ob.data.polygons: p.use_smooth = True
        ob.data.shade_auto_smooth() if hasattr(ob.data, "shade_auto_smooth") else None
    if parent: ob.parent = parent
    return ob

def area(name, loc, size, energy, color, target=None, shape="RECTANGLE", sy=None):
    ld = bpy.data.lights.new(name, "AREA"); ld.energy = energy; ld.color = color; ld.shape = shape; ld.size = size; ld.size_y = sy or size
    ob = bpy.data.objects.new(name, ld); ob.location = loc; link_obj(ob)
    if target: aim(ob, target)
    return ob

def aim(ob, target):
    ob.rotation_euler = (Vector(target) - ob.location).to_track_quat("-Z", "Y").to_euler()

def camera(loc, target, lens=50, fstop=2.8, focus=None):
    sc = bpy.context.scene
    cd = bpy.data.cameras.new("cam"); cam = bpy.data.objects.new("cam", cd); link_obj(cam); sc.camera = cam
    cd.lens = lens; cd.sensor_width = 36; cam.location = loc; aim(cam, target)
    cd.dof.use_dof = True; cd.dof.aperture_fstop = fstop
    cd.dof.focus_distance = (Vector(focus or target) - Vector(loc)).length
    return cam

# ---------- materials ----------
def marble(name="marble", base=(0.85, 0.82, 0.76), vein=(0.35, 0.33, 0.30), scale=3.0, rough=(0.10, 0.25), vein_w=0.05):
    m, nt, out = node_mat(name); tc = N(nt, "ShaderNodeTexCoord")
    mp = N(nt, "ShaderNodeMapping"); mp.inputs["Scale"].default_value = (scale, scale, scale); L(nt, tc.outputs["Object"], mp.inputs["Vector"])
    wn = N(nt, "ShaderNodeTexNoise", **{"Scale": 1.4, "Detail": 10.0, "Roughness": 0.65, "Distortion": 2.5}); L(nt, mp.outputs["Vector"], wn.inputs["Vector"])
    wave = N(nt, "ShaderNodeTexWave", **{"Scale": 2.0, "Distortion": 12.0, "Detail": 6.0}); L(nt, wn.outputs["Color"], wave.inputs["Vector"])
    vr = N(nt, "ShaderNodeValToRGB"); L(nt, wave.outputs["Fac"], vr.inputs["Fac"])
    vr.color_ramp.elements[0].color = vein + (1,); vr.color_ramp.elements[1].position = vein_w; vr.color_ramp.elements[1].color = base + (1,)
    b = N(nt, "ShaderNodeBsdfPrincipled", **{"Subsurface Weight": 0.15, "Subsurface Radius": (0.4, 0.3, 0.2), "Subsurface Scale": 0.01})
    L(nt, vr.outputs["Color"], b.inputs["Base Color"])
    rn = N(nt, "ShaderNodeTexNoise", **{"Scale": 9.0, "Detail": 8.0}); L(nt, tc.outputs["Object"], rn.inputs["Vector"])
    rr = N(nt, "ShaderNodeMapRange", **{"From Min": 0.35, "From Max": 0.7, "To Min": rough[0], "To Max": rough[1]}); L(nt, rn.outputs["Fac"], rr.inputs["Value"])
    L(nt, rr.outputs["Result"], b.inputs["Roughness"]); L(nt, b.outputs[0], out.inputs["Surface"]); return m

def turned(name, color, rough=0.32, coat=0.5, grain=0.04):
    """Turned, lacquered chess-piece material with fine lathe rings and a few nicks."""
    m, nt, out = node_mat(name); tc = N(nt, "ShaderNodeTexCoord")
    b = N(nt, "ShaderNodeBsdfPrincipled", **{"Base Color": color + (1,), "Roughness": rough, "Coat Weight": coat, "Coat Roughness": 0.12})
    mp = N(nt, "ShaderNodeMapping"); mp.inputs["Scale"].default_value = (0.0, 0.0, 400.0); L(nt, tc.outputs["Object"], mp.inputs["Vector"])
    rings = N(nt, "ShaderNodeTexNoise", **{"Scale": 1.0, "Detail": 2.0}); L(nt, mp.outputs["Vector"], rings.inputs["Vector"])
    nk = N(nt, "ShaderNodeTexNoise", **{"Scale": 120.0, "Detail": 3.0}); L(nt, tc.outputs["Object"], nk.inputs["Vector"])
    mx = N(nt, "ShaderNodeMath", operation="ADD"); L(nt, rings.outputs["Fac"], mx.inputs[0]); L(nt, nk.outputs["Fac"], mx.inputs[1])
    bump = N(nt, "ShaderNodeBump", **{"Strength": grain, "Distance": 0.0005}); L(nt, mx.outputs[0], bump.inputs["Height"])
    L(nt, bump.outputs["Normal"], b.inputs["Normal"]); L(nt, b.outputs[0], out.inputs["Surface"]); return m

def plaster(name="plaster", c0=(0.020, 0.015, 0.012), c1=(0.055, 0.042, 0.032), scale=6.0):
    m, nt, out = node_mat(name); tc = N(nt, "ShaderNodeTexCoord")
    nz = N(nt, "ShaderNodeTexNoise", **{"Scale": scale, "Detail": 10.0, "Roughness": 0.6}); L(nt, tc.outputs["Object"], nz.inputs["Vector"])
    cr = N(nt, "ShaderNodeValToRGB"); L(nt, nz.outputs["Fac"], cr.inputs["Fac"])
    cr.color_ramp.elements[0].color = c0 + (1,); cr.color_ramp.elements[1].color = c1 + (1,)
    b = N(nt, "ShaderNodeBsdfPrincipled", **{"Roughness": 0.92}); L(nt, cr.outputs["Color"], b.inputs["Base Color"])
    fine = N(nt, "ShaderNodeTexNoise", **{"Scale": 80.0, "Detail": 6.0}); L(nt, tc.outputs["Object"], fine.inputs["Vector"])
    bump = N(nt, "ShaderNodeBump", **{"Strength": 0.15}); L(nt, fine.outputs["Fac"], bump.inputs["Height"]); L(nt, bump.outputs["Normal"], b.inputs["Normal"])
    L(nt, b.outputs[0], out.inputs["Surface"]); return m

def wood(name="wood", c0=(0.035, 0.020, 0.010), c1=(0.12, 0.065, 0.030), rough=0.55, scale=(1.0, 1.0, 14.0)):
    m, nt, out = node_mat(name); tc = N(nt, "ShaderNodeTexCoord")
    mp = N(nt, "ShaderNodeMapping"); mp.inputs["Scale"].default_value = scale; L(nt, tc.outputs["Object"], mp.inputs["Vector"])
    wv = N(nt, "ShaderNodeTexWave", **{"Scale": 3.0, "Distortion": 6.0, "Detail": 4.0}); wv.wave_type = "RINGS"; L(nt, mp.outputs["Vector"], wv.inputs["Vector"])
    cr = N(nt, "ShaderNodeValToRGB"); L(nt, wv.outputs["Fac"], cr.inputs["Fac"])
    cr.color_ramp.elements[0].color = c0 + (1,); cr.color_ramp.elements[1].color = c1 + (1,)
    b = N(nt, "ShaderNodeBsdfPrincipled", **{"Roughness": rough}); L(nt, cr.outputs["Color"], b.inputs["Base Color"])
    bump = N(nt, "ShaderNodeBump", **{"Strength": 0.08}); L(nt, wv.outputs["Fac"], bump.inputs["Height"]); L(nt, bump.outputs["Normal"], b.inputs["Normal"])
    L(nt, b.outputs[0], out.inputs["Surface"]); return m
