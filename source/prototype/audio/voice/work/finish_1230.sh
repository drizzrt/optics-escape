# 12-29 每晚補錄後處理：work/n1230/*.mp3 → 濾波/loudnorm → prototype/audio/voice（96k）＋ web/audio/voice（48k 單聲道）
cd "$(dirname "$0")/.."
W=../../../web/audio/voice
for f in work/n1230/*.mp3; do id=$(basename $f .mp3)
  case $id in linS_*) AF="highpass=f=400,lowpass=f=3000,acrusher=bits=10:mix=0.25,acompressor,loudnorm=I=-16:TP=-1.5";; *) AF="loudnorm=I=-16:TP=-1.5";; esac
  ffmpeg -y -loglevel error -i $f -af "$AF" -ar 24000 -ac 1 -b:a 96k $id.mp3
  ffmpeg -y -loglevel error -i $id.mp3 -ar 24000 -ac 1 -b:a 48k $W/$id.mp3
done
