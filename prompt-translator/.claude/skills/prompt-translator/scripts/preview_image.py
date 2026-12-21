#!/usr/bin/env python3
"""Preview image for a finished prompt.

With an image API key set -> generates <out>.png through the chosen provider.
With no key (or if the API call fails) -> draws a simple SVG storyboard sketch <out>.svg.

Providers (pick with PREVIEW_PROVIDER, else the first key found is used, in this order):
  gemini     GEMINI_API_KEY        default model gemini-2.5-flash-image  (accepts --ref image)
  openai     OPENAI_API_KEY        default model gpt-image-1
  replicate  REPLICATE_API_TOKEN   default model black-forest-labs/flux-schnell
Override the model with PREVIEW_MODEL. Standard library only, no installs needed.

Example (run from prompt-translator/):
  python3 .claude/skills/prompt-translator/scripts/preview_image.py \
    --prompt "Low-angle medium shot from behind ..." --out prompts/2026-12-21-garage-preview \
    --shot medium --figure center --light back --caption "Garage, night, rain" --camera "slow push-in"
"""
from __future__ import annotations

import argparse
import base64
import json
import math
import mimetypes
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path
from xml.sax.saxutils import escape

FACELESS = ("Faceless rule: any person is seen from behind, in silhouette or with the face in deep shadow; "
            "no visible facial features.")

KEYS = {"gemini": "GEMINI_API_KEY", "openai": "OPENAI_API_KEY", "replicate": "REPLICATE_API_TOKEN"}
DEFAULT_MODELS = {"gemini": "gemini-2.5-flash-image", "openai": "gpt-image-1",
                  "replicate": "black-forest-labs/flux-schnell"}


def pick_provider(explicit: str | None) -> str | None:
    name = (explicit or os.environ.get("PREVIEW_PROVIDER", "")).strip().lower()
    if name:
        if name not in KEYS:
            sys.exit(f"Unknown provider '{name}'. Use one of: {', '.join(KEYS)}")
        return name if os.environ.get(KEYS[name]) else None
    for name, env in KEYS.items():
        if os.environ.get(env):
            return name
    return None


def http_json(url: str, body: dict, headers: dict, timeout: int = 180) -> dict:
    req = urllib.request.Request(url, data=json.dumps(body).encode(), method="POST",
                                 headers={"Content-Type": "application/json", **headers})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read())


def gen_gemini(prompt, aspect, model, ref):
    parts = [{"text": prompt}]
    if ref:
        mime = mimetypes.guess_type(ref)[0] or "image/jpeg"
        parts.append({"inline_data": {"mime_type": mime, "data": base64.b64encode(Path(ref).read_bytes()).decode()}})
    body = {"contents": [{"parts": parts}],
            "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": aspect}}}
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    data = http_json(url, body, {"x-goog-api-key": os.environ["GEMINI_API_KEY"]})
    for part in data.get("candidates", [{}])[0].get("content", {}).get("parts", []):
        blob = part.get("inlineData") or part.get("inline_data")
        if blob and blob.get("data"):
            return base64.b64decode(blob["data"])
    raise RuntimeError(f"no image in Gemini response: {json.dumps(data)[:300]}")


def gen_openai(prompt, aspect, model, ref):
    size = {"9:16": "1024x1536", "2:3": "1024x1536", "4:5": "1024x1536", "3:4": "1024x1536",
            "16:9": "1536x1024", "3:2": "1536x1024", "4:3": "1536x1024"}.get(aspect, "1024x1024")
    data = http_json("https://api.openai.com/v1/images/generations",
                     {"model": model, "prompt": prompt, "size": size, "n": 1},
                     {"Authorization": f"Bearer {os.environ['OPENAI_API_KEY']}"})
    item = data["data"][0]
    if item.get("b64_json"):
        return base64.b64decode(item["b64_json"])
    with urllib.request.urlopen(item["url"], timeout=120) as r:
        return r.read()


