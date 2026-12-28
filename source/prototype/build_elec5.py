# 重建電磁域第5關單檔：python3 build_elec5.py（CSS 沿用 level1 template）→ elec5-bill.html，並複製到 ../web/elec/elec5.html
from PIL import Image, ImageFilter, ImageEnhance
import base64,io,json,os,shutil
import numpy as np
os.chdir(os.path.dirname(os.path.abspath(__file__)))
A='assets/';out={}
def b64(img,fmt,q):
    b=io.BytesIO();img.save(b,fmt,quality=q);return f'data:image/{fmt.lower()};base64,'+base64.b64encode(b.getvalue()).decode()
bg=Image.open(A+'elec5_bg.jpg').convert('RGB')   # 正面平視的配電工坊石牆（門洞 x≈190–330，參考 mech1_bg_front.png 畫風生成）
out['bg']=b64(bg,'JPEG',80)
def spr(name,f,target,by='w',erode=False,dark=1.0,box=None,pre=None,img=None):
    i=img if img is not None else Image.open(A+f).convert('RGBA')
    if pre:i=pre(i)
    if erode:
        a=i.getchannel('A').filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(.8));i.putalpha(a)
    i=i.crop(i.getchannel('A').point(lambda v:255 if v>110 else 0).getbbox())
    if box:i=i.crop((round(box[0]*i.width),round(box[1]*i.height),round(box[2]*i.width),round(box[3]*i.height)))
    if dark!=1.0:
        a=i.getchannel('A');i=ImageEnhance.Brightness(i.convert('RGB')).enhance(dark).convert('RGBA');i.putalpha(a)
    i=i.resize((target,round(i.height*target/i.width)) if by=='w' else (round(i.width*target/i.height),target),Image.LANCZOS)
    out[name]=b64(i,'WEBP',86)
# 角色（沿用 build_mech1.py）：林博士＝男；夜鴞＝兜帽＋裂紋白瓷貓頭鷹面具
spr('lin','chr_lin_m.png',320,'h',box=(0,0,1,.62))
spr('linScared','chr_lin_m_scared.png',320,'h')
spr('owl','chr_nox_human.png',320,'h',box=(.12,0,.92,.72))
spr('owlHead','chr_nox_human.png',160,'h',box=(.36,0,.80,.34))
spr('owlFull','chr_nox_human.png',260,'h')
for c in ['idle','panic','cheer']: spr(c,'chr_'+c+'.png',420,'h')
spr('door','elec5_door.png',300,erode=True,dark=.8)
# 電器：elec5_apps.png 是 4×2 的精靈表（電燈、電風扇、電暖器、電熱水壺／電鍋、烤箱、砂輪機、電烙鐵）；每格只留最大的一塊（去掉鄰格伸過來的電線）
sheet=Image.open(A+'elec5_apps.png').convert('RGBA')
COLS=[0,350,705,1033,1376];ROWS=[0,438,768]
def largest(cell):
    a=np.array(cell.getchannel('A'))>110;h,w=a.shape;lab=np.zeros((h,w),np.int32);n=0;best=(0,0)
    for y0 in range(h):
        for x0 in np.nonzero(a[y0]&(lab[y0]==0))[0]:
            n+=1;st=[(y0,x0)];lab[y0,x0]=n;cnt=0
            while st:
                y,x=st.pop();cnt+=1
                for yy,xx in ((y+1,x),(y-1,x),(y,x+1),(y,x-1)):
                    if 0<=yy<h and 0<=xx<w and a[yy,xx] and not lab[yy,xx]:lab[yy,xx]=n;st.append((yy,xx))
            if cnt>best[0]:best=(cnt,n)
    keep=Image.fromarray(((lab==best[1])*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))
    al=Image.fromarray(np.minimum(np.array(cell.getchannel('A')),np.array(keep)));cell.putalpha(al);return cell
k=0
for r in range(2):
    for c in range(4):
        cell=sheet.crop((COLS[c],ROWS[r],COLS[c+1],ROWS[r+1]))
        spr(f'app{k}',None,180,'h',img=largest(cell));k+=1
head=open('src/level1.template.html').read().split('</head>')[0]+'</head>\n'
import re
head=re.sub(r'<title>.*?</title>','<title>格物之塔｜電磁域 第5關 電費帳單（試作）</title>',head)
body=open('src/elec5.body.html').read()
g="\nwindow.__GWID='elec5';\n"+open('src/gwcmd.js').read()   # 格物境外殼指令
import voice_inject;g+=voice_inject.js()   # 配音（只配音不加 BGM；新台詞沒有音檔就只顯示字幕）
i=body.rindex('</script>');body=body[:i]+g+body[i:]
open('elec5-bill.html','w').write(head+body.replace('/*__ASSETS__*/','const ASSETS='+json.dumps(out)+';\n'))
os.makedirs('../web/elec',exist_ok=True);shutil.copy('elec5-bill.html','../web/elec/elec5.html')
print('ok',os.path.getsize('elec5-bill.html'))
