# 建置力域第5關「深度噴泉」單檔：python3 build_force5.py → force5-fountain.html，並複製到 ../web/force/force5.html
# 骨架照 build_matter6.py（CSS 沿用 level1 template、角色 spr()、gwcmd.js、voice_inject）；ZAPFX 取自 matter6（與物質域相同版本）
from PIL import Image, ImageFilter, ImageEnhance, ImageDraw
import base64,io,json,os,shutil,re
os.chdir(os.path.dirname(os.path.abspath(__file__)))
A='assets/';out={}
def b64(img,fmt,q):
    b=io.BytesIO();img.save(b,fmt,quality=q);return f'data:image/{fmt.lower()};base64,'+base64.b64encode(b.getvalue()).decode()
bg=Image.open(A+'force5_bg_front.png').convert('RGB')     # 深海研究站水壓艙：左橢圓黃銅艙門、中右空牆（1376×768）
out['bg']=b64(bg,'JPEG',80)
# 艙門（開門時向左旋開）：從背景裁出，1024 座標 (84,116)–(311,433)，圓角＝寬×0.46
S=bg.width/1024;x0,y0,x1,y1=84*S,116*S,311*S,433*S
d=bg.crop((round(x0),round(y0),round(x1),round(y1))).convert('RGBA')
m=Image.new('L',d.size,0);r=round(d.width*.46);ImageDraw.Draw(m).rounded_rectangle((1,1,d.width-2,d.height-2),radius=r,fill=255);d.putalpha(m.filter(ImageFilter.GaussianBlur(1)))
d=d.resize((227,317),Image.LANCZOS);out['door']=b64(d,'WEBP',86)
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
head=re.sub(r'<title>.*?</title>','<title>格物境｜力域 第5關 深度噴泉（試作）</title>',head)
body=open('src/force5.body.html').read()
m6=open('src/matter6.body.html').read()
zap=m6[m6.index('/* ===== ZAPFX'):m6.index('/* ===== /ZAPFX ===== */')+len('/* ===== /ZAPFX ===== */')]
body=body.replace('/*__ZAPFX__*/',zap)
g="\nwindow.__GWID='force5';\n"+open('src/gwcmd.js').read()
import voice_inject;g+=voice_inject.js()
i=body.rindex('</script>');body=body[:i]+g+body[i:]
assert '</script>' not in body[body.index('<script>'):body.rindex('</script>')]
open('force5-fountain.html','w').write(head+body.replace('/*__ASSETS__*/','const ASSETS='+json.dumps(out)+';\n'))
os.makedirs('../web/force',exist_ok=True);shutil.copy('force5-fountain.html','../web/force/force5.html')
print('ok',os.path.getsize('force5-fountain.html'))
