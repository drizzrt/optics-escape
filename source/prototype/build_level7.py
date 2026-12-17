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
# 夜鴞：原圖（紫眼）＋重開機後的金眼版（同第6關做法：只改兩個眼睛圓內、偏紫/青的像素）
owl=prep('chr_owl.png')
gold=owl.copy();px=gold.load()
EYES=[(190,290,50),(405,282,64)]
for (cx,cy,r) in EYES:
    for y in range(cy-r,cy+r):
        for x in range(cx-r,cx+r):
            if (x-cx)**2+(y-cy)**2>r*r: continue
            R,G,B,Al=px[x,y];h,s,v=colorsys.rgb_to_hsv(R/255,G/255,B/255)
            if s>.18 and (h>.42 or h<.02) and v>.25:
                L=min(1,v*1.08);nr,ng,nb=colorsys.hsv_to_rgb(.115,min(1,s*1.1+.15),L)
                px[x,y]=(int(nr*255),int(ng*255),int(nb*255),Al)
out['owl']=b64(fit(owl,260,'h'),'WEBP',88);out['owlGold']=b64(fit(gold,260,'h'),'WEBP',88)
spr('lin','chr_drlin_cut.png',360,'h',erode=True);spr('linS','chr_drlin_scared_cut.png',360,'h',erode=True)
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