def gen_replicate(prompt, aspect, model, ref):
    data = http_json(f"https://api.replicate.com/v1/models/{model}/predictions",
                     {"input": {"prompt": prompt, "aspect_ratio": aspect, "output_format": "png"}},
                     {"Authorization": f"Bearer {os.environ['REPLICATE_API_TOKEN']}", "Prefer": "wait"})
    out = data.get("output")
    url = out[0] if isinstance(out, list) else out
    if not url:
        raise RuntimeError(f"no output from Replicate (status {data.get('status')}): {data.get('error')}")
    with urllib.request.urlopen(url, timeout=120) as r:
        return r.read()


GENERATORS = {"gemini": gen_gemini, "openai": gen_openai, "replicate": gen_replicate}


# ---------------------------------------------------------------- SVG storyboard

def figure_svg(cx: float, base_y: float, h: float, rim: str, rim_color: str) -> str:
    """Faceless figure seen from behind: head, neck, shoulders, torso (hoodie-like block)."""
    u = h / 8  # head-unit
    head_r = u * 0.55
    hy = base_y - h + head_r
    sh_y = hy + head_r + u * 0.35
    sh_w = u * 1.25
    hip_w = u * 0.9
    hip_y = base_y - h * 0.47
    leg_w = u * 0.42
    body = (f"M{cx - sh_w:.1f},{sh_y + u * .25:.1f} Q{cx - sh_w:.1f},{sh_y:.1f} {cx - sh_w * .6:.1f},{sh_y:.1f} "
            f"L{cx + sh_w * .6:.1f},{sh_y:.1f} Q{cx + sh_w:.1f},{sh_y:.1f} {cx + sh_w:.1f},{sh_y + u * .25:.1f} "
            f"L{cx + hip_w:.1f},{hip_y:.1f} L{cx + hip_w * .95:.1f},{base_y:.1f} L{cx + leg_w * .3:.1f},{base_y:.1f} "
            f"L{cx:.1f},{hip_y + u * .5:.1f} L{cx - leg_w * .3:.1f},{base_y:.1f} L{cx - hip_w * .95:.1f},{base_y:.1f} "
            f"L{cx - hip_w:.1f},{hip_y:.1f} Z")
    parts = [f'<path d="{body}" fill="#050505"/>',
             f'<rect x="{cx - u * .22:.1f}" y="{hy + head_r * .7:.1f}" width="{u * .44:.1f}" height="{u * .5:.1f}" fill="#050505"/>',
             f'<circle cx="{cx:.1f}" cy="{hy:.1f}" r="{head_r:.1f}" fill="#050505"/>']
    # rim light edge on the lit side(s)
    sides = {"left": [-1], "right": [1], "back": [-1, 1], "top": [], "front": []}.get(rim, [])
    for s in sides:
        parts.append(f'<path d="M{cx + s * head_r * .2:.1f},{hy - head_r:.1f} A{head_r:.1f},{head_r:.1f} 0 0 {1 if s > 0 else 0} '
                     f'{cx + s * head_r:.1f},{hy:.1f}" stroke="{rim_color}" stroke-width="3" fill="none"/>')
        parts.append(f'<path d="M{cx + s * sh_w * .6:.1f},{sh_y:.1f} Q{cx + s * sh_w:.1f},{sh_y:.1f} {cx + s * sh_w:.1f},{sh_y + u * .25:.1f} '
                     f'L{cx + s * hip_w:.1f},{hip_y:.1f}" stroke="{rim_color}" stroke-width="3" fill="none"/>')
    if rim == "top":
        parts.append(f'<path d="M{cx - head_r:.1f},{hy - head_r * .2:.1f} A{head_r:.1f},{head_r:.1f} 0 0 1 {cx + head_r:.1f},{hy - head_r * .2:.1f}" '
                     f'stroke="{rim_color}" stroke-width="3" fill="none"/>')
    return "\n".join(parts)


