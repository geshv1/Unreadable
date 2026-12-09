# 3D scenes (Blender, made in code)

Real 3D, rendered with Blender's Cycles path tracer. No paid tools and no downloaded models: every object,
material and light is built by the script, so it can be changed and re-rendered.

## Setup (free)

Blender runs as a Python module (`bpy` 4.2, which needs Python 3.11):

```
uv python install 3.11
uv venv -p 3.11 benv
VIRTUAL_ENV=benv uv pip install bpy==4.2.0
```

Speed on this 4-core cloud machine: about 70–80 s per 1440x1080 frame at 40 samples with denoising.
So render only the frames that change (see "How it was used" below), not every video frame.

## Scenes

| Script | What it is | Used in |
|---|---|---|
| `clock_scene.py` | Antique brass table clock on a black marble table, against a dark plaster wall | TikTok Part 2 (tiktok3), "so one question stops him" → clock stopped under "that's his button." |

### clock_scene.py: what is actually modelled

- **Case and bezel:** lathed profiles, made by revolving a cross-section. The bezel has a half-round moulding.
- **Brass:** physically based metal with tarnish colour variation, wear-driven roughness and fine directional scratches (bump).
  It reflects real light sources: a key light, a rim light, a warm light pool on the wall, and a dim "room" surface behind the camera.
- **Dial:**
  - aged ivory enamel with a clear coat, edge grime and fine craquelure cracks (Voronoi edges, used for colour and bump);
  - printed chapter rings and a minute track;
  - raised Roman numerals (FreeSerif) laid out radially, with the traditional "IIII".
- **Hands:** blued steel with a viewing-angle colour shift, spade tips, counterweight tails, bevelled edges. The hands cast real shadows on the dial.
- **Glass:** a domed crystal with real refraction (IOR 1.5) and faint dust and smudge roughness. It lets light through for shadows, so there is no fake dark disc.
- **Table:** polished Nero Marquina-style marble with thin veins and roughness variation. It reflects the clock.
- **Camera:** 85 mm lens with real depth of field at f/2.8, focused on the dial. The colour pipeline is AgX.

Frame list (JSON): clock time in seconds, a tick overshoot ("jump"), camera progress, and key-light level (dimming).

### How it was used in tiktok3

- 17 stills rendered:
  - 6 hand positions;
  - 10 tick-overshoot frames (2 per tick, the hand recoils past the mark and settles);
  - 1 stopped and dimmed frame.
- The video editor (`tiktok3/render.py`) picks the right still for each video frame, in sync with the tick sounds.
- It adds a slow lens push. That is a 2D zoom on the rendered frame, the same as changing focal length, so it is not a real camera dolly with parallax. This was a time-budget choice.

## Not built yet (honest list)

- **Statues:** no 3D statues. The marble head in tiktok3 is a real photograph of a Roman portrait (CC0).
  A real 3D statue would need a free, licence-checked 3D scan (e.g. Smithsonian Open Access, Scan The World). That has not been evaluated yet.
- No hourglass with sand simulation, chess set, corridor or architectural set, or volumetric light shafts yet. Volumetrics are possible in Cycles but slow on this machine.
- No animated characters, cloth or smoke simulation.
- Full camera moves with parallax would need every frame rendered: about 2.5 hours for 4 seconds of video on this machine.
