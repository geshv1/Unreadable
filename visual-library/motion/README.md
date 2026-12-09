# Motion presets (Python, procedural)

`motion.py`: small, tested effects that the video renderers (`tiktok3/render.py`) import.
Each preset returns a layer for time `t` that is composited onto a frame. No stock footage, no fake film grain packs.

| Preset | Returns | Purpose (use only when it means something) | Used in tiktok3 |
|---|---|---|---|
| `fog(t, w, h, density)` | alpha | Uncertainty, waiting. Layered drifting noise, thicker near the ground. | "He waits for a certainty…" |
| `embers(t, w, h, area)` | additive RGB | Something burning away: loss, missed chances | burning ship, "missed every chance" |
| `rain(t, w, h)` | alpha | Pressure, resistance, moving through difficulty | "Move anyway." |
| `dust(t, w, h)` | alpha | Stillness, old rooms, time passing | not used yet |
| `spotlight(t, w, h, path, dur)` | gain map | A subject emerging from darkness under a travelling light | statue reveal, end card |
| `Cracks(w, h, origin).mask(p)` | (dark, light) masks | A mind or image fracturing; grows with progress `p`. Masked to the stone only. | statue cracks on "overthinker." |
| `clock(size, t, font)` | RGBA sprite | Flat 2D clock face. **Replaced** in tiktok3 by the Blender 3D clock (`../3d/clock_scene.py`). | no |

## Rules

- One overlay per shot at most, and only where it adds meaning. Keep the painting readable underneath.
- Never warp or repaint historical artwork. Overlays sit on top; the painting itself stays intact.
- Keep particles sparse and fog thin. "More effects" is not "more quality".
- Check every new preset at full resolution (1440x1080) before using it.

## Not built (honest list)

- Animated characters (walking figures, ravens): not possible to a good standard with these tools.
- Real camera tracking.
- Alpha-video exports (WebM VP9 alpha or ProRes 4444) of these presets: the presets render live inside the renderer instead.
