"""Build research-only ISL500 and ISLRTC motion templates. Inputs stay outside of the app."""
from pathlib import Path
import json,sys,os
import numpy as np
t=Path(os.environ['TEMP'])
sys.path.insert(0,str(t/'sutra-libs'))
root=t/'sutra-500'
def record_clips(full_rate=False):
 import cv2,mediapipe as mp
 cv2.setNumThreads(1)
 v=mp.tasks.vision
 opts=v.GestureRecognizerOptions(base_options=mp.tasks.BaseOptions(model_asset_path='public/models/gesture_recognizer.task'),num_hands=2,running_mode=v.RunningMode.VIDEO)
 output={}
 with v.GestureRecognizer.create_from_options(opts) as g:
  ts=0
  for word,fname in json.load(open('src/clips.json')).items():
   cap=cv2.VideoCapture('public/signs/'+fname)
   interval=round(1000/cap.get(cv2.CAP_PROP_FPS)) if full_rate else 140
   frames=[]
   ts+=1500
   i=0
   while cap.grab():
    i+=1
    if not full_rate and i%2==0:continue
    ok,frame=cap.retrieve()
    rgb=cv2.cvtColor(frame,cv2.COLOR_BGR2RGB)
    ts+=interval
    hand=g.recognize_for_video(mp.Image(image_format=mp.ImageFormat.SRGB,data=rgb),ts)
    frames.append([[[round(p.x,4),round(p.y,4)] for p in h] for h in hand.hand_landmarks])
   cap.release()
   if sum(bool(a) for a in frames)>=3:output[word]=frames
   else:print('not enough tracking for',word)
 (t/('sutra-full.json' if full_rate else 'sutra-local.json')).write_text(json.dumps(output))
 print(len(output),'video templates')
def pack():
 import h5py
 labels=json.loads((root/'labels.json').read_text())
 base=json.loads((t/'sutra-local.json').read_text())
 full=json.loads((t/'sutra-full.json').read_text())
 samples=[]
 tests=[]
 for name,word in labels.items():
  path=root/(name+'.h5')
  if not path.exists(): continue
  with h5py.File(path) as f:a=f['intermediate'][:]
  if a.ndim!=4 or a.shape[1:3]!=(2,21):continue
  frames=[[hand[:,:2].tolist() for hand in fr if np.isfinite(hand).all() and abs(hand).sum()>0] for fr in a[::4]]
  if sum(bool(i) for i in frames)<3:continue
  (samples if int(name)<1000 else tests).append((word.lower(),frames))
 print(len(samples),'ISL500 samples',len(tests),'held-out')
 (t/'sutra-held.json').write_text(json.dumps(tests))
 meta=[]
 with open('public/models/motion.bin','wb') as out:
  for ix,(word,frames) in enumerate(list(base.items())+samples+list(full.items())):
   meta.append([word,len(frames)])
   data=np.zeros((len(frames),2,21,2),dtype='<u2')
   for k,fr in enumerate(frames):
    for j,h in enumerate(fr):
     data[k,j]=np.clip(np.rint(np.asarray(h)*4096),1,6000)
   out.write(data.tobytes())
 Path('src/motions.json').write_text(json.dumps(meta))
 print(len(set(w for w,n in meta)),'distinct signs')
if __name__=='__main__':
 if 'video' in sys.argv:record_clips()
 if 'full' in sys.argv:record_clips(True)
 if 'pack' in sys.argv:pack()
