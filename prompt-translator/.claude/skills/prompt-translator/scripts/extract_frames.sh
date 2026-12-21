#!/usr/bin/env bash
# Pull 4-8 stills from an uploaded video / iPhone screen recording, plus length, aspect ratio and cut points.
#
# Usage:  bash extract_frames.sh <video> [out_dir] [max_frames(4-8)]
# Default out_dir: prompt-translator/uploads/frames/<video-name>/
#
# Exit codes: 0 ok · 1 usage · 2 FFMPEG_MISSING · 3 CANNOT_OPEN
set -uo pipefail

VIDEO="${1:-}"
if [[ -z "$VIDEO" ]]; then
  echo "Usage: bash extract_frames.sh <video> [out_dir] [max_frames]" >&2
  exit 1
fi

if ! command -v ffmpeg >/dev/null 2>&1 || ! command -v ffprobe >/dev/null 2>&1; then
  echo "FFMPEG_MISSING: ffmpeg isn't available here, so I can't open the video. Send me 2-4 screenshots from it instead."
  exit 2
fi

if [[ ! -f "$VIDEO" ]]; then
  echo "CANNOT_OPEN: file not found: $VIDEO. Send me 2-4 screenshots from it instead."
  exit 3
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/../../../.." && pwd)"   # .../prompt-translator
NAME="$(basename "${VIDEO%.*}")"
OUT_DIR="${2:-$PROJECT_DIR/uploads/frames/$NAME}"
MAX="${3:-8}"
(( MAX < 4 )) && MAX=4
(( MAX > 8 )) && MAX=8

DUR="$(ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 "$VIDEO" 2>/dev/null | head -n1)"
if [[ -z "$DUR" || "$DUR" == "N/A" ]]; then
  echo "CANNOT_OPEN: ffmpeg can't read this file ($VIDEO). Send me 2-4 screenshots from it instead."
  exit 3
fi

mkdir -p "$OUT_DIR"
rm -f "$OUT_DIR"/frame_*.jpg

FPS="$(ffprobe -v error -select_streams v:0 -show_entries stream=avg_frame_rate -of default=nw=1:nk=1 "$VIDEO" | head -n1)"

# Cut points: scene-change detection (works for TikTok-style fast edits and screen recordings).
CUTS="$(ffmpeg -hide_banner -nostats -i "$VIDEO" -an -vf "select='gt(scene,0.30)',showinfo" -f null - 2>&1 \
  | grep -o 'pts_time:[0-9.]*' | cut -d: -f2 | awk '{printf "%.2f\n", $1}')"
NCUTS="$(printf '%s\n' "$CUTS" | grep -c . || true)"

# Timestamps: start, 25/50/75%, end, plus cut points (just after each cut), deduped (>=0.4 s apart), max N.
TIMES="$(python3 - "$DUR" "$MAX" <<PY
import sys
dur, mx = float(sys.argv[1]), int(sys.argv[2])
cuts = [float(c) for c in """$CUTS""".split()]
base = [min(0.1, dur / 10), dur * 0.25, dur * 0.5, dur * 0.75, max(dur - 0.15, 0)]
extra = [min(c + 0.15, dur - 0.05) for c in cuts]
picked = []
def add(t):
    if all(abs(t - p) >= 0.4 for p in picked):
        picked.append(t)
for t in base: add(t)
for t in extra:
    if len(picked) >= mx: break
    add(t)
print(" ".join(f"{t:.2f}" for t in sorted(picked)[:mx]))
PY
)"

i=0
for t in $TIMES; do
  i=$((i + 1))
  f="$(printf '%s/frame_%02d_t%ss.jpg' "$OUT_DIR" "$i" "$t")"
  ffmpeg -hide_banner -loglevel error -y -ss "$t" -i "$VIDEO" -frames:v 1 -vf "scale='min(720,iw)':-2" -q:v 3 "$f" </dev/null || true
  [[ -s "$f" ]] || rm -f "$f"
done

shopt -s nullglob
FRAMES=("$OUT_DIR"/frame_*.jpg)
if (( ${#FRAMES[@]} == 0 )); then
  echo "CANNOT_OPEN: couldn't pull any frames from $VIDEO. Send me 2-4 screenshots from it instead."
  exit 3
fi

# Displayed size (after iPhone rotation) = size of an extracted frame at full res.
TMP_FULL="$(mktemp --suffix=.png 2>/dev/null || mktemp)"
ffmpeg -hide_banner -loglevel error -y -ss 0 -i "$VIDEO" -frames:v 1 -f image2 -vcodec png "$TMP_FULL" </dev/null
WH="$(ffprobe -v error -show_entries stream=width,height -of csv=p=0:s=x "$TMP_FULL" | head -n1)"
rm -f "$TMP_FULL"
W="${WH%x*}"; H="${WH#*x}"
RATIO="$(python3 -c "
w,h=$W,$H
known={'9:16':9/16,'16:9':16/9,'1:1':1,'4:5':4/5,'3:4':3/4,'4:3':4/3,'2:3':2/3,'21:9':21/9,'19.5:9 (iPhone screen)':19.5/9,'9:19.5 (iPhone screen)':9/19.5}
r=w/h; k=min(known,key=lambda n:abs(known[n]-r)); print(k if abs(known[k]-r)<0.03 else f'{w}:{h}')")"

echo "VIDEO: $VIDEO"
printf 'LENGTH: %.1f s\n' "$DUR"
echo "SIZE: ${W}x${H} (aspect ${RATIO})"
echo "FPS: $FPS"
if (( NCUTS > 0 )); then
  echo "CUTS: $NCUTS at $(printf '%s ' $CUTS)s (avg shot $(python3 -c "print(f'{$DUR/($NCUTS+1):.1f}')") s)"
else
  echo "CUTS: none detected (one continuous take)"
fi
echo "FRAMES (${#FRAMES[@]}):"
printf '  %s\n' "${FRAMES[@]}"
