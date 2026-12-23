# 重建光域魔王「燈塔頂・守燈人」單檔：python3 build_lightboss.py
#   CSS 沿用 src/level1.template.html 的 <head>；本體 src/lightboss.body.html；時間到動畫 src/zapfx.js（插在 script 結尾）
#   → lightboss.html，並複製到 ../web/boss/lightboss.html（levels.js 的 url：'../boss/lightboss.html'）
from PIL import Image, ImageOps
import base64, io, json, os, re, shutil
os.chdir(os.path.dirname(os.path.abspath(__file__)))
A = 'assets/'; out = {}
def b64(img, fmt, q):
    b = io.BytesIO(); img.save(b, fmt, quality=q)
    return f'data:image/{fmt.lower()};base64,' + base64.b64encode(b.getvalue()).decode()
out['bg'] = b64(Image.open(A + 'lightboss_bg.png').convert('RGB').resize((1376, 768)), 'JPEG', 80)
def spr(name, f, target, by='h', box=None, flip=False, crop_alpha=True, q=86):
    i = Image.open(A + f).convert('RGBA')
    if flip: i = ImageOps.mirror(i)
    if crop_alpha: i = i.crop(i.getchannel('A').point(lambda v: 255 if v > 110 else 0).getbbox())
    if box: i = i.crop((round(box[0]*i.width), round(box[1]*i.height), round(box[2]*i.width), round(box[3]*i.height)))
    i = i.resize((target, round(i.height*target/i.width)) if by == 'w' else (round(i.width*target/i.height), target), Image.LANCZOS)
    out[name] = b64(i, 'WEBP', q)
# 守燈人：整張原圖 656×1581（不裁透明邊，程式裡的座標以原圖像素計），左右翻轉讓杖在畫面左側
spr('kc', 'keeper_corrupt.png', 940, flip=True, crop_alpha=False, q=84)
spr('kp', 'keeper_pure.png', 940, flip=True, crop_alpha=False, q=84)
spr('kHead', 'keeper_corrupt.png', 300, flip=True, box=(.12, 0, .88, .36))
spr('kpHead', 'keeper_pure.png', 300, flip=True, box=(.12, 0, .88, .36))
# 共用角色（與 mech1 相同）
spr('lin', 'chr_lin_m.png', 320, box=(0, 0, 1, .62))
spr('linScared', 'chr_lin_m_scared.png', 320)
spr('owl', 'chr_nox_human.png', 320, box=(.12, 0, .92, .72))
spr('owlHead', 'chr_nox_human.png', 160, box=(.36, 0, .80, .34))
spr('owlFull', 'chr_nox_human.png', 260)
for c in ['idle', 'panic', 'cheer']: spr(c, 'chr_' + c + '.png', 380)
head = open('src/level1.template.html').read().split('</head>')[0] + '</head>\n'
head = re.sub(r'<title>.*?</title>', '<title>格物境｜光域魔王 燈塔頂・守燈人</title>', head)
body = open('src/lightboss.body.html').read()
z = open('src/zapfx.js').read()
z += "\nwindow.__GWID='lightboss';\n" + open('src/gwcmd.js').read()   # 格物境外殼指令（2026-12-23）
import voice_inject
z += voice_inject.js()   # 配音（2026-12-23；只配音不加 BGM）
i = body.rindex('</script>'); body = body[:i] + z + body[i:]
open('lightboss.html', 'w').write(head + body.replace('/*__ASSETS__*/', 'const ASSETS=' + json.dumps(out) + ';\n'))
os.makedirs('../web/boss', exist_ok=True); shutil.copy('lightboss.html', '../web/boss/lightboss.html')
print('ok', os.path.getsize('lightboss.html'))
