# 重建物質域第2關單檔：python3 build_matter2.py（CSS 沿用 level1 template；骨架同 mech1）→ matter2-isotope.html，並複製到 ../web/matter/matter2.html
from PIL import Image, ImageFilter, ImageEnhance, ImageOps
import base64,io,json,os,shutil,re
os.chdir(os.path.dirname(os.path.abspath(__file__)))
A='assets/';out={}
def b64(img,fmt,q):
    b=io.BytesIO();img.save(b,fmt,quality=q);return f'data:image/{fmt.lower()};base64,'+base64.b64encode(b.getvalue()).decode()
bg=Image.open(A+'matter2_bg_front.png').convert('RGB')   # 正面平視的煉金熔爐工坊（1376×768）；左邊石柱門洞、右上週期表銅板、右下熔爐
out['bg']=b64(bg,'JPEG',80)
def spr(name,f,target,by='w',erode=False,dark=1.0,box=None,pre=None,mirror=False):
    i=Image.open(A+f).convert('RGBA')
    if pre:i=pre(i)
    if erode:
        a=i.getchannel('A').filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(.8));i.putalpha(a)
    i=i.crop(i.getchannel('A').point(lambda v:255 if v>110 else 0).getbbox())
    if box:i=i.crop((round(box[0]*i.width),round(box[1]*i.height),round(box[2]*i.width),round(box[3]*i.height)))
    if dark!=1.0:
        a=i.getchannel('A');i=ImageEnhance.Brightness(i.convert('RGB')).enhance(dark).convert('RGBA');i.putalpha(a)
    if mirror:i=ImageOps.mirror(i)
    i=i.resize((target,round(i.height*target/i.width)) if by=='w' else (round(i.width*target/i.height),target),Image.LANCZOS)
    out[name]=b64(i,'WEBP',86)
# 角色（同 build_mech1.py）：林博士＝男；夜鴞＝兜帽＋裂紋白瓷貓頭鷹面具
spr('lin','chr_lin_m.png',320,'h',box=(0,0,1,.62))
spr('linScared','chr_lin_m_scared.png',320,'h')
spr('owl','chr_nox_human.png',320,'h',box=(.12,0,.92,.72))
spr('owlHead','chr_nox_human.png',160,'h',box=(.36,0,.80,.34))
spr('owlFull','chr_nox_human.png',260,'h')
for c in ['idle','panic','cheer']: spr(c,'chr_'+c+'.png',420,'h')
# 道具：黃銅秤（刻度盤空白，指針與刻度由程式畫）；門扉＝鐵門精靈圖（中間那片）的左 46%，右扉鏡像
spr('scale','matter2_scale_raw.png',460)
door=lambda i:i.crop((505,0,870,768))
spr('leafL','matter2_door_raw.png',140,pre=door,box=(0,0,.46,1),dark=.8)
spr('leafR','matter2_door_raw.png',140,pre=door,box=(0,0,.46,1),dark=.8,mirror=True)
head=open('src/level1.template.html').read().split('</head>')[0]+'</head>\n'
head=re.sub(r'<title>.*?</title>','<title>格物之塔｜物質域 第2關 同位素秤（試作）</title>',head)
body=open('src/matter2.body.html').read()
# 時間到動畫 ZAPFX：直接沿用 mech1 的版本；音效改接本關的 master（靜音鍵才關得掉）
m=open('src/mech1.body.html').read()
z=m[m.index('/* ===== ZAPFX'):m.index('/* ===== /ZAPFX ===== */')+len('/* ===== /ZAPFX ===== */')]
z=z.replace('n.connect(g).connect(ac.destination)','n.connect(g).connect(master)')
body=body.replace('/*__ZAPFX__*/',z)
g="\nwindow.__GWID='matter2';\n"+open('src/gwcmd.js').read()   # 格物境外殼指令
import voice_inject;g+=voice_inject.js()                         # 配音（新台詞沒有音檔就只顯示字幕）
i=body.rindex('</script>');body=body[:i]+g+body[i:]
open('matter2-isotope.html','w').write(head+body.replace('/*__ASSETS__*/','const ASSETS='+json.dumps(out)+';\n'))
os.makedirs('../web/matter',exist_ok=True);shutil.copy('matter2-isotope.html','../web/matter/matter2.html')
print('ok',os.path.getsize('matter2-isotope.html'))
