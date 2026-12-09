# Shot quality checklist (use for every shot before a video is called finished)

Check at full resolution (1440x1080), not on a contact sheet.

1. **Composition:** is the framing deliberate? Is the subject clear? Do captions sit in empty space, not over a face?
2. **Lighting:** is there one believable light direction? Is there depth from light and shadow?
3. **Materials:** do 3D surfaces read as real (brass, glass, marble), not plastic? Are there wear and imperfections?
4. **Movement:** is the motion smooth and motivated? Never zoom just to zoom.
5. **Perspective:** are scale and depth coherent? Does an object rest on its surface?
6. **Integration:** do overlays and 3D share the shot's light and colour? Does nothing look pasted on?
7. **Typography:** Fraunces, ivory and crimson. Is it readable on a phone? One idea per caption.
8. **Colour:** does it fit the dark, warm GESHV1 palette? No orange-and-teal look, no fake HDR, no oversaturation.
9. **Detail:** no artifacts, banding, broken glyphs, bad masks or clipped highlights.
10. **Purpose:** does the shot make the voiceover's point clearer? If not, cut it.

## Failures found and fixed in tiktok3 (examples)

- 3D clock v1: brass looked leopard-spotted (too much roughness variation), and the marble looked like water. Both toned down.
- The variable Fraunces font broke when extruded in 3D (glyph overlaps). The clock numerals use FreeSerif.
- The caption sat on the statue's face. The statue was moved up and the caption moved below it.
- A stray light reflected as a hot patch on the marble table. The light was removed.
