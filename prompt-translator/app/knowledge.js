// Creative knowledge base. Stable craft knowledge only (no trends, no model versions: those live in models.js and in
// dated research results). retrieve() picks the few entries that matter for one request, so Claude gets a short,
// relevant brief instead of the whole base.
//
// Term fields: t term · d domain · def what it is · use when it helps · not what it is confused with ·
// rel related terms · disc disciplines · kw match keywords (English words and Bulgarian stems) · n niches (V video, I image)

export const DOMAINS = {
  cine: 'Cinematography', photo: 'Photography', light: 'Lighting', color: 'Colour and grade', comp: 'Composition',
  motion: 'Motion and continuity', style: 'Visual styles', ad: 'Advertising', audio: 'Sound', design: 'Graphic design', social: 'Social formats',
};

export const TERMS = [
  // ---------- camera: shot sizes and angles ----------
  { t: 'extreme wide / establishing shot', d: 'cine', def: 'The whole location with the subject small in it.', use: 'Open a sequence, show isolation or scale.', not: 'Not a wide-angle lens: shot size is framing, lens is optics.', rel: ['wide-angle lens', 'negative space'], disc: ['cinematography', 'documentary', 'architecture'], kw: ['establishing', 'wide shot', 'whole place', 'alone', 'lonely', 'scale', 'сам', 'широк', 'цял'], n: 'VI' },
  { t: 'medium shot', d: 'cine', def: 'Subject framed from the waist up.', use: 'Show action and body language together.', not: '', rel: ['medium close-up'], disc: ['cinematography', 'portrait'], kw: ['medium', 'waist'], n: 'VI' },
  { t: 'close-up / extreme close-up', d: 'cine', def: 'A face, hands or object fills the frame; extreme close-up isolates one detail (an eye, a stitch, a drop of sweat).', use: 'Emotion, texture, product detail, tension.', not: 'With faces hidden, use hands, objects or a profile in shadow instead of the face.', rel: ['macro', 'insert shot'], disc: ['cinematography', 'product', 'food'], kw: ['close', 'detail', 'macro', 'sweat', 'hands', 'отблизо', 'детайл', 'ръце'], n: 'VI' },
  { t: 'insert shot', d: 'cine', def: 'A short close shot of an object or action cut into a scene (a key turning, a strap pulled tight).', use: 'Process videos, product demos, rhythm in edits.', not: '', rel: ['close-up'], disc: ['cinematography', 'advertising', 'social'], kw: ['detail', 'process', 'step', 'tools', 'tool', 'инструмент'], n: 'V' },
  { t: 'low angle', d: 'cine', def: 'Camera below eye line looking up: the subject reads as strong or imposing.', use: 'Power, determination, heroic product shots.', not: 'Not the same as a worm\'s-eye view, which is from ground level straight up.', rel: ['high angle', "worm's-eye"], disc: ['cinematography', 'advertising'], kw: ['hit hard', 'power', 'strong', 'hero', 'heavy', 'яко', 'силен', 'мощ'], n: 'VI' },
  { t: 'high angle / top-down', d: 'cine', def: 'Camera above looking down; top-down (flat lay) is straight down at 90°.', use: 'Vulnerability; flat lays for food, tools and products; graphic layouts.', not: '', rel: ['flat lay'], disc: ['cinematography', 'food', 'product'], kw: ['from above', 'top down', 'flat lay', 'overhead', 'отгоре'], n: 'VI' },
  { t: 'over-the-shoulder / rear tracking', d: 'cine', def: 'Camera behind the subject, the back of the head or shoulder in frame, following or looking past them.', use: 'Point of view without showing the face; following a rider or walker.', not: '', rel: ['tracking shot', 'POV'], disc: ['cinematography', 'social'], kw: ['from behind', 'from the back', 'back', 'follow', 'отзад', 'гръб'], n: 'VI' },
  { t: 'POV shot', d: 'cine', def: 'The camera is the subject\'s eyes; hands may enter the frame.', use: 'Immersive tutorials, riding, first-person action.', not: 'Not over-the-shoulder: in POV no part of the subject\'s head is visible.', rel: ['over-the-shoulder'], disc: ['cinematography', 'social'], kw: ['pov', 'first person', 'my eyes', 'от моя', 'гледна точка'], n: 'V' },
  { t: 'dutch angle', d: 'cine', def: 'Camera rolled so the horizon tilts.', use: 'Unease, disorientation, used sparingly.', not: 'Overused it looks amateur; not a default for "energy".', rel: [], disc: ['cinematography', 'music video'], kw: ['tilted', 'unease', 'crazy', 'chaos'], n: 'VI' },

  // ---------- camera movement ----------
  { t: 'dolly in / push-in', d: 'cine', def: 'The camera physically moves toward the subject; perspective and background parallax change.', use: 'Build tension or focus; reveal emotion.', not: 'Not a zoom: a zoom changes focal length from one spot, flattening space, with no parallax.', rel: ['zoom', 'dolly out'], disc: ['cinematography'], kw: ['push', 'closer', 'move in', 'tension', 'приближ'], n: 'V' },
  { t: 'zoom (in/out)', d: 'cine', def: 'Focal length changes while the camera stays put.', use: 'Documentary or retro feel, snap zooms for comedy or punch.', not: 'Not a dolly; do not ask for both in one move.', rel: ['dolly in / push-in', 'crash zoom'], disc: ['cinematography', 'documentary', 'social'], kw: ['zoom', 'зуум'], n: 'V' },
  { t: 'tracking shot', d: 'cine', def: 'The camera travels alongside, ahead of or behind a moving subject at its pace (dolly, gimbal, vehicle).', use: 'Walking, riding, running; keeps the subject stable while the world moves.', not: 'Not handheld: a track is smooth and deliberate.', rel: ['over-the-shoulder / rear tracking', 'gimbal'], disc: ['cinematography'], kw: ['walking', 'walk', 'ride', 'riding', 'running', 'driving', 'follow', 'върви', 'кара', 'бяга'], n: 'V' },
  { t: 'pan / tilt', d: 'cine', def: 'The camera turns on a fixed point: pan left-right, tilt up-down.', use: 'Reveal space or follow action from one spot.', not: 'Not a tracking shot: the camera does not travel.', rel: ['whip pan'], disc: ['cinematography'], kw: ['pan', 'tilt', 'reveal', 'reveals'], n: 'V' },
  { t: 'whip pan', d: 'cine', def: 'A very fast pan that blurs, often used as a transition.', use: 'Energetic edits, transitions between two moments.', not: '', rel: ['pan / tilt'], disc: ['cinematography', 'social', 'music video'], kw: ['transition', 'fast', 'energy', 'on fire', 'бързо'], n: 'V' },
  { t: 'orbit / arc shot', d: 'cine', def: 'The camera circles the subject, keeping it centred.', use: 'Hero product reveals, a character in a moment of change.', not: 'One orbit per shot; combining with a push-in often warps the subject.', rel: ['turntable'], disc: ['cinematography', 'product', 'advertising'], kw: ['around', 'circle', 'orbit', '360', 'около'], n: 'V' },
  { t: 'crane / jib / drone rise', d: 'cine', def: 'Vertical camera travel, rising or descending, often revealing the location.', use: 'Openers and endings, scale reveals.', not: '', rel: ['establishing shot'], disc: ['cinematography', 'architecture'], kw: ['rise', 'drone', 'aerial', 'from above', 'дрон', 'отвисоко'], n: 'V' },
  { t: 'handheld', d: 'cine', def: 'Operator-held camera with natural micro-shake and breathing.', use: 'Documentary realism, urgency, intimacy.', not: 'Not shaky chaos: say "subtle handheld" for realism. Contradicts "locked-off".', rel: ['gimbal', 'documentary realism'], disc: ['cinematography', 'documentary'], kw: ['raw', 'real', 'documentary', 'shaky', 'handheld', 'истинско', 'реално'], n: 'V' },
  { t: 'locked-off (static) shot', d: 'cine', def: 'Camera on a tripod, no movement; only the scene moves.', use: 'Calm, observation, product hero frames, time passing.', not: 'Contradicts any camera move in the same shot.', rel: ['tableau'], disc: ['cinematography', 'documentary', 'product'], kw: ['still', 'static', 'calm', 'silent', 'тихо', 'спокойно', 'статич'], n: 'V' },
  { t: 'gimbal / Steadicam', d: 'cine', def: 'Stabilised moving camera: floating, smooth, human-height movement.', use: 'Following through spaces, walk-and-talk, premium smoothness.', not: '', rel: ['tracking shot'], disc: ['cinematography', 'advertising'], kw: ['smooth', 'floating', 'мазно', 'плавно'], n: 'V' },
  { t: 'rack focus', d: 'cine', def: 'Focus shifts from one plane to another within the shot.', use: 'Redirect attention: from foreground object to subject.', not: '', rel: ['shallow depth of field'], disc: ['cinematography', 'product'], kw: ['focus shift', 'focus', 'фокус'], n: 'V' },

  // ---------- lens and focus ----------
  { t: 'wide-angle lens (14–24mm)', d: 'photo', def: 'Wide field of view; exaggerates depth and distorts near the edges.', use: 'Interiors, dramatic perspective, environment around the subject.', not: 'Not flattering for faces up close.', rel: ['extreme wide / establishing shot'], disc: ['photography', 'architecture', 'cinematography'], kw: ['wide', 'room', 'interior', 'space', 'широк', 'стая'], n: 'VI' },
  { t: 'normal lens (35–50mm)', d: 'photo', def: 'Close to human vision; natural perspective.', use: 'Documentary, street, honest storytelling.', not: '', rel: ['documentary realism'], disc: ['photography', 'documentary'], kw: ['natural', 'street', 'real', 'естествен'], n: 'VI' },
  { t: 'telephoto lens (85–200mm)', d: 'photo', def: 'Narrow view; compresses distance and separates the subject from a soft background.', use: 'Portraits, fashion, stacking city layers, discreet observation.', not: '', rel: ['background compression', 'shallow depth of field'], disc: ['photography', 'fashion', 'portrait'], kw: ['portrait', 'compressed', 'fashion', 'портрет', 'мода'], n: 'VI' },
  { t: 'macro', d: 'photo', def: 'Very close focus revealing texture at life-size or larger.', use: 'Texture, droplets, materials, food, product detail.', not: 'Depth of field becomes razor-thin.', rel: ['close-up / extreme close-up'], disc: ['photography', 'product', 'food'], kw: ['macro', 'texture', 'droplet', 'drop', 'капка', 'текстур'], n: 'VI' },
  { t: 'shallow depth of field', d: 'photo', def: 'Only a thin plane is sharp; background and foreground fall into blur (bokeh).', use: 'Separate the subject, intimacy, product hero.', not: 'Not a synonym for "cinematic"; contradicts "everything in focus".', rel: ['bokeh', 'deep focus', 'rack focus'], disc: ['photography', 'cinematography', 'portrait', 'product'], kw: ['blur', 'blurry background', 'bokeh', 'locked in', 'focus', 'размазан', 'фокус'], n: 'VI' },
  { t: 'deep focus', d: 'photo', def: 'Foreground to background all sharp.', use: 'Architecture, landscapes, layered compositions, documentary context.', not: 'Contradicts shallow depth of field.', rel: ['shallow depth of field'], disc: ['photography', 'architecture'], kw: ['everything sharp', 'all in focus', 'landscape'], n: 'VI' },
  { t: 'anamorphic look', d: 'photo', def: 'Wide aspect with oval bokeh and horizontal blue lens flares.', use: 'Feature-film feel, night streets with point lights.', not: 'Flares need point light sources in frame; vertical 9:16 crops lose the width.', rel: ['lens flare'], disc: ['cinematography'], kw: ['movie', 'film', 'cinematic', 'филм'], n: 'V' },

  // ---------- lighting ----------
  { t: 'key, fill and rim light', d: 'light', def: 'Key is the main source; fill lifts shadows; rim (back) light outlines the subject from behind.', use: 'Any directed portrait or product shot; rim separates a dark subject from a dark background.', not: '', rel: ['low-key lighting', 'silhouette'], disc: ['photography', 'cinematography', 'product'], kw: ['outline', 'edge', 'separate', 'rim', 'контур'], n: 'VI' },
  { t: 'low-key lighting', d: 'light', def: 'Mostly shadow with a few lit areas; high contrast, dark mood.', use: 'Drama, solitude, night, boxing and gym moods.', not: 'Not underexposure: the lit parts stay correctly exposed.', rel: ['chiaroscuro', 'practical light'], disc: ['cinematography', 'photography'], kw: ['dark', 'shadow', 'moody', 'night', 'тъмно', 'сянка', 'нощ'], n: 'VI' },
  { t: 'high-key lighting', d: 'light', def: 'Bright, low contrast, few shadows.', use: 'Clean commercial, beauty, cheerful product shots.', not: '', rel: ['softbox'], disc: ['photography', 'advertising', 'product'], kw: ['bright', 'clean', 'white', 'fresh', 'светло', 'чисто', 'бяло'], n: 'VI' },
  { t: 'hard vs soft light', d: 'light', def: 'Hard light (small or distant source, direct sun) makes crisp shadows; soft light (large or diffused source, overcast) wraps gently.', use: 'Hard for grit and graphic shadows; soft for skin, food, calm.', not: '', rel: ['softbox'], disc: ['photography', 'cinematography'], kw: ['harsh', 'soft', 'gentle', 'меко', 'твърд'], n: 'VI' },
  { t: 'practical light', d: 'light', def: 'A light source visible in the scene (a work lamp, neon sign, phone screen, street lamp) that motivates the lighting.', use: 'Believable night and interior scenes.', not: '', rel: ['motivated lighting'], disc: ['cinematography'], kw: ['lamp', 'neon', 'bulb', 'garage', 'лампа', 'неон', 'гараж'], n: 'VI' },
  { t: 'golden hour / blue hour', d: 'light', def: 'Golden hour: low warm sun with long shadows just after sunrise or before sunset. Blue hour: the cool twilight just after sunset or before sunrise.', use: 'Warmth and hope (golden), calm melancholy (blue).', not: 'They are different times; neither is "night".', rel: ['backlight'], disc: ['photography', 'cinematography'], kw: ['sunset', 'sunrise', 'dusk', 'dawn', 'golden', 'залез', 'изгрев', 'здрач'], n: 'VI' },
  { t: 'backlight / contre-jour', d: 'light', def: 'The main light is behind the subject, toward the camera.', use: 'Silhouettes, glowing hair or steam, atmosphere through haze.', not: '', rel: ['silhouette', 'haze / atmosphere'], disc: ['photography', 'cinematography'], kw: ['silhouette', 'behind', 'glow', 'силует'], n: 'VI' },
  { t: 'silhouette', d: 'light', def: 'Subject shown as a dark shape against a brighter background.', use: 'Hide identity, graphic strength, faceless content.', not: '', rel: ['backlight / contre-jour'], disc: ['photography', 'cinematography'], kw: ['silhouette', 'faceless', 'shape', 'силует'], n: 'VI' },
  { t: 'haze / atmosphere', d: 'light', def: 'Particles in the air (haze, fog, dust, steam) that make light beams visible and add depth.', use: 'Depth and mood; volumetric light shafts.', not: 'Do not add smoke by default; use it when the scene motivates it (a cold garage, a kitchen, a forest morning).', rel: ['backlight / contre-jour'], disc: ['cinematography'], kw: ['fog', 'smoke', 'mist', 'steam', 'dust', 'мъгла', 'дим', 'пара', 'прах'], n: 'VI' },
  { t: 'motivated lighting', d: 'light', def: 'Every light seems to come from a believable source in the world (a window, a lamp, the sun).', use: 'Realism; avoids the "lit from nowhere" AI look.', not: '', rel: ['practical light'], disc: ['cinematography', 'photography'], kw: ['realistic', 'real', 'natural', 'реалист'], n: 'VI' },
  { t: 'softbox / large diffused source', d: 'light', def: 'A big, diffused studio light that gives smooth gradients and soft shadows.', use: 'Product, beauty, clean commercial.', not: '', rel: ['high-key lighting'], disc: ['product', 'photography', 'advertising'], kw: ['studio', 'product', 'clean', 'студио', 'продукт'], n: 'I' },
  { t: 'controlled reflections', d: 'light', def: 'Shaping how glossy surfaces (glass, metal, liquid) reflect: long strip highlights, black flags to define edges, gradients.', use: 'Bottles, perfume, cars, watches, chrome.', not: 'Not random sparkle or lens flares.', rel: ['softbox / large diffused source', 'material contrast'], disc: ['product', 'advertising'], kw: ['glass', 'bottle', 'perfume', 'chrome', 'car', 'watch', 'metal', 'стъкло', 'шише', 'парфюм', 'кола', 'часовник', 'метал'], n: 'VI' },

  // ---------- colour and grade ----------
  { t: 'colour grade', d: 'color', def: 'The overall colour treatment after capture: contrast curve, tint of shadows and highlights, saturation.', use: 'Name it concretely: "cool desaturated grade with warm skin", "teal shadows, amber highlights".', not: 'Not a filter name or "colour graded" alone.', rel: ['crushed blacks', 'complementary palette'], disc: ['cinematography', 'photography'], kw: ['grade', 'colour', 'color', 'tones', 'цвят', 'тонове'], n: 'VI' },
  { t: 'crushed blacks / lifted blacks', d: 'color', def: 'Crushed: shadows go to pure black, hiding detail. Lifted: blacks are greyish and soft, a faded film look.', use: 'Crushed for hard, dark moods; lifted for nostalgic or editorial softness.', not: '', rel: ['low-key lighting', 'film emulation'], disc: ['cinematography', 'photography'], kw: ['dark', 'faded', 'black', 'тъмно', 'избеляло'], n: 'VI' },
  { t: 'complementary palette', d: 'color', def: 'Opposite colours that make each other pop (teal and orange, blue and amber).', use: 'Night city (sodium amber vs cool shadows), warm skin vs cool background.', not: 'Overdone teal-orange looks stock; keep it subtle.', rel: ['colour grade'], disc: ['cinematography', 'design'], kw: ['neon', 'city', 'night', 'contrast', 'град'], n: 'VI' },
  { t: 'monochromatic / limited palette', d: 'color', def: 'One hue or a few related colours.', use: 'Calm, minimal, brand-led looks; editorial restraint.', not: '', rel: ['editorial minimalism'], disc: ['design', 'fashion', 'advertising'], kw: ['minimal', 'clean', 'one colour', 'минимал'], n: 'VI' },

  // ---------- composition ----------
  { t: 'rule of thirds / off-centre placement', d: 'comp', def: 'Subject placed on a third line, leaving space for the eye to move or for text.', use: 'Natural balance; space for a title on covers and thumbnails.', not: '', rel: ['negative space', 'centred symmetry'], disc: ['photography', 'design'], kw: ['cover', 'thumbnail', 'title', 'корица'], n: 'VI' },
  { t: 'negative space', d: 'comp', def: 'Deliberate empty area around the subject.', use: 'Isolation, calm, luxury restraint, room for text.', not: '', rel: ['rule of thirds / off-centre placement'], disc: ['photography', 'design', 'advertising'], kw: ['alone', 'lonely', 'minimal', 'empty', 'space for text', 'сам', 'празно'], n: 'VI' },
  { t: 'centred symmetry', d: 'comp', def: 'Subject dead centre with mirrored elements around it.', use: 'Authority, ritual, architecture, product hero.', not: '', rel: ['one-point perspective'], disc: ['cinematography', 'architecture', 'product'], kw: ['symmetry', 'center', 'centre', 'симетр'], n: 'VI' },
  { t: 'leading lines', d: 'comp', def: 'Lines in the scene (roads, rails, walls) that pull the eye to the subject.', use: 'Roads, corridors, architecture, depth.', not: '', rel: ['one-point perspective'], disc: ['photography', 'architecture'], kw: ['road', 'street', 'corridor', 'път', 'улица'], n: 'VI' },
  { t: 'frame within a frame', d: 'comp', def: 'A doorway, window or gap framing the subject.', use: 'Depth, voyeuristic or observational feel.', not: '', rel: [], disc: ['photography', 'cinematography'], kw: ['window', 'door', 'doorway', 'прозорец', 'врата'], n: 'VI' },
  { t: 'visual hierarchy', d: 'comp', def: 'The order in which the eye reads the frame: biggest contrast and sharpest focus first.', use: 'Ads, covers, thumbnails: decide what is read first, second, third.', not: '', rel: ['rule of thirds / off-centre placement'], disc: ['design', 'advertising'], kw: ['ad', 'cover', 'thumbnail', 'poster', 'реклам', 'корица', 'плакат'], n: 'I' },

  // ---------- motion and continuity ----------
  { t: 'one action per shot', d: 'motion', def: 'Each clip carries one clear, physically readable action from a start state to an end state.', use: 'Every AI video prompt: stacking actions causes glitches.', not: '', rel: ['action beats'], disc: ['cinematography', 'motion'], kw: ['video', 'clip', 'shot', 'видео'], n: 'V' },
  { t: 'action beats (start → end)', d: 'motion', def: 'Describe what happens over time: how the shot starts, what changes, how it ends.', use: 'Distinguish "what is seen" from "what happens".', not: '', rel: ['one action per shot'], disc: ['cinematography', 'motion'], kw: ['then', 'after', 'начало', 'после', 'накрая'], n: 'V' },
  { t: 'secondary motion', d: 'motion', def: 'Small movements caused by the main action or the environment: hair, cloth, steam, dust, rain, reflections.', use: 'Makes motion believable; ideal for image-to-video.', not: '', rel: ['haze / atmosphere'], disc: ['motion', 'animation'], kw: ['move', 'moving', 'alive', 'naturally', 'animate', 'раздвижи', 'движи'], n: 'V' },
  { t: 'slow motion (high frame rate)', d: 'motion', def: 'Shot at 60–120 fps or more and played back slower.', use: 'Impact, water, sweat, hair, fabric, sport detail.', not: 'Not a speed ramp (which changes speed within one shot).', rel: ['speed ramp'], disc: ['cinematography', 'sport'], kw: ['slow mo', 'slow motion', 'slowmo', 'бавно'], n: 'V' },
  { t: 'speed ramp', d: 'motion', def: 'Speed changes within a shot, e.g. real time into slow motion at the moment of impact.', use: 'Sports edits, punches, reveals.', not: '', rel: ['slow motion (high frame rate)'], disc: ['cinematography', 'social'], kw: ['punch', 'impact', 'hit', 'удар'], n: 'V' },
  { t: 'match cut', d: 'motion', def: 'A cut that matches shape, motion or position between two shots.', use: 'Transformations and before/after edits.', not: '', rel: ['whip pan'], disc: ['cinematography', 'social'], kw: ['transition', 'before after', 'transformation', 'преди', 'след'], n: 'V' },
  { t: 'continuity anchors', d: 'motion', def: 'Fixed descriptors repeated in every shot: the same clothes, colours, location, light direction and lens.', use: 'Multi-shot sequences and characters that must stay the same.', not: '', rel: ['style bible'], disc: ['cinematography', 'character'], kw: ['series', 'same', 'consistent', 'character', 'серия', 'същия'], n: 'VI' },

  // ---------- photography practice ----------
  { t: 'product hero shot', d: 'photo', def: 'The product alone, perfectly lit, often slightly low and centred, with deliberate surface and background.', use: 'Ads, store images, launches.', not: 'Not automatically marble, gold and smoke: pick surfaces that fit the brand.', rel: ['controlled reflections', 'material contrast'], disc: ['product', 'advertising'], kw: ['product', 'ad', 'advert', 'advertisement', 'perfume', 'bottle', 'shoe', 'продукт', 'реклам', 'парфюм'], n: 'VI' },
  { t: 'material contrast', d: 'photo', def: 'Placing a material next to its opposite (glass on raw concrete, leather on steel) so both read more clearly.', use: 'Premium product art direction without cliché props.', not: '', rel: ['product hero shot'], disc: ['product', 'advertising', 'design'], kw: ['premium', 'luxury', 'texture', 'материал', 'луксоз'], n: 'VI' },
  { t: 'editorial fashion framing', d: 'photo', def: 'Clothing first: full-length or three-quarter framing, intentional pose, location as context, styling details visible.', use: 'Fashion and lookbooks.', not: 'Not a portrait: the garment, silhouette and movement of fabric lead.', rel: ['telephoto lens (85–200mm)'], disc: ['fashion'], kw: ['fashion', 'outfit', 'lookbook', 'clothes', 'мода', 'облекло', 'дрехи'], n: 'VI' },
  { t: 'environmental portrait', d: 'photo', def: 'A person photographed in their own place (workshop, kitchen, gym) so the setting tells who they are.', use: 'Craftspeople, clients, documentary profiles.', not: '', rel: ['normal lens (35–50mm)'], disc: ['portrait', 'documentary'], kw: ['barber', 'mechanic', 'chef', 'workshop', 'бръснар', 'механик', 'готвач', 'сервиз'], n: 'VI' },
  { t: 'architectural correction', d: 'photo', def: 'Verticals kept straight (tilt-shift or level camera), two-point or one-point perspective.', use: 'Buildings and interiors that feel professional.', not: '', rel: ['one-point perspective', 'deep focus'], disc: ['architecture'], kw: ['building', 'architecture', 'interior', 'house', 'сграда', 'архитект', 'интериор', 'къща'], n: 'VI' },
  { t: 'one-point perspective', d: 'comp', def: 'Lines converge to a single central vanishing point.', use: 'Corridors, roads, symmetric interiors.', not: '', rel: ['centred symmetry', 'leading lines'], disc: ['architecture', 'cinematography'], kw: ['corridor', 'tunnel', 'hallway', 'коридор', 'тунел'], n: 'VI' },
  { t: 'food styling cues', d: 'photo', def: 'Steam, gloss, crumbs, a hand in motion, backlight through liquids; 45° or top-down angles.', use: 'Food and cooking content.', not: '', rel: ['backlight / contre-jour', 'macro'], disc: ['food'], kw: ['food', 'pasta', 'cooking', 'chef', 'dish', 'храна', 'паста', 'готв'], n: 'VI' },

  // ---------- advertising and social ----------
  { t: 'visual hook (first second)', d: 'social', def: 'The opening frame or motion that earns the next second: an unusual angle, movement already under way, a clear question.', use: 'Short-form video for TikTok, Reels and Shorts.', not: 'Not clickbait text; the image itself carries the hook.', rel: ['pattern interrupt'], disc: ['social', 'advertising'], kw: ['tiktok', 'reels', 'shorts', 'viral', 'hook', 'тикток', 'вирал'], n: 'V' },
  { t: 'native vertical framing', d: 'social', def: 'Composed for 9:16 from the start: subject in the middle band, nothing important in the top 15% and bottom 25% where the app overlays sit.', use: 'Any phone-first video or image.', not: '', rel: [], disc: ['social'], kw: ['tiktok', 'reels', 'story', 'vertical', 'тикток', 'вертикал'], n: 'VI' },
  { t: 'campaign concept', d: 'ad', def: 'One idea the visual proves (e.g. "built for the cold": the product untouched by frost around it).', use: 'Ads: decide the single message before the look.', not: 'Not "luxury" by default: match the brand\'s personality and audience.', rel: ['product hero shot'], disc: ['advertising'], kw: ['ad', 'advert', 'advertisement', 'commercial', 'campaign', 'brand', 'реклам', 'кампания', 'бранд'], n: 'VI' },
  { t: 'demonstration shot', d: 'ad', def: 'The product shown doing its job, in hands, in real use.', use: 'Tools, cosmetics, services (a fade being cut, a bike being fixed).', not: '', rel: ['insert shot'], disc: ['advertising', 'social'], kw: ['how it works', 'use', 'service', 'client', 'клиент', 'услуга'], n: 'V' },

  // ---------- sound ----------
  { t: 'diegetic ambience', d: 'audio', def: 'Sound from the world of the scene: rain on a roof, an engine idling, a gym fan.', use: 'Video tools that make sound: always describe the room tone.', not: '', rel: ['foley'], disc: ['sound'], kw: ['sound', 'audio', 'rain', 'engine', 'звук', 'дъжд', 'мотор'], n: 'V' },
  { t: 'foley / sound effects', d: 'audio', def: 'Close, specific action sounds: gloves hitting a bag, a ratchet clicking, clippers buzzing.', use: 'Make actions feel physical.', not: '', rel: ['diegetic ambience'], disc: ['sound'], kw: ['punch', 'tools', 'clipper', 'удар', 'машинка'], n: 'V' },
  { t: 'voiceover delivery', d: 'audio', def: 'Pace (words per second), tone, pauses, mic distance (close and intimate vs projected).', use: 'Narration scripts and TTS prompts.', not: '', rel: [], disc: ['sound', 'copy'], kw: ['voiceover', 'voice', 'narration', 'глас', 'озвуч'], n: 'A' },
  { t: 'music prompt anatomy', d: 'audio', def: 'Genre, tempo (BPM), key or mood, instruments, structure (intro, build, drop), length.', use: 'AI music tools.', not: '', rel: [], disc: ['music'], kw: ['music', 'beat', 'song', 'track', 'музика', 'бийт', 'песен'], n: 'A' },

  // ---------- design and type ----------
  { t: 'typographic hierarchy', d: 'design', def: 'One dominant line, one supporting line; contrast in size and weight, not in many fonts.', use: 'Covers, thumbnails, posters.', not: '', rel: ['visual hierarchy'], disc: ['design', 'typography'], kw: ['title', 'text', 'cover', 'poster', 'заглавие', 'текст', 'корица'], n: 'I' },
  { t: 'quoted on-image text', d: 'design', def: 'The exact words to render, in quotes, with where they sit and the lettering style.', use: 'Any image that must contain readable words.', not: 'Long text and non-Latin scripts render less reliably.', rel: ['typographic hierarchy'], disc: ['design', 'typography'], kw: ['title', 'text', 'words', 'logo', 'заглавие', 'надпис'], n: 'I' },
];

