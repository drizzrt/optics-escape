# 重建力域第2關「合力拔河」單檔：python3 build_force2.py → force2-tugofwar.html，並複製到 ../web/force/force2.html
# 骨架照 build_matter3.py／build_mech1.py（CSS 沿用 level1 template、角色 spr()、ZAPFX、gwcmd.js、voice_inject）
from PIL import Image, ImageFilter, ImageEnhance, ImageDraw
import base64,io,json,os,shutil,re
os.chdir(os.path.dirname(os.path.abspath(__file__)))
A='assets/';out={}
def b64(img,fmt,q):
    b=io.BytesIO();img.save(b,fmt,quality=q);return f'data:image/{fmt.lower()};base64,'+base64.b64encode(b.getvalue()).decode()
bg=Image.open(A+'force2_bg_front.jpg').convert('RGB')     # 深海研究站貨艙：中央圓形氣閘門、兩盞壁燈、地上軌道（1376×768）
out['bg']=b64(bg,'JPEG',82)
# 氣閘門（過關時轉輪轉、往左甩開）：從背景裁圓形，中心 (512,285)、半徑 137（1024 座標）
S=bg.width/1024;cx,cy,r=512*S,285*S,137*S
h=bg.crop((round(cx-r),round(cy-r),round(cx+r),round(cy+r))).convert('RGBA')
m=Image.new('L',h.size,0);ImageDraw.Draw(m).ellipse((1,1,h.width-2,h.height-2),fill=255);h.putalpha(m.filter(ImageFilter.GaussianBlur(1)))
h=h.resize((300,300),Image.LANCZOS);out['hatch']=b64(h,'WEBP',86)
# 灰階版（同關卡 greyBg 的算法）
px=h.load();g=h.copy();gp=g.load()
for y in range(g.height):
    for x in range(g.width):
        R,Gc,B,a=px[x,y];l=R*.3+Gc*.59+B*.11;gp[x,y]=(int(l*.52),int(l*.56),int(l*.62),a)
out['hatchGrey']=b64(g,'WEBP',86)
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
head=open('src/level1.template.html').read().split('</head>')[0]+'</head>\n'
head=re.sub(r'<title>.*?</title>','<title>格物境｜力域 第2關 合力拔河（試作）</title>',head)
body=open('src/force2.body.html').read()
# 時間到動畫 ZAPFX：直接沿用 mech1 的版本；音效改接本關的 master（靜音鍵才關得掉）
m=open('src/mech1.body.html').read()
z=m[m.index('/* ===== ZAPFX'):m.index('/* ===== /ZAPFX ===== */')+len('/* ===== /ZAPFX ===== */')]
z=z.replace('n.connect(g).connect(ac.destination)','n.connect(g).connect(master)').replace('時間到。再見了，小學徒！','時間到。格式化吧，格物者！')
body=body.replace('/*__ZAPFX__*/',z)
g="\nwindow.__GWID='force2';\n"+open('src/gwcmd.js').read()   # 格物境外殼指令
import voice_inject;g+=voice_inject.js()   # 配音（只配音不加 BGM；新台詞尚無音檔，只顯示字幕）
i=body.rindex('</script>');body=body[:i]+g+body[i:]
assert '</script>' not in body[body.index('<script>'):body.rindex('</script>')]
open('force2-tugofwar.html','w').write(head+body.replace('/*__ASSETS__*/','const ASSETS='+json.dumps(out)+';\n'))
os.makedirs('../web/force',exist_ok=True);shutil.copy('force2-tugofwar.html','../web/force/force2.html')
print('ok',os.path.getsize('force2-tugofwar.html'))
