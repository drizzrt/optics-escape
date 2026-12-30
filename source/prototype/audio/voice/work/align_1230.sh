cd "$(dirname "$0")/.."
for t in $(python3 -c "
import json;B=json.load(open('work/batches_1230.json'))
print(' '.join(f'n1230_{k[0]}{i:02d}' for i,(k,_) in enumerate(B[:${1:-12}])))"); do
  for w in $(seq 1 60); do [ -f work/$t.wav ] && break; grep -q "HTTP 429" work/run_1230.log && exit 0; sleep 10; done
  [ -f work/$t.wav ] || exit 0
  [ -f work/$t.done ] && continue
  case $t in n1230_d*) python3 align_split.py $t > work/$t.align.log 2>&1;; *) python3 align_regions.py $t > work/$t.align.log 2>&1;; esac
  for id in $(python3 -c "import json;print(' '.join(json.load(open('work/$t.ids.json'))))"); do [ -f $id.mp3 ] && mv $id.mp3 work/n1230/; done
  touch work/$t.done
done
