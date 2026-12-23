#!/usr/bin/env python3
"""從 prototype/src 重建線上版六關：web/levels/level1.html … level6.html，並產生外層用的小圖 web/img/。

用法（在專案根目錄或任何地方執行皆可）：
    python3 web/tools/build_levels.py            # 從 prototype/src 重新組裝（需要 Pillow），不會改動 prototype/ 任何檔案
    python3 web/tools/build_levels.py --fast     # 直接拿 prototype/levelN-*.html 現成單檔加上外層介面（較快）

做法：把 prototype/src、prototype/build_levelN.py 複製到暫存資料夾（assets 用符號連結），在暫存資料夾裡跑原本的
build 腳本，得到和試作版一模一樣的單檔，再插入：
  1. <head> 末端：嵌入模式時隱藏關卡內建登入畫面的 CSS（.emb #login）
  2. 最後一個 </script> 前：web/tools/audio.js（背景音樂＋配音，音檔在 web/audio/）、web/tools/bridge.js（與外層 postMessage 溝通、暫停、退回規則、縮圖、隱藏測試鈕）
"""
import os, sys, shutil, subprocess, tempfile, re

HERE = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.dirname(HERE)
ROOT = os.path.dirname(WEB)
PROTO = os.path.join(ROOT, 'prototype')
OUTS = {1: 'level1-darkroom.html', 2: 'level2-mirror.html', 3: 'level3-aquarium.html',
        4: 'level4-mirage.html', 5: 'level5-lens.html', 6: 'level6-rainbow.html', 7: 'level7-prism.html'}
NAMES = {1: '地下暗房', 2: '鏡子迴廊', 3: '水族箱', 4: '海市蜃樓實驗室', 5: '鎖孔暗房', 6: '彩虹門', 7: '稜鏡工坊'}

HEAD_INJECT = """<style>.emb #login{display:none!important}</style>
<script>if(/(^|[#&?])seat=/.test(location.hash+location.search))document.documentElement.classList.add('emb')</script>
"""


def build_from_src():
    tmp = tempfile.mkdtemp(prefix='optics_build_')
    try:
        shutil.copytree(os.path.join(PROTO, 'src'), os.path.join(tmp, 'src'))
        os.symlink(os.path.join(PROTO, 'assets'), os.path.join(tmp, 'assets'))
        for n in OUTS:
            shutil.copy(os.path.join(PROTO, f'build_level{n}.py'), tmp)
        shutil.copy(os.path.join(PROTO, 'chars_gw.py'), tmp)   # 2026-12-22 男博士＋人型夜鴞共用角色圖
        res = {}
        for n, f in OUTS.items():
            r = subprocess.run([sys.executable, f'build_level{n}.py'], cwd=tmp, capture_output=True, text=True)
            if r.returncode != 0:
                print(r.stdout, r.stderr)
                raise SystemExit(f'build_level{n}.py 失敗')
            res[n] = open(os.path.join(tmp, f), encoding='utf-8').read()
        return res
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def build_fast():
    return {n: open(os.path.join(PROTO, f), encoding='utf-8').read() for n, f in OUTS.items()}


def audio_js():
    import json
    lines = json.load(open(os.path.join(PROTO, 'audio', 'voice', 'lines.json'), encoding='utf-8'))
    vm = {}
    for l in lines:
        vm.setdefault(l['who'] + '|' + l['orig'], l['id'])
    for k, v in list(vm.items()):   # 夜鴞改人型：台詞的 牠／它 改成 他（同音 tā，舊配音照用）
        vm.setdefault(k.replace('牠', '他').replace('它', '他'), v)
    js = open(os.path.join(HERE, 'audio.js'), encoding='utf-8').read()
    return js.replace('/*__VOICE_MAP__*/{}', json.dumps(vm, ensure_ascii=False))


def inject(n, html, bridge):
    html = re.sub(r'<title>.*?</title>', f'<title>光之學徒：夜鴞封鎖｜第{n}關 {NAMES[n]}</title>', html, count=1, flags=re.S)
    i = html.index('</head>')
    html = html[:i] + HEAD_INJECT + html[i:]
    j = html.rindex('</script>')
    gwport = open(os.path.join(PROTO, 'src', 'gwport.js'), encoding='utf-8').read()   # 格物境移植（色彩恢復、記憶碎片、gw-level 回報）
    gwcmd = open(os.path.join(PROTO, 'src', 'gwcmd.js'), encoding='utf-8').read()     # 格物境外殼指令（暫停、送提示、加時、縮圖、狀態；2026-12-23）
    return html[:j] + f'\nwindow.__LVN={n};\n' + gwport + '\n' + audio_js() + '\n' + bridge + '\n' + gwcmd + '\n' + html[j:]


def ui_assets():
    """外層（大廳、暫停、教師端）用的小圖。"""
    from PIL import Image, ImageFilter
    A = os.path.join(PROTO, 'assets')
    os.makedirs(os.path.join(WEB, 'img'), exist_ok=True)
    bg = Image.open(os.path.join(A, 'bg_darkroom_nocannon.png')).convert('RGB')
    bg = bg.resize((1280, round(bg.height * 1280 / bg.width)), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.2))
    bg.save(os.path.join(WEB, 'img', 'bg.jpg'), 'JPEG', quality=62, optimize=True)

    def spr(src, dst, h, erode=False):
        i = Image.open(os.path.join(A, src)).convert('RGBA')
        if erode:
            a = i.getchannel('A').filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(.8)); i.putalpha(a)
        i = i.crop(i.getchannel('A').getbbox())
        i = i.resize((round(i.width * h / i.height), h), Image.LANCZOS)
        i.save(os.path.join(WEB, 'img', dst), 'WEBP', quality=84)
    spr('chr_owl.png', 'owl.webp', 260)
    spr('chr_drlin_cut.png', 'lin.webp', 300, erode=True)
    spr('chr_idle.png', 'idle.webp', 300)
    spr('chr_cheer.png', 'cheer.webp', 300)


def main():
    fast = '--fast' in sys.argv
    bridge = open(os.path.join(HERE, 'bridge.js'), encoding='utf-8').read()
    src = build_fast() if fast else build_from_src()
    os.makedirs(os.path.join(WEB, 'levels'), exist_ok=True)
    for n, html in src.items():
        out = os.path.join(WEB, 'levels', f'level{n}.html')
        open(out, 'w', encoding='utf-8').write(inject(n, html, bridge))
        print('ok', os.path.relpath(out, ROOT), os.path.getsize(out))
    if '--no-img' not in sys.argv:
        ui_assets()
        for f in sorted(os.listdir(os.path.join(WEB, 'img'))):
            print('ok', 'web/img/' + f, os.path.getsize(os.path.join(WEB, 'img', f)))


def bump_version():
    import re, time
    v = time.strftime('%Y%m%d%H%M%S')
    for fn in ('index.html', 'solo.html'):
        ip = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), fn)
        if not os.path.exists(ip): continue
        s = open(ip, encoding='utf-8').read()
        s = re.sub(r"const LV_V = '[^']*';", "const LV_V = '%s';" % v, s, count=1)
        open(ip, 'w', encoding='utf-8').write(s)

if __name__ == '__main__':
    main()
    bump_version()
