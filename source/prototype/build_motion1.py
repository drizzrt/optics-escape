# 重建運動域第1關單檔：python3 build_motion1.py（CSS 沿用 level1 template）→ motion1-track.html，並複製到 ../web/motion/motion1.html
from PIL import Image, ImageFilter, ImageEnhance
import base64,io,json,os,shutil
os.chdir(os.path.dirname(os.path.abspath(__file__)))
A='assets/';out={}
def b64(img,fmt,q):
    b=io.BytesIO();img.save(b,fmt,quality=q);return f'data:image/{fmt.lower()};base64,'+base64.b64encode(b.getvalue()).decode()
bg=Image.open(A+'motion1_bg_front.jpg').convert('RGB')   # 時計車站：左邊齒輪傳送門、中間空牆放調度盤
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
def despill(i):                                 # 去掉去背殘留的綠邊（綠色明顯高於紅藍的像素 → 透明）
    px=i.load()
    for y in range(i.height):
        for x in range(i.width):
            r,g,b,a=px[x,y]
            if a and g>r+25 and g>b+25:px[x,y]=(r,g,b,0)
            elif a and g>max(r,b):px[x,y]=(r,max(r,b),b,a)
    return i
# 角色（同 mech1）：林博士＝男；夜鴞＝兜帽＋裂紋白瓷貓頭鷹面具
spr('lin','chr_lin_m.png',320,'h',box=(0,0,1,.62))
spr('linScared','chr_lin_m_scared.png',320,'h')
spr('owl','chr_nox_human.png',320,'h',box=(.12,0,.92,.72))
spr('owlHead','chr_nox_human.png',160,'h',box=(.36,0,.80,.34))
spr('owlFull','chr_nox_human.png',260,'h')
for c in ['idle','panic','cheer']: spr(c,'chr_'+c+'.png',420,'h')
spr('cart','motion1_cart.png',96,pre=despill)
spr('key','motion1_key.png',90,pre=despill,dark=1.75)   # 調亮：小尺寸畫在深色底盤上才看得清楚
head=open('src/level1.template.html').read().split('</head>')[0]+'</head>\n'
import re
head=re.sub(r'<title>.*?</title>','<title>格物之塔｜運動域 第1關 迷途軌道（試作）</title>',head)
body=open('src/motion1.body.html').read()
g="\nwindow.__GWID='motion1';\n"+open('src/gwcmd.js').read()   # 格物境外殼指令
import voice_inject;g+=voice_inject.js()   # 配音（只配音不加 BGM；新台詞沒音檔只顯示字幕）
i=body.rindex('</script>');body=body[:i]+g+body[i:]
open('motion1-track.html','w').write(head+body.replace('/*__ASSETS__*/','const ASSETS='+json.dumps(out)+';\n'))
os.makedirs('../web/motion',exist_ok=True);shutil.copy('motion1-track.html','../web/motion/motion1.html')
print('ok',os.path.getsize('motion1-track.html'))
