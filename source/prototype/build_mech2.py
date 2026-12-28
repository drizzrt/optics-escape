# 重建機械域第2關單檔：python3 build_mech2.py（CSS 沿用 level1 template）→ mech2-tools.html，並複製到 ../web/mech/mech2.html
from PIL import Image, ImageFilter, ImageEnhance
import base64,io,json,os,shutil,re
os.chdir(os.path.dirname(os.path.abspath(__file__)))
A='assets/';out={}
def b64(img,fmt,q):
    b=io.BytesIO();img.save(b,fmt,quality=q);return f'data:image/{fmt.lower()};base64,'+base64.b64encode(b.getvalue()).decode()
bg=Image.open(A+'mech2_bg_front.png').convert('RGB')   # 正面平視的工具間（generate_image，以 mech1_bg_front.png 為風格參考）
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
# 角色（同 mech1）：林博士＝男；夜鴞＝兜帽＋裂紋白瓷貓頭鷹面具
spr('lin','chr_lin_m.png',320,'h',box=(0,0,1,.62))
spr('linScared','chr_lin_m_scared.png',320,'h')
spr('owl','chr_nox_human.png',320,'h',box=(.12,0,.92,.72))
spr('owlHead','chr_nox_human.png',160,'h',box=(.36,0,.80,.34))
spr('owlFull','chr_nox_human.png',260,'h')
for c in ['idle','panic','cheer']: spr(c,'chr_'+c+'.png',420,'h')
# 鐵箱與螺帽蓋（同一張圖切成兩塊：螺帽要能被撬飛）
spr('box','mech2_chest.png',260,erode=True,dark=.8,box=(0,.30,1,1))
spr('nut','mech2_chest.png',110,erode=True,dark=.9,box=(.325,0,.67,.27))
head=open('src/level1.template.html').read().split('</head>')[0]+'</head>\n'
head=re.sub(r'<title>.*?</title>','<title>格物之塔｜機械域 第2關 工具間（試作）</title>',head)
body=open('src/mech2.body.html').read()
g="\nwindow.__GWID='mech2';\n"+open('src/gwcmd.js').read()   # 格物境外殼指令
import voice_inject;g+=voice_inject.js()   # 配音（只配音不加 BGM；新台詞沒有音檔時只顯示字幕）
i=body.rindex('</script>');body=body[:i]+g+body[i:]
open('mech2-tools.html','w').write(head+body.replace('/*__ASSETS__*/','const ASSETS='+json.dumps(out)+';\n'))
os.makedirs('../web/mech',exist_ok=True);shutil.copy('mech2-tools.html','../web/mech/mech2.html')
print('ok',os.path.getsize('mech2-tools.html'))
