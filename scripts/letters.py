"""Train per-letter hand shape prototypes on Dwibon Bhargab Deka's ISL hand landmarks."""
import os,zipfile,json
from pathlib import Path
import numpy as np
db=zipfile.ZipFile(Path(os.environ['TEMP'])/'sutra-letters.zip')
def read(file):
 f=db.open(file)
 next(f)
 data=np.array([l.decode().strip().split(',') for l in f])
 x=data[:,:-1].astype(np.float32).reshape(-1,2,21,3)
 x[:,:,:,2]*=.45
 x=x.reshape(-1,2,63)
 x/=np.maximum(.00001,np.linalg.norm(x,axis=2,keepdims=True))
 return x,data[:,-1]
x,y=read('combined_train_dataset.csv')
rng=np.random.default_rng(42)
models={}
for letter in sorted(set(y)):
 samples=x[y==letter].reshape(-1,126)
 c=rng.permutation(samples)[:30]
 for _ in range(14):
  assign=(2*samples@c.T-(c*c).sum(axis=1)).argmax(axis=1)
  for j in set(assign):c[j]=samples[assign==j].mean(axis=0)
 models[letter]=np.rint(c*1000).astype(int).tolist()
Path('src/letters.json').write_text(json.dumps(models,separators=(',',':')))
x,y=read('held_out_dataset.csv')
c=np.array(list(models.values())).reshape(-1,126)/1000
d=[]
for z in [x,x[:,::-1]]:
 for mirror in [1,-1]:
  u=z.copy()
  u[:,:,::3]*=mirror
  u=u.reshape(-1,126)
  d.append((u*u).sum(1)[:,None]+(c*c).sum(1)-2*u@c.T)
dist=np.min(d,axis=0).reshape(len(y),-1,30).min(2)
pred=np.array(list(models))[dist.argmin(1)]
print('Nearest prototype',sum(y==pred),'of',len(y))
valid=(dist.min(1)<.22)&(np.partition(dist,1)[:,1]>1.14*dist.min(1))
print('Filtered',sum((y==pred)&valid),'correct',sum(valid),'accepted')
print('Per letter:',{k:int(sum((y==k)&(y==pred)&valid)) for k in models})
