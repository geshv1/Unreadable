# Tyson clip, 4:3 (his own CapCut edit, new captions)

Minimal edit of the user's 16.5 s clip: his cuts, order, words, timing and flashes stay. No AI voice, no music, no zooms.

- `clean.py`: takes the burned-in captions off (needs the clip as `in.mov`). Still camera: real picture from other frames; moving camera: inpaint.
- `make.py`: one muted grade, light sharpening, fine grain, soft edges, then the captions. `python3 make.py s 20 290` makes stills.
- `build.sh`: renders in three parts, joins, adds his sound at -14.3 LUFS, and a copy without sound. Copy `in.mov` here first.
- `final_4x3_small.mp4`: smaller copy for the archive; the upload file was sent in the chat.

## Version 2 (current): `final_v2_4x3_small.mp4`
The user found v1 (soft book serif, red pen line) too soft and plain. v2: `hit.py` (captions), `grade.py` (graded frames cache), `build2.sh`.
Order: `clean.py`, make an empty `graded.npy` (496,1080,1440,3 uint8), `grade.py a b` in parts, `hit.py s <frames>` for stills, `build2.sh`.

### Caption style
- Key words: Saira Extra Condensed Black, capitals, slightly worn print. Small words: Archivo Black, 50 px, snap in one by one when spoken.
- Sides change with every sentence (left / right / both / full width). Never over his face for longer than the hit itself.
- Every key word gets a different move that fits its meaning (slam, letters rising, swinging bag, stamp that falls, word that crumbles).
- Highlights: red slab, solid red word, full-screen hit with a short shake, the picture dims behind it, one all-red frame pair on the biggest word.