export const DISCIPLINES = {
  cinematography: { name: 'Cinematography', kw: ['video', 'film', 'movie', 'scene', 'shot', 'cinematic', 'видео', 'филм', 'сцена'], brief: 'Think in shots: one framing, one main camera move and one readable action per shot; light from believable sources; grade named concretely.' },
  photography: { name: 'Photography', kw: ['photo', 'picture', 'image', 'снимка', 'изображение'], brief: 'Decide the lens, the light source and its direction, and what is sharp. A still has no "action over time": pick the decisive moment.' },
  product: { name: 'Product photography', kw: ['product', 'bottle', 'perfume', 'packshot', 'shoe', 'продукт', 'парфюм', 'шише'], brief: 'The product is the hero: exact shape, material and label orientation; surfaces and light chosen to show the material (gloss, matte, transparency); props only if they support the story.' },
  advertising: { name: 'Advertising', kw: ['ad', 'advert', 'advertisement', 'commercial', 'campaign', 'brand', 'promo', 'реклам', 'кампания', 'промо'], brief: 'Start from one message and the audience; the image proves the message. Match the brand personality (rugged, playful, clinical, premium); avoid default luxury props.' },
  fashion: { name: 'Fashion', kw: ['fashion', 'outfit', 'lookbook', 'model', 'runway', 'мода', 'облекло', 'визия'], brief: 'Garment first: silhouette, fabric behaviour, styling details, pose with intent; location is context, not decoration.' },
  portrait: { name: 'Portrait', kw: ['portrait', 'headshot', 'person', 'портрет'], brief: 'Expression, eye line and light on the face; with faces hidden, tell the story through posture, hands and setting.' },
  documentary: { name: 'Documentary', kw: ['documentary', 'real', 'raw', 'authentic', 'behind the scenes', 'документал', 'истинск'], brief: 'Observe, don\'t stage: available light, handheld or tripod, unpolished environments, natural behaviour, no glossy grade.' },
  architecture: { name: 'Architecture and interiors', kw: ['building', 'architecture', 'interior', 'room', 'house', 'сграда', 'интериор', 'стая', 'къща'], brief: 'Straight verticals, considered perspective (one- or two-point), time of day chosen for the materials, people small for scale if at all.' },
  food: { name: 'Food', kw: ['food', 'cooking', 'chef', 'pasta', 'dish', 'kitchen', 'храна', 'готв', 'кухня', 'паста'], brief: 'Show texture and process: steam, gloss, hands working, real kitchen mess; backlight liquids; 45° or top-down for plates.' },
  social: { name: 'Short-form social', kw: ['tiktok', 'reels', 'shorts', 'viral', 'instagram', 'тикток', 'вирал', 'инстаграм'], brief: 'Native 9:16, motion in the first second, one idea per clip, safe zones for app overlays; no promises of reach.' },
  motion: { name: 'Motion', kw: ['animate', 'move', 'motion', 'раздвижи', 'анимир', 'движение'], brief: 'Describe forces and timing: what starts the motion, how it follows through, what stays still.' },
  animation: { name: 'Animation', kw: ['animation', 'cartoon', 'anime', '3d', 'clay', 'анимация', 'анимe'], brief: 'Name the technique (2D cel, stop-motion clay, 3D stylised) and its rules: frame rate feel, line quality, material.' },
  sound: { name: 'Sound', kw: ['sound', 'audio', 'voice', 'music', 'звук', 'глас', 'музика'], brief: 'Ambience bed, specific effects tied to actions, dialogue in quotes, music mood and when it enters.' },
  design: { name: 'Graphic design', kw: ['cover', 'poster', 'thumbnail', 'logo', 'flyer', 'корица', 'плакат', 'лого'], brief: 'Hierarchy first: what is read first, space for type, a limited palette, contrast for small screens.' },
  character: { name: 'Character consistency', kw: ['character', 'same person', 'series', 'персонаж', 'същия'], brief: 'Fix the identity in a short repeated description (build, clothes, colours, accessories) and reuse it word for word.' },
};

