"""Two code-built Blender scenes for the overthinker video v2.

  chess  : a turned ivory pawn alone on a marble board (shot A) — then the same frame,
           but a black lacquered queen now stands beside it, edged in red light (shot B).
           Nothing is shown moving: the move already happened while he was deciding.
  door   : an empty chair facing an open doorway in a dark room; low sun comes through the door
           into faint haze. Rendered as two linear light passes (ambient, door light) so the
           video can fade the doorway light out exactly ("it just stops waiting").

usage: python v2_scenes.py chess|door OUT_DIR [--samples N]
"""
import sys, os, math, bpy, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bl_kit import *
from mathutils import Vector

mode, OUT = sys.argv[1], sys.argv[2]
SAMPLES = int(sys.argv[sys.argv.index("--samples") + 1]) if "--samples" in sys.argv else 64
os.makedirs(OUT, exist_ok=True)

def save_linear(name):
    """Render and store scene-linear RGB as float16 .npy (so light passes can be added exactly)."""
    sc = bpy.context.scene
    sc.render.image_settings.file_format = "OPEN_EXR"; sc.render.image_settings.color_depth = "32"
    p = os.path.join(OUT, name + ".exr"); sc.render.filepath = p
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(p); w, h = im.size
    a = np.array(im.pixels[:], np.float32).reshape(h, w, 4)[::-1, :, :3]
    np.save(os.path.join(OUT, name + ".npy"), a.astype(np.float16)); os.remove(p)
    print("saved", name, flush=True)

def save_png(name):
    sc = bpy.context.scene; sc.render.filepath = os.path.join(OUT, name + ".png")
    bpy.ops.render.render(write_still=True); print("saved", name, flush=True)

