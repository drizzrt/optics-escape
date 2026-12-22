# 重建第4關單檔：python3 build_level4.py（CSS 沿用 level1 template 的 <head>）
from PIL import Image, ImageFilter
import base64,io,json,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
A='assets/';out={}
def b64(img,fmt,q):
    b=io.BytesIO();img.save(b,fmt,quality=q);return f'data:image/{fmt.lower()};base64,'+base64.b64encode(b.getvalue()).decode()
bg=Image.open(A+'bg_mirage.png').convert('RGB')
out['bg']=b64(bg,'JPEG',82)
out['door']=b64(bg.crop((1118,112,1352,660)),'JPEG',85)   # DOOR={x:832,y:83,w:174,h:408} ×1.34375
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
spr('wall','spr_wall.png',120);spr('torch','spr_torch.png',170,'h');spr('cryo','spr_cryogun2.png',170,'h')
head=open('src/level1.template.html').read().split('</head>')[0]+'</head>\n'
head=head.replace('第1關 地下暗房','第4關 海市蜃樓實驗室')
body=open('src/level4.body.html').read()
open('level4-mirage.html','w').write(head+body.replace('/*__ASSETS__*/','const ASSETS='+json.dumps(out)+';\n'))
print('ok',os.path.getsize('level4-mirage.html'))