export const STYLES = [
  { name: 'documentary realism', kw: ['real', 'raw', 'documentary', 'authentic', 'истинск', 'реално', 'документал'], means: 'Looks observed rather than staged.', express: 'available or practical light, subtle handheld, natural skin and clutter, muted grade, no glamour', avoid: 'perfect symmetry, glossy highlights, dramatic rim light everywhere' },
  { name: 'analog film look', kw: ['film', 'grainy', 'old film', 'analog', '35mm', 'зърн', 'лента', 'ретро'], means: 'Captured on photographic film.', express: 'fine to visible grain, slight halation around highlights, softer contrast roll-off, a named stock feel (warm Portra-like skin or cool Fuji-like greens)', avoid: 'fake scratches and light leaks unless asked' },
  { name: 'editorial minimalism', kw: ['minimal', 'clean', 'editorial', 'минимал', 'изчистен'], means: 'Few elements, precise placement, lots of space.', express: 'one subject, generous negative space, limited palette, soft directional light, matte surfaces', avoid: 'props, busy backgrounds, heavy grading' },
  { name: 'neo-noir', kw: ['noir', 'dark city', 'neon', 'night city', 'ноар', 'неон'], means: 'Crime-film darkness updated with colour.', express: 'hard side light, deep shadows, wet streets reflecting neon, sodium-vapour amber against cyan, smoke only where motivated', avoid: 'purple-pink everything' },
  { name: 'contemporary luxury', kw: ['luxury', 'premium', 'expensive', 'high-end', 'луксоз', 'премиум', 'скъп'], means: 'Value shown through restraint and control.', express: 'controlled reflections, material contrast, precise negative space, soft gradients, a single accent colour', avoid: 'automatic gold, marble, smoke and sparkle' },
  { name: 'brutalist / raw concrete', kw: ['brutalist', 'concrete', 'raw', 'бетон', 'брутал'], means: 'Massive, honest materials and hard geometry.', express: 'raw concrete, hard daylight, strong geometric shadows, cool neutral grade', avoid: 'soft pastel styling' },
  { name: 'retro-futurism', kw: ['retro future', 'retrofuture', 'synthwave', 'ретро футур'], means: 'The future as imagined decades ago.', express: 'chrome curves, warm tungsten, period typography, slightly faded colour', avoid: 'generic cyberpunk' },
  { name: 'dreamlike', kw: ['dream', 'surreal', 'dreamy', 'сън', 'сюр'], means: 'Logical rules bent gently.', express: 'soft diffusion, slowed motion, impossible but calm details, pastel or desaturated palette', avoid: 'random chaos' },
  { name: 'cinematic realism', kw: ['cinematic', 'movie', 'like a movie', 'film look', 'кино', 'филм'], means: 'A believable world shot with film-production intent.', express: 'motivated light, a deliberate camera move, a clear lens choice and depth of field, a named grade', avoid: 'the word "cinematic" on its own' },
];

