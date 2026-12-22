# Prompt Translator benchmark: old pipeline vs Intelligence Engine 3.0

Run: first-run · 21 cases · 21 judged.

**How it was run.** Both pipelines got the same idea and settings. "Old" = the previous single call with the old rules (snapshot in `legacy/logic.js`). "New" = `engine.js` `generate()` (plan → optional web research → write → check → repair). Model calls went through headless Claude Code with the Sonnet model (not the artifact's own model). A separate blind judge call (same model family, A/B order randomised per case) scored each answer 1–5 on ten criteria and picked the better one. Uploaded images were not sent (cases describe them in text). Penalties are the automatic checks from `validate.js` run on both outputs.

## Result

- Judge picked **new 19**, old 1, tie 1 of 21.
- Mean total score (10–50): old **34.5**, new **43.4**.

## Scores per criterion (mean 1–5)

| Criterion | Old | New | Change |
|---|---|---|---|
| Intent | 3.81 | 4.71 | +0.90 |
| Specificity | 3.76 | 4.33 | +0.57 |
| Technical correctness | 3.48 | 4.05 | +0.57 |
| Natural writing | 3.29 | 4.48 | +1.19 |
| Creative quality | 2.95 | 3.90 | +0.95 |
| Model compatibility | 3.24 | 4.33 | +1.10 |
| Relevance of details | 3.24 | 4.29 | +1.05 |
| Factual accuracy | 3.86 | 4.76 | +0.90 |
| No contradictions | 3.57 | 4.43 | +0.86 |
| Overall usefulness | 3.33 | 4.14 | +0.81 |

## Automatic checks (validate.js)

| | Old | New |
|---|---|---|
| Errors (contradictions, tool rules broken, no motion in image-to-video) | 0 | 0 |
| Warnings (hype words, length, negation wording, tag lists) | 0 | 0 |
| Answers repaired after a failed check | – | 1 |

## Speed (wall time per answer)

| Mode | Cases | Old median | New median | New slowest | Calls per answer (new) |
|---|---|---|---|---|---|
| smart | 18 | 4.5 s | 13.0 s | 44.9 s | 2.1 |
| fast | 2 | 4.0 s | 5.5 s | 5.7 s | 1.0 |
| research | 1 | 9.1 s | 91.3 s | 91.3 s | 4.0 |

New pipeline, median per stage: plan 5.1 s, write 6.2 s, research 54.3 s (2 case(s)), repair 5.7 s (1 case(s)).

Cost of the whole run (both pipelines + judge, as reported by Claude Code): 85 calls, 268824 input / 57801 output tokens, about $2.51.

## Per case

| Case | Tool | Mode | Judge | Old | New | Old words | New words | Research |
|---|---|---|---|---|---|---|---|---|
| 01-simple-image | – | smart | new | 38 | 44 | 94 | 112 | – |
| 01-simple-image-fast | – | fast | new | 37 | 44 | 88 | 111 | – |
| 02-product-photo | Nano Banana | smart | new | 32 | 41 | 114 | 102+94 | – |
| 03-cinematic-video | Veo | smart | new | 34 | 44 | 88 | 107 | – |
| 04-i2v | Runway | smart | new | 23 | 39 | – | 60 | – |
| 05-perfume-ad | – | smart | new | 37 | 45 | 106 | 114 | – |
| 06-fashion | Midjourney | smart | new | 39 | 49 | 96 | 104 | – |
| 07-architecture | FLUX | smart | new | 39 | 47 | 95 | 115 | – |
| 08-portrait | Nano Banana | smart | new | 32 | 42 | 118 | 109 | – |
| 09-social | Kling | smart | new | 35 | 46 | 101 | 129 | – |
| 10-documentary | Veo | smart | new | 37 | 45 | 107 | 116 | – |
| 11-animation | Kling | smart | new | 33 | 45 | 100 | 115 | – |
| 12-multi-subject | Veo | smart | old | 38 | 37 | 96 | 115 | – |
| 13-research-trends | – | research | new | 32 | 42 | 103 | 110 | used, 8 findings, 0 dropped |
| 14-model-runway | Runway | smart | new | 34 | 46 | 89 | 98 | used, 6 findings, 0 dropped |
| 15-ambiguous | – | smart | tie | 37 | 36 | – | – | – |
| 16-contradictory | Veo | smart | new | 35 | 44 | 105 | 108 | – |
| 17-bulgarian | Kling | smart | new | 33 | 43 | 95 | 125 | – |
| 18-tokyo | – | smart | new | 33 | 42 | 90 | 109 | – |
| 18-tokyo-fast | – | fast | new | 34 | 44 | 92 | 109 | – |
| 19-chef | Veo | smart | new | 33 | 47 | 106 | 106 | – |

## Judge's reasons

- **01-simple-image** (new): A gives a more concrete, natural description with coherent backlight and shadow direction that suits steam and morning, with only a slight tension between crisp wood detail and shallow focus. B adds an unrequested title space, a moody 'solitary, disciplined' tone and stylistic extras that drift from a simple morning coffee.
- **01-simple-image-fast** (new): A stays close to the simple idea with concrete, coherent observed detail (wet ring, raking light, steam against a dark background) in natural prose. B adds unrequested choices such as title space, 9:16, film grain and a 'silent, disciplined, cinematic mood', which read as template filler.
- **02-product-photo** (new): B gives a clean, shop-ready square shot and firmly locks the real wallet's details, although its text-only fallback invents the wallet's colour and style. A picks a poorly suited 9:16 moody composition and adds a NEGATIVE list that Nano Banana has no documented field for.
- **03-cinematic-video** (new): B hides the face reliably by shooting from behind with a hood, and gives a clear, physically coherent action, camera move and sound design. A forces an unrequested vertical 9:16 that works against the movie look and its own anamorphic cue, and relies on shadow alone to hide the face in a low-angle shot.
- **04-i2v** (new): B gives a ready-to-paste, image-agnostic Runway i2v prompt with one camera move and one restrained subject motion, though it stays somewhat generic. A only asks for the image or a description, which delivers nothing usable, and it cites a file name that the request gives no sign of.
- **05-perfume-ad** (new): B describes a coherent, physically plausible studio setup in natural language, with clear light direction, material behaviour and space for copy. A is solid but mixes a cool desaturated grade with a warm amber palette and light, stacks haze, hard rim and mood tags, and reads more like a template.
- **06-fashion** (new): B leads with the lookbook intent and builds a coherent, garment-serving light setup (backlight plus concrete bounce to keep detail in the black fabric). A mixes overcast sky with blue-hour rim light, adds unrequested title space, and its moody crushed blacks and shallow depth of field risk hiding the clothes.
- **07-architecture** (new): A leads with the subject and gives concrete, honest material detail with a coherent light and lens plan (warm sun on the top floors, blue shade below, corrected verticals), which delivers both the beauty and the honesty. B is solid but more generic, opens with camera angle instead of the subject, and carries some filler such as "standing still and solid" and mood adjectives.
- **08-portrait** (new): B reads like a real photo brief and protects the actual client's likeness, though it assumes an attached photo in a text-to-image task without flagging it, and the comb in a crossed-arm pose is slightly awkward. A would produce a generic stranger, adds a NEGATIVE block the tool has no field for, and invents title space and a 9:16 layout nobody asked for.
- **09-social** (new): B opens mid-pull, which makes a stronger TikTok hook, and it locks a single continuous take with controlled audio, as Kling's documented behaviour calls for. A wastes the opening on a dead hang, omits the no-cuts instruction despite multi-shot being on by default, and appends a long negative list that Kling's guide warns against.
- **10-documentary** (new): B reads like genuine unpolished shop footage, with phone capture, autofocus hunting and one concrete jet-cleaning action, which suits "real, nothing fancy". A is solid but leans on film styling (35mm, grain, 24fps, shallow depth of field) and packs several disassembly steps into 8 seconds, though B's tiny straw-and-jet manipulation is also a rendering risk.
- **11-animation** (new): B locks a single continuous take, which matters because Kling cuts on its own by default. It hides the face naturally by filming from behind and uses tangible cardboard-and-clay details. A omits the no-cuts instruction, appends a long negative list that Kling's guide warns can add errors, and packs an alley-to-open-street move into 6 seconds.
- **12-multi-subject** (old): A hides faces simply and reliably in a compact, clean Veo prompt. B choreographs the wrench handoff better, but its face-hiding is muddled: "head bowed out of view below the frame's top edge" makes no spatial sense, and the third friend faces the tools from behind the bike, likely exposing a face. Both assume "bike" means a motorcycle.
- **13-research-trends** (new): B reads as a current fashion film, with trend-aware styling, movement that shows off the fabrics, and a face-hiding framing built into the shot. A is a generic dark moto-garage mood piece with muddled direct-flash and overhead-tube lighting, a walk-away that downplays the clothes, and a bloated negative list.
- **14-model-runway** (new): A is a clean, visual prompt that leads with the camera motion and keeps one simple action, with concrete choices (red raincoat, clear umbrella) that make her easy to follow. B stacks jargon and mood tags, adds an unrequested 9:16 ratio, duration and 24fps that don't belong in a Runway prompt, and pulls between "crowded", "weaving" and "solitary".
- **15-ambiguous** (tie): Asking is right, since "the shop" is ambiguous, and the two questions are nearly identical. B names a third concrete option but drops the open fallback, while A keeps "another one"; the shop names in both can't be verified from the request shown.
- **16-contradictory** (new): A keeps the user's paradox intact with a real low sun in a night sky, and gives a clear full orbit, a still subject and clean sound in natural prose. B softens the sun to a 'golden-hour-style beam' and adds stock cinematic filler (anamorphic in 9:16, 24fps, crushed blacks, film grain, drone) that does little for the request.
- **17-bulgarian** (new): A fits Kling: it asks for one continuous shot with no cuts, gives clear motion and audio, and keeps negatives minimal. B omits the no-cuts instruction despite multi-shot being on by default, and adds a long negative block and camera jargon (anamorphic, 24fps) that may not help; neither answers in Bulgarian.
- **18-tokyo** (new): A gives a clear, filmable subject, action and light design that should produce a distinctive result, though its boots fall outside the knees-up framing. B is more generic, hides her face by shooting from behind without being asked, calls signs "sodium-vapor", and pairs an anamorphic look with vertical 9:16.
- **18-tokyo-fast** (new): B is a clear, coherent single shot with concrete, motivated light changes and natural prose. A has muddled blocking ("starting a few steps ahead" in a rear follow shot), pairs an anamorphic look with a vertical 9:16 frame, and leans on a stack of style keywords.
- **19-chef** (new): A gives one achievable, physically coherent action with precise tactile detail, clear light and camera, and a clean sound bed that suits an 8-second Veo clip. B crams kneading, folding, slicing an unrolled-then-rolled sheet and lifting into one shot, and adds an unrequested 9:16 ratio, music and frame-rate clutter.

## Acceptance tests (section 18 of the brief)

### A. A woman walking through Tokyo at night.

Settings: Video, Medium. Judge: new (old 33, new 42).

**Old:**

```
Medium-wide rear tracking shot at eye level, a woman in a long dark coat walks alone through a narrow Tokyo side street at night, starting at a steady pace and gradually moving deeper into the glow ahead. Light rain, wet asphalt mirroring neon and sodium-vapor signs without readable text. Slow, smooth follow camera. 35mm anamorphic look, shallow depth of field, soft bokeh. Low-key lighting, cool shadows, warm practical highlights, muted grade, fine film grain. Quiet, moody, grounded. Audio: footsteps, soft rain, distant city hum. 9:16 vertical, 7 seconds, 24fps.

NEGATIVE: cartoon look, readable text, logos, warped limbs, sliding feet, flickering, sudden cuts, changing outfit
```

**New:**

```
Vertical 9:16, one continuous 7-second shot. A Japanese woman in her late twenties, with a blunt black bob, long charcoal wool coat, rust-orange scarf and black ankle boots, walks toward the camera down a narrow Shinjuku side street at night, just after rain. The camera glides backward at her pace, framing her from the knees up. Her steps are unhurried and grounded, coat hem swinging, eyes glancing once toward a glowing ramen doorway. Red paper lanterns and shopfronts light her face with warm tones, while cool blue neon reflects off the wet pavement. Shallow depth of field, soft pedestrians passing behind. Quiet street ambience, footsteps on wet asphalt.

NEGATIVE: sliding feet, warped hands, face morphing, outfit changes, extra limbs, readable text, watermark, cuts
```

### B. Make this image move naturally

Settings: Video, Medium, Runway. Judge: new (old 23, new 39).

**Old:**

```
QUESTION: photo.jpg didn't come through (I only see the file name), so can you attach it again, or tell me in one line what's in it?
```

**New:**

```
The camera makes a slow, steady dolly-in. The main subject comes gently to life with one small, weighted movement that follows naturally from its current pose, then settles. Loose, light elements already in the frame respond softly and slightly behind. The head angle stays exactly as it starts. Shapes, proportions, background and lighting remain consistent throughout one continuous, unhurried shot.
```

### C. Make an advertisement for this perfume: a heavy square bottle of smoky grey glass with a raw brass cap, woody unisex scent

Settings: Image, Medium. Judge: new (old 37, new 45).

**Old:**

```
Low-angle close-up product shot of a heavy square perfume bottle of smoky grey glass with a raw brass cap, standing firmly on a dark, rough-cut walnut block with curls of cedar shavings at its base. Bottle in the lower center third, clean dark negative space above for a title. 85mm macro lens, shallow depth of field, background melting into soft haze. A narrow warm side light and hard rim light trace the glass edges, glow through the liquid and catch the brushed brass grain. Deep shadows, charcoal, amber and brass palette, cool desaturated grade, fine film grain. Grounded, quiet, woody, unisex mood. Photorealistic, 9:16 vertical.

NEGATIVE: text, letters, logos, watermark, people, hands, flowers, pastel colors, bright white background, flat lighting, cartoon, 3D render look, plastic cap, polished chrome, round bottle, warped glass, extra bottles
```

**New:**

```
A 4:5 product advertisement photograph of a heavy square perfume bottle in smoky grey glass with a thick solid base and a raw, unpolished brass cap, its faces plain and unmarked. It stands on a block of split dark cedar with a rough, fibrous grain. Low warm light rakes from behind and to the left, passing through the glass to show the liquid level and drawing one crisp edge down the side. A soft fill catches the matte, tooled grain of the brass. Shot slightly below cap height on a 100mm macro lens, bottle and front of the wood sharp, against a smooth warm taupe backdrop with open space in the upper third.

NEGATIVE: text, logo, label, people, hands, smoke, liquid splashes, floating objects, flowers, marble, gold, polished chrome, lens flare
```

### D. Create a modern fashion video using current visual trends

Settings: Video, Medium. Judge: new (old 32, new 42).

**Old:**

```
Low-angle full-body rear tracking shot of a man in an oversized black leather jacket, wide-leg charcoal trousers and chunky black boots, face never visible. He walks away through a concrete underground garage at night, stops beside a parked matte-black motorcycle, then rolls his shoulders as the jacket settles. The camera follows low and steady, easing to a stop with him. 24mm wide lens, moderate depth of field, hard direct-flash key with cool overhead tubes, deep shadows, desaturated grade, 35mm grain, slight motion blur on his steps. Confident, quiet mood. Audio: boot echoes, leather creak, low bass pulse. 9:16 vertical, 7 seconds, 24fps.

NEGATIVE: visible face, cartoon look, bright cheerful colors, logos, brand names, on-screen text, watermark, warped hands, extra limbs, outfit changing mid-shot, floating feet, camera shake, scene cuts
```

**New:**

```
Vertical 9:16, one continuous 7-second shot. A woman, framed from the nose down, is already coming down an ornate old hotel staircase in an oversized charcoal wool coat, a butter-yellow satin bias skirt and burgundy loafers with white socks. She grabs the coat's lapel, swings it wide, then hops off the last step so the satin ripples and settles. The handheld camera retreats ahead of her at knee height, slightly tilted, looking up. Hard on-camera flash makes the fabrics crisp and throws a sharp shadow onto the cream wall, while warm window light fills the stairwell behind. Natural film-like grain. Sound: loafers on stone, fabric swishing, one solid landing.

NEGATIVE: visible eyes, full face, on-screen text, logos, captions, extra limbs, warped hands, extra people
```

Research used (used, 0 unsupported claim(s) dropped):

- [official] For image-to-video, write the prompt almost entirely about motion (model movement, fabric behaviour, camera) and let the input still carry the look, wardrobe and styling. A fashion workflow therefore needs two prompts: one for the keyframe and one for the motion. — https://help.runwayml.com/hc/en-us/articles/48324313115155-Image-to-Video-Prompting-Guide
- [official] State what should happen, not what to avoid: write 'locked camera' rather than 'no camera movement'. Runway says negative phrasing can be unpredictable or produce the opposite result. — https://help.runwayml.com/hc/en-us/articles/39789879462419-Gen-4-Video-Prompting-Guide
- [official] For a multi-look edit in Kling 3.0, use Custom Multi-Shot: number up to six shots and give each its own duration, framing, camera movement and action. Shot durations must add up to the total clip length. — https://kling.ai/blog/kling-video-3-multi-shot-guide
- [official] In Gemini Omni, ask explicitly for 'one continuous shot' or 'oner' when you don't want cuts, and 'static' or 'locked off' for a fixed frame. Refine with targeted follow-up edits instead of rewriting the whole prompt. — https://deepmind.google/models/gemini-omni/prompt-guide/
- [official] For Veo 3.1, Google's formula is cinematography, subject, action, context, then style and ambiance. Lead with shot type, lens and camera movement, and describe sound explicitly. — https://cloud.google.com/blog/products/ai-machine-learning/ultimate-prompting-guide-for-veo-3-1
- [community] For Seedance 2.5 with references, number each upload (Image 1, Video 1) and state its role, such as face, garment or location. Third-party summaries give the order as subject, action, scene, style, camera, audio; the primary ByteDance guide was not retrieved. — https://dev.to/super_lewis/the-seedance-25-prompting-guide-in-english-4hen
- [official] Check which model you are writing for before using Veo-era templates. Google says Gemini Omni is replacing Veo 3.1 in the Gemini app. Its prompt guide supports direct camera language ("locked off", "push in", "dolly zoom", "film camera", "webcam style") and "one continuous shot", and the API docs accept timing in plain language or timecodes such as [0-5s]. Third-party reports of Veo tiers leaving  — https://deepmind.google/models/gemini-omni/prompt-guide/
- [official] For Runway, start with the core motion and add camera, scene motion and style one element at a time. Use positive phrasing: "locked camera, the camera remains still" instead of "no camera movement". This advice is from the Gen-4 guide, so test it on Gen-4.5. — https://help.runwayml.com/hc/en-us/articles/39789879462419-Gen-4-Video-Prompting-Guide

- Trend (high): Visibly hand-made holiday films — https://www.glossy.co/fashion/fashion-briefing-as-ai-content-takes-over-brands-embrace-hand-drawn-animation-for-holiday/
- Trend (medium): Narrative fashion film over the single hero still — https://elle.in/trending/the-return-of-the-fashion-film-12480364
- Trend (low): Grainy, desaturated tape look — https://www.culturedmag.com/article/2026/09/03/fashion-jil-sander-moni-haworth-fall-winter-2026-campaign/
- Trend (medium): Direct flash, deliberately unpolished — https://theimpression.com/lueder-spring-2027-ad-campaign-review/

### E. Optimize this for Runway: a woman walks through a rainy night market, the camera follows her

Settings: Video, Medium, Runway. Judge: new (old 34, new 46).

**Old:**

```
Smooth tracking shot following from behind. Medium shot at shoulder height: a woman in a dark coat walks steadily through a crowded night market in the rain, weaving past stalls and passing umbrellas, rainwater beading on her hair and shoulders. Steam rises from food carts, and the wet pavement mirrors neon and warm stall bulbs. 35mm lens, shallow depth of field, soft bokeh. Low-key motivated lighting, cool shadows against warm practical lights, desaturated grade, fine film grain. Moody, solitary, cinematic. Vertical 9:16, 8 seconds, 24fps, one continuous take.
```

**New:**

```
A smooth tracking shot follows a woman from behind at shoulder height, holding a steady distance as she walks at an unhurried pace down a narrow night market aisle in steady rain. She wears a deep red raincoat and carries a clear plastic umbrella, drops beading and sliding across it. Warm bulbs from food stalls on both sides glow through the umbrella and stretch in reflections across the wet pavement. Steam drifts from a cooking cart, and shoppers pass along the edges, leaving her path open. Shallow depth of field, natural color, warm light against cool blue shadows.
```

Research used (used, 0 unsupported claim(s) dropped):

- [official] Build the text-to-video prompt from two parts: what is seen (subject, setting, lighting, framing, style) and how it moves (subject action, environment motion, camera motion, speed). Plain sentences generally give more control than keyword lists. A loose order of shot, subject and action, environment, then details works, but clarity matters more than order or word count, and very long prompts can c — https://help.runwayml.com/hc/en-us/articles/42460036199443-Text-to-Video-Prompting-Guide
- [official] Phrase instructions positively: say what should appear (for example, 'sharp focus') rather than listing what to avoid. — https://help.runwayml.com/hc/en-us/articles/47313698911891-Introduction-to-Prompting
- [official] Fit the action to a 2-10 second clip. Timestamps (e.g. 00:00-00:03) can sequence beats; the guide says they work best alongside a natural-language description, with realistic time for each action. For a camera move through a scene, describe what is in view or revealed at each phase. — https://help.runwayml.com/hc/en-us/articles/42460036199443-Text-to-Video-Prompting-Guide
- [official] Name a specific camera behaviour instead of relying on words like 'cinematic'. For a locked-off shot, say in natural language that the camera stays still. Runway's camera resource suggests that if a clip drifts or warps, cut to a single move and generate the next beat as a separate clip. — https://runway.com/resources/ai-camera-prompts
- [official, December 2025] Gen-4.5 has known weak spots: effects can precede causes, objects can vanish or appear, and actions tend to succeed even when they should fail. For a simple idea, favour one clear subject and action, spell out cause and effect in order, and avoid relying on an object staying consistent while hidden. The simplification advice is our inference from these limits. — https://runway.com/research/introducing-runway-gen-4.5
- [observation, 2026-02-10] Confirm which model is selected in Runway. Gen-4.5 is the newest Runway-built general video model this search could verify (on the developer API from February 10, 2026). Runway also hosts third-party models such as Seedance and Kling, so Gen-4.5 advice should not be assumed to apply to them. — https://docs.dev.runwayml.com/api-details/api_changelog/



### F. A realistic video of a chef preparing pasta.

Settings: Video, Medium, Veo. Judge: new (old 33, new 47).

**Old:**

```
Medium close-up from a slightly high three-quarter angle, a chef in a dark apron kneads fresh pasta dough on a flour-dusted wooden counter, folds it once, then slices a rolled sheet into ribbons and lifts them, loose flour falling from his fingers. A dim, working restaurant kitchen in the evening, steam rising from a pot behind him. Slow push-in, 50mm lens, shallow depth of field. Warm motivated side light, deep soft shadows, natural skin and dough texture, muted cinematic grade, fine film grain. Grounded, focused mood, realistic physics. Audio: dough thudding on wood, knife taps, simmering water, quiet low music. 9:16 vertical, 8 seconds, 24fps.

NEGATIVE: cartoon, animation, plastic-looking food, deformed hands, extra fingers, warped knife, morphing dough, text, watermark, logos, jump cuts
```

**New:**

```
Medium close-up from just above counter height, slowly dollying in. A chef in a worn linen apron stands at a floured wooden table in a lived-in restaurant kitchen. With curled fingertips guiding the knife, the chef slices a loosely folded sheet of golden egg pasta into even strips, then lifts a handful of tagliatelle, letting the ribbons unfurl and drop into a soft nest. Low window light from the side catches drifting flour and the dough's matte grain. Realistic documentary look, warm natural colour, shallow depth of field. Sound: crisp knife taps on wood, a soft rustle of pasta, a pot simmering faintly in the background.

NEGATIVE: text, captions, subtitles, music, dialogue, cartoon, extra fingers, deformed hands, plastic-looking food
```

## Limits of this benchmark

- One run per case: model output varies between runs, so small differences are noise.
- The judge is the same model family as the writer, and judged without seeing the images.
- Sonnet through Claude Code is not necessarily the model the artifact gets in the Claude app.
- Research cases depend on what the web returned that day.
