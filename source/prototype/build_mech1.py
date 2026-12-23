# 重建機械域第1關單檔：python3 build_mech1.py（CSS 沿用 level1 template）→ mech1-lever.html，並複製到 ../web/mech/mech1.html
from PIL import Image, ImageFilter, ImageEnhance
import base64,io,json,os,shutil
os.chdir(os.path.dirname(os.path.abspath(__file__)))
A='assets/';out={}
def b64(img,fmt,q):
    b=io.BytesIO();img.save(b,fmt,quality=q);return f'data:image/{fmt.lower()};base64,'+base64.b64encode(b.getvalue()).decode()
bg=Image.open(A+'mech1_bg_front.png')   # 2026-12：改成正面平視的石牆（舊的透視背景 mech1_bg.png 保留不用）.convert('RGB')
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
# 角色（2026-12 改版）：林博士＝男；夜鴞＝兜帽＋裂紋白瓷貓頭鷹面具
spr('lin','chr_lin_m.png',320,'h',box=(0,0,1,.62))            # 對話頭像：上半身
spr('linScared','chr_lin_m_scared.png',320,'h')
spr('owl','chr_nox_human.png',320,'h',box=(.12,0,.92,.72))       # 對話頭像：上半身
spr('owlHead','chr_nox_human.png',160,'h',box=(.36,0,.80,.34))   # 右上角小彈窗：頭部
spr('owlFull','chr_nox_human.png',260,'h')                        # 時間到動畫：全身
for c in ['idle','panic','cheer']: spr(c,'chr_'+c+'.png',420,'h')
def no_ring(i):                                # 拿掉石閘右下的舊鐵環（改用底部鐵托座），用左邊的石面補上
    from PIL import ImageDraw
    patch=i.crop((360,915,500,1140));m=Image.new('L',patch.size,0);ImageDraw.Draw(m).rounded_rectangle((8,8,patch.width-8,patch.height-8),22,fill=255)
    m=m.filter(ImageFilter.GaussianBlur(7));i.paste(patch,(492,915),m);return i
spr('gate','mech1_gate.png',336,erode=True,dark=.72,pre=no_ring)
spr('fulc','mech1_fulcrum.png',260,erode=True,dark=.85)
spr('wt','mech1_weight.png',90,erode=True)
head=open('src/level1.template.html').read().split('</head>')[0]+'</head>\n'
import re
head=re.sub(r'<title>.*?</title>','<title>格物之塔｜機械域 第1關 巨石閘門（試作）</title>',head)
body=open('src/mech1.body.html').read()
g="\nwindow.__GWID='mech1';\n"+open('src/gwcmd.js').read()   # 格物境外殼指令（2026-12-23）
import voice_inject;g+=voice_inject.js()   # 配音（2026-12-23；只配音不加 BGM）
i=body.rindex('</script>');body=body[:i]+g+body[i:]
open('mech1-lever.html','w').write(head+body.replace('/*__ASSETS__*/','const ASSETS='+json.dumps(out)+';\n'))
os.makedirs('../web/mech',exist_ok=True);shutil.copy('mech1-lever.html','../web/mech/mech1.html')
print('ok',os.path.getsize('mech1-lever.html'))
