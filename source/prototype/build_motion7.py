# 重建運動域第7關單檔：python3 build_motion7.py（CSS 沿用 level1 template）→ motion7-rocket.html，並複製到 ../web/motion/motion7.html
from PIL import Image, ImageFilter, ImageEnhance
import base64,io,json,os,shutil
os.chdir(os.path.dirname(os.path.abspath(__file__)))
A='assets/';out={}
def b64(img,fmt,q):
    b=io.BytesIO();img.save(b,fmt,quality=q);return f'data:image/{fmt.lower()};base64,'+base64.b64encode(b.getvalue()).decode()
bg=Image.open(A+'motion7_bg_front.png').convert('RGB')   # 冰原實驗場（正面平視）：左＝黃銅機庫門、中右＝結冰圓門、下＝冰面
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
spr('lin','chr_lin_m.png',320,'h',box=(0,0,1,.62))            # 對話頭像：上半身
spr('linScared','chr_lin_m_scared.png',320,'h')
spr('owl','chr_nox_human.png',320,'h',box=(.12,0,.92,.72))       # 對話頭像：上半身
spr('owlHead','chr_nox_human.png',160,'h',box=(.36,0,.80,.34))   # 右上角小彈窗：頭部
spr('owlFull','chr_nox_human.png',260,'h')                        # 時間到動畫：全身
for c in ['idle','panic','cheer']: spr(c,'chr_'+c+'.png',420,'h')
spr('sled','motion7_sled.png',240,erode=True,dark=.8)            # 雪橇（畫面寬 120 px，2 倍解析度）
spr('rocket','motion7_rocket.png',300,erode=True,dark=.82)       # 火箭車（噴嘴由程式畫，可轉四個方向）
head=open('src/level1.template.html').read().split('</head>')[0]+'</head>\n'
import re
head=re.sub(r'<title>.*?</title>','<title>格物之塔｜運動域 第7關 冰原火箭（試作）</title>',head)
body=open('src/motion7.body.html').read()
g="\nwindow.__GWID='motion7';\n"+open('src/gwcmd.js').read()   # 格物境外殼指令
import voice_inject;g+=voice_inject.js()   # 配音（只配音不加 BGM；本關新台詞沒有音檔，只顯示字幕）
i=body.rindex('</script>');body=body[:i]+g+body[i:]
open('motion7-rocket.html','w').write(head+body.replace('/*__ASSETS__*/','const ASSETS='+json.dumps(out)+';\n'))
os.makedirs('../web/motion',exist_ok=True);shutil.copy('motion7-rocket.html','../web/motion/motion7.html')
print('ok',os.path.getsize('motion7-rocket.html'))
