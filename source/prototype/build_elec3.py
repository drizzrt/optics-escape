# 重建電磁域第3關單檔：python3 build_elec3.py（CSS 沿用 level1 template；骨架同 mech1／sound4）→ elec3-ohm.html，並複製到 ../web/elec/elec3.html
from PIL import Image, ImageFilter, ImageEnhance, ImageDraw
import base64,io,json,os,shutil,re
os.chdir(os.path.dirname(os.path.abspath(__file__)))
A='assets/';out={}
def b64(img,fmt,q):
    b=io.BytesIO();img.save(b,fmt,quality=q);return f'data:image/{fmt.lower()};base64,'+base64.b64encode(b.getvalue()).decode()
bg=Image.open(A+'elec3_bg_front.jpg').convert('RGB')   # 正面平視的電機工坊石牆（1376×768）；中央鉚釘鐵門、左特斯拉線圈、右工作台
out['bg']=b64(bg,'JPEG',80)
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
# 角色（同 build_mech1.py）：林博士＝男；夜鴞＝兜帽＋裂紋白瓷貓頭鷹面具
spr('lin','chr_lin_m.png',320,'h',box=(0,0,1,.62))
spr('linScared','chr_lin_m_scared.png',320,'h')
spr('owl','chr_nox_human.png',320,'h',box=(.12,0,.92,.72))
spr('owlHead','chr_nox_human.png',160,'h',box=(.36,0,.80,.34))
spr('owlFull','chr_nox_human.png',260,'h')
for c in ['idle','panic','cheer']: spr(c,'chr_'+c+'.png',420,'h')
def despill(i):                                # 去綠幕殘色（電池玻璃透出的綠）＋拿掉電池頂上的撥桿（本關用牆上的刀閘開關）
    px=i.load();w,h=i.size
    for y in range(h):
        for x in range(w):
            r,g,b,a=px[x,y]
            if a and g>r+30 and g>b+30:px[x,y]=(int(r*.8),int((r+b)/2*.8),int(b*.8),a)
    bb=i.getchannel('A').point(lambda v:255 if v>110 else 0).getbbox();cw=bb[2]-bb[0];ch=bb[3]-bb[1]
    ox,oy=bb[0],bb[1]
    lx0,lx1=ox+int(cw*.40),ox+int(cw*.555)       # 撥桿（含底座）在頂板中央
    for y in range(oy,oy+int(ch*.115)):
        for x in range(lx0,lx1):px[x,y]=(0,0,0,0)
    patch=i.crop((ox+int(cw*.30),oy+int(ch*.105),ox+int(cw*.30)+(lx1-lx0)+16,oy+int(ch*.20)))   # 用左邊的木頂板補
    m=Image.new('L',patch.size,0);ImageDraw.Draw(m).rounded_rectangle((3,3,patch.width-3,patch.height-3),6,fill=255);m=m.filter(ImageFilter.GaussianBlur(2))
    i.paste(patch,(lx0-8,oy+int(ch*.105)),m);return i
spr('bat','elec3_battery.png',240,pre=despill)
spr('res','elec3_resistor.png',168)
head=open('src/level1.template.html').read().split('</head>')[0]+'</head>\n'
head=re.sub(r'<title>.*?</title>','<title>格物之塔｜電磁域 第3關 歐姆之鎖（試作）</title>',head)
body=open('src/elec3.body.html').read()
# 時間到動畫 ZAPFX：直接沿用 mech1 的版本；音效改接本關的 master（靜音鍵才關得掉）
m=open('src/mech1.body.html').read()
z=m[m.index('/* ===== ZAPFX'):m.index('/* ===== /ZAPFX ===== */')+len('/* ===== /ZAPFX ===== */')]
z=z.replace('n.connect(g).connect(ac.destination)','n.connect(g).connect(master)')
body=body.replace('/*__ZAPFX__*/',z)
g="\nwindow.__GWID='elec3';\n"+open('src/gwcmd.js').read()   # 格物境外殼指令
import voice_inject;g+=voice_inject.js()   # 配音（新台詞沒有音檔，字幕照常）
i=body.rindex('</script>');body=body[:i]+g+body[i:]
html=head+body.replace('/*__ASSETS__*/','const ASSETS='+json.dumps(out)+';\n')
assert html.count('</script>')==html.count('<script')
open('elec3-ohm.html','w').write(html)
os.makedirs('../web/elec',exist_ok=True);shutil.copy('elec3-ohm.html','../web/elec/elec3.html')
print('ok',os.path.getsize('elec3-ohm.html'))
