# 重建第6關單檔：python3 build_level6.py（CSS 沿用 level1 template 的 <head>）
from PIL import Image, ImageFilter
import base64,io,json,os,colorsys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
A='assets/';out={}
def b64(img,fmt,q):
    b=io.BytesIO();img.save(b,fmt,quality=q);return f'data:image/{fmt.lower()};base64,'+base64.b64encode(b.getvalue()).decode()
bg=Image.open(A+'bg_tower.png').convert('RGB')
out['bg']=b64(bg,'JPEG',82)
def prep(f,erode=False):
    i=Image.open(A+f).convert('RGBA')
    if erode:
        a=i.getchannel('A').filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(.8));i.putalpha(a)
    return i.crop(i.getchannel('A').getbbox())
def fit(i,target,by='w'):
    return i.resize((target,round(i.height*target/i.width)) if by=='w' else (round(i.width*target/i.height),target),Image.LANCZOS)
def spr(name,f,target,by='w',erode=False):
    out[name]=b64(fit(prep(f,erode),target,by),'WEBP',86)
import sys as _s,os as _o;_s.path.insert(0,_o.path.dirname(_o.path.abspath(__file__)));import chars_gw
chars_gw.add(out,b64,lin_h=320,linS=True,gold=True)   # 2026-12-22 男博士＋人型夜鴞（金眼版＝重新開機）
for c in ['idle','panic','cheer']: spr(c,'chr_'+c+'.png',480,'h')
head=open('src/level1.template.html').read().split('</head>')[0]+'</head>\n'
head=head.replace('第1關 地下暗房','第6關 彩虹門')
body=open('src/level6.body.html').read()
open('level6-rainbow.html','w').write(head+body.replace('/*__ASSETS__*/','const ASSETS='+json.dumps(out)+';\n'))
print('ok',os.path.getsize('level6-rainbow.html'))
