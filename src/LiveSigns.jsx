import React,{useEffect,useRef,useState} from 'react'
import {makeFilter,label,gestures} from './data'
import {loadMotions,match} from './match'

// Analyze only the local stream. Remote peers receive text, never hand coordinates.
export default function LiveSigns({video,enabled,publish}){
 const [mode,setMode]=useState('ISL words'),[status,setStatus]=useState('')
 const send=useRef(publish)
 send.current=publish
 useEffect(()=>{
  if(!enabled||mode==='Off')return
  let closed=false,reader,timer,last=-1,frames=[],started=0,seen=0,wait=false
  const filter=makeFilter(),words=mode==='ISL words'
  async function run(){
   setStatus('Starting live captions…')
   const {createReader}=await import('./vision')
   const bank=words?await loadMotions():null
   if(closed)return
   reader=await createReader()
   if(closed){reader.close();return}
   const idle=words?'Make one sign, then lower your hands.':'Hold a pose, then lower your hand.'
   setStatus(idle)
   function tick(){
    const el=video.current
    if(closed||!el||el.readyState<2||el.paused||el.currentTime===last)return
    last=el.currentTime
    const now=Math.round(performance.now())
    const result=reader.recognizeForVideo(el,now)
    if(!words){
     const gesture=result.gestures[0]?.[0]
     const text=filter(gesture?.categoryName,gesture?.score)
     if(text)send.current(text,'pose',[])
     return
    }
    const hands=result.landmarks.map(h=>h.map(p=>[p.x,p.y]))
    const raised=hands.some(h=>h[9][1]<.75)
    if(raised)seen=now
    if(wait){
     if(now-seen>450){wait=false;setStatus(idle)}
     return
    }
    if(raised){
     if(!frames.length){started=now;setStatus('Reading sign…')}
     frames.push(hands)
    }
    if(!frames.length||now-seen<450&&now-started<3600)return
    // Personal labels saved for private practice are not shared during calls.
    const choices=frames.length>=4?match(frames,bank):[]
    frames=[]
    wait=now-seen<450
    if(choices.length)send.current(label(choices[0]),'sign',choices.slice(1).map(label))
    setStatus(wait?'Lower your hands before the next sign.':choices.length?idle:'No clear sign. Try again slowly.')
   }
   timer=setInterval(()=>{
    try{tick()}catch{clearInterval(timer);setStatus('Captions paused. Switch modes to retry.')}
   },95)
  }
  run().catch(()=>{if(!closed)setStatus('Recognition unavailable. You can still type a caption.')})
  return ()=>{closed=true;clearInterval(timer);reader?.close()}
 },[video,enabled,mode])
 return <>
  <h3>My sign captions</h3>
  <div className="row wrap tokens">{['ISL words','Quick poses','Off'].map(m=><button key={m} aria-pressed={mode===m} onClick={()=>setMode(m)}>{m}</button>)}</div>
  <p role="status">{!enabled?'Camera paused.':mode==='Off'?'Automatic captions off.':status}</p>
  {mode==='Quick poses'&&<small>{Object.values(gestures).map(([icon,,word])=>icon+' '+word).join(' · ')}. These are shortcuts.</small>}
  {mode==='ISL words'&&<small>Experimental. One word at a time. Predictions are shared automatically and can be wrong. Use the correction buttons or type below.</small>}
 </>
}
