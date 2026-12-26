import {asset} from './asset.js'
import motionList from './motions.json' with {type:'json'}
import prototypes from './letters.json' with {type:'json'}

export const letters=Object.keys(prototypes)
const aliases=new Map()
for(const [word] of motionList)if(word.includes(' '))aliases.set(word.replaceAll(' ',''),word)
const canonical=word=>aliases.get(word)??word
export const vocabulary=[...new Set(motionList.map(item=>canonical(item[0])))].sort()
const features=Object.entries(prototypes).map(([word,samples])=>[word,samples.map(s=>Float32Array.from(s,x=>x/1000))])
const sq=x=>x*x
// Each hand is wrist-relative and scale normalized, just like the training set.
export function classifyLetter(hands) {
 if(!hands.length)return null
 const slots=hands.map(hand=>{
   const wrist=hand[0]
   const vector=hand.flatMap(p=>[p.x-wrist.x,p.y-wrist.y,.45*(p.z-wrist.z)])
   const norm=Math.hypot(...vector)||1
   return vector.map(v=>v/norm)
 })
 if(slots.length===1)slots.push(Array(63).fill(0))
 const raw=slots.flat(),swapped=[...slots[1],...slots[0]]
 const flip=vec=>vec.map((v,i)=>i%3?v:-v)
 const orientations=[raw,swapped,flip(raw),flip(swapped)]
 let best=Infinity,second=Infinity,word
 for(const [letter,bank] of features){
   let cost=Infinity
   for(const input of orientations)for(const ref of bank){
     let d=0
     for(let k=0;k<126&&d<cost;k++)d+=sq(ref[k]-input[k])
     cost=Math.min(cost,d)
   }
   if(cost<best){second=best;best=cost;word=letter}
   else second=Math.min(second,cost)
 }
 return best<.22 && second>1.14*best ?word:null
}

let pending
export function loadMotions(){
 if(!pending)pending=fetch(asset('models/motion.bin')).then(r=>{
   if(!r.ok)throw Error('Motion data unavailable')
   return r.arrayBuffer()
 }).then(decodeMotions).catch(e=>{pending=null;throw e})
 return pending
}
export function decodeMotions(buffer){
 const numbers=new Uint16Array(buffer)
 let offset=0
 const bank=motionList.map(([word,n])=>{
   const frames=Array.from({length:n},()=>{
     const hands=[]
     for(let s=0;s<2;s++){
       if(numbers[offset])hands.push(Array.from({length:21},(_,i)=>[numbers[offset+2*i]/4096,numbers[offset+2*i+1]/4096]))
       offset+=42
     }
     return hands
   })
   return {word:canonical(word),frames,signature:sequence(frames)}
 })
 if(numbers.length!==offset)throw Error('Incomplete motion data')
 return bank
}
// DTW allows the same gesture to be performed at different speeds.
function describe(points,mirror){
 const x=mirror?1-points[0][0]:points[0][0],y=points[0][1]
 const shape=points.flatMap(([u,v])=>[(mirror?1-u:u)-x,(v-y)*.7])
 const scale=Math.hypot(...shape)||1
 return {x,y,shape:Float32Array.from(shape,f=>f/scale)}
}
function sequence(frames,mirror=false){
 const valid=frames.filter(f=>f.length)
 if(valid.length<3)return []
 const raised=valid.map(f=>f.filter(h=>h[9][1]<.72))
 const active=raised.filter(f=>f.length)
 const source=active.length>=3?active:valid
 return Array.from({length:12},(_,i)=>source[Math.round(i*(source.length-1)/11)].map(h=>describe(h,mirror)))
}
function distance(a,b){
 if(!a||!b)return (a||b) ? .52 : 0
 let d=0
 for(let i=0;i<42;i++)d+=sq(a.shape[i]-b.shape[i])
 return Math.min(1.6,d+1.35*sq(a.y-b.y)+.6*sq(a.x-b.x))
}
function align(a,b){
 const cost=new Float32Array(13).fill(Infinity)
 cost[0]=0
 for(let i=1;i<=12;i++){
  let prev=cost[0]
  cost[0]=Infinity
  const [u,v]=a[i-1]
  for(let j=1;j<=12;j++){
   const top=cost[j]
   if(Math.abs(i-j)>3)cost[j]=Infinity
   else{
    const [x,y]=b[j-1]
    let d=distance(u,x)+distance(v,y)
    if(v||y)d=Math.min(d,distance(v,x)+distance(u,y))
    cost[j]=d+Math.min(prev,cost[j-1],top)
   }
   prev=top
  }
 }
 return cost[12]/12
}
// Bounded max-heap. The worst candidate is at the root, so a better word
// can replace it in O(log k). Keep dictionary order when scores are tied.
export function closestWords(scores,k=5){
 if(k<=0)return []
 const heap=[]
 const compare=(a,b)=>a.score-b.score||a.order-b.order
 let order=0
 for(const [word,score] of scores){
  const entry={word,score,order:order++}
  if(heap.length<k){
   let i=heap.length
   while(i>0){
    const parent=Math.floor((i-1)/2)
    if(compare(entry,heap[parent])<=0)break
    heap[i]=heap[parent]
    i=parent
   }
   heap[i]=entry
  }else if(compare(entry,heap[0])<0){
   let i=0
   while(2*i+1<heap.length){
    let child=2*i+1
    if(child+1<heap.length&&compare(heap[child+1],heap[child])>0)child++
    if(compare(entry,heap[child])>=0)break
    heap[i]=heap[child]
    i=child
   }
   heap[i]=entry
  }
 }
 return heap.sort(compare).map(entry=>entry.word)
}
export function match(frames,bank,personal=[]){
 const a=sequence(frames),b=sequence(frames,true)
 if(!a.length)return []
 const best=new Map()
 const extra=personal.map(item=>({word:item.word,signature:sequence(item.frames)}))
 for(const {word,signature} of [...bank,...extra]){
  if(!signature.length)continue
  const score=Math.min(align(a,signature),align(b,signature))
  if(score<.78 && score<(best.get(word)??Infinity))best.set(word,score)
 }
 return closestWords(best)
}
