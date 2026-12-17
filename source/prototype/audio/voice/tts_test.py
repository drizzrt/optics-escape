import json,base64,subprocess,urllib.request,sys
def turn(sp,t,style=""):
    a={"type":"speech_metadata","speaker":sp}
    if style:a["style"]=style
    return {"type":"text","text":t,"annotations":[a]}
body={"model":"gemini-3.8-flash-tts",
 "input":[{"type":"user_input","content":[
   turn("夜鴞","歡迎來到鏡子迴廊，小學徒。<short pause> 還有，飄在空中那兩顆紫色的，是我的眼睛。<cackle> 呵呵呵。","台灣口音，狡猾低沉、慢條斯理的卡通反派，得意冷笑"),
   turn("林博士","記得，入射角等於反射角！角度是跟法線量的，不是跟鏡面。","台灣口音，溫和睿智、有點著急的科學家"),
 ]}],
 "response_format":{"type":"audio"},
 "generation_config":{"speech_config":{"speakers":[{"speaker":"夜鴞","voice":"Algenib"},{"speaker":"林博士","voice":"Sadaltager"}]}}}
req=urllib.request.Request("https://generativelanguage.googleapis.com/v1beta/interactions",data=json.dumps(body).encode(),headers={"Content-Type":"application/json"})
try: r=json.load(urllib.request.urlopen(req,timeout=115))
except urllib.error.HTTPError as e: print(e.code,e.read()[:1000]);sys.exit()
json.dump(r,open('last.json','w'))
data=None
for st in r.get('steps',[]):
    for c in st.get('content',[]) or []:
        if c.get('type')=='audio': data=c['data']
if not data: print(json.dumps(r)[:1500]);sys.exit()
open('test.wav','wb').write(base64.b64decode(data))
subprocess.run(['ffmpeg','-y','-loglevel','error','-i','test.wav','-b:a','96k','voice_test.mp3'])
print(r.get('usage'))