if mode == "chess":
    sc = setup(samples=SAMPLES, exposure=-0.4)
    SQ = 0.055
    light_sq = marble("sq_light", base=(0.40, 0.37, 0.32), vein=(0.22, 0.20, 0.18), scale=9, rough=(0.12, 0.30))
    dark_sq = marble("sq_dark", base=(0.025, 0.024, 0.024), vein=(0.16, 0.15, 0.14), scale=9, rough=(0.10, 0.25), vein_w=0.03)
    for i in range(-4, 4):
        for j in range(-4, 4):
            box(f"sq{i}{j}", (SQ - 0.0012, SQ - 0.0012, 0.012), ((i + 0.5) * SQ, (j + 0.5) * SQ, -0.006),
                light_sq if (i + j) % 2 else dark_sq, bevel=0.0008)
    box("board_base", (8 * SQ + 0.03, 8 * SQ + 0.03, 0.02), (0, 0, -0.0125), wood("board_wood"), bevel=0.002)

    ivory = turned("ivory", (0.66, 0.58, 0.46), rough=0.34, coat=0.6, grain=0.05)
    black = turned("lacquer", (0.010, 0.009, 0.009), rough=0.22, coat=1.0, grain=0.02)

    def head(cz, r, n=10):
        return [(r * math.sin(math.pi * k / n), cz - r * math.cos(math.pi * k / n)) for k in range(n + 1)]
    pawn_prof = smooth_profile([(0.0, 0.0), (0.0165, 0.0), (0.0168, 0.0025), (0.0158, 0.0052), (0.0132, 0.0068), (0.0118, 0.0088),
                                (0.0085, 0.020), (0.0068, 0.028), (0.0098, 0.0298), (0.0100, 0.0318), (0.0062, 0.0334), (0.0056, 0.0352)], 5)
    pawn_prof += head(0.0435, 0.0089)[1:]
    pawn_root = link_obj(bpy.data.objects.new("pawn", None)); pawn_root.location = (-0.5 * SQ, -0.5 * SQ, 0)
    lathe("pawn_body", pawn_prof, segs=160, parent=pawn_root, mat=ivory)

    q_prof = smooth_profile([(0.0, 0.0), (0.0185, 0.0), (0.0188, 0.003), (0.0175, 0.0062), (0.0148, 0.0080), (0.0128, 0.0102),
                             (0.0092, 0.028), (0.0074, 0.048), (0.0070, 0.056), (0.0112, 0.0598), (0.0114, 0.0622), (0.0076, 0.0645),
                             (0.0084, 0.070), (0.0112, 0.0785), (0.0108, 0.0798), (0.0060, 0.0805), (0.0042, 0.0830)], 5)
    q_prof += [(r, z) for r, z in head(0.0872, 0.0040)[1:]]
    q_root = link_obj(bpy.data.objects.new("queen", None)); q_root.location = (0.5 * SQ, 0.5 * SQ, 0)
    lathe("queen_body", q_prof, segs=160, parent=q_root, mat=black)
    for k in range(9):                                                   # crown points
        a = 2 * math.pi * k / 9
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.0021, location=(0.0100 * math.cos(a), 0.0102 * math.sin(a), 0.0805), segments=24, ring_count=12)
        s = bpy.context.object; s.data.materials.append(black); s.parent = q_root
        for p in s.data.polygons: p.use_smooth = True

    key = area("key", (-0.30, 0.42, 0.40), 0.30, 9.0, (1.0, 0.80, 0.60), target=(0, 0, 0.02))
    fill = area("fill", (0.35, -0.55, 0.18), 0.6, 0.7, (0.85, 0.88, 1.0), target=(0, 0, 0.03))
    rim = area("rim_red", (0.16, 0.34, 0.14), 0.05, 0.9, (1.0, 0.10, 0.06), target=(0.5 * SQ, 0.5 * SQ, 0.06))
    cam = camera((-0.09, -0.40, 0.085), (0.005, 0.0, 0.035), lens=85, fstop=2.4, focus=(-0.5 * SQ, -0.5 * SQ, 0.03))

    # A: the pawn alone; the square beside it is empty (no red light — nothing has happened yet)
    q_root.hide_render = True
    for ch in q_root.children: ch.hide_render = True
    rim.hide_render = True
    save_png("chess_A")
    # B: same camera. The queen is already there. A thin red edge on her; her shadow falls toward him.
    q_root.hide_render = False
    for ch in q_root.children: ch.hide_render = False
    rim.hide_render = False
    save_png("chess_B")

