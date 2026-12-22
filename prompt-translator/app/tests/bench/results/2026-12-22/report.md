# Prompt Translator benchmark: old pipeline vs Intelligence Engine 3.0

Run: 2026-12-22 · 21 cases · 21 judged.

**How it was run.** Both pipelines got the same idea and settings. "Old" = the previous single call with the old rules (snapshot in `legacy/logic.js`). "New" = `engine.js` `generate()` (plan → optional web research → write → check → repair). Model calls went through headless Claude Code with the Sonnet model (not the artifact's own model). A separate blind judge call (same model family, A/B order randomised per case) scored each answer 1–5 on ten criteria and picked the better one. Uploaded images were not sent (cases describe them in text). Penalties are the automatic checks from `validate.js` run on both outputs.

## Result

- Judge picked **new 20**, old 1, tie 0 of 21.
- Mean total score (10–50): old **35.1**, new **43.0**.

## Scores per criterion (mean 1–5)

| Criterion | Old | New | Change |
|---|---|---|---|
| Intent | 4.00 | 4.57 | +0.57 |
| Specificity | 3.86 | 4.33 | +0.48 |
| Technical correctness | 3.38 | 4.14 | +0.76 |
| Natural writing | 3.38 | 4.52 | +1.14 |
| Creative quality | 3.05 | 3.81 | +0.76 |
| Model compatibility | 3.19 | 4.24 | +1.05 |
| Relevance of details | 3.43 | 4.29 | +0.86 |
| Factual accuracy | 4.00 | 4.76 | +0.76 |
| No contradictions | 3.43 | 4.29 | +0.86 |
| Overall usefulness | 3.43 | 4.05 | +0.62 |

## Automatic checks (validate.js)

| | Old | New |
|---|---|---|
| Errors (contradictions, tool rules broken, no motion in image-to-video) | 0 | 0 |
| Warnings (hype words, length, negation wording, tag lists) | 9 | 0 |
| Answers repaired after a failed check | – | 1 |

## Speed (wall time per answer)

| Mode | Cases | Old median | New median | New slowest | Calls per answer (new) |
|---|---|---|---|---|---|
| smart | 18 | 4.6 s | 11.4 s | 17.8 s | 2.0 |
| fast | 2 | 5.2 s | 4.9 s | 5.3 s | 1.0 |
| research | 1 | 6.8 s | 40.6 s | 40.6 s | 5.0 |

New pipeline, median per stage: plan 5.0 s, write 6.2 s, research 26.7 s (1 case(s)), repair 5.4 s (1 case(s)).

Cost of the whole run (both pipelines + judge, as reported by Claude Code): 85 calls, 269818 input / 56334 output tokens, about $1.86.

## Per case

| Case | Tool | Mode | Judge | Old | New | Old words | New words | Research |
|---|---|---|---|---|---|---|---|---|
| 01-simple-image | – | smart | new | 37 | 46 | 92 | 103 | – |
| 01-simple-image-fast | – | fast | new | 37 | 46 | 93 | 88 | – |
| 02-product-photo | Nano Banana | smart | old | 37 | 38 | 104 | 111 | – |
| 03-cinematic-video | Veo | smart | new | 35 | 41 | 84 | 111 | – |
| 04-i2v | Runway | smart | new | 25 | 40 | – | 73 | – |
| 05-perfume-ad | – | smart | new | 37 | 43 | 104 | 113 | – |
| 06-fashion | Midjourney | smart | new | 41 | 44 | 110 | 84 | – |
| 07-architecture | FLUX | smart | new | 36 | 45 | 93 | 121 | – |
| 08-portrait | Nano Banana | smart | new | 33 | 43 | 112 | 102 | – |
| 09-social | Kling | smart | new | 34 | 44 | 97 | 108 | – |
| 10-documentary | Veo | smart | new | 32 | 44 | 103 | 96 | – |
| 11-animation | Kling | smart | new | 32 | 46 | 93 | 112 | – |
| 12-multi-subject | Veo | smart | new | 41 | 43 | 96 | 100 | – |
| 13-research-trends | – | research | new | 34 | 42 | 99 | 114 | used, 8 findings, 0 dropped |
| 14-model-runway | Runway | smart | new | 31 | 43 | 100 | 103 | – |
| 15-ambiguous | – | smart | new | 39 | 41 | – | – | – |
| 16-contradictory | Veo | smart | new | 32 | 41 | 100 | 108 | – |
| 17-bulgarian | Kling | smart | new | 32 | 43 | 99 | 116 | – |
| 18-tokyo | – | smart | new | 37 | 42 | 93 | 110 | – |
| 18-tokyo-fast | – | fast | new | 40 | 44 | 98 | 93 | – |
| 19-chef | Veo | smart | new | 36 | 44 | 101 | 102 | – |

## Judge's reasons

- **01-simple-image** (new): B reads like a natural brief with coherent backlight, shadow direction and steam visibility, plus a small believable detail in the bubbles at the rim. A adds unrequested elements (title space, a 'disciplined, solitary' mood, deep blacks, film grain) that pull a simple morning coffee toward a moody poster.
- **01-simple-image-fast** (new): B reads more naturally and lights the steam convincingly, with back-side window light against a dark room and one fitting detail, the coffee ring. A adds an unrequested title space and a moody "disciplined, solitary" cinematic grade that drifts from a simple morning coffee.
- **02-product-photo** (old): A narrowly wins because it tries to preserve the client's actual wallet, which matters most for a shop listing, although it assumes an attached photo in a text-to-image task and picks an odd 9:16 ratio. B is better crafted and better framed for a shop, but it invents a cognac, unmarked wallet that may not be the client's product.
- **03-cinematic-video** (new): B gives richer, playable choreography, a more convincing way to hide the face and a fuller sound design, though "whip of sleeves" contradicts the sleeveless hoodie. A is tight but more generic, and pairs a 9:16 frame with an anamorphic look; both chose vertical despite the movie-like brief.
- **04-i2v** (new): A gives a restrained, pasteable Runway prompt that works without seeing the image, since the tool itself receives it; its only weaknesses are some generic conditional phrasing and slight tension between the push-in and keeping the framing consistent. B stalls on a question when a safe natural-motion prompt was entirely possible, so the user gets nothing to use.
- **05-perfume-ad** (new): B reads like a real art director's brief, with a motivated backlight that shows the smoky glass, a clear composition and headline space. A is solid but more generic, asks for a macro lens and a low angle with a full bottle and title space, and pairs 'brushed' with 'unpolished' brass, though its cedar shavings signal the woody scent more directly.
- **06-fashion** (new): B stays focused on what a lookbook needs (readable garments, clear framing, consistent light, 4:5) with no conflicts. A is moodier and richer, but it mixes overcast sky with directional blue-hour rim light, and its dark grade, shallow focus and title space pull toward a cinematic editorial that could bury the black clothing.
- **07-architecture** (new): A leads with the subject and gives a coherent viewpoint and observed, humane details that deliver "beautiful but honest", though it adds winter and a 9:16 ratio nobody asked for. B invents space for a title, uses "no people" against FLUX's documented guidance on negatives, and pairs a low angle with straight verticals without explaining how.
- **08-portrait** (new): B is a clean, natural-language prompt that fits Nano Banana and preserves the real client's likeness, though it assumes an attached photo in a text-to-image task without telling the user to add one. A adds an unsupported NEGATIVE block and unrequested title space, and would generate a random stranger's face.
- **09-social** (new): B works as a hook by starting mid-pull, times the sunrise to the lockout, describes the muscle-up mechanics well and follows Kling's guidance on a single continuous shot and minimal negatives. A opens on a static dead hang, never blocks Kling's default multi-shot cuts and appends a long negative list that the docs warn can add errors.
- **10-documentary** (new): A reads like real phone behind-the-scenes footage, with one believable carb-cleaning beat, tactile detail and clean sound and negatives. B crams several steps into 8 s, blows on a jet never shown being removed (which also pulls the hidden face toward the work), and adds polish such as a 35mm lens, shallow depth of field and a push-in, plus a 30fps spec that doesn't fit Veo.
- **11-animation** (new): B follows Kling's documented order, locks a single continuous take against the default multi-shot, and uses tactile, fitting details in natural prose. A omits the no-cuts instruction, appends a long negative list that the guide warns against, adds an unrequested ratio and duration, and has a muddled "12fps feel at 24fps" note.
- **12-multi-subject** (new): B blocks each friend's position and stages a clear wrench handoff against the doorway, which gives Veo a better chance of rendering the key action with faces hidden. A has richer camera and look detail but leaves the handoff and door placement vaguer; both assume "bike" means motorcycle.
- **13-research-trends** (new): A is a focused, art-directed single shot with a cohesive tonal palette, one clear action beat and reliable face cropping, though it never says whether the camera stops when she does. B is more generic, crops 'below the eyes' (leaving face visible against its own negative), and packs too many actions into 6 seconds with a full-body framing that conflicts with stopping close to the lens.
- **14-model-runway** (new): A is a clean, natural description that keeps the idea, gives a clear camera-and-subject motion and pastes well into Runway, though raindrops on a coat or umbrella and shallow focus are minor embellishments. B packs in settings that don't belong in the prompt (9:16, 24fps, 8 seconds), audio that Gen-4.5 guidance doesn't cover, an unrequested vertical format and generic filler such as "moody and immersive", and it has raindrops beading on hair and "medium-wide" framing competing with fine detail.
- **15-ambiguous** (new): Asking is reasonable for so vague a request, assuming the two shops come from known user context, which isn't shown here. B is marginally better because it leaves room for a different shop instead of forcing a choice between two.
- **16-contradictory** (new): A keeps the user's surreal pairing of night and a real golden-hour sun, reconciles the static framing with the orbit, and hides the face reliably with a hood. B turns the sun into a 'golden-hour-style' light and bans the sun disc, calls a boxer who is wrapping his hands 'motionless', and adds filler specs such as 24fps and film grain.
- **17-bulgarian** (new): A follows Kling's recommended order, locks a single continuous take, and gives a clean, coherent action, light and sound design. B omits the no-cuts instruction despite multi-shot being on by default, and adds a long negative list the guide warns against, plus stylistic jargon and settings (24fps, ratio, duration) that belong in the app or add little.
- **18-tokyo** (new): B reads like a director's shot: one clear backward move, motivated light changes from lanterns to vending machine, and concrete Tokyo detail, though it adds ethnicity, age and wardrobe the user didn't ask for. A is faithful but more generic and keyword-like, and has small tensions: a 'medium' shot that starts with her steps away while the camera keeps pace, warm sodium light and cool shadows stacked loosely, and a 6s clip with a 50mm and bokeh list.
- **18-tokyo-fast** (new): B reads like a director's shot, with a clear action and motivated light changes (vending-machine white, then lantern warmth) that give a distinct, coherent clip. A is solid and covers lens and grade well, but it is more of a stacked keyword template with stock neon-noir choices and a slightly muddled action beat.
- **19-chef** (new): A scopes one believable action that fits a single Veo clip, with clear camera, light and sound; its only slight risk is that 'floating food' in the negatives could work against the pan toss. B crams kneading, rolling, slicing and lifting into 8 seconds, inviting morphing or jumps, and adds an unrequested 9:16 vertical format and 24fps spec inside the prompt.

## Acceptance tests (section 18 of the brief)

### A. A woman walking through Tokyo at night.

Settings: Video, Medium. Judge: new (old 37, new 42).

**Old:**

```
Medium tracking shot at eye level of a woman in a long dark coat walking alone through a narrow Tokyo street at night. She starts a few steps away, walks steadily toward the camera, glances once to the side, then looks ahead. Wet pavement, glowing signs, light mist. The camera glides backward at her pace. 50mm lens, shallow depth of field, soft bokeh. Neon and sodium-vapor light rims her hair and face. Cool shadows, warm highlights, fine film grain. Quiet, self-possessed mood. Audio: footsteps, distant traffic hum. 9:16 vertical, 6 seconds, 24fps.

NEGATIVE: cartoon, anime, oversaturated colors, warped face, deformed hands, extra limbs, sliding feet, flickering, jittery camera, readable brand logos, text, watermark
```

**New:**

```
Vertical 9:16, one continuous 7-second shot. A Japanese woman in her late twenties, chin-length black hair, long charcoal coat, cream scarf, walks unhurried down a narrow Shinjuku side street at night, a folded clear vinyl umbrella in her hand. The camera glides backward ahead of her at her pace, framing her from the waist up. Red paper lanterns warm her face, then a vending machine washes it cool white as she passes. Her eyes drift to a steamed-up restaurant window. Wet pavement mirrors the signs; passersby and lettering stay softly blurred in shallow focus. Natural color, photorealistic. Sound: her footsteps on wet asphalt, a murmur of voices, distant traffic.

NEGATIVE: readable text, subtitles, logos, watermark, scene cuts, warped hands, extra limbs, face morphing, sliding feet
```

### B. Make this image move naturally

Settings: Video, Medium, Runway. Judge: new (old 25, new 40).

**Old:**

```
QUESTION: Your photo didn't come through, only the filename photo.jpg, so can you attach it again or tell me in one line what's in it (who or what, and where)?
```

**New:**

```
The main subject makes one small, unhurried movement that follows naturally from its starting pose, such as a slow breath or a slight shift of weight, then settles. Loose elements already in the frame respond gently to the air and light. The camera performs a very slow, steady push-in in one continuous shot. Any person keeps their head at its starting angle. Shapes, proportions, framing and lighting stay consistent with the first frame.
```

### C. Make an advertisement for this perfume: a heavy square bottle of smoky grey glass with a raw brass cap, woody unisex scent

Settings: Image, Medium. Judge: new (old 37, new 43).

**Old:**

```
Low-angle close-up product shot of a heavy square perfume bottle of smoky grey glass with a raw brass cap, standing on a rough slab of dark weathered wood with a few curls of cedar shavings at its base. The bottle sits in the lower center, with clean dark negative space above for a title. 85mm macro lens, shallow depth of field. A hard warm side light and thin rim light trace the thick glass edges and brushed, unpolished brass, with faint haze drifting behind. Charcoal, amber and brass palette, deep shadows, fine film grain, quiet, grounded, unisex mood. Photorealistic, unbranded bottle, 9:16 vertical.

NEGATIVE: text, logos, labels, watermark, people, hands, flowers, pink or pastel tones, glossy gold, round bottle, distorted glass, warped edges, cartoon, CGI look, clutter
```

**New:**

```
A 4:5 perfume advertisement still. A heavy square bottle of smoky grey glass with a raw, unpolished brass cap stands on a freshly split block of dark wood, slightly right of centre, seen from just below its shoulder with a 100mm lens. A low warm key light from the back left passes through the glass, revealing the liquid level and thick base and casting an amber-grey shadow forward across the grain. A narrow strip light traces the opposite edge. The cap stays matte and faintly tool-marked. Bottle and front wood edge are sharp, the warm taupe backdrop falls soft, and the upper third stays empty for a headline. The bottle is unlabelled.

NEGATIVE: people, hands, flowers, liquid splashes, smoke, text, logos, gold polish, marble, extra bottles
```

### D. Create a modern fashion video using current visual trends

Settings: Video, Medium. Judge: new (old 34, new 42).

**Old:**

```
Low-angle full-body shot of a man cropped below the eyes, wearing an oversized black wool coat, wide pleated trousers and chunky leather boots. He stands still, then walks toward the lens, coat swinging, and stops close as one hand adjusts his collar. Empty concrete parking garage at night, damp floor. Slow backward tracking shot, 24mm wide lens, deep focus. Hard direct on-camera flash with cool overhead fluorescents, deep shadows. Desaturated steel grade, fine film grain, subtle motion blur on the coat. Confident, restrained editorial mood. Audio: boot steps, fabric rustle, low bass pulse. 9:16 vertical, 6 seconds, 24fps.

NEGATIVE: visible face, cartoon look, brand logos, text, watermark, warped hands, extra limbs, distorted feet, changing outfit, floating or sliding steps
```

**New:**

```
Vertical 9:16, 7 seconds, one continuous shot. In a narrow hotel corridor with chocolate-brown walls and carpet, a woman strides toward the camera in a floor-length deep plum wool coat, an eggplant satin shirt, wide fluid trousers and pointed plum leather shoes. The camera sits at hip height and tracks backward at her pace, the top of the frame cutting off at her chin throughout. The heavy coat swings open with each step while the satin catches warm light from wall sconces. She stops abruptly; the hem carries forward, then settles. Editorial fashion film on 35mm, fine grain, soft halation, gently faded warm colour. Sound: muffled heel steps and a rustle of fabric.

NEGATIVE: visible face, eyes, text, logos, watermark, extra people, warped hands, extra limbs
```

Research used (used, 0 unsupported claim(s) dropped):

- [official] Give each clip one primary camera move, and split further moves into separate shots. Runway's guide is the official page; I saw it only through a search summary, so check the wording there. — https://runway.com/resources/ai-video-prompting-guide
- [community] Write a separate prompt template for each model, because element order differs. Veo 3.1 guidance is reported as cinematography, subject, action, context, then style and ambiance. This comes from a third-party digest of vendor guides, not from Google's page. — https://scenemakers.club/guides/ai-video-prompts
- [community] For image-to-video, especially in Kling, spend the prompt on motion and camera and do not re-describe what the reference frame already shows. Verify this against the current Kling version's documentation. — https://scenemakers.club/guides/ai-video-prompts
- [community] Plan the film as separate shots with repeated wardrobe, face and location references. One roundup says multi-shot consistency is still not fully solved on any platform, and timing syntax differs between tools. — https://mstudio.ai/blog/ai-filmmaking/how-to-prompt-ai-video-models
- [community] For a locked frame, say so positively with 'static' or 'locked-off camera' rather than relying on a list of 'no' instructions. Negative-prompt handling varies by tool. — https://sureprompts.com/blog/ai-video-prompting-complete-guide-2026
- [official] Runway's own guide gives a camera-first structure: [Camera Movement] + [Scene] + [Action] + [Details]. It advises starting simple and changing one element at a time, for example 'static' to 'slowly pushing forward'. Write each fashion shot as one short block in this order. This is Runway guidance, not a rule for every model. — https://runway.com/resources/ai-video-prompting-guide
- [community] A third-party summary of vendor guides says each reference image should get one stated job (for example face, garment or location), and that image-to-video prompts should mainly describe motion and camera. I did not check this against Veo or Kling documentation, so confirm it for the model and version you use. — https://scenemakers.club/guides/ai-video-prompts
- [observation] 'Winter 2026' and '2027' are different collections. Fall/Winter 2026-27 is the current cold-weather wardrobe, while Spring/Summer 2027 is the newest runway direction. Pick one per video, or make an explicit transition, rather than mixing heavy coats and sheer bandeaus in one look. — https://www.lofficielusa.com/fashion/spring-summer-2027-fashion-trends-milan-paris-runways

- Trend (medium): Staged scenes that reveal the filmmaking — https://www.designscene.net/2026/11/dolce-gabbana-holiday-2026.html
- Trend (medium): Surreal and illustrated worlds with live talent — https://hypebeast.com/2026/10/prada-holiday-2026-campaign-disney-animator-john-pomeroy-info
- Trend (low): Analog film texture — https://theimpression.com/skims-holiday-2026-ad-campaign-review/
- Trend (medium): Deep plum and eggplant (FW26-27) — https://vogueadria.com/autumn-winter-2026-2027-ready-to-wear-trends/

### E. Optimize this for Runway: a woman walks through a rainy night market, the camera follows her

Settings: Video, Medium, Runway. Judge: new (old 31, new 43).

**Old:**

```
Smooth tracking shot following from behind. Medium-wide rear view at shoulder height of a woman walking steadily through a crowded night market in the rain, weaving past food stalls as steam drifts across her path and raindrops bead on her hair and jacket. She keeps moving forward, her face turned away. Wet pavement mirrors neon signs and warm stall bulbs, with soft bokeh in the background. 35mm lens, shallow depth of field, motivated practical lighting, cool shadows against amber highlights, fine film grain, moody and immersive. Ambient rain and market murmur. Vertical 9:16, 8 seconds, 24fps, one continuous shot.
```

**New:**

```
A smooth tracking shot follows a woman from behind at a steady medium distance as she walks through a crowded night market in the rain, matching her unhurried pace. She holds a clear umbrella, and raindrops bead and slide down it, catching the warm light of bare bulbs strung over the food stalls. Her dark green coat sways with each step. Steam drifts across the narrow aisle, shoppers pass close on both sides, and the wet pavement mirrors the glowing signs. Shallow depth of field keeps her sharp against the soft, blurred market. Natural, realistic footage with warm highlights and cool blue shadows.
```

### F. A realistic video of a chef preparing pasta.

Settings: Video, Medium, Veo. Judge: new (old 36, new 44).

**Old:**

```
Medium close-up at a slight high angle: a focused chef in a plain dark apron kneads pasta dough on a flour-dusted wooden counter, rolls it thin with a wooden pin, then slices it into ribbons and lifts a handful, loose flour falling. Small real restaurant kitchen in the evening, steam rising from a pot behind. Slow push-in. 50mm lens, shallow depth of field. Warm motivated side light, soft deep shadows, natural skin and dough texture, restrained warm grade, fine film grain. Calm, concentrated mood. Audio: dough thudding, rolling pin, knife taps, simmering water, no music. 9:16 vertical, 8 seconds, 24fps.

NEGATIVE: cartoon, animation, CGI look, plastic skin, deformed hands, extra fingers, morphing dough, floating utensils, text, logos, watermark
```

**New:**

```
Medium shot at counter height, slowly dollying in to a close-up of the pan. A chef in a lightly stained white jacket, in a busy but tidy restaurant kitchen, tosses tagliatelle in tomato sauce in a worn steel pan: a firm flick of the wrist, the strands lift, fold over and land with a soft slap. He stirs once with tongs as glossy sauce clings to the pasta. A warm lamp over the pass backlights the rising steam; shallow depth of field, natural colour, realistic documentary feel. Audio: sharp sizzle, pan scraping the burner, tongs clicking, low kitchen chatter and extractor hum.

NEGATIVE: music, on-screen text, subtitles, cartoon look, extra fingers, deformed hands, floating food
```

## Limits of this benchmark

- One run per case: model output varies between runs, so small differences are noise.
- The judge is the same model family as the writer, and judged without seeing the images.
- Sonnet through Claude Code is not necessarily the model the artifact gets in the Claude app.
- Research cases depend on what the web returned that day.
