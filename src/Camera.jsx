import {asset} from './asset.js'
import React,{useState,useRef,useEffect} from 'react'
import {Camera,Upload,Square,Hand} from 'lucide-react'
import {gestures,makeFilter,label} from './data'
import {useApp} from './shared'
import {classifyLetter,letters,vocabulary,loadMotions,match} from './match'
import {personalSigns,savePersonal,removePersonal} from './personal'
import {HandLines} from './SignMedia'
import {openClip} from './upload'

const entries=Object.entries(gestures)
const groups=['ISL words','Letters','Quick poses']
export default function Reader({upload=false,onWord,practice=false}){
 const {notice,showSigns}=useApp()
 const [mode,change]=useState('ready'),[hint,update]=useState(''),[target,setTarget]=useState(0)
 const [group,select]=useState(groups[0]),[hands,draw]=useState([]),[matches,suggest]=useState([])
 const [query,search]=useState(''),[length,expand]=useState(24),[count,remaining]=useState(null)
 const [custom,library]=useState(personalSigns),[sample,remember]=useState(null),[name,rename]=useState('')
 const customRef=useRef(custom)
 customRef.current=custom
 function save(){
  try{library(savePersonal(name,sample));remember(null);rename('');update('Saved on this device. Repeat the movement to test it.')}
  catch(e){notice(e.message)}
 }
 const video=useRef(null),file=useRef(null),current=useRef(null),callback=useRef()
 const [preview,setPreview]=useState(null)
 const words=group===groups[0],abc=group===groups[1]
 const options=words?vocabulary:abc?letters:entries.map(x=>x[1][2])
 const filtered=options.filter(x=>x.toLowerCase().includes(query.trim().toLowerCase()))
 function choose(name){
   if(!practice){onWord(abc?name:label(name),abc);return}
   if(options[target]===name){
    update('Matched '+name+'! Try the next sign.')
    setTarget(i=>(i+1)%options.length)
   }else update('Closest match was '+name+'. Try '+options[target]+' again.')
 }
 callback.current=choose
 function endAnalysis(job){
  clearTimeout(job.timer)
  cancelAnimationFrame(job.frame)
  job.reader?.close()
  job.reader=null
  draw([]);remaining(null)
 }
 function stop(status=''){
  const job=current.current
  current.current=null
  if(!job)return
  job.abort.abort()
  endAnalysis(job)
  job.stream?.getTracks().forEach(t=>t.stop())
  const el=job.el
  el.onended=el.onerror=null;el.pause();el.srcObject=null;el.removeAttribute('src');el.load()
  setPreview(null);change('ready');update(status)
 }
 function review(job,status){
  const el=job.el
  endAnalysis(job)
  job.review=true
  el.onended=null
  el.pause()
  if(Number.isFinite(el.duration))el.currentTime=job.signTime??0
  change('review')
  update((job.limited?'Only the beginning of this clip was analyzed. ':'')+status)
 }
 function finish(job){
  const choices=match(job.samples,job.bank,customRef.current)
  if(!practice&&job.samples.filter(f=>f.length).length>=3)remember(job.samples)
  job.samples=null
  remaining(null)
  const text=choices.length?'Select the word you meant, or try again.':'No clear match. Show both hands and try one sign at a time.'
  if(upload)review(job,text)
  else update(text)
  if(practice&&choices.length)callback.current(choices[0])
  else suggest(choices)
 }
 function record(){
  const job=current.current
  if(!job?.bank)return
  remember(null);suggest([]);job.samples=[];job.until=performance.now()+3500
  remaining(3);update('Make one sign now.')
 }
 useEffect(()=>{
  const hide=()=>{if(document.hidden&&!current.current?.review)stop('Paused. Start again to continue.')}
  document.addEventListener('visibilitychange',hide)
  return ()=>{document.removeEventListener('visibilitychange',hide);stop()}
 },[])
 async function start(source){
  if(current.current)return
  const el=video.current
  const job={el,abort:new AbortController()};current.current=job
  change('loading');update('');suggest([]);remember(null);rename('')
  const filter=makeFilter()
  const fail=msg=>{if(current.current===job)stop(msg)}
  const stalled=()=>fail('Video playback stalled. Try a shorter H.264 MP4 or WebM clip.')
  let last=-Infinity,found=false,previous='',steady=0,accepted='',blank=0
  function tick(now){
    if(current.current!==job||job.review)return
    // A stalled decoder must never count the same frame as a held gesture.
    const time=source?el.currentTime*1000:now
    if(el.readyState>=2 && time-last>=(source?75:95) && !el.paused){
      last=time
      if(source){clearTimeout(job.timer);job.timer=setTimeout(stalled,10000)}
      try{
       const result=job.reader.recognizeForVideo(el,Math.floor(time))
       const points=result.landmarks.map(hand=>hand.map(p=>[p.x,p.y]))
       if(source&&points.some(h=>h[9][1]<.72))job.signTime??=el.currentTime
       draw(points)
       if(words){
         if(job.samples){
           job.samples.push(points)
           if(!source){
            remaining(Math.ceil((job.until-now)/1000))
            if(now>=job.until)finish(job)
           }else if(job.samples.length>=200){job.limited=true;finish(job);return}
         }
       }else if(abc){
         const letter=classifyLetter(result.landmarks)
         if(!letter){if(++blank>=4)accepted='';previous='';steady=0}
         else {
          blank=0;steady=letter===previous?steady+1:1;previous=letter
          if(steady>=(upload?2:4)&&letter!==accepted){
           found=true;accepted=letter;update('Detected '+letter);callback.current(letter)
          }
         }
       }else{
         const {categoryName:name,score}=result.gestures[0]?.[0]||{}
         const text=filter(name,score,upload?2:4)
         if(text){
           found=true
           update(gestures[name][1]+' • '+Math.round(score*100)+'%')
           callback.current(text)
         }
       }
      }catch{return fail('Could not process this frame. Try a smaller video or restart.')}
    }
    job.frame=requestAnimationFrame(tick)
  }
  try{
    if(source){
     update('Opening video…')
     try{
      const converted=await openClip(el,source,job.abort.signal,update)
      if(current.current!==job)return
      job.limited=converted&&el.duration>=19.95
     }catch(e){return fail(e.message)}
     setPreview({name:source.name,ratio:el.videoWidth/el.videoHeight})
     update('Video ready. Starting recognition…')
     el.onerror=()=>fail('Video decoding stopped. Try a short H.264 MP4 or WebM clip.')
    }else{
     if(!navigator.mediaDevices?.getUserMedia)return fail('Camera needs HTTPS or localhost in a supported browser.')
     const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},aspectRatio:{ideal:16/9}},audio:false})
     if(current.current!==job){stream.getTracks().forEach(t=>t.stop());return}
     el.srcObject=job.stream=stream
    }
    if(words)job.bank=await loadMotions()
    if(source&&words)job.samples=[]
    const {createReader}=await import('./vision')
    if(current.current!==job)return
    const reader=await createReader()
    if(current.current!==job){reader.close();return}
    job.reader=reader
    if(source){
     el.onended=()=>{if(current.current===job)words?finish(job):review(job,found?'Analysis complete.':'No supported gestures found. Try a brighter, slower recording.')}
     job.timer=setTimeout(stalled,10000)
    }
    await el.play()
    if(current.current!==job||job.review)return
    change('active')
    update(words?source?'Matching one sign…':'Tap Capture and perform one sign.':'Hold your pose until a match appears.')
    job.frame=requestAnimationFrame(tick)
  }catch(e){
    if(source&&current.current===job&&el.readyState>=2)
     return review(job,'Preview available. Recognition could not start. Try choosing the video again.')
    fail(e.name==='NotAllowedError'?'Camera access was denied. Allow camera access in your browser.':e.name==='NotFoundError'?'No camera found. Try uploading a clip.':'Unable to start. Check camera access, video format or model files.')
  }
 }
 return <div className="reader">
   <div className="row wrap tokens">{groups.map(g=><button key={g} aria-pressed={g===group} onClick={()=>{stop();select(g);remember(null);search('');update('');suggest([]);setTarget(0);expand(24)}}>{g}</button>)}</div>
   <small>{words?'Experimental matching for '+options.length+' isolated words. '+(upload?'Upload one short sign per clip.':'Keep your upper body and hands visible.')+' Suggestions can be wrong.':abc?'Hold a supported letter. Use both hands where needed. H, J and Y have diagrams only.':'Simple shortcuts for messages. These poses do not interpret ISL.'}</small>
   {practice&&<div className="row between practice"><b>Try {options[target]}</b><button className="link" onClick={()=>setTarget(i=>(i+1)%options.length)}>Skip</button></div>}
   <div className={'screen'+(preview?' clip-preview':'')} style={preview?{aspectRatio:preview.ratio}:undefined}>
    <video ref={video} muted playsInline preload="auto" controls={mode==='review'} aria-label={upload?'Selected video':'Camera'} className={upload?'':'mirror'} hidden={upload?!preview:mode!=='active'}/>
    {mode==='active'&&<div className={'overlay '+(upload?'':'mirror')} style={{aspectRatio:video.current.videoWidth+'/'+video.current.videoHeight}}><HandLines hands={hands}/></div>}
    {mode==='ready'?<button className="primary" onClick={()=>upload?file.current.click():start()}>{upload?<Upload/>:<Camera/>}{upload?'Choose video':'Start camera'}</button>:mode!=='review'&&<button className="secondary stop" onClick={()=>stop()}><Square/>{mode==='active'?'Stop':'Cancel'}</button>}
    {mode==='loading'&&!preview&&<b>{upload?'Preparing video…':'Starting recognition…'}</b>}
   </div>
   {preview&&<small>{preview.name}</small>}
   {mode==='review'&&<div className="row wrap review-actions">
    <button className="secondary" onClick={()=>{const el=video.current;el.currentTime=0;el.play().catch(()=>notice('Use the playback controls to replay.'))}}>Replay</button>
    <button className="primary" onClick={()=>file.current.click()}><Upload/>Choose video</button>
   </div>}
   <input type="file" hidden accept="video/*" ref={file} onChange={e=>{
    const f=e.target.files[0];e.target.value=''
    if(!f)return
    if(!f.type.startsWith('video/')&&!/\.(mp4|webm|mov|mkv|m4v|3gp|avi)$/i.test(f.name))return notice('Please choose a video.')
    stop();start(f)
   }}/>
   {words&&!upload&&mode==='active'&&<button className="primary" disabled={count!==null} onClick={record}><Hand/>{count===null?'Capture one sign':'Signing… '+count+'s'}</button>}
   <p role="status">{hint||'Recognition runs on this device. No video is saved.'}</p>
   {!!matches.length&&<div className="matches">{matches.map(word=><div className="row between" key={word}><button className="secondary" onClick={()=>{choose(word);suggest([]);update('Added '+word)}}>+ {label(word)}</button><button className="link" onClick={()=>showSigns(word)}>See sign</button></div>)}</div>}
   {words&&sample&&<details className="personal"><summary>Save this movement as my sign</summary>
    <small>Only hand positions are stored on this device. Add a short word or phrase to include it in future matches.</small>
    <input type="text" aria-label="My sign name" placeholder="Name your sign" maxLength={64} value={name} onChange={e=>rename(e.target.value)}/>
    <button className="secondary" disabled={!name.trim()} onClick={save}>Save sign</button>
   </details>}
   {words&&custom.length>0&&<details className="personal"><summary>My signs ({custom.length})</summary>
    {custom.map(item=><div className="row between" key={item.word}>
      <button className="link" onClick={()=>showSigns(item.word)}>{label(item.word)}</button>
      <button className="link" onClick={()=>{try{library(removePersonal(item.word));suggest([])}catch{notice('Storage unavailable')}}}>Remove</button>
    </div>)}
   </details>}
   <details key={group} open={!words}><summary>{options.length} {words?'word references':abc?'letter poses':'gesture shortcuts'}</summary>
    {words&&<input type="search" placeholder="Find a supported sign" aria-label="Find a supported sign" value={query} onChange={e=>{search(e.target.value);expand(24)}}/>}
    <div className="row wrap tokens mappings">{filtered.slice(0,length).map(name=><button key={name} onClick={()=>{if(practice)setTarget(options.indexOf(name));showSigns(abc?'letter '+name:name)}}>{abc?<img width="52" src={asset('signs/')+name.toLowerCase()+'.png'} alt=""/>:words?'':entries.find(x=>x[1][2]===name)[1][0]+' '}{label(name)}</button>)}</div>
    {filtered.length>length&&<button className="link" onClick={()=>expand(length+48)}>Show more</button>}
    {!filtered.length&&<small>No camera reference for this word. Try the sign dictionary.</small>}
    <small>Tap a word to see its sign. Lower your hands before repeating a pose.</small>
   </details>
 </div>
}
