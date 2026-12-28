# 重建電磁域第7關單檔：python3 build_elec7.py（CSS 沿用 level1 template）→ elec7-generator.html，並複製到 ../web/elec/elec7.html
from PIL import Image, ImageFilter, ImageEnhance
import base64,io,json,os,shutil
os.chdir(os.path.dirname(os.path.abspath(__file__)))
A='assets/';out={}
def b64(img,fmt,q):
    b=io.BytesIO();img.save(b,fmt,quality=q);return f'data:image/{fmt.lower()};base64,'+base64.b64encode(b.getvalue()).decode()
bg=Image.open(A+'elec7_bg.jpg').convert('RGB')   # 燈塔發電室：正面平視，左邊圓窗看得到對岸浮島的水晶碑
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
# 角色（沿用 mech1）：林博士＝男；夜鴞＝兜帽＋裂紋白瓷貓頭鷹面具
spr('lin','chr_lin_m.png',320,'h',box=(0,0,1,.62))
spr('linScared','chr_lin_m_scared.png',320,'h')
spr('owl','chr_nox_human.png',320,'h',box=(.12,0,.92,.72))
spr('owlHead','chr_nox_human.png',160,'h',box=(.36,0,.80,.34))
spr('owlFull','chr_nox_human.png',260,'h')
for c in ['idle','panic','cheer']: spr(c,'chr_'+c+'.png',420,'h')
# 道具
spr('engine','elec7_engine.png',400,'h',dark=.8)     # 蒸汽機（已左右翻轉：紅色蒸汽閥在右邊）
spr('lantern','elec7_lantern.png',330,'h',dark=.85)  # 燈塔燈籠（玻璃裡空的，燈泡由程式畫）
spr('coil','elec7_coil.png',240,dark=.9)             # 線圈
head=open('src/level1.template.html').read().split('</head>')[0]+'</head>\n'
import re
head=re.sub(r'<title>.*?</title>','<title>格物之塔｜電磁域 第7關 發電機燈塔（試作）</title>',head)
body=open('src/elec7.body.html').read()
g="\nwindow.__GWID='elec7';\n"+open('src/gwcmd.js').read()   # 格物境外殼指令
import voice_inject;g+=voice_inject.js()   # 配音（新台詞沒有音檔就只顯示字幕）
i=body.rindex('</script>');body=body[:i]+g+body[i:]
open('elec7-generator.html','w').write(head+body.replace('/*__ASSETS__*/','const ASSETS='+json.dumps(out)+';\n'))
os.makedirs('../web/elec',exist_ok=True);shutil.copy('elec7-generator.html','../web/elec/elec7.html')
print('ok',os.path.getsize('elec7-generator.html'))
