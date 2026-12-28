# 重建電磁域第2關單檔：python3 build_elec2.py（CSS 沿用 level1 template，骨架同 build_mech1.py）→ elec2-streetlamp.html，並複製到 ../web/elec/elec2.html
from PIL import Image, ImageFilter, ImageEnhance, ImageDraw
import base64,io,json,os,shutil,re
os.chdir(os.path.dirname(os.path.abspath(__file__)))
A='assets/';out={}
def b64(img,fmt,q):
    b=io.BytesIO();img.save(b,fmt,quality=q);return f'data:image/{fmt.lower()};base64,'+base64.b64encode(b.getvalue()).decode()
bg=Image.open(A+'elec2_bg_front.jpg').convert('RGB')   # 正面平視的電機工坊（左邊拱窗外有一盞熄滅的路燈）
out['bg']=b64(bg.resize((1376,768)),'JPEG',80)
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
# 角色（同 mech1）：林博士＝男；夜鴞＝兜帽＋裂紋白瓷貓頭鷹面具
spr('lin','chr_lin_m.png',320,'h',box=(0,0,1,.62))
spr('linScared','chr_lin_m_scared.png',320,'h')
spr('owl','chr_nox_human.png',320,'h',box=(.12,0,.92,.72))
spr('owlHead','chr_nox_human.png',160,'h',box=(.36,0,.80,.34))
spr('owlFull','chr_nox_human.png',260,'h')
for c in ['idle','panic','cheer']: spr(c,'chr_'+c+'.png',420,'h')
# 電池組：4 節版＋3 節版（第 4 格變成空槽）
spr('bat4','elec2_battery.png',360,dark=.9)
def empty4(i):
    d=ImageDraw.Draw(i);d.rounded_rectangle((900,292,1082,612),26,fill=(24,18,12,255))
    d.rounded_rectangle((912,300,1070,604),22,outline=(60,46,30,255),width=6);return i
spr('bat3','elec2_battery.png',360,dark=.9,pre=empty4)
head=open('src/level1.template.html').read().split('</head>')[0]+'</head>\n'
head=re.sub(r'<title>.*?</title>','<title>格物之塔｜電磁域 第2關 斷電的路燈（試作）</title>',head)
body=open('src/elec2.body.html').read()
body=body.replace('/*__CIRCUIT__*/',open('src/elec2.circuit.js').read().replace("if(typeof module!=='undefined')module.exports=EC;",''))
m=open('src/mech1.body.html').read();z0=m.index('/* ===== ZAPFX');z1=m.index('/* ===== /ZAPFX ===== */')+len('/* ===== /ZAPFX ===== */')
body=body.replace('/*__ZAPFX__*/',m[z0:z1])   # 時間到動畫：沿用 mech1 的 ZAPFX 原樣
g="\nwindow.__GWID='elec2';\n"+open('src/gwcmd.js').read()   # 格物境外殼指令
import voice_inject;g+=voice_inject.js()   # 配音（新台詞沒有音檔就只顯示字幕）
i=body.rindex('</script>');body=body[:i]+g+body[i:]
open('elec2-streetlamp.html','w').write(head+body.replace('/*__ASSETS__*/','const ASSETS='+json.dumps(out)+';\n'))
os.makedirs('../web/elec',exist_ok=True);shutil.copy('elec2-streetlamp.html','../web/elec/elec2.html')
print('ok',os.path.getsize('elec2-streetlamp.html'))
