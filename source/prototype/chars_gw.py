# 光域七關共用角色圖（2026-12-22 格物境移植）：林博士＝男（chr_lin_m / chr_lin_m_scared）、夜鴞＝人型（chr_nox_human）。
# 用法（在 build_levelN.py 裡）：import chars_gw; chars_gw.add(out, b64, linS=True, gold=False, linFull=False)
#   lin       對話頭像：上半身（同 mech1）
#   linS      驚慌（無線電）
#   linFull   全身（第7關光牢打開後站在台上）
#   owl       對話／密碼台畫面：上半身；owlHead 右上角小彈窗頭像；owlFull 時間到動畫＋場景裡站著的夜鴞（全身）
#   owlGold / owlFullGold  第6、7關「重新開機」後面具眼睛變金色的版本
from PIL import Image, ImageFilter
import colorsys, os
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'assets') + '/'
NOX_EYES = [(399, 72, 14), (437, 74, 14)]          # chr_nox_human.png（713×706）上兩個眼睛（紫光）圓心與半徑


def _prep(f, box=None, pre=None):
    i = Image.open(A + f).convert('RGBA')
    if pre: i = pre(i)
    i = i.crop(i.getchannel('A').point(lambda v: 255 if v > 110 else 0).getbbox())
    if box: i = i.crop((round(box[0]*i.width), round(box[1]*i.height), round(box[2]*i.width), round(box[3]*i.height)))
    return i


def _fit(i, h):
    return i.resize((round(i.width*h/i.height), h), Image.LANCZOS)


def _gold(i):
    i = i.copy(); px = i.load()
    for (cx, cy, r) in NOX_EYES:
        for y in range(cy-r, cy+r):
            for x in range(cx-r, cx+r):
                if (x-cx)**2+(y-cy)**2 > r*r: continue
                R, G, B, Al = px[x, y]; h, s, v = colorsys.rgb_to_hsv(R/255, G/255, B/255)
                if s > .18 and (h > .6 or h < .02) and v > .25:
                    nr, ng, nb = colorsys.hsv_to_rgb(.115, min(1, s*1.1+.15), min(1, v*1.08))
                    px[x, y] = (int(nr*255), int(ng*255), int(nb*255), Al)
    return i


def add(out, b64, lin_h=320, linS=False, gold=False, linFull=False, owl_full_h=260):
    out['lin'] = b64(_fit(_prep('chr_lin_m.png', box=(0, 0, 1, .62)), lin_h), 'WEBP', 86)
    if linS: out['linS'] = b64(_fit(_prep('chr_lin_m_scared.png'), lin_h), 'WEBP', 86)
    if linFull: out['linFull'] = b64(_fit(_prep('chr_lin_m.png'), 300), 'WEBP', 86)
    out['owl'] = b64(_fit(_prep('chr_nox_human.png', box=(.12, 0, .92, .72)), 260), 'WEBP', 86)
    out['owlHead'] = b64(_fit(_prep('chr_nox_human.png', box=(.36, 0, .80, .34)), 160), 'WEBP', 86)
    out['owlFull'] = b64(_fit(_prep('chr_nox_human.png'), owl_full_h), 'WEBP', 86)
    if gold:
        out['owlGold'] = b64(_fit(_prep('chr_nox_human.png', box=(.12, 0, .92, .72), pre=_gold), 260), 'WEBP', 86)
        out['owlFullGold'] = b64(_fit(_prep('chr_nox_human.png', pre=_gold), owl_full_h), 'WEBP', 86)
