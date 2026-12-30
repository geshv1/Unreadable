# renders in three parts at once, joins them, adds his own sound (louder, evened out) and makes a copy with no sound
P=${PY:-python3}
$P make.py r 0 165 & $P make.py r 165 330 & $P make.py r 330 496 & wait
printf "file part0.mp4\nfile part165.mp4\nfile part330.mp4\n" > parts.txt
ffmpeg -v error -y -f concat -i parts.txt -i in.mov -map 0:v -map 1:a -c:v copy -af "acompressor=threshold=-24dB:ratio=2.2:attack=8:release=160:makeup=1,volume=13.4dB,alimiter=limit=0.82:attack=3:release=60:level=0" -c:a aac -b:a 256k -ar 48000 -t 16.5333 -movflags +faststart out.mp4
ffmpeg -v error -y -i out.mp4 -an -c copy -movflags +faststart out_silent.mp4
