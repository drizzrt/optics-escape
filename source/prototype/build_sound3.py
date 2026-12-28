# 重建聲域第3關單檔：python3 build_sound3.py（CSS 沿用 level1 template；骨架同 mech1）→ sound3-echo.html，並複製到 ../web/sound/sound3.html
from PIL import Image, ImageFilter, ImageEnhance, ImageDraw
import base64,io,json,os,shutil,re
os.chdir(os.path.dirname(os.path.abspath(__file__)))
A='assets/';out={}
def b64(img,fmt,q):
    b=io.BytesIO();img.save(b,fmt,quality=q);return f'data:image/{fmt.lower()};base64,'+base64.b64encode(b.getvalue()).decode()
# 上層：石室＋井＋吊架（1376×768）。背景裡的鉤子和下半段鋼索塗掉（用右邊的石牆補），改由程式畫鋼索與電梯
top=Image.open(A+'sound3_bg_top.jpg').convert('RGB')
patch=top.crop((898,178,965,514));m=Image.new('L',patch.size,0);ImageDraw.Draw(m).rounded_rectangle((4,0,patch.width-4,patch.height-4),12,fill=255)
m=m.filter(ImageFilter.GaussianBlur(4));top.paste(patch,(828,178),m)
out['bgTop']=b64(top,'JPEG',80)
out['bgBot']=b64(Image.open(A+'sound3_bg_bottom.jpg').convert('RGB'),'JPEG',80)   # 下層：井底三條通道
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
spr('cage','sound3_cage.png',300,erode=True,box=(0,.03,1,1))      # 黃銅電梯（去掉頂上的鏈子，只留吊環）
spr('bat','sound3_bat.png',260,erode=True)                         # 聲納蝙蝠
head=open('src/level1.template.html').read().split('</head>')[0]+'</head>\n'
head=re.sub(r'<title>.*?</title>','<title>格物之塔｜聲域 第3關 回聲深井（試作）</title>',head)
body=open('src/sound3.body.html').read()
# 時間到動畫 ZAPFX：直接沿用 mech1 的版本；音效改接本關的 master（靜音鍵才關得掉）
m=open('src/mech1.body.html').read()
z=m[m.index('/* ===== ZAPFX'):m.index('/* ===== /ZAPFX ===== */')+len('/* ===== /ZAPFX ===== */')]
z=z.replace('n.connect(g).connect(ac.destination)','n.connect(g).connect(master)')
body=body.replace('/*__ZAPFX__*/',z)
g="\nwindow.__GWID='sound3';\n"+open('src/gwcmd.js').read()
import voice_inject;g+=voice_inject.js()
i=body.rindex('</script>');body=body[:i]+g+body[i:]
open('sound3-echo.html','w').write(head+body.replace('/*__ASSETS__*/','const ASSETS='+json.dumps(out)+';\n'))
os.makedirs('../web/sound',exist_ok=True);shutil.copy('sound3-echo.html','../web/sound/sound3.html')
print('ok',os.path.getsize('sound3-echo.html'))
