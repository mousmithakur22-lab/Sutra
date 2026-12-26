import React,{createContext,useContext,useState,useRef,useEffect} from 'react'
import {Bookmark,Volume2,Mic,Hand,Square,Trash2,ChevronRight,ChevronLeft} from 'lucide-react'
import {SignMedia} from './SignMedia'
import {lookup,label} from './data'
export const Context=createContext(null)
export const useApp=()=>useContext(Context)
export const go=path=>{location.hash=path}
export function Btn({icon:Icon,title,...props}){
 return <button type="button" className="icon" aria-label={title} title={title} {...props}><Icon size={20}/></button>
}
export function Actions({text,onDelete,signs=true}){
 const {speak,save,saved,showSigns}=useApp()
 const active=saved.includes(text)
 return <div className="row tight">
  <Btn icon={Volume2} title="Speak" onClick={()=>speak(text)}/>
  {signs&&<Btn icon={Hand} title="Show ISL" onClick={()=>showSigns(text)}/>}
  <Btn icon={Bookmark} title={active?'Remove bookmark':'Save message'} aria-pressed={active} onClick={()=>save(text)}/>
  {onDelete&&<Btn icon={Trash2} title="Delete message" onClick={onDelete}/>}
 </div>
}
export function MicButton({onText}){
 const {settings,notice}=useApp()
 const capture=useRef(null)
 const [listening,set]=useState(false)
 useEffect(()=>()=>{const r=capture.current;if(r){r.onresult=r.onerror=r.onend=null;r.abort()}},[])
 useEffect(()=>{
  function dictate(e){if(typeof e.detail==='string')onText(e.detail.slice(0,500))}
  window.addEventListener('sutra-dictation',dictate)
  return ()=>window.removeEventListener('sutra-dictation',dictate)
 },[onText])
 function toggle(){
  if(navigator.userAgent.includes('SutraAndroid/')){
   if(!window.prompt('sutra-voice',JSON.stringify({lang:settings.lang})))notice('Android speech input is unavailable. Type instead.')
   return
  }
  if(capture.current){capture.current.stop();return}
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition
  if(!Recognition)return notice('Speech input is unavailable. Try Chrome or type your message.')
  const r=new Recognition()
  r.lang=settings.lang
  r.onresult=e=>onText(e.results[0][0].transcript)
  r.onerror=e=>notice(e.error==='not-allowed'?'Microphone access denied. Allow it in browser settings.':'Speech input failed. Check your connection or type instead.')
  r.onend=()=>{set(false);capture.current=null}
  try{r.start();capture.current=r;set(true)}catch{notice('Microphone unavailable.')}
 }
 return <button className="secondary" onClick={toggle}>{listening?<Square/>:<Mic/>}{listening?'Stop listening':'Use voice'}</button>
}
export function SignPlayer({text,entry}){
 const {clips,missing}=entry?{clips:[entry],missing:[]}:lookup(text)
 const [index,set]=useState(0)
 const pos=Math.min(index,clips.length-1),clip=clips[pos]
 return <div className="player">
  {clips.length>1&&<div className="row wrap tokens">{clips.map(({word},i)=><button key={i} aria-pressed={i===pos} onClick={()=>set(i)}>{label(word)}</button>)}</div>}
  {clip?<><SignMedia key={pos+'-'+clip.word} clip={clip} />
   {clips.length>1&&<div className="row between"><Btn icon={ChevronLeft} title="Previous sign" disabled={!pos} onClick={()=>set(pos-1)}/><small>Sign {pos+1} of {clips.length}</small><Btn icon={ChevronRight} title="Next sign" disabled={pos===clips.length-1} onClick={()=>set(pos+1)}/></div>}
   <small>Word signs follow your input order. ISL grammar and facial expressions can change the meaning.</small>
   </>:<p>No matching sign found. Try an English word like “water” or “help”.</p>}
   {missing.length>0&&<p className="warn">No exact sign found for {missing.join(', ')}</p>}
 </div>
}
