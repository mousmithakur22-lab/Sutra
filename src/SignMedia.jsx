import {asset} from './asset.js'
import React,{useEffect,useState,useRef} from 'react'
import {ExternalLink,Pause,Play} from 'lucide-react'
import {alphabet,label} from './data'
import {loadMotions} from './match'

const fingers=[[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[17,0]]
export function HandLines({hands}){
 return <svg className="handlines" viewBox="0 0 640 360" preserveAspectRatio="none" aria-hidden="true">{hands.map((hand,index)=>{
  const xy=i=>[hand[i][0]*640,hand[i][1]*360]
  return <g key={index} stroke={index?'#008568':'#7132c9'} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
   <polygon fill={index?'#bbefdc':'#dac5ff'} points={[0,5,9,13,17].map(xy).join(' ')}/>
   {fingers.map((ids,j)=><polyline key={j} fill="none" points={ids.map(xy).join(' ')}/>)}
   {hand.map((p,i)=><circle key={i} cx={xy(i)[0]} cy={xy(i)[1]} r={i%4===0?4:2.2} fill="white" strokeWidth="2"/>)}
  </g>
 })}</svg>
}
function Motion({word,personal}){
 const [session,set]=useState(null),[frame,show]=useState(0),[playing,play]=useState(true)
 useEffect(()=>{
  if(personal){set(personal);return}
  let active=true
  loadMotions().then(bank=>{
   if(!active)return
   const sample=bank.find(x=>x.word===word)
   set(sample?.frames.filter(f=>f.length)||[])
  }).catch(()=>active&&set([]))
  return ()=>{active=false}
 },[word,personal])
 useEffect(()=>{
  if(!playing||!session?.length)return
  const id=setInterval(()=>show(i=>(i+1)%session.length),160)
  return ()=>clearInterval(id)
 },[playing,session])
 if(!session?.length)return <p>{session?'Motion unavailable. Try fingerspelling.':'Loading movement…'}</p>
 return <><div className="motion"><HandLines hands={session[frame]}/></div>
 <div className="row"><button className="icon" aria-label={playing?'Pause':'Play'} onClick={()=>play(!playing)}>{playing?<Pause/>:<Play/>}</button>
 <input type="range" value={frame} aria-label="Frame" min={0} max={session.length-1} onChange={e=>{play(false);show(+e.target.value)}}/></div>
 <small>{personal?'Your saved movement':'ISL500 hand tracking'} • Approximate motion only. Face, body and some hand positions are missing.</small></>
}
function Spelling({word}){
 let chars=word.replace(/[^a-z0-9]/g,'')
 if(['a-z','a-d','e-h','i-l','m-p','q-t','u-x','y-z'].includes(word))chars=alphabet.slice(alphabet.indexOf(word[0]),alphabet.indexOf(word[2])+1)
 if(word==='1-5')chars='12345'
 if(word==='6-10')chars='678910'
 if(word==='numbers')chars='0123456789'
 return <div className="spell"><small>{/^\d+$/.test(chars)?'ISL digits • Shown individually':'ISL fingerspelling • Letter by letter'}</small>
 <div className={'letter-grid '+(chars.length===1?'single':'')}>{[...chars].map((char,i)=><figure key={i}>
 {char==='0'?<video src={asset('signs/zero.webm')} muted autoPlay playsInline loop controls/>:<img loading="lazy" src={asset('signs/')+char+'.png'} alt={'ISL '+char.toUpperCase()}/>}
 <figcaption>{char.toUpperCase()}</figcaption></figure>)}</div>
 <small>ISLRTC educational references via SignBridge</small></div>
}
export function SignMedia({clip,quiz=false}){
 const {word,id,source,video,motion}=clip
 const sheet=['a-z','a-d','e-h','i-l','m-p','q-t','u-x','y-z','1-5','6-10','numbers'].includes(word)
 const views=[video&&'Video',!video&&motion&&'Motion',sheet&&'Chart',id&&'Online',!sheet&&!clip.personal&&'Spell'].filter(Boolean)
 const [view,set]=useState(views[0]),[error,report]=useState(false)
 const player=useRef(null)
 return <div className="sign-media">
  {!quiz&&<div className="row between wrap"><strong>{label(word)}</strong>{views.length>1&&<div className="row tight media-switch">{views.map(v=><button key={v} aria-pressed={view===v} onClick={()=>{report(false);set(v)}}>{v}</button>)}</div>}</div>}
  {view==='Video'&&<><video ref={player} className="local-clip" src={asset('signs/')+video} aria-label={quiz?'Quiz sign':word+' in ISL'} playsInline autoPlay muted controls loop onError={()=>{report(true);set(id?'Online':'Spell')}}/>
   <div className="row between"><small>ISLRTC • Offline video</small><button className="link" onClick={()=>{const v=player.current;v.currentTime=0;v.play().catch(()=>report(true))}}>Replay</button></div></>}
  {view==='Motion'&&<Motion word={word} personal={clip.personal}/>}
  {view==='Online'&&<><iframe title={quiz?'Quiz sign':'ISL demonstration for '+word} src={'https://www.youtube-nocookie.com/embed/'+id+'?rel=0&playsinline=1&autoplay=1&mute=1'} allowFullScreen allow="autoplay; encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin"/>
    <a href={'https://www.youtube.com/watch?v='+id} target="_blank" rel="noreferrer">Open {source} video on YouTube <ExternalLink/></a>
    {!quiz&&<small>If the video is blank, use {sheet?'Chart':'Spell'} for offline diagrams.</small>}</>}
  {(view==='Spell'||view==='Chart')&&<Spelling word={word}/>}
  {error&&<small role="status">Could not play this video. Choose another view.</small>}
 </div>
}
