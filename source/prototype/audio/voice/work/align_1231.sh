# 12-31：對齊切檔 → work/n1231/。用法 bash work/align_1231.sh n1231_b00 [n1231_d04 ...]
cd "$(dirname "$0")/.."
for t in "$@"; do
  [ -f work/$t.wav ] || continue; [ -f work/$t.done ] && continue
  case $t in n1231_d*) python3 align_split.py $t > work/$t.align.log 2>&1;; *) python3 align_regions.py $t > work/$t.align.log 2>&1;; esac
  for id in $(python3 -c "import json;print(' '.join(json.load(open('work/$t.ids.json'))))"); do [ -f $id.mp3 ] && mv $id.mp3 work/n1231/; done
  touch work/$t.done
done
