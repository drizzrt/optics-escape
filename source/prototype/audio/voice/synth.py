import json,base64,subprocess,urllib.request,sys,os
V={'owl':('夜鴞','Algenib','台灣口音，狡猾低沉、慢條斯理的卡通反派，得意冷笑'),
   'owlG':('夜鴞故障','Algenib','台灣口音，機器人當機般斷斷續續、平板無情緒的電子聲，最後變得平靜誠懇'),
   'lin':('林博士','Sadaltager','台灣口音，成熟知性的男性科學家，溫和、睿智、親切鼓勵'),
   'linS':('林博士求救','Sadaltager','台灣口音，男性科學家透過斷續的無線電急切說話，焦急喘氣'),
   'me':('學生','Puck','台灣口音，國中男生，活潑、勇敢、有點緊張又不服輸，聲音年輕清亮'),
   'meB':('學生','Puck','台灣口音，國中男生，活潑、勇敢、有點緊張又不服輸，聲音年輕清亮，短句脫口而出'),
   'owlS':('夜鴞','Algenib','台灣口音，狡猾低沉、慢條斯理的卡通反派，得意冷笑'),
   'keep':('守燈人','Charon','台灣口音，年老低沉的燈塔守護者，被邪惡力量控制，冷漠輕蔑、慢慢說'),
   'keepP':('守燈人醒來','Charon','台灣口音，年老低沉的燈塔守護者剛清醒，溫暖、感激、慈祥'),
   'sys':('旁白','Sulafat','台灣口音，沉穩神祕的說故事旁白，語速適中')}
GROUPS={'owlA':['owl'],'owlB':['owl','owlG'],'lin':['lin','linS'],'sys':['sys'],'me':['me'],'meB':['meB'],'owlS':['owlS']}
g=sys.argv[1]; part=sys.argv[2] if len(sys.argv)>2 else None
if g.startswith('n'):  # 每晚補錄：synth.py nTAG id1,id2,...（不限群組，依 id 清單）
    A={l['id']:l for l in json.load(open('lines.json'))}; lines=[A[i] for i in part.split(',')]; part=None
else: lines=[l for l in json.load(open('lines.json')) if l['who'] in GROUPS[g]]
owl=[l for l in lines if l['who']=='owl'] if g in GROUPS else []
if g=='owlA': lines=owl[:13]
if g=='owlB': lines=owl[13:]+[l for l in lines if l['who']=='owlG']
if part: lines=[l for l in lines if l['id'] in part.split(',')]
def turn(l):
    sp,_,st=V[l['who']]
    return {"type":"text","text":l['say']+" <long pause>","annotations":[{"type":"speech_metadata","speaker":sp,"style":st}]}
whos=sorted({l['who'] for l in lines})
speakers=[{"speaker":V[w][0],"voice":V[w][1]} for w in whos]
if len(speakers)<2 and V[whos[0]][1]!='Puck': speakers.append({"speaker":"備用","voice":"Puck"})
elif len(speakers)<2: speakers.append({"speaker":"備用","voice":"Kore"})
body={"model":"gemini-3.8-flash-tts","input":[{"type":"user_input","content":[turn(l) for l in lines]}],
 "response_format":{"type":"audio"},"generation_config":{"speech_config":{"speakers":speakers}}}
req=urllib.request.Request("https://generativelanguage.googleapis.com/v1beta/interactions",data=json.dumps(body).encode(),headers={"Content-Type":"application/json"})
try: r=json.load(urllib.request.urlopen(req,timeout=300))
except urllib.error.HTTPError as e: print('HTTP',e.code,e.read()[:800].decode());sys.exit(1)
data=None
for st in r.get('steps',[]):
    for c in st.get('content',[]) or []:
        if c.get('type')=='audio': data=c['data']
if not data: print(json.dumps(r)[:1500]);sys.exit(1)
tag=g+('_'+part.replace(',','-') if part else '')
open(f'work/{tag}.wav','wb').write(base64.b64decode(data))
json.dump([l['id'] for l in lines],open(f'work/{tag}.ids.json','w'))
print(tag,len(lines),r.get('usage'))
