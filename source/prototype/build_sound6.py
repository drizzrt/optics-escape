# 重建聲域第6關單檔：python3 build_sound6.py（CSS 沿用 level1 template；骨架同 mech1／sound4）→ sound6-timbre.html，並複製到 ../web/sound/sound6.html
from PIL import Image, ImageFilter, ImageEnhance
import base64,io,json,os,shutil,re
os.chdir(os.path.dirname(os.path.abspath(__file__)))
A='assets/';out={}
def b64(img,fmt,q):
    b=io.BytesIO();img.save(b,fmt,quality=q);return f'data:image/{fmt.lower()};base64,'+base64.b64encode(b.getvalue()).decode()
bg=Image.open(A+'sound6_bg_front.jpg').convert('RGB')   # 正面平視的錄音室石牆（1376×768，JPEG）；中央拱形銅門、右邊壁櫃、門上留聲機喇叭
out['bg']=b64(bg,'JPEG',80)
s=bg.width/1024                                          # 門板（畫面座標 x 433–593、y 170–487）切下來，過關時往上升
out['door']=b64(bg.crop((round(431*s),round(166*s),round(595*s),round(491*s))),'JPEG',82)
def spr(name,f,target,by='w',erode=False,dark=1.0,box=None,pre=None,src=None):
    i=src if src is not None else Image.open(A+f).convert('RGBA')
    if pre:i=pre(i)
    if erode:
        a=i.getchannel('A').filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.6));i.putalpha(a)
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
# 五件樂器（sound6_instruments.png 一排：音叉、長笛、小提琴＋弓、單簧管、銅鐘）；畫面高度 ×2 存，清楚一點
sheet=Image.open(A+'sound6_instruments.png').convert('RGBA')
for k,(x0,x1),hh in [('fork',(40,310),100),('flute',(385,465),150),('violin',(550,825),146),('clar',(880,985),142),('bell',(1025,1350),98)]:
    spr('ins'+k,None,hh*2,'h',erode=True,dark=.92,src=sheet.crop((x0,0,x1,sheet.height)))
head=open('src/level1.template.html').read().split('</head>')[0]+'</head>\n'
head=re.sub(r'<title>.*?</title>','<title>格物之塔｜聲域 第6關 音色之鎖（試作）</title>',head)
body=open('src/sound6.body.html').read()
# 時間到動畫 ZAPFX：直接沿用 mech1 的版本；音效改接本關的 master（靜音鍵才關得掉）
m=open('src/mech1.body.html').read()
z=m[m.index('/* ===== ZAPFX'):m.index('/* ===== /ZAPFX ===== */')+len('/* ===== /ZAPFX ===== */')]
z=z.replace('n.connect(g).connect(ac.destination)','n.connect(g).connect(master)')
body=body.replace('/*__ZAPFX__*/',z)
g="\nwindow.__GWID='sound6';\n"+open('src/gwcmd.js').read()
import voice_inject;g+=voice_inject.js()
i=body.rindex('</script>');body=body[:i]+g+body[i:]
open('sound6-timbre.html','w').write(head+body.replace('/*__ASSETS__*/','const ASSETS='+json.dumps(out)+';\n'))
os.makedirs('../web/sound',exist_ok=True);shutil.copy('sound6-timbre.html','../web/sound/sound6.html')
print('ok',os.path.getsize('sound6-timbre.html'))
