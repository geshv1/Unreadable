# Animation & Transitions Reference

Rule: **every movement and every transition must mean something.** Choose by emotion, not for variety.
Recipes are given as the `plan_v2.json` fields used by `romantic-video/render_v2.py`
(`z0`/`z1` zoom, `fx`/`fy` focus point, `ease`, `in: [type, seconds]`).

## Camera movement on a painting

| Technique | Feeling | Recipe | Use for |
|---|---|---|---|
| Slow push-in to a subject | Focus, intimacy, "look at him" | `z 1.00→1.10, ease inout, fx/fy on the figure`, 2.5–4 s | Hero figures, a face, a hand |
| Fast push (ease-out) | Impact, pressure | `z 1.04→1.16, ease out`, 1–2 s | Storms, conflict lines |
| Pull-out reveal | Context, conclusion, "the whole picture" | `z 1.12→1.00, ease out` | Endings, callbacks |
| Dead still | Composure, the calm after chaos | `z 1.00→1.00` | Right after a fast sequence (contrast!) |
| Lateral pan (to add) | Searching, travelling | crop window moves x 0.2→0.8, linear | Wide panoramas (Isle of the Dead, Course of Empire) |
| Detail → whole (to add) | Curiosity, reveal | start z 2.0 on a detail (skull, hand), pull to 1.0 | Vanitas, symbols |
| 2.5D parallax (to add) | Depth, immersion | split figure/background with a mask, move layers at 1.0× / 1.04× | Only for a hero shot, once per video |

**Integrity:** never stretch, warp or crop through a face; never animate anatomy; keep the focus point inside
the painting's own composition.

## Transitions

| Transition | Meaning | Recipe | When |
|---|---|---|---|
| Hard cut | Decision, impact, escalation | `in: ["cut", 0]` | Montages ("every feeling / every weakness / every button") |
| Hard cut to stillness | Control | cut from a fast push to a still frame | "He doesn't give it to them." |
| Fade from black (0.4–0.6 s) | Emergence, "out of darkness" | `in: ["fade", 0.6]` from a black segment | Opening hero image, new section |
| Fade to black (0.3–0.5 s) | Full stop, reflection | `in: ["fade", 0.4]` into a black segment | After a thought lands |
| Hard cut to black | Verdict, silence | `in: ["cut", 0]` into black | "Don't be one of them." |
| Dissolve 0.3 s | Continuity of one idea | painting → painting fade | Two images, one thought |
| Match cut (to add) | Connection between two ideas | align a shape (horizon, figure) across two paintings | Contrast: storm sea → calm sea |
| Luma / shadow wipe (to add) | Darkness swallowing | `xfade=transition=fadeblack` or a luma mask | Mood shifts |
| Whip pan (rare) | Sudden change | very fast pan + motion blur, 6–8 frames | Pattern interrupt, max once |
| Film burn / light leak (rare) | Memory, warmth | overlay a PD burn texture, 8–12 frames | Never more than once per video |

**Rhythm rule:** fast–fast–still; loud–loud–black. A transition is strongest *after* the opposite one.

## Text animation (for videos where we set the text ourselves)

- Word-by-word on the voice, serif, appearing **from darkness** (opacity 0→1 in 4 frames, no bounce).
- Key word: crimson or a 3–5 % scale-up over 10 frames. One key word per sentence at most.
- Tracking open → closed (letter-spacing 8 % → 2 %) for a title card.
- Masked reveal (text rises from behind a line) for section titles ("1", "2", "3").
- Never animate every word; never more than two text styles in one frame.

## Pacing for this audience

- First image or statement within **0.5–1.0 s** (hook).
- A change every **1.5–3 s** in dramatic passages, 3–5 s in reflective ones.
- At least one **pattern interrupt** (black, stillness, or a radically different painting) every ~8 s.
- End on a callback to the opening image (memory loop).
