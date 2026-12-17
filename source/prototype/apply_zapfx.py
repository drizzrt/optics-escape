# 把 src/zapfx.js 插入（或更新）各關 script 結尾：python3 apply_zapfx.py 後再跑 build_level1..6.py
import re
z=open('src/zapfx.js').read()
for f in ['src/level1.template.html']+[f'src/level{i}.body.html' for i in range(2,7)]:
    s=open(f).read()
    s=re.sub(r'/\* ===== ZAPFX.*?/\* ===== /ZAPFX ===== \*/\n','',s,flags=re.S)
    i=s.rindex('</script>');s=s[:i]+z+s[i:];open(f,'w').write(s);print('ok',f)
