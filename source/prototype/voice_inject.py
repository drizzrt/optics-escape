# 魔王／機械域等「非光域七關」的配音接入（2026-12-23 每晚補錄任務加）：
# 回傳 web/tools/audio.js（VOICE_MAP 由 audio/voice/lines.json 產生），前面加 window.__NOBGM=1（只配音、不加背景音樂，保留該關原本的音效）。
# 用法：build_xxx.py 在 body 最後一個 </script> 前插入 voice_inject.js()；音檔路徑 ../audio/voice/（web/boss/、web/mech/ 都對到 web/audio/）。
import json,os
H=os.path.dirname(os.path.abspath(__file__))
def js():
    lines=json.load(open(os.path.join(H,'audio','voice','lines.json'),encoding='utf-8'))
    vm={}
    for l in lines: vm.setdefault(l['who']+'|'+l['orig'],l['id'])
    for k,v in list(vm.items()): vm.setdefault(k.replace('牠','他').replace('它','他'),v)
    a=open(os.path.join(H,'..','web','tools','audio.js'),encoding='utf-8').read()
    return '\nwindow.__NOBGM=1;\n'+a.replace('/*__VOICE_MAP__*/{}',json.dumps(vm,ensure_ascii=False))+'\n'
