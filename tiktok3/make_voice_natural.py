"""Natural-sounding voiceover for script_v2 with Chatterbox TTS (Resemble AI, MIT licence), run locally for free.

The voice timbre comes from a reference clip that is itself synthetic (our Kokoro am_michael render,
Apache-2.0), so no real person's voice is copied. Chatterbox supplies the human rhythm, breath and intonation.

usage: python make_voice_natural.py REF.wav OUT.wav [--seed 7] [--exag 0.45] [--cfg 0.35]
"""
import subprocess, sys, numpy as np, torch, torchaudio as ta
from chatterbox.tts import ChatterboxTTS

ref, out = sys.argv[1], sys.argv[2]
arg = lambda k, d: type(d)(sys.argv[sys.argv.index(k) + 1]) if k in sys.argv else d
seed, exag, cfg = arg("--seed", 7), arg("--exag", 0.45), arg("--cfg", 0.35)

# Spoken in natural phrases (whole thoughts), with breathing room between them.
PHRASES = [
    ("He's not lazy. He's careful.", 0.55),
    ("He checks the plan one more time... then once more.", 0.60),
    ("And while he's still deciding, someone else has already moved.", 0.70),
    ("That's what it costs him. Not effort. Timing.", 0.75),
    ("The chance never leaves loudly. It just stops waiting.", 0.80),
    ("I know him well. Every time I got serious about something, I missed my moment exactly like that.", 0.75),
    ("How to stop is in the book: How to Become Unreadable.", 0.50),
    ("Not sure if you're him? The free two-minute quiz is in my bio.", 0.30),
]
model = ChatterboxTTS.from_pretrained(device="cpu")
SR = model.sr
parts = [torch.zeros(1, int(0.15 * SR))]
for i, (text, pause) in enumerate(PHRASES):
    torch.manual_seed(seed + i)
    wav = model.generate(text, audio_prompt_path=ref, exaggeration=exag, cfg_weight=cfg)
    a = wav[0].numpy(); nz = np.where(np.abs(a) > 0.008)[0]
    a = a[max(0, nz[0] - int(0.02 * SR)): nz[-1] + int(0.06 * SR)]
    parts += [torch.from_numpy(a)[None], torch.zeros(1, int(pause * SR))]
    print("phrase", i, round(len(a) / SR, 2), flush=True)
ta.save(out + ".raw.wav", torch.cat(parts, 1), SR)
# light, natural finishing: remove rumble, a touch of low warmth, gentle compression, loudness
af = ("highpass=f=70,equalizer=f=150:t=q:w=1.0:g=2,equalizer=f=5000:t=q:w=1.5:g=1,"
      "acompressor=threshold=-22dB:ratio=2.5:attack=10:release=150:makeup=2,loudnorm=I=-16:TP=-1.5:LRA=7")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", out + ".raw.wav", "-af", af, "-ar", "44100", "-ac", "1", out], check=True)
print("ok", out)
