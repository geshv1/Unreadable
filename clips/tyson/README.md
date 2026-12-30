# Tyson clip, 4:3 (his own CapCut edit, new captions)

Minimal edit of the user's 16.5 s clip: his cuts, order, words, timing and flashes stay. No AI voice, no music, no zooms.

- `clean.py`: takes the burned-in captions off (needs the clip as `in.mov`). Still camera: real picture from other frames; moving camera: inpaint.
- `make.py`: one muted grade, light sharpening, fine grain, soft edges, then the captions. `python3 make.py s 20 290` makes stills.
- `build.sh`: renders in three parts, joins, adds his sound at -14.3 LUFS, and a copy without sound. Copy `in.mov` here first.
- `final_4x3_small.mp4`: smaller copy for the archive; the upload file was sent in the chat.

## Caption style (reusable)
Libre Caslon Condensed Bold, lowercase, warm off-white (240,236,227), left edge x=112. One key word at 156 px, the rest at 54 px, stacked tight.
Words appear when spoken and stand still. Three key words per video at most get one red hand-drawn pen stroke. Swearing: f**k.
