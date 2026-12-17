#!/usr/bin/env python3
"""把 solo.html（單機試玩）＋七關＋圖檔＋配音/BGM 打包成一個離線 HTML：web/_offline/光之學徒_離線版.html
關卡以 Blob 網址開 iframe（網址帶 off=1），關卡內 audio.js 向外層要音檔（postMessage）。先跑 build_levels.py。"""
import os, re, json, base64, glob
W = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda p: open(os.path.join(W, p), encoding='utf-8').read()
b64 = lambda p: base64.b64encode(open(os.path.join(W, p), 'rb').read()).decode()
s = rd('solo.html')
css = rd('css/style.css').replace('url(../img/bg.jpg)', 'url(data:image/jpeg;base64,%s)' % b64('img/bg.jpg'))
s = s.replace('<link rel="stylesheet" href="css/style.css">', '<style>\n' + css + '\n</style>')
s = s.replace('src="img/owl.webp"', 'src="data:image/webp;base64,%s"' % b64('img/owl.webp'))
common = re.sub(r'^export ', '', rd('js/common.js'), flags=re.M)
s = s.replace("<script type=\"module\">\nimport { $, fmt, LEVELS, LEVEL_NAMES } from './js/common.js';", '<script>\n' + common + '\n')
def J(o): return json.dumps(o, ensure_ascii=False).replace('</', '<\\/')
levels = {n: rd('levels/level%d.html' % n) for n in range(1, 8)}
audio = {}
for p in sorted(glob.glob(os.path.join(W, 'audio', '*', '*.mp3'))):
    audio[os.path.relpath(p, os.path.join(W, 'audio')).replace(os.sep, '/')] = b64(os.path.relpath(p, W))
data = '<script id="lvData" type="application/json">' + J(levels) + '</script>\n<script id="auData" type="application/json">' + J(audio) + '</script>\n'
off = r'''
const LVSRC = JSON.parse(document.getElementById('lvData').textContent), AU = JSON.parse(document.getElementById('auData').textContent);
const blobs = {}; const lvURL = n => blobs[n] ||= URL.createObjectURL(new Blob([LVSRC[n]], { type: 'text/html' }));
function auBuf(u) { const s = AU[u]; if (!s) return null; const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; }
addEventListener('message', e => { const m = e.data || {}; if (!m.__offReq || !e.source) return; const buf = auBuf(m.url); e.source.postMessage({ __offAudio: m.__offReq, buf }, '*', buf ? [buf] : []); });
'''
s = s.replace("const LV_V = ", off + "const LV_V = ", 1)
s = s.replace("frame.src = `levels/level${lv}.html?v=${LV_V}#${h}`;", "frame.src = lvURL(lv) + '#' + h + '&off=1';")
s = re.sub(r"  if \(nextOf\(lv\)\) \{ const l = document.createElement\('link'\);.*?\n", '', s)
s = s.replace('單機試玩版：不用班級代碼', '離線版：不用網路、不用班級代碼')
i = s.index('<script>\n'); s = s[:i] + data + s[i:]   # 資料要在主程式之前
assert 'lvURL(lv)' in s and 'import ' not in s.split('<script>')[1][:200]
os.makedirs(os.path.join(W, '_offline'), exist_ok=True)
out = os.path.join(W, '_offline', '光之學徒_離線版.html')
open(out, 'w', encoding='utf-8').write(s)
print('ok', out, os.path.getsize(out))