if mode == "door":
    sc = setup(samples=SAMPLES, exposure=0.0)
    sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"
    sc.cycles.volume_step_rate = 4.0
    plast = plaster("wall", c0=(0.10, 0.085, 0.07), c1=(0.20, 0.17, 0.14), scale=3.0)
    floor_w = wood("floor", c0=(0.05, 0.03, 0.018), c1=(0.16, 0.10, 0.055), rough=0.45, scale=(1.0, 8.0, 1.0))
    chair_w = wood("chair", c0=(0.03, 0.017, 0.009), c1=(0.09, 0.05, 0.026), rough=0.5, scale=(1.0, 1.0, 20.0))
    bpy.ops.mesh.primitive_plane_add(size=20, location=(0, 4, 0)); bpy.context.object.data.materials.append(floor_w)
    RW, RD, RH = 4.4, 3.2, 3.1                                          # room width, door wall y, height
    T = 0.28; DX, DW, DH = 0.55, 1.0, 2.25                               # wall thickness, door centre x, width, height
    box("wall_l", ((DX - DW / 2) + RW / 2, T, RH), ((-RW / 2 + DX - DW / 2) / 2, RD, RH / 2), plast)
    box("wall_r", (RW / 2 - (DX + DW / 2), T, RH), ((RW / 2 + DX + DW / 2) / 2, RD, RH / 2), plast)
    box("lintel", (DW, T, RH - DH), (DX, RD, (RH + DH) / 2), plast)
    box("side_l", (T, RD + 3.2, RH + 0.4), (-RW / 2 - T / 2 + 0.02, RD / 2 - 1.4, RH / 2), plast)
    box("side_r", (T, RD + 3.2, RH + 0.4), (RW / 2 + T / 2 - 0.02, RD / 2 - 1.4, RH / 2), plast)
    box("ceiling", (RW + 2 * T + 0.4, RD + 3.4, T), (0, RD / 2 - 1.4, RH + T / 2 - 0.01), plast)
    box("back", (RW + 2 * T + 0.4, T, RH + 0.4), (0, -2.8, RH / 2), plast)
    box("far_wall", (10, T, 5), (0, RD + 5.0, 2.5), plaster("far", c0=(0.45, 0.40, 0.33), c1=(0.60, 0.54, 0.45), scale=2.0))
    # door frame moulding
    trim = wood("trim", c0=(0.02, 0.012, 0.007), c1=(0.06, 0.035, 0.02), rough=0.4)
    for nm, sz, lc in [("jamb_l", (0.07, T + 0.04, DH + 0.07), (DX - DW / 2 - 0.035, RD, (DH + 0.07) / 2)),
                       ("jamb_r", (0.07, T + 0.04, DH + 0.07), (DX + DW / 2 + 0.035, RD, (DH + 0.07) / 2)),
                       ("head", (DW + 0.14, T + 0.04, 0.07), (DX, RD, DH + 0.035))]:
        box(nm, sz, lc, trim, bevel=0.008)
    # the chair, facing the door, empty
    cx, cy = 0.62, 1.55
    S, SH = 0.42, 0.46
    for dx in (-1, 1):
        for dy in (-1, 1):
            hgt = 0.98 if dy < 0 else SH
            box(f"leg{dx}{dy}", (0.035, 0.035, hgt), (cx + dx * (S / 2 - 0.02), cy + dy * (S / 2 - 0.02), hgt / 2), chair_w, bevel=0.004)
    box("seat", (S, S, 0.03), (cx, cy, SH + 0.015), chair_w, bevel=0.005)
    for k, z in enumerate((0.70, 0.93)):
        box(f"rail{k}", (S - 0.02, 0.025, 0.05 if k else 0.03), (cx, cy - (S / 2 - 0.02), z), chair_w, bevel=0.004)
    for z in (0.12,):
        for dy in (-1, 1): box(f"str{dy}", (S - 0.04, 0.018, 0.018), (cx, cy + dy * (S / 2 - 0.02), z), chair_w)
    # faint haze in the room, so the doorway light becomes a shaft
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, RD / 2 - 0.5, RH / 2)); haze = bpy.context.object
    haze.scale = (RW, RD + 1.0, RH); hm, hnt, hout = node_mat("haze")
    vol = N(hnt, "ShaderNodeVolumePrincipled", **{"Density": 0.035, "Anisotropy": 0.35, "Color": (0.95, 0.90, 0.82, 1)}); L(hnt, vol.outputs[0], hout.inputs["Volume"])
    haze.data.materials.append(hm)

    sun_d = bpy.data.lights.new("sun", "SUN"); sun_d.energy = 6.0; sun_d.color = (1.0, 0.80, 0.58); sun_d.angle = math.radians(1.5)
    sun = bpy.data.objects.new("sun", sun_d); link_obj(sun); sun.rotation_euler = Vector((0.10, -1.0, -0.80)).to_track_quat("-Z", "Y").to_euler()
    amb = area("amb", (-0.6, -2.0, 2.4), 1.5, 6.0, (0.70, 0.78, 1.0), target=(0.5, 1.8, 0.8))
    camera((-1.25, -1.75, 1.30), (0.50, 2.6, 1.00), lens=35, fstop=5.6, focus=(cx, cy, 0.7))

    sun.hide_render = True; save_linear("door_amb")
    sun.hide_render = False; amb.hide_render = True; save_linear("door_sun")
