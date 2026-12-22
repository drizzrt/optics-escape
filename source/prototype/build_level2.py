# 重建第2關單檔：python3 build_level2.py（CSS 沿用 level1 template）
from PIL import Image, ImageFilter
import base64,io,json,os
A='assets/';out={}
def b64(img,fmt,q):
    b=io.BytesIO();img.save(b,fmt,quality=q);return f'data:image/{fmt.lower()};base64,'+base64.b64encode(b.getvalue()).decode()
bg=Image.open(A+'bg_mirror.png').convert('RGB')
out['bg']=b64(bg,'JPEG',82);out['door']=b64(bg.crop((1118,115,1354,615)),'JPEG',85)
def spr(name,f,target,by='w',erode=False):
    i=Image.open(A+f).convert('RGBA')
    if erode:
        a=i.getchannel('A').filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(.8));i.putalpha(a)
    i=i.crop(i.getchannel('A').getbbox())
    i=i.resize((target,round(i.height*target/i.width)) if by=='w' else (round(i.width*target/i.height),target),Image.LANCZOS)
    out[name]=b64(i,'WEBP',86)
import sys as _s,os as _o;_s.path.insert(0,_o.path.dirname(_o.path.abspath(__file__)));import chars_gw
chars_gw.add(out,b64)   # 2026-12-22 男博士＋人型夜鴞
for c in ['idle','panic','cheer']: spr(c,'chr_'+c+'.png',480,'h')
spr('cannon','spr_cannon.png',380);spr('mirror','spr_mirror.png',300)
head=open('src/level1.template.html').read().split('</head>')[0]+'</head>\n'
head=head.replace('第1關 地下暗房','第2關 鏡子迴廊')
body=open('src/level2.body.html').read()
open('level2-mirror.html','w').write(head+body.replace('/*__ASSETS__*/','const ASSETS='+json.dumps(out)+';\n'))
print('ok',os.path.getsize('level2-mirror.html'))
