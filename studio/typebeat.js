/* GESH STUDIO "describe a beat": turns free text like "Dr. Dre type beat", "90s boom bap 92 bpm sad" or
   "тъжен поп фолк" into a direction for the beat maker: { style, mood, bpm, why, unknown }.
   Artist and producer names only pick a broad style, mood and tempo. The beat itself is always new:
   nothing is copied from their records. Works offline; ai.js can map names this table doesn't know.

   TypeBeat.parse(text, STYLES, MOODS) -> { style|null, mood|null, bpm|null, why: [..], unknown: string|null } */
(function (root) {
  "use strict";

  // [names..., style, mood, bpm, label]
  var ARTISTS = [
    // West Coast / G-Funk
    [["dr dre", "dre", "доктор дре", "д-р дре", "др дре"], "gfunk", "classic", 92, "Dr. Dre"],
    [["snoop dogg", "snoop", "снуп дог", "снууп"], "gfunk", "smooth", 92, "Snoop Dogg"],
    [["warren g", "уорън джи"], "gfunk", "cruising", 94, "Warren G"],
    [["dj quik", "quik"], "gfunk", "funky", 98, "DJ Quik"],
    [["daz dillinger", "daz"], "gfunk", "gangsta", 90, "Daz Dillinger"],
    [["kurupt", "tha dogg pound", "dogg pound"], "gfunk", "gangsta", 92, "Kurupt / Dogg Pound"],
    [["nate dogg"], "gfunk", "smooth", 90, "Nate Dogg"],
    [["tupac", "2pac", "2 pac", "makaveli", "тупак"], "gfunk", "gangsta", 92, "2Pac"],
    [["ice cube", "айс кюб"], "gfunk", "westdark", 94, "Ice Cube"],
    [["eazy e", "eazy"], "gfunk", "gangsta", 96, "Eazy-E"],
    [["mc eiht"], "gfunk", "westdark", 90, "MC Eiht"],
    [["zapp", "roger troutman"], "gfunk", "funky", 96, "Zapp / Roger Troutman"],
    [["the game"], "gfunk", "classic", 92, "The Game"],
    [["nipsey hussle", "nipsey"], "gfunk", "cruising", 92, "Nipsey Hussle"],
    // East Coast / Old School / golden era
    [["dj premier", "premier", "premo", "gang starr", "gangstarr"], "oldschool", "street", 92, "DJ Premier"],
    [["pete rock"], "oldschool", "soulful", 94, "Pete Rock"],
    [["j dilla", "dilla", "jay dee"], "oldschool", "jazzy", 88, "J Dilla"],
    [["nas", "нас"], "oldschool", "street", 92, "Nas"],
    [["mobb deep", "havoc", "prodigy"], "oldschool", "dark", 90, "Mobb Deep"],
    [["wu tang", "wu tang clan", "rza", "ghostface"], "oldschool", "dark", 92, "Wu-Tang / RZA"],
    [["biggie", "notorious big", "notorious b i g", "biggie smalls"], "oldschool", "soulful", 92, "The Notorious B.I.G."],
    [["a tribe called quest", "tribe called quest", "q tip"], "oldschool", "jazzy", 94, "A Tribe Called Quest"],
    [["de la soul"], "oldschool", "relaxed", 96, "De La Soul"],
    [["kanye west", "kanye", "канье"], "oldschool", "soulful", 88, "Kanye West (soul-sample era)"],
    [["madlib"], "oldschool", "jazzy", 86, "Madlib"],
    [["mf doom", "doom"], "oldschool", "jazzy", 88, "MF DOOM"],
    [["run dmc", "run d m c"], "oldschool", "aggressive", 100, "Run-DMC"],
    [["public enemy"], "oldschool", "aggressive", 100, "Public Enemy"],
    [["eric b rakim", "rakim", "eric b"], "oldschool", "funky", 98, "Eric B. & Rakim"],
    [["beastie boys"], "oldschool", "funky", 100, "Beastie Boys"],
    [["big l"], "oldschool", "street", 92, "Big L"],
    [["jay z", "jayz", "джей зи"], "oldschool", "soulful", 92, "Jay-Z"],
    [["dmx"], "oldschool", "aggressive", 96, "DMX"],
    // boom bap revival
    [["eminem", "еминем", "slim shady"], "boombap", "aggressive", 90, "Eminem"],
    [["joey badass", "joey bada"], "boombap", "jazzy", 90, "Joey Bada$$"],
    [["griselda", "westside gunn", "conway", "benny the butcher"], "boombap", "dark", 86, "Griselda"],
    [["alchemist"], "boombap", "dark", 88, "The Alchemist"],
    // lo-fi / R&B
    [["nujabes"], "lofi", "jazzy", 82, "Nujabes"],
    [["40 type", "noah 40", "40 shebib"], "lofi", "sad", 74, "40"],
    // trap
    [["metro boomin", "metro"], "trap", "dark", 140, "Metro Boomin"],
    [["travis scott", "travis", "трявис", "травис скот"], "trap", "dark", 150, "Travis Scott"],
    [["future"], "trap", "dark", 145, "Future"],
    [["21 savage"], "trap", "dark", 140, "21 Savage"],
    [["lil baby"], "trap", "sad", 145, "Lil Baby"],
    [["gunna", "young thug", "thugger"], "trap", "happy", 140, "Gunna / Young Thug"],
    [["migos", "quavo", "offset"], "trap", "happy", 140, "Migos"],
    [["southside", "808 mafia"], "trap", "aggressive", 145, "Southside / 808 Mafia"],
    [["zaytoven"], "trap", "happy", 140, "Zaytoven"],
    [["drake", "дрейк"], "trap", "sad", 140, "Drake"],
    [["playboi carti", "carti"], "trap", "aggressive", 150, "Playboi Carti"],
    [["lil uzi vert", "lil uzi", "uzi"], "trap", "happy", 150, "Lil Uzi Vert"],
    // drill
    [["pop smoke"], "drill", "aggressive", 144, "Pop Smoke"],
    [["chief keef"], "drill", "dark", 140, "Chief Keef"],
    [["fivio foreign", "fivio"], "drill", "aggressive", 142, "Fivio Foreign"],
    [["central cee", "сентрал сий"], "ukdrill", "sad", 142, "Central Cee"],
    [["headie one"], "ukdrill", "dark", 140, "Headie One"],
    [["digga d"], "ukdrill", "dark", 142, "Digga D"],
    [["unknown t"], "ukdrill", "aggressive", 140, "Unknown T"],
    // reggaeton / house
    [["bad bunny", "бед бъни"], "reggaeton", "happy", 92, "Bad Bunny"],
    [["j balvin", "balvin"], "reggaeton", "happy", 94, "J Balvin"],
    [["daddy yankee"], "reggaeton", "aggressive", 96, "Daddy Yankee"],
    [["karol g"], "reggaeton", "happy", 94, "Karol G"],
    [["disclosure", "fisher", "frankie knuckles"], "house", "happy", 124, "house producers"],
    // Bulgarian
    [["азис", "azis"], "popfolk", "sad", 108, "Азис"],
    [["галена", "galena"], "popfolk", "happy", 112, "Галена"],
    [["преслава", "preslava"], "popfolk", "sad", 108, "Преслава"],
    [["андреа", "andrea"], "popfolk", "happy", 112, "Андреа"],
    [["джена", "djena"], "popfolk", "happy", 112, "Джена"],
    [["криско", "krisko"], "trap", "happy", 140, "Криско"],
    [["павел и венци венц", "pavell venci venc", "pavell", "венци венц"], "trap", "happy", 140, "Pavell & Venci Venc'"],
    [["100 кила", "100 kila", "сто кила"], "trap", "aggressive", 140, "100 Кила"],
    [["уош", "wosh", "wosh mc"], "boombap", "dark", 90, "Wosh MC"],
    [["ъпсурт", "upsurt"], "boombap", "happy", 94, "Ъпсурт"],
    [["dim4ou", "димчоу", "dimchou"], "trap", "sad", 140, "Dim4ou"]
  ];

  // genre words, checked longest first ("uk drill" before "drill")
  var GENRES = [
    [["g funk", "gfunk", "west coast", "уест коуст", "джи фънк", "г фънк"], "gfunk"],
    [["old school", "oldschool", "golden era", "олд скул", "олдскул", "стар хип хоп"], "oldschool"],
    [["boom bap", "boombap", "бум бап"], "boombap"],
    [["uk drill", "uk дрил", "британски дрил"], "ukdrill"],
    [["drill", "дрил"], "drill"],
    [["lofi", "lo fi", "chillhop", "chill hop", "лофи", "ло фай"], "lofi"],
    [["trap", "трап"], "trap"],
    [["reggaeton", "perreo", "реге тон", "регетон", "реггетон"], "reggaeton"],
    [["house", "хаус"], "house"],
    [["pop folk", "popfolk", "чалга", "кючек", "поп фолк", "попфолк"], "popfolk"]
  ];
  // an era alone means classic hip-hop
  var ERAS = ["80s", "90s", "1980s", "1990s", "80 те", "90 те", "80те", "90те"];

  // mood words -> preferred moods, the first one the style has wins
  var MOODWORDS = [
    [["sad", "melancholic", "emotional", "тъжен", "тъжна", "тъжно", "меланхоличен"], ["sad", "soulful", "smooth"]],
    [["dark", "evil", "sinister", "мрачен", "мрачна", "мрачно", "тъмен"], ["dark", "westdark"]],
    [["happy", "uplifting", "весел", "весела", "весело", "щастлив"], ["happy", "relaxed", "cruising"]],
    [["aggressive", "hard", "агресивен", "агресивна", "твърд", "яко"], ["aggressive", "gangsta", "street"]],
    [["soulful", "soul", "соул"], ["soulful", "smooth", "sad"]],
    [["funky", "funk", "фънки", "фънк"], ["funky", "energetic", "happy"]],
    [["jazzy", "jazz", "джаз", "джази"], ["jazzy", "smooth", "relaxed"]],
    [["chill", "relaxed", "calm", "спокоен", "спокойно", "чил"], ["relaxed", "cruising", "smooth", "sad"]],
    [["street", "уличен", "улица"], ["street", "gangsta", "aggressive"]],
    [["smooth", "гладък", "мек"], ["smooth", "soulful", "relaxed"]],
    [["gangsta", "gangster", "гангстерски", "гангста"], ["gangsta", "street", "aggressive"]],
    [["cruising", "cruise", "ride", "лоурайдър", "lowrider"], ["cruising", "relaxed", "happy"]],
    [["energetic", "bounce", "party", "енергичен", "купон"], ["energetic", "funky", "happy"]]
  ];

  function norm(t) {
    return " " + String(t || "").toLowerCase()
      .replace(/[.,!?;:'’"()\[\]{}$&*+\/\\|]/g, " ")
      .replace(/[-_–—]/g, " ")
      .replace(/\s+/g, " ").trim() + " ";
  }
  function has(text, phrase) { return text.indexOf(" " + norm(phrase).trim() + " ") >= 0; }
  function cut(text, phrase) { return text.split(" " + norm(phrase).trim() + " ").join(" "); }

  function parse(text, STYLES, MOODS) {
    var t = norm(text), why = [], style = null, mood = null, bpm = null, artist = null, i, j;
    if (!t.trim()) return { style: null, mood: null, bpm: null, why: [], unknown: null };

    // tempo: "92 bpm", "92bpm", "fast", "slow"
    var m = t.match(/ (\d{2,3}) ?(bpm|бпм|удара) /);
    if (m) { bpm = Math.max(60, Math.min(170, parseInt(m[1], 10))); t = t.replace(m[0], " "); }

    // longest artist name that appears (so "warren g" isn't confused with anything shorter)
    var best = null, bestLen = 0;
    ARTISTS.forEach(function (a) {
      a[0].forEach(function (n) { if (has(t, n) && n.length > bestLen) { best = a; bestLen = n.length; } });
    });
    if (best) { artist = best; best[0].forEach(function (n) { t = cut(t, n); }); }

    for (i = 0; i < GENRES.length && !style; i++)
      for (j = 0; j < GENRES[i][0].length; j++)
        if (has(t, GENRES[i][0][j])) { style = GENRES[i][1]; t = cut(t, GENRES[i][0][j]); break; }
    if (!style && !artist) for (i = 0; i < ERAS.length; i++) if (has(t, ERAS[i])) { style = "oldschool"; break; }
    if (!style && artist) style = artist[1];
    if (style && !STYLES[style]) style = null;

    for (i = 0; i < MOODWORDS.length && !mood; i++)
      for (j = 0; j < MOODWORDS[i][0].length; j++)
        if (has(t, MOODWORDS[i][0][j])) {
          var list = style ? STYLES[style].moods : Object.keys(MOODS);
          mood = MOODWORDS[i][1].filter(function (k) { return list.indexOf(k) >= 0; })[0] || null;
          break;
        }
    if (!mood && artist && style === artist[1]) mood = artist[2];

    if (bpm == null && style) {
      if (/ (fast|бързо|бърз|бърза) /.test(t)) bpm = STYLES[style].bpm[1];
      else if (/ (slow|бавно|бавен|бавна) /.test(t)) bpm = STYLES[style].bpm[0];
      else if (artist && style === artist[1]) bpm = artist[3];
    }

    if (artist) why.push(artist[4] + " → " + (STYLES[artist[1]] ? STYLES[artist[1]].label : artist[1]) + (artist[1] !== style && style ? " (you asked for " + STYLES[style].label + ")" : ""));
    else if (style) why.push(STYLES[style].label);
    if (mood && MOODS[mood]) why.push(MOODS[mood].label);
    if (bpm) why.push(bpm + " BPM");

    var rest = t.replace(/ (type beat|type|beat|beats|instrumental|инструментал|бийт|бит|hip hop|хип хоп|rap|рап) /g, " ").replace(/\s+/g, " ").trim();
    return { style: style, mood: mood, bpm: bpm, why: why, unknown: style ? null : (rest || String(text).trim() || null) };
  }

  var api = { parse: parse, _artists: ARTISTS };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.TypeBeat = api;
})(typeof window !== "undefined" ? window : this);