// Generic phrases that add nothing; the validator flags them.
export const CLICHES = [
  'masterpiece', 'ultra cinematic', 'hyper-realistic', 'hyperrealistic', 'hyper realistic', 'ultra realistic', 'ultra-realistic', 'photorealistic 8k', '8k', '16k',
  'breathtaking', 'stunning', 'award-winning', 'award winning', 'highly detailed', 'ultra detailed', 'ultra-detailed', 'extremely detailed', 'insanely detailed',
  'trending on artstation', 'best quality', 'professional quality', 'cinematic quality', 'epic', 'beautiful image', 'amazing', 'jaw-dropping', 'mind-blowing', 'unreal engine',
];

/* ---------------- retrieval ---------------- */
const tokens = s => String(s || '').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];

function hits(kw, text, toks) {
  let n = 0;
  for (const k of kw) {
    if (k.includes(' ')) { if (text.includes(k)) n += 2; }
    else if (toks.some(x => x === k || (k.length >= 4 && x.startsWith(k)))) n += 1;
  }
  return n;
}

// text: the idea (+ follow-up); niche: Video|Image|Other; disciplines: ids picked by the planner (optional);
// extra: words the planner asked to look up.
export function retrieve({ text = '', niche = 'Video', disciplines = [], extra = [], limit = 10 } = {}) {
  const low = String(text).toLowerCase() + ' ' + extra.join(' ').toLowerCase();
  const toks = tokens(low);
  const nk = niche === 'Video' ? 'V' : niche === 'Image' ? 'I' : 'A';
  const disc = new Set(disciplines);
  // disciplines: planner's choice first, then keyword matches
  const dScores = Object.entries(DISCIPLINES).map(([id, d]) => [id, (disc.has(id) ? 5 : 0) + hits(d.kw, low, toks)]).filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]);
  const dIds = dScores.slice(0, 3).map(([id]) => id);
  if (!dIds.length) dIds.push(niche === 'Image' ? 'photography' : niche === 'Video' ? 'cinematography' : 'sound');
  const dSet = new Set(dIds);
  const terms = TERMS
    .filter(x => x.n.includes(nk) || (nk !== 'A' && x.n === 'VI'))
    .map(x => ({ x, s: hits(x.kw, low, toks) * 3 + x.disc.filter(d => dSet.has(d)).length + (extra.some(e => x.t.includes(String(e).toLowerCase())) ? 4 : 0) }))
    .filter(o => o.s >= 3)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit).map(o => o.x);
  const styles = STYLES.map(x => ({ x, s: hits(x.kw, low, toks) })).filter(o => o.s > 0).sort((a, b) => b.s - a.s).slice(0, 2).map(o => o.x);
  return { disciplines: dIds, terms, styles };
}

export function formatKnowledge(k) {
  const out = [];
  if (k.disciplines.length) out.push('RELEVANT CRAFT:\n' + k.disciplines.map(id => `- ${DISCIPLINES[id].name}: ${DISCIPLINES[id].brief}`).join('\n'));
  if (k.terms.length) out.push('TERMS THAT MAY FIT (use only if they serve the idea; use them accurately):\n' + k.terms.map(x => `- ${x.t}: ${x.def}${x.not ? ' ' + x.not : ''}`).join('\n'));
  if (k.styles.length) out.push('STYLE NOTES:\n' + k.styles.map(x => `- ${x.name}: ${x.means} Express it with ${x.express}. Avoid ${x.avoid}.`).join('\n'));
  return out.join('\n\n');
}

// For the Words screen: search the professional vocabulary.
export function searchTerms(q) {
  const s = String(q || '').trim().toLowerCase();
  if (!s) return TERMS;
  return TERMS.filter(x => [x.t, x.def, x.use, x.not, ...x.kw, ...x.rel, ...x.disc, DOMAINS[x.d]].join(' ').toLowerCase().includes(s));
}