def storyboard_svg(a) -> str:
    aw, ah = (float(x) for x in a.aspect.split(":"))
    W = 540
    H = round(W * ah / aw)
    warm = "#ffb347"
    fx = {"left": W / 3, "center": W / 2, "right": W * 2 / 3}[a.figure]
    if a.shot == "wide":
        fh, base, horizon = H * 0.2, H * 0.78, H * 0.62
    elif a.shot == "medium":
        fh, base, horizon = H * 0.75, H * 1.12, H * 0.45
    else:  # close: head and shoulders fill the frame, bottom cropped
        fh, base, horizon = H * 1.6, H * 1.55, H * 0.35
    head_y = base - fh + fh / 16

    light_pos = {"left": (W * 0.06, H * 0.3), "right": (W * 0.94, H * 0.3), "top": (fx, H * 0.08),
                 "back": (fx, max(horizon - H * 0.12, H * 0.12)), "front": (W / 2, H * 0.97)}[a.light]
    lx, ly = light_pos
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" font-family="Helvetica, Arial, sans-serif">',
           '<defs><radialGradient id="glow"><stop offset="0" stop-color="#ffb347" stop-opacity=".55"/>'
           '<stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>'
           '<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1f26"/>'
           '<stop offset="1" stop-color="#0c0d10"/></linearGradient></defs>',
           f'<rect width="{W}" height="{H}" fill="url(#bg)"/>',
           f'<rect y="{horizon:.0f}" width="{W}" height="{H - horizon:.0f}" fill="#15171b"/>',
           f'<line x1="0" y1="{horizon:.0f}" x2="{W}" y2="{horizon:.0f}" stroke="#3a3f47" stroke-width="1.5"/>']
    # light glow + cone toward the figure
    out.append(f'<circle cx="{lx:.0f}" cy="{ly:.0f}" r="{W * .42:.0f}" fill="url(#glow)"/>')
    out.append(f'<polygon points="{lx:.0f},{ly:.0f} {fx - W * .18:.0f},{min(base, H):.0f} {fx + W * .18:.0f},{min(base, H):.0f}" '
               f'fill="{warm}" opacity=".07"/>')
    out.append(figure_svg(fx, base, fh, a.light, warm))
    # rule-of-thirds guides
    for i in (1, 2):
        out.append(f'<line x1="{W * i / 3:.0f}" y1="0" x2="{W * i / 3:.0f}" y2="{H}" stroke="#ffffff" stroke-opacity=".12" stroke-dasharray="6 8"/>')
        out.append(f'<line x1="0" y1="{H * i / 3:.0f}" x2="{W}" y2="{H * i / 3:.0f}" stroke="#ffffff" stroke-opacity=".12" stroke-dasharray="6 8"/>')
    # light icon + arrow
    out.append(f'<circle cx="{lx:.0f}" cy="{ly:.0f}" r="11" fill="{warm}"/>')
    for k in range(8):
        ang = k * math.pi / 4
        out.append(f'<line x1="{lx + 15 * math.cos(ang):.0f}" y1="{ly + 15 * math.sin(ang):.0f}" '
                   f'x2="{lx + 22 * math.cos(ang):.0f}" y2="{ly + 22 * math.sin(ang):.0f}" stroke="{warm}" stroke-width="2"/>')
    tx, ty = fx, max(min(head_y, H * .85), H * .12)
    dx, dy = tx - lx, ty - ly
    dist = max((dx * dx + dy * dy) ** .5, 1)
    if dist > 70 and a.light != "back":
        sx, sy = lx + dx / dist * 30, ly + dy / dist * 30
        ex, ey = tx - dx / dist * 40, ty - dy / dist * 40
        out.append(f'<line x1="{sx:.0f}" y1="{sy:.0f}" x2="{ex:.0f}" y2="{ey:.0f}" stroke="{warm}" stroke-width="2" '
                   f'stroke-dasharray="8 6" marker-end="url(#arr)"/>')
        out.insert(1, f'<defs><marker id="arr" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto">'
                      f'<path d="M0,0 L10,5 L0,10 z" fill="{warm}"/></marker></defs>')
    lab_x = min(max(lx + (14 if lx < W / 2 else -14), 10), W - 10)
    anchor = "start" if lx < W / 2 else "end"
    if a.light in ("top", "back", "front"):
        anchor, lab_x = "middle", lx
    lab_y = ly - 30 if ly > 110 else ly + 40
    if a.light in ("back", "top"):
        lab_y = ly - 30 if ly > 110 else ly + 40
    out.append(f'<text x="{lab_x:.0f}" y="{lab_y:.0f}" fill="{warm}" font-size="15" text-anchor="{anchor}">KEY LIGHT ({a.light})</text>')
    # header + footer
    out.append(f'<rect width="{W}" height="64" fill="#000" opacity=".72"/>')
    out.append(f'<text x="18" y="27" fill="#fff" font-size="17" font-weight="bold" letter-spacing="2">STORYBOARD · KEYFRAME</text>')
    cam = f" · camera: {a.camera}" if a.camera else ""
    out.append(f'<text x="18" y="50" fill="#bbb" font-size="14">{escape(a.shot.upper())} shot · figure {escape(a.figure)}{escape(cam)} · {escape(a.aspect)}</text>')
    cap_h = 92
    out.append(f'<rect y="{H - cap_h}" width="{W}" height="{cap_h}" fill="#000" opacity=".78"/>')
    out.append(f'<text x="18" y="{H - cap_h + 36}" fill="#fff" font-size="20">{escape(a.caption or "")}</text>')
    out.append(f'<text x="18" y="{H - cap_h + 66}" fill="#888" font-size="13">face hidden · sketch only, not the final look</text>')
    out.append(f'<rect x="1" y="1" width="{W - 2}" height="{H - 2}" fill="none" stroke="#666" stroke-width="2"/>')
    out.append("</svg>")
    return "\n".join(out)


