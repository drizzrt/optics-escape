# 重建電磁域第1關單檔：python3 build_elec1.py（CSS 沿用 level1 template；骨架同 mech1）→ elec1-static.html，並複製到 ../web/elec/elec1.html
from PIL import Image, ImageFilter, ImageEnhance
import base64,io,json,os,shutil,re
os.chdir(os.path.dirname(os.path.abspath(__file__)))
A='assets/';out={}
def b64(img,fmt,q):
    b=io.BytesIO();img.save(b,fmt,quality=q);return f'data:image/{fmt.lower()};base64,'+base64.b64encode(b.getvalue()).decode()
bg=Image.open(A+'elec1_bg_front.jpg').convert('RGB')   # 正面平視的電機工坊石牆（1376×768）；中央拱頂銅門
out['bg']=b64(bg,'JPEG',80)
s=bg.width/1024                                          # 銅門（畫面座標 x 436–590、y 142–484）切下來，過關時往上升
out['door']=b64(bg.crop((round(434*s),round(138*s),round(592*s),round(488*s))),'JPEG',82)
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
# 道具
spr('jar','elec1_jar.png',96)            # 封印瓶（玻璃罩＋金屬球）
spr('silk','elec1_silk.png',120)
spr('fur','elec1_fur.png',150)
head=open('src/level1.template.html').read().split('</head>')[0]+'</head>\n'
head=re.sub(r'<title>.*?</title>','<title>格物之塔｜電磁域 第1關 靜電迴廊（試作）</title>',head)
body=open('src/elec1.body.html').read()
# 時間到動畫 ZAPFX：直接沿用 mech1 的版本；音效改接本關的 master（靜音鍵才關得掉）
m=open('src/mech1.body.html').read()
z=m[m.index('/* ===== ZAPFX'):m.index('/* ===== /ZAPFX ===== */')+len('/* ===== /ZAPFX ===== */')]
z=z.replace('n.connect(g).connect(ac.destination)','n.connect(g).connect(master)')
body=body.replace('/*__ZAPFX__*/',z)
g="\nwindow.__GWID='elec1';\n"+open('src/gwcmd.js').read()   # 格物境外殼指令
import voice_inject;g+=voice_inject.js()                      # 配音（新台詞沒有音檔就只有字幕）
i=body.rindex('</script>');body=body[:i]+g+body[i:]
html=head+body.replace('/*__ASSETS__*/','const ASSETS='+json.dumps(out)+';\n')
open('elec1-static.html','w').write(html)
os.makedirs('../web/elec',exist_ok=True);shutil.copy('elec1-static.html','../web/elec/elec1.html')
print('ok',os.path.getsize('elec1-static.html'))
