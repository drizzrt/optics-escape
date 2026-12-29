# 重建物質域第7關單檔：python3 build_matter7.py（CSS 沿用 level1 template；骨架同 mech1／sound4）→ matter7-balance.html，並複製到 ../web/matter/matter7.html
# 題庫 src/matter7.bank.js 放在 HTML 最上方（<head> 第一段 <script>），老師可直接改輸出檔的題庫；化學核心 src/matter7.chem.js 插進主程式。
# 驗證題庫：node tools/matter7_verify.js
from PIL import Image, ImageFilter, ImageEnhance
import base64,io,json,os,shutil,re
os.chdir(os.path.dirname(os.path.abspath(__file__)))
A='assets/';out={}
def b64(img,fmt,q):
    b=io.BytesIO();img.save(b,fmt,quality=q);return f'data:image/{fmt.lower()};base64,'+base64.b64encode(b.getvalue()).decode()
bg=Image.open(A+'matter7_bg_front.jpg').convert('RGB')   # 正面平視的熔爐工坊石牆（1376×768）；左邊拱頂鐵門＋圓形銅鎖盤
out['bg']=b64(bg,'JPEG',80)
s=bg.width/1024                                           # 門板（畫面座標 x 143–365、y 149–487）切下來，過關時往上升
out['door']=b64(bg.crop((round(143*s),round(149*s),round(365*s),round(487*s))),'JPEG',82)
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
head=re.sub(r'<title>.*?</title>','<title>格物之塔｜物質域 第7關 配平天平（試作）</title>',head)
bank=open('src/matter7.bank.js').read()
head=head.replace('<meta charset="UTF-8">','<meta charset="UTF-8">\n<script>\n'+bank+'</script>',1)   # 題庫放在檔案最上方（緊接在 charset 之後，編碼才不會判錯）
body=open('src/matter7.body.html').read()
body=body.replace('/*__CHEM__*/',open('src/matter7.chem.js').read())
# 時間到動畫 ZAPFX：沿用 motion1 的格物境版（「格式化吧，格物者！」＋紫色像素碎片）；音效改接本關的 master（靜音鍵才關得掉）
m=open('src/motion1.body.html').read()
z=m[m.index('/* ===== ZAPFX'):m.index('/* ===== /ZAPFX ===== */')+len('/* ===== /ZAPFX ===== */')]
z=z.replace('n.connect(g).connect(ac.destination)','n.connect(g).connect(master)')
body=body.replace('/*__ZAPFX__*/',z)
g="\nwindow.__GWID='matter7';\n"+open('src/gwcmd.js').read()
import voice_inject;g+=voice_inject.js()
i=body.rindex('</script>');body=body[:i]+g+body[i:]
html=head+body.replace('/*__ASSETS__*/','const ASSETS='+json.dumps(out)+';\n')
assert html.count('</script>')==html.count('<script>'),'script 標籤數不對（註解裡不能寫字面 </script>）'
open('matter7-balance.html','w').write(html)
os.makedirs('../web/matter',exist_ok=True);shutil.copy('matter7-balance.html','../web/matter/matter7.html')
print('ok',os.path.getsize('matter7-balance.html'))
