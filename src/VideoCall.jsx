import React,{useEffect,useRef,useState} from 'react'
import {Video,VideoOff,PhoneOff,Mic,MicOff,Copy,Send} from 'lucide-react'
import {makeCode,readCode} from './call'
import LiveSigns from './LiveSigns'
import {useApp} from './shared'
import './call.css'

const kinds={sign:'Possible sign',pose:'Quick pose',typed:'Typed',corrected:'Correction'}
function Caption({item}){
 return item?<><small>{kinds[item.kind]}</small><strong>{item.text}</strong></>:<small>Waiting for signs or text…</small>
}
export default function VideoCall(){
 const {notice}=useApp()
 const local=useRef(null),remote=useRef(null),current=useRef(null),codeBox=useRef(null)
 const [stage,setStage]=useState('ready'),[join,setJoin]=useState(false)
 const [code,setCode]=useState(''),[input,setInput]=useState(''),[error,report]=useState('')
 const [audio,setAudio]=useState(false),[camera,setCamera]=useState(true),[online,setOnline]=useState(true)
 const [mine,setMine]=useState(null),[theirs,setTheirs]=useState(null),[text,setText]=useState('')
 const [blocked,setBlocked]=useState(false)
 const live=stage==='live',ready=stage==='ready'
 function end(message=''){
  const job=current.current
  current.current=null
  if(job){
   clearTimeout(job.timeout)
   job.abort.abort()
   job.local?.getTracks().forEach(t=>t.stop())
   job.channel?.close()
   job.pc?.close()
  }
  if(local.current)local.current.srcObject=null
  if(remote.current)remote.current.srcObject=null
  setCode('');setInput('');setStage('ready');setCamera(true);setAudio(false)
  setMine(null);setTheirs(null);setText('');setBlocked(false);report(message)
 }
 useEffect(()=>{
  const exit=()=>end()
  window.addEventListener('pagehide',exit)
  return ()=>{window.removeEventListener('pagehide',exit);end()}
 },[])
 function publish(value,kind='typed',alternatives=[]){
  const channel=current.current?.channel
  const text=value.trim().slice(0,180)
  if(!text||channel?.readyState!=='open')return
  channel.send(JSON.stringify({kind,text}))
  setMine({kind,text,alternatives})
 }
 async function start(){
  if(current.current)return
  if(!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection)return report('Use the Android app, localhost or a secure HTTPS page in Chrome.')
  const job={abort:new AbortController()}
  const active=()=>current.current===job
  current.current=job
  report('');setStage('preparing')
  try{
   const offer=join?await readCode(input,'offer'):null
   if(!active())return
   const pc=job.pc=new RTCPeerConnection({iceServers:online?[{urls:'stun:stun.l.google.com:19302'}]:[]})
   if(offer)await pc.setRemoteDescription(offer)
   if(!active())return
   const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:360}},audio})
   if(!active()){stream.getTracks().forEach(t=>t.stop());return}
   job.local=stream
   local.current.srcObject=stream
   for(const track of stream.getTracks()){
    pc.addTrack(track,stream)
    track.onended=()=>{if(active())end('Media disconnected. Start a new call.')}
   }
   if(!offer&&!stream.getAudioTracks().length)pc.addTransceiver('audio',{direction:'recvonly'})
   const incoming=new MediaStream()
   remote.current.srcObject=incoming
   function receive(track){
    if(!track||incoming.getTrackById(track.id))return
    incoming.addTrack(track)
    remote.current.play().catch(()=>{if(active())setBlocked(true)})
   }
   pc.ontrack=e=>{if(active())receive(e.track)}
   if(offer)pc.getReceivers().forEach(r=>receive(r.track))
   function connect(channel){
    if(!active()||job.channel||channel.label!=='captions'){channel.close();return}
    job.channel=channel
    channel.onopen=()=>{
     if(!active())return
     clearTimeout(job.timeout)
     setStage('live');setCode('');setInput('');report('')
     remote.current.play().then(()=>{if(active())setBlocked(false)}).catch(()=>{if(active())setBlocked(true)})
    }
    channel.onmessage=({data})=>{
     if(!active()||typeof data!=='string'||data.length>1500)return
     try{
      const {kind,text}=JSON.parse(data)
      if(typeof kind==='string'&&Object.hasOwn(kinds,kind)&&typeof text==='string')setTheirs({kind,text:text.slice(0,180)})
     }catch{}
    }
    channel.onclose=()=>{if(active())end('The call ended.')}
   }
   if(offer)pc.ondatachannel=e=>connect(e.channel)
   else connect(pc.createDataChannel('captions'))
   pc.onconnectionstatechange=()=>{
    if(!active())return
    if(pc.connectionState==='failed')end('Could not connect directly. Try the same Wi-Fi or a different network.')
    if(pc.connectionState==='disconnected')report('Connection interrupted. Reconnecting…')
    if(pc.connectionState==='connected')report('')
   }
   const description=await makeCode(pc,job.abort.signal)
   if(!active()||job.channel?.readyState==='open')return
   setCode(description);setInput('');setStage(offer?'reply':'invite')
   job.timeout=setTimeout(()=>{if(active())end('Code expired. Start a new call.')},180000)
  }catch(e){
   if(!active())return
   end(e.name==='NotAllowedError'?'Allow camera access and any selected microphone access.':e.name==='NotFoundError'?'Camera or microphone unavailable. Try with microphone off.':e.message||'Unable to start the call.')
  }
 }
 async function finish(){
  const job=current.current
  try{
   const answer=await readCode(input,'answer')
   if(current.current!==job)return
   await job.pc.setRemoteDescription(answer)
   if(current.current===job&&job.channel.readyState!=='open'){report('');setStage('connecting')}
  }catch{if(current.current===job)report('Invalid reply. Paste the reply for this call and try again.')}
 }
 async function copy(){
  try{await navigator.clipboard.writeText(code);notice('Code copied')}
  catch{codeBox.current?.select();notice('Select and copy the full code.')}
 }
 function toggle(kind){
  const track=current.current.local.getTracks().find(t=>t.kind===kind)
  if(!track)return
  track.enabled=!track.enabled
  if(kind==='video')setCamera(track.enabled)
  else setAudio(track.enabled)
 }
 const paste=label=><textarea aria-label={label} placeholder={label} maxLength={50000} rows={3} value={input} onChange={e=>setInput(e.target.value)} spellCheck={false}/>
 return <div className="video-call">
  <div className="heading"><h1>Video call</h1><p>Talk face to face with live sign captions.</p></div>
  {error&&<p role="alert" className="warn">{error}</p>}
  <div className="split">
   <div className="panel">
    <div className={'call-stage '+(live?'connected':'')}>
     <video ref={remote} hidden={!live} aria-label="Other person" autoPlay playsInline/>
     <video ref={local} hidden={ready||!camera} aria-label="My camera" muted autoPlay playsInline className="mirror self"/>
     {ready&&<div className="call-intro"><Video/><h2>One-to-one call</h2><p>Connect two devices with SUTRA open on both.</p></div>}
     {!ready&&!camera&&<small>Camera off</small>}
    </div>
    {live&&<div className="their-caption" aria-live="polite"><Caption item={theirs}/></div>}
    {live&&blocked&&<button className="secondary" onClick={()=>remote.current.play().then(()=>setBlocked(false)).catch(()=>notice('Playback blocked. Check device settings.'))}>Play call</button>}
    {!ready&&<div className="row wrap controls">
     {current.current?.local&&<button className="secondary" onClick={()=>toggle('video')}>{camera?<VideoOff/>:<Video/>}{camera?'Camera off':'Camera on'}</button>}
     {!!current.current?.local?.getAudioTracks().length&&<button className="secondary" onClick={()=>toggle('audio')}>{audio?<MicOff/>:<Mic/>}{audio?'Mute':'Unmute'}</button>}
     <button className="primary hangup" onClick={()=>end()}><PhoneOff/>End call</button>
    </div>}
    {ready&&<><h3>How to connect</h3><ol><li>Create an invite and share the full code privately.</li><li>The other person taps Join call and sends back their reply code.</li><li>Paste their reply and tap Connect. Keep both call pages open.</li></ol></>}
   </div>
   <div className="panel setup">
    {ready&&<>
     <div className="tabs row"><button aria-pressed={!join} onClick={()=>{setJoin(false);report('');setInput('')}}>New call</button><button aria-pressed={join} onClick={()=>{setJoin(true);report('');setInput('')}}>Join call</button></div>
     {join&&paste('Paste invite code')}
     <label><input type="checkbox" checked={audio} onChange={e=>setAudio(e.target.checked)}/> Include microphone</label>
     <label><input type="checkbox" checked={online} onChange={e=>setOnline(e.target.checked)}/> Try across networks</label>
     <small>{online?'Uses Google STUN for network discovery. Some networks block direct calls.':'Use the same Wi-Fi on both devices.'} Share codes only with someone you trust. They contain connection details including network addresses.</small>
     <p>Creating a code starts your camera. When connected, SUTRA shares live video and automatic sign captions. Captions may be wrong. Calls and captions are not saved.</p>
     <button className="primary" disabled={join&&!input.trim()} onClick={start}><Video/>{join?'Create reply':'Create invite'}</button>
    </>}
    {stage==='preparing'&&<p role="status">Preparing camera and connection…</p>}
    {stage==='connecting'&&<p role="status">Connecting to the other person…</p>}
    {['invite','reply'].includes(stage)&&<>
     <h2>{join?'Send your reply':'Share your invite'}</h2>
     <small>Send the entire code privately. It expires after three minutes.</small>
     <textarea ref={codeBox} aria-label="My code" rows={3} readOnly value={code} onFocus={e=>e.target.select()}/>
     <button className="secondary" onClick={copy}><Copy/>Copy code</button>
     {join?<p role="status">Waiting for the caller to paste your reply…</p>:<>{paste('Paste reply code')}<button className="primary" disabled={!input.trim()} onClick={finish}>Connect</button></>}
    </>}
    {live&&<>
     <LiveSigns video={local} enabled={camera} publish={publish}/>
     {mine&&<div className="my-caption"><b>You sent</b><Caption item={mine}/>
      {!!mine.alternatives.length&&<><small>Correct this sign</small><div className="row wrap tokens">{mine.alternatives.map(w=><button key={w} onClick={()=>publish(w,'corrected')}>{w}</button>)}</div></>}
     </div>}
     <form onSubmit={e=>{e.preventDefault();publish(text);setText('')}}>
      <textarea aria-label="Type a caption" rows={2} placeholder="Type a caption…" maxLength={180} value={text} onChange={e=>setText(e.target.value)}/>
      <button className="primary" disabled={!text.trim()}><Send/>Send caption</button>
     </form>
    </>}
   </div>
  </div>
 </div>
}
