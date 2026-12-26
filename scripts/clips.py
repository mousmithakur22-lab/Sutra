"""Convert local copies of the ISLRTC dictionary clips into silent browser videos."""
import cv2 as cv
from pathlib import Path
import os,json
import concurrent.futures as cf

source=Path(os.environ['TEMP'])/'sutra-isl'
out=Path('public/signs')
out.mkdir(exist_ok=True)
names={'I_Me':'i','Want_Desire_Wish_For':'want','House_Home':'home','Bye_Goodbye':'goodbye'}
def encode(path):
    word=names.get(path.stem,path.stem.replace('_',' ').lower())
    filename=word.replace(' ','-').replace("'","")+'.webm'
    target=out/filename
    reader=cv.VideoCapture(str(path))
    fps=reader.get(cv.CAP_PROP_FPS)
    assert fps>0,path
    step=max(1,round(fps/14))
    writer=cv.VideoWriter(str(target),cv.VideoWriter_fourcc(*'VP80'),fps/step,(640,360))
    assert writer.isOpened()
    n=0
    while reader.grab():
        if n%step==0:
            ok,frame=reader.retrieve()
            assert ok
            h,w=frame.shape[:2]
            if abs(w/h-16/9)>.05:
                import numpy as np
                scale=min(640/w,360/h)
                w,h=round(w*scale),round(h*scale)
                resized=np.zeros((360,640,3),np.uint8)
                x,y=(640-w)//2,(360-h)//2
                resized[y:y+h,x:x+w]=cv.resize(frame,(w,h),interpolation=cv.INTER_AREA)
            else: resized=cv.resize(frame,(640,360),interpolation=cv.INTER_AREA)
            writer.write(resized)
        n+=1
    reader.release()
    writer.release()
    assert n and target.stat().st_size>1000
    return word,filename
cv.setNumThreads(1)
with cf.ThreadPoolExecutor(2) as p:
    clips=dict(p.map(encode,sorted(source.glob('*.mp4'))))
Path('src/clips.json').write_text(json.dumps(clips,indent=2))
print(len(clips),'clips',sum(x.stat().st_size for x in out.glob('*.webm')))