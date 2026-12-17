import sys,subprocess,numpy as np,opencc
from faster_whisper import WhisperModel
cc=opencc.OpenCC('s2t');m=WhisperModel('small',device='cpu',compute_type='int8')
for f in sys.argv[1:]:
    raw=subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-f','f32le','-ac','1','-ar','16000','-'],capture_output=True).stdout
    segs,_=m.transcribe(np.frombuffer(raw,np.float32),language='zh',initial_prompt='以下是繁體中文的句子。')
    print(f,cc.convert(''.join(s.text for s in segs)))