def main() -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    src = p.add_mutually_exclusive_group(required=True)
    src.add_argument("--prompt", help="the finished prompt text")
    src.add_argument("--prompt-file", help="file holding the prompt text")
    p.add_argument("--out", required=True, help="output path without extension, e.g. prompts/2026-12-21-x-preview")
    p.add_argument("--aspect", default="9:16")
    p.add_argument("--ref", help="reference image to pass in (Gemini only)")
    p.add_argument("--provider", choices=list(KEYS), help="override PREVIEW_PROVIDER")
    p.add_argument("--dry-run", action="store_true", help="show what would be sent, call nothing")
    g = p.add_argument_group("storyboard sketch (used when no key is set)")
    g.add_argument("--shot", choices=["wide", "medium", "close"], default="medium")
    g.add_argument("--figure", choices=["left", "center", "right"], default="center")
    g.add_argument("--light", choices=["left", "right", "top", "back", "front"], default="back")
    g.add_argument("--caption", default="")
    g.add_argument("--camera", default="")
    a = p.parse_args()

    prompt = a.prompt if a.prompt else Path(a.prompt_file).read_text(encoding="utf-8").strip()
    prompt = f"{prompt}\n{FACELESS}"
    out = Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    provider = pick_provider(a.provider)

    if provider:
        model = os.environ.get("PREVIEW_MODEL") or DEFAULT_MODELS[provider]
        if a.dry_run:
            print(f"DRY_RUN provider={provider} model={model} aspect={a.aspect} ref={a.ref or '-'}\n{prompt}")
            return 0
        try:
            img = GENERATORS[provider](prompt, a.aspect, model, a.ref)
            path = out.with_suffix(".png")
            path.write_bytes(img)
            print(f"IMAGE {path} (provider={provider}, model={model})")
            return 0
        except (urllib.error.URLError, urllib.error.HTTPError, RuntimeError, KeyError, IndexError, ValueError) as e:
            detail = e.read().decode(errors="replace")[:300] if isinstance(e, urllib.error.HTTPError) else str(e)
            print(f"PREVIEW_FAILED ({provider}): {detail}\nMaking an SVG storyboard instead.")
    else:
        print("NO_API_KEY: no image API key is set (GEMINI_API_KEY, OPENAI_API_KEY or REPLICATE_API_TOKEN). "
              "Making an SVG storyboard sketch instead.")
        if a.dry_run:
            return 0

    path = out.with_suffix(".svg")
    path.write_text(storyboard_svg(a), encoding="utf-8")
    print(f"STORYBOARD {path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
