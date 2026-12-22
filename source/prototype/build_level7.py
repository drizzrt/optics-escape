# 重建第7關單檔：python3 build_level7.py（CSS 沿用 level1 template 的 <head>）
# 會順便把 src/zapfx.js 同步進 src/level7.body.html 的 ZAPFX 區塊，並把 src/level7.physics.js（光學核心，驗證腳本也共用）嵌進去。
from PIL import Image, ImageFilter
import base64,io,json,os,re,colorsys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
A='assets/';out={}
def b64(img,fmt,q):
    b=io.BytesIO();img.save(b,fmt,quality=q);return f'data:image/{fmt.lower()};base64,'+base64.b64encode(b.getvalue()).decode()
bg=Image.open(A+'bg_prism.png').convert('RGB')
out['bg']=b64(bg,'JPEG',82)
def prep(f,erode=False):
    i=Image.open(A+f).convert('RGBA')
    if erode:
        a=i.getchannel('A').filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(.8));i.putalpha(a)
    return i.crop(i.getchannel('A').getbbox())
def fit(i,target,by='w'):
    return i.resize((target,round(i.height*target/i.width)) if by=='w' else (round(i.width*target/i.height),target),Image.LANCZOS)
def spr(name,f,target,by='w',erode=False,q=86):
    out[name]=b64(fit(prep(f,erode),target,by),'WEBP',q)
import sys as _s,os as _o;_s.path.insert(0,_o.path.dirname(_o.path.abspath(__file__)));import chars_gw
chars_gw.add(out,b64,lin_h=360,linS=True,gold=True,linFull=True)   # 2026-12-22 男博士＋人型夜鴞（金眼版＝重新開機）
for c in ['idle','panic','cheer']: spr(c,'chr_'+c+'.png',480,'h')
spr('cannon','spr_cannon.png',380);spr('mirror','spr_mirror.png',300)
spr('heart','spr7_heart.png',230,'h')
# 三稜鏡玻璃圖：遊戲裡會被裁成頂角 40° 的等腰三角形，所以這裡直接拉成 146×200（同比例）
for k,f in [('prC','spr7_prism_crown.png'),('prF','spr7_prism_flint.png')]:
    out[k]=b64(prep(f).resize((146,200),Image.LANCZOS),'WEBP',84)
# ZAPFX 同步
z=open('src/zapfx.js').read()
body=open('src/level7.body.html').read()
body=re.sub(r'/\* ===== ZAPFX.*?/\* ===== /ZAPFX ===== \*/\n','',body,flags=re.S)
i=body.rindex('</script>');body=body[:i]+z+body[i:]
open('src/level7.body.html','w').write(body)
phys=open('src/level7.physics.js').read()
head=open('src/level1.template.html').read().split('</head>')[0]+'</head>\n'
head=head.replace('第1關 地下暗房','第7關 稜鏡工坊')
html=head+body.replace('/*__ASSETS__*/','const ASSETS='+json.dumps(out)+';\n').replace('/*__PHYSICS__*/',phys)
open('level7-prism.html','w').write(html)
print('ok',os.path.getsize('level7-prism.html'))
