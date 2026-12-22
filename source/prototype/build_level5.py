# 重建第5關單檔：python3 build_level5.py（CSS 沿用 level1 template）
from PIL import Image, ImageFilter
import base64,io,json,os
A='assets/';out={}
def b64(img,fmt,q):
    b=io.BytesIO();img.save(b,fmt,quality=q);return f'data:image/{fmt.lower()};base64,'+base64.b64encode(b.getvalue()).decode()
bg=Image.open(A+'bg_lens.png').convert('RGB')
# 門上原有圓窗：保留原圖明暗，把玻璃重新上色成不透光的黃銅圓蓋（避免像窗戶可偷看）
from PIL import ImageDraw,ImageOps,ImageChops
def plug(img,cx=1216,cy=390,r=33):
    box=(cx-r-4,cy-r-4,cx+r+4,cy+r+4);reg=img.crop(box)
    g=ImageOps.autocontrast(reg.convert('L'),cutoff=2)
    g=g.point(lambda v:int(40+v*0.75))
    col=ImageOps.colorize(g,black=(38,24,14),mid=(150,104,58),white=(240,206,140))
    m=Image.new('L',reg.size,0);ImageDraw.Draw(m).ellipse((4,4,4+2*r,4+2*r),fill=255)
    m=m.filter(ImageFilter.GaussianBlur(1.5))
    # 加一點中心凸起高光，看起來像金屬圓蓋
    hl=Image.new('L',reg.size,0);ImageDraw.Draw(hl).ellipse((4+r*0.45,4+r*0.35,4+r*1.05,4+r*0.85),fill=70)
    hl=hl.filter(ImageFilter.GaussianBlur(6))
    col=ImageChops.add(col,Image.merge('RGB',(hl,hl,hl.point(lambda v:v//2))))
    reg.paste(col,(0,0),m);img.paste(reg,box[:2])
plug(bg)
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
spr('key','spr_lens_key.png',180,'h',erode=True)
head=open('src/level1.template.html').read().split('</head>')[0]+'</head>\n'
head=head.replace('第1關 地下暗房','第5關 鎖孔暗房')
body=open('src/level5.body.html').read()
open('level5-lens.html','w').write(head+body.replace('/*__ASSETS__*/','const ASSETS='+json.dumps(out)+';\n'))
print('ok',os.path.getsize('level5-lens.html'))
