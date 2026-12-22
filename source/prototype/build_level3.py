# 重建第3關單檔：python3 build_level3.py（CSS 沿用 level1 template 的 <head>）
from PIL import Image, ImageFilter
import base64,io,json,os
A='assets/';out={}
def b64(img,fmt,q):
    b=io.BytesIO();img.save(b,fmt,quality=q);return f'data:image/{fmt.lower()};base64,'+base64.b64encode(b.getvalue()).decode()
bg=Image.open(A+'bg_aquarium.png').convert('RGB')
out['bg']=b64(bg,'JPEG',80);out['door']=b64(bg.crop((1118,115,1354,615)),'JPEG',85)
def fit(i,target,by):
    return i.resize((target,round(i.height*target/i.width)) if by=='w' else (round(i.width*target/i.height),target),Image.LANCZOS)
def spr(name,f,target,by='w',erode=False,crop=None):
    i=Image.open(A+f).convert('RGBA')
    if erode:
        a=i.getchannel('A').filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(.8));i.putalpha(a)
    i=i.crop(i.getchannel('A').getbbox())
    if crop: i=i.crop((int(i.width*crop),0,i.width,i.height)); i=i.crop(i.getchannel('A').getbbox())
    out[name]=b64(fit(i,target,by),'WEBP',86)
import sys as _s,os as _o;_s.path.insert(0,_o.path.dirname(_o.path.abspath(__file__)));import chars_gw
chars_gw.add(out,b64)   # 2026-12-22 男博士＋人型夜鴞
for c in ['idle','panic','cheer']: spr(c,'chr_'+c+'.png',480,'h')
spr('eel','spr3_eel_raw.png',300);spr('key','spr3_key_raw.png',140);spr('claw','spr3_claw_raw.png',140,crop=0.29)
head=open('src/level1.template.html').read().split('</head>')[0]+'</head>\n'
head=head.replace('第1關 地下暗房','第3關 水族箱')
body=open('src/level3.body.html').read()
open('level3-aquarium.html','w').write(head+body.replace('/*__ASSETS__*/','const ASSETS='+json.dumps(out)+';\n'))
print('ok',os.path.getsize('level3-aquarium.html'))
