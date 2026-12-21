# Niche: Video

AI video clips (Veo, Kling, Runway and similar). Default: 9:16, 5–8 s, one shot, one camera move.

## Prompt order

1. **Shot type and angle** — extreme wide / wide / medium / close-up / extreme close-up; low / eye / high angle, over-the-shoulder, top-down
2. **Subject** — who/what, clothes, build; faceless rule for him (from behind, silhouette, face in shadow, hands only)
3. **Action over time** — start → end in 5–8 s, physical and specific
4. **Setting** — place, time of day, weather
5. **Camera move (only one)** — static / slow push-in / pull-out / dolly / tracking / orbit / handheld drift / crane up / tilt
6. **Lens and depth of field** — 24mm wide, 35mm, 50mm, 85mm; shallow or deep focus; anamorphic look
7. **Lighting** — key direction and quality (hard/soft), rim, practicals, time-of-day light
8. **Color grade and texture** — palette, contrast, blacks, film grain, halation
9. **Mood** — one or two words
10. **Audio** — only if the tool makes sound (Veo): ambience, SFX, breathing, music mood
11. **Aspect ratio, length, frame rate** — e.g. `9:16 vertical, 8 seconds, 24fps` (slow motion: 120fps)

## Image-to-video (Animate it)

Skip 1, 2, 4, 6–8 unless something changes: the start image already carries them. Write: what moves
(subject, environment: rain, smoke, cloth, dust, light flicker) → the one camera move → what stays the same
("keep the framing, light and grade of the start frame") → length. Tell him to use the image as the start frame.

## Example (Medium)

```
Low-angle medium shot from behind of a muscular man in a black hoodie throwing heavy combinations on a worn punching bag, face hidden in shadow. Inside a concrete garage at night, rain streaming down the open door behind him, a single hanging work lamp swinging slightly. Slow push-in toward his back. 35mm lens, shallow depth of field. Hard tungsten rim light, deep shadows, crushed blacks, cool desaturated grade with warm lamp highlights, subtle film grain. Mood: relentless, solitary. Audio: rain on metal, bag impacts, heavy breathing. 9:16 vertical, 8 seconds.
```
