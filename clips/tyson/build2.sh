# captions + grain in four parts at once, joined, with his own sound (louder, evened out), and a silent copy
P=${PY:-python3}; for r in "0 124" "124 248" "248 372" "372 496"; do $P hit.py r $r & done; wait
printf "file hp000.mp4\nfile hp124.mp4\nfile hp248.mp4\nfile hp372.mp4\n" > parts2.txt
ffmpeg -v error -y -f concat -i parts2.txt -i in.mov -map 0:v -map 1:a -c:v copy -af "acompressor=threshold=-24dB:ratio=2.2:attack=8:release=160:makeup=1,volume=13.4dB,alimiter=limit=0.82:attack=3:release=60:level=0" -c:a aac -b:a 256k -ar 48000 -t 16.5333 -movflags +faststart hit.mp4
ffmpeg -v error -y -i hit.mp4 -an -c copy -movflags +faststart hit_silent.mp4
