# 重建力域第1關「彈簧秤校正」單檔：python3 build_force1.py → force1-spring.html，並複製到 ../web/force/force1.html
# 骨架照 build_mech1.py（CSS 沿用 level1 template、角色 spr()、gwcmd.js、voice_inject）
from PIL import Image, ImageFilter, ImageEnhance, ImageDraw
import base64,io,json,os,shutil,re
os.chdir(os.path.dirname(os.path.abspath(__file__)))
A='assets/';out={}
def b64(img,fmt,q):
    b=io.BytesIO();img.save(b,fmt,quality=q);return f'data:image/{fmt.lower()};base64,'+base64.b64encode(b.getvalue()).decode()
bg=Image.open(A+'force1_bg_front.png').convert('RGB')     # 深海研究站校正艙：左圓形黃銅壓力門、右工作檯（1376×768）
out['bg']=b64(bg,'JPEG',80)
# 艙門（開門時向左旋開）：從背景裁圓形，中心 (240,312)、半徑 145（1024 座標）
S=bg.width/1024;cx,cy,r=240*S,312*S,145*S
h=bg.crop((round(cx-r),round(cy-r),round(cx+r),round(cy+r))).convert('RGBA')
m=Image.new('L',h.size,0);ImageDraw.Draw(m).ellipse((1,1,h.width-2,h.height-2),fill=255);h.putalpha(m.filter(ImageFilter.GaussianBlur(1)))
h=h.resize((300,300),Image.LANCZOS);out['hatch']=b64(h,'WEBP',86)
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
head=re.sub(r'<title>.*?</title>','<title>格物境｜力域 第1關 彈簧秤校正（試作）</title>',head)
body=open('src/force1.body.html').read()
g="\nwindow.__GWID='force1';\n"+open('src/gwcmd.js').read()
import voice_inject;g+=voice_inject.js()
i=body.rindex('</script>');body=body[:i]+g+body[i:]
open('force1-spring.html','w').write(head+body.replace('/*__ASSETS__*/','const ASSETS='+json.dumps(out)+';\n'))
os.makedirs('../web/force',exist_ok=True);shutil.copy('force1-spring.html','../web/force/force1.html')
print('ok',os.path.getsize('force1-spring.html'))
