# 重建力域第6關「大氣壓之門」單檔：python3 build_force6.py → force6-atmosphere.html，並複製到 ../web/force/force6.html
# 骨架照 build_sound6.py／build_matter6.py（CSS 沿用 level1 template、角色 spr()、ZAPFX、gwcmd.js、voice_inject）
from PIL import Image, ImageFilter, ImageEnhance, ImageDraw
import base64,io,json,os,shutil,re
os.chdir(os.path.dirname(os.path.abspath(__file__)))
A='assets/';out={}
def b64(img,fmt,q):
    b=io.BytesIO();img.save(b,fmt,quality=q);return f'data:image/{fmt.lower()};base64,'+base64.b64encode(b.getvalue()).decode()
bg=Image.open(A+'force6_bg_front.png').convert('RGB')     # 深海研究站氣壓艙：中央圓形黃銅艙門、左舷窗、右壓力錶（1376×768）
out['bg']=b64(bg,'JPEG',80)
# 艙門（過關時先轉 90° 再向左甩開）：從背景裁圓形，中心 (517,293)、半徑 150（1024 座標）
S=bg.width/1024;cx,cy,r=517*S,293*S,150*S
h=bg.crop((round(cx-r),round(cy-r),round(cx+r),round(cy+r))).convert('RGBA')
m=Image.new('L',h.size,0);ImageDraw.Draw(m).ellipse((1,1,h.width-2,h.height-2),fill=255);h.putalpha(m.filter(ImageFilter.GaussianBlur(1)))
h=h.resize((320,320),Image.LANCZOS);out['hatch']=b64(h,'WEBP',86)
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
head=re.sub(r'<title>.*?</title>','<title>格物境｜力域 第6關 大氣壓之門（試作）</title>',head)
body=open('src/force6.body.html').read()
# 時間到動畫 ZAPFX：沿用 mech1 的版本；音效改接本關的 master（靜音鍵才關得掉）
mb=open('src/mech1.body.html').read()
z=mb[mb.index('/* ===== ZAPFX'):mb.index('/* ===== /ZAPFX ===== */')+len('/* ===== /ZAPFX ===== */')]
z=z.replace('n.connect(g).connect(ac.destination)','n.connect(g).connect(master)')
body=body.replace('/*__ZAPFX__*/',z)
g="\nwindow.__GWID='force6';\n"+open('src/gwcmd.js').read()
import voice_inject;g+=voice_inject.js()
i=body.rindex('</script>');body=body[:i]+g+body[i:]
open('force6-atmosphere.html','w').write(head+body.replace('/*__ASSETS__*/','const ASSETS='+json.dumps(out)+';\n'))
os.makedirs('../web/force',exist_ok=True);shutil.copy('force6-atmosphere.html','../web/force/force6.html')
print('ok',os.path.getsize('force6-atmosphere.html'))
