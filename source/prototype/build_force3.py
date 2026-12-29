# 力域第3關「摩擦甲板」單檔：python3 build_force3.py → force3-friction.html，並複製到 ../web/force/force3.html
# 骨架照 build_matter6.py（CSS 沿用 level1 template、角色 spr()、gwcmd.js、voice_inject）
from PIL import Image, ImageFilter, ImageEnhance, ImageDraw
import base64,io,json,os,shutil,re
os.chdir(os.path.dirname(os.path.abspath(__file__)))
A='assets/';out={}
def b64(img,fmt,q):
    b=io.BytesIO();img.save(b,fmt,quality=q);return f'data:image/{fmt.lower()};base64,'+base64.b64encode(b.getvalue()).decode()
bg=Image.open(A+'force3_bg_front.png').convert('RGB')     # 深海研究站貨艙：左橢圓黃銅艙門、中鋼甲板、右壓力錶與絞盤（1376×768）
out['bg']=b64(bg,'JPEG',80)
# 艙門（開門時以左側鉸鍊旋開）：從背景裁橢圓，中心 (195,275)、半徑 115×158（1024 座標）
S=bg.width/1024;cx,cy,rx,ry=195*S,275*S,115*S,158*S
h=bg.crop((round(cx-rx),round(cy-ry),round(cx+rx),round(cy+ry))).convert('RGBA')
m=Image.new('L',h.size,0);ImageDraw.Draw(m).ellipse((1,1,h.width-2,h.height-2),fill=255);h.putalpha(m.filter(ImageFilter.GaussianBlur(1)))
h=h.resize((180,248),Image.LANCZOS);out['hatch']=b64(h,'WEBP',86)
def spr(name,f,target,by='w',erode=False,dark=1.0,box=None,pre=None):
    i=Image.open(A+f).convert('RGBA')
    if pre:i=pre(i)
    if erode:
        a=i.getchannel('A').filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(.8));i.putalpha(a)
    i=i.crop(i.getchannel('A').point(lambda v:255 if v>110 else 0).getbbox())
    if box:i=i.crop((round(box[0]*i.width),round(box[1]*i.height),round(box[2]*i.width),round(box[3]*i.height)))
    if dark!=1.0:
        a=i.getchannel('A');i=ImageEnhance.Brightness(i.convert('RGB')).enhance(dark).convert('RGBA');i.putalpha(a)
    i=i.resize((target,round(i.height*target/i.width)) if by=='w' else (round(i.width*target/i.height),target),Image.LANCZOS)
    out[name]=b64(i,'WEBP',86)
spr('lin','chr_lin_m.png',320,'h',box=(0,0,1,.62))
spr('linScared','chr_lin_m_scared.png',320,'h')
spr('owl','chr_nox_human.png',320,'h',box=(.12,0,.92,.72))
spr('owlHead','chr_nox_human.png',160,'h',box=(.36,0,.80,.34))
spr('owlFull','chr_nox_human.png',260,'h')
for c in ['idle','panic','cheer']: spr(c,'chr_'+c+'.png',420,'h')
head=open('src/level1.template.html').read().split('</head>')[0]+'</head>\n'
head=re.sub(r'<title>.*?</title>','<title>格物境｜力域 第3關 摩擦甲板（試作）</title>',head)
body=open('src/force3.body.html').read()
g="\nwindow.__GWID='force3';\n"+open('src/gwcmd.js').read()
import voice_inject;g+=voice_inject.js()
i=body.rindex('</script>');body=body[:i]+g+body[i:]
open('force3-friction.html','w').write(head+body.replace('/*__ASSETS__*/','const ASSETS='+json.dumps(out)+';\n'))
os.makedirs('../web/force',exist_ok=True);shutil.copy('force3-friction.html','../web/force/force3.html')
print('ok',os.path.getsize('force3-friction.html'))
