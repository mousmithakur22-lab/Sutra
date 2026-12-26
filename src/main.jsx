import {asset} from './asset.js'
import React,{useState,useRef,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {Home,ArrowRight,ArrowUpRight,BookOpen,History,Bookmark,Settings,Hand,ScanLine,Mic,Video,Volume2,MessagesSquare,Send,ChevronRight,X,Type,Repeat2,Check,GraduationCap} from 'lucide-react'
import {Context,useApp,Actions,SignPlayer,MicButton,Btn,go} from './shared'
import {phrases} from './data'
import Reader from './Camera'
import Learn from './Learn'
import VideoCall from './VideoCall'
import './style.css'
import './signs.css'

const tools=[
 ['camera',Hand,'Sign to Text','Turn gestures into words','violet'],
 ['text',Type,'Text to Sign','See your words in ISL','mint'],
 ['voice',Mic,'Voice to Sign','Speak to see signs','peach'],
 ['video',Video,'Video to Text','Recognize recorded gestures','blue']
]
const nav=[['home',Home,'Home'],['translate',Repeat2,'Translate'],['learn',BookOpen,'Learn ISL'],['history',History,'History'],['saved',Bookmark,'Saved']]

function useStored(key,initial){
 const [value,set]=useState(()=>{try{return JSON.parse(localStorage.getItem('sutra.'+key))??initial}catch{return initial}})
 useEffect(()=>{try{localStorage.setItem('sutra.'+key,JSON.stringify(value))}catch{document.getElementById('storage').hidden=false}},[value,key])
 return [value,set]
}
function Header({page}){
 const {modal,settings}=useApp()
 return <header><div className="container head">
  <a className="brand" href="#home"><img width="44" src={asset('flower.svg')} alt=""/>SUTRA</a>
  <nav aria-label="Main">{nav.map(([url,Icon,name])=><a key={url} href={'#'+url} aria-current={page===url?'page':undefined}><Icon/>{name}</a>)}</nav>
  <div className="row account"><Btn icon={Settings} title="Settings" onClick={()=>modal('settings')}/><button className="avatar" aria-label="My profile" onClick={()=>modal('profile')}>{settings.name?settings.name[0].toUpperCase():<img src={asset('avatar.svg')} alt=""/>}</button></div>
 </div></header>
}
function Board({all=false}){
 const {speak,add,showSigns}=useApp()
 return <div className="grid phrases">{phrases.slice(0,all?phrases.length:8).map(([emoji,text])=><button className="tile row" key={text} onClick={()=>{add(text,'Quick phrase');speak(text);showSigns(text)}}><span aria-hidden="true">{emoji}</span>{text}<Volume2/></button>)}</div>
}
function Landing(){
 const {settings,done}=useApp()
 return <>
 <section className="hero">
  <div className="hero-copy">
   <h1>{settings.name?<>Hello, <em>{settings.name}!</em></>:<>Welcome to <em>SUTRA!</em></>}</h1>
   <p>Beyond Words. Connected by Understanding.</p>
   <a className="primary" href="#chat"><MessagesSquare/>Start live conversation<ArrowRight/></a>
   <a className="link call-link" href="#call"><Video/>Video call with captions</a>
  </div>
  <div className="art" aria-hidden="true"><img src={asset('bloom.svg')} alt=""/><img src={asset('flower.svg')} alt=""/></div>
 </section>
 <section><div className="section-title"><h2>Communication tools</h2></div>
 <div className="grid tools">{tools.map(([url,Icon,name,description,tint])=><a href={'#translate/'+url} className={'tile '+tint} key={url}>
  <div className="row between"><span className="tool-icon"><Icon/></span><ArrowUpRight className="arrow"/></div>
  <h3>{name}</h3><p>{description}</p></a>)}</div></section>
 <section><div className="section-title"><h2>Quick phrases</h2><a href="#phrases">View all <ChevronRight/></a></div><Board/></section>
 <a className="learn-bar row" href="#learn"><span className="tool-icon"><GraduationCap/></span><div><h3>Learn Indian Sign Language</h3><p>{done.length?done.length+' lessons completed • Keep practicing':'Start with greetings, the alphabet and numbers.'}</p></div><span className="end row">{done.length?'Continue':'Start learning'} <ArrowRight/></span></a>
 </>
}
export function Heading({title,lead}){
 return <div className="heading"><h1>{title}</h1>{lead&&<p>{lead}</p>}</div>
}
function Translate({mode}){
 const [text,set]=useState(''),[result,show]=useState('')
 const {add,speak}=useApp()
 const camera=mode==='camera'||mode==='video'
 function submit(value,voice=false){
  value=value.trim()
  if(!value)return
  if(voice)speak(value)
  else {show(value);requestAnimationFrame(()=>{if(innerWidth<791)document.querySelector('.player')?.scrollIntoView({block:'center'})})}
  add(value,voice?'Text to Voice':tools.find(t=>t[0]===mode)[2])
 }
 function recognize(word,letter){set(t=>(t+(letter?'':' ')+word).trim().slice(0,500));show('')}
 return <>
  <Heading title="Translate" lead="Choose how you want to communicate."/>
  <div className="tabs row wrap">{tools.map(([url,Icon,title])=><a key={url} aria-current={mode===url?'page':undefined} href={'#translate/'+url}><Icon/>{title}</a>)}</div>
  <div className="split">
    {camera&&<div className="panel"><h2>{mode==='video'?'Analyze a video':'Live gestures'}</h2><Reader upload={mode==='video'} onWord={recognize}/></div>}
    <div className="panel">
     <div className="row between"><h2>{camera?'Your message':mode==='voice'?'Speak or type':'Enter your message'}</h2><button className="link" disabled={!text} onClick={()=>{set('');show('')}}>Clear</button></div>
     {mode==='voice'&&<small>Your browser may send speech to its online recognition service.</small>}
     <textarea rows="5" value={text} maxLength={500} placeholder={camera?'Recognized gestures will appear here…':'Try “I need water”'} aria-label="Message" onChange={e=>{set(e.target.value);show('')}}/>
     <div className="row wrap">
      {mode==='voice'&&<MicButton onText={v=>{set(v);submit(v)}}/>}
      <button className="primary" disabled={!text.trim()} onClick={()=>submit(text)}><Hand/>Show signs</button>
      <button className="secondary" disabled={!text.trim()} onClick={()=>submit(text,true)}><Volume2/>Speak</button>
     </div>
     {!camera&&<><h4>Try a phrase</h4><div className="row wrap tokens">{phrases.slice(0,6).map(([e,v])=><button key={v} onClick={()=>{set(v);submit(v)}}>{e} {v}</button>)}</div></>}
     {text.trim()&&<div className="message row between"><strong>{text}</strong><Actions text={text.trim()} signs={false}/></div>}
     {camera&&result&&<SignPlayer text={result} key={result}/>}
    </div>
    {!camera&&<div className="panel"><div className="row between wrap"><h2>Indian Sign Language</h2><a className="link" href="#learn/dictionary">Browse signs</a></div>{result?<SignPlayer text={result} key={result}/>:<Empty title="Your signs will appear here" lead="Choose a phrase or type a word to see its sign."/>}</div>}
  </div>
 </>
}
function Empty({title,lead}){
 return <div className="empty"><img alt="" width="85" src={asset('flower.svg')}/><h3>{title}</h3><p>{lead}</p></div>
}
function Chat(){
 const {messages,add,settings,speak,session,newSession,showSigns}=useApp()
 const [who,switchUser]=useState('A'),[camera,toggle]=useState(false),[text,set]=useState('')
 const list=messages.filter(m=>m.session===session).reverse()
 const log=useRef()
 useEffect(()=>{log.current.scrollTop=log.current.scrollHeight},[messages,session])
 function send(){
   const msg=text.trim()
   if(!msg)return
   add(msg,'Person '+who,session)
   if(settings.auto&&who==='A')speak(msg)
   if(settings.auto&&who==='B')showSigns(msg)
   set('');switchUser(who==='A'?'B':'A');toggle(false)
 }
 return <>
 <Heading title="Live conversation" lead="Share this device and take turns. Person A can sign or type. Person B can speak or type."/>
 <div className="tabs row"><a href="#call"><Video/>Video call with captions</a></div>
 <div className="split chat">
 <div className="panel">
  <div className="row between"><h2>Conversation</h2><button className="link" disabled={!list.length} onClick={()=>{newSession(Date.now());set('');switchUser('A');toggle(false)}}>New chat</button></div>
  <div className="log" ref={log} role="log">{list.length?list.map(m=><div key={m.id} className={'bubble '+(m.type.endsWith('B')?'right':'')}><small>{m.type}</small><h3>{m.text}</h3><Actions text={m.text}/></div>):<Empty title="Ready to talk" lead="Send a message or choose a quick phrase."/>}</div>
 </div>
 <div className="panel">
 <div className="tabs row">{['A','B'].map(id=><button key={id} aria-pressed={who===id} onClick={()=>{switchUser(id);toggle(false)}}>Person {id}</button>)}</div>
 {who==='A'?<button className="secondary" onClick={()=>toggle(!camera)}><Hand/>{camera?'Hide camera':'Use gestures'}</button>:<><MicButton onText={v=>set(v)}/><small> Speech recognition may use an online service.</small></>}
 {camera&&<Reader onWord={(word,letter)=>set(t=>(t+(letter?'':' ')+word).trim().slice(0,500))}/>}
 <textarea aria-label="Chat message" placeholder="Type a message…" rows={3} maxLength={500} value={text} onChange={e=>set(e.target.value)}/>
 <button className="primary" disabled={!text.trim()} onClick={send}><Send/>Send as {who}</button>
 <h4>Quick phrases</h4><div className="row wrap tokens">{phrases.slice(0,8).map(([emoji,v])=><button key={v} onClick={()=>set(v)}>{emoji} {v}</button>)}</div>
 </div></div></>
}
function Library({bookmarks}){
 const {messages,setMessages,saved}=useApp()
 const [q,search]=useState(''),[filter,choose]=useState('all')
 const list=bookmarks?saved.map(text=>({text,id:text})):messages
 const filtered=list.filter(m=>m.text.toLowerCase().includes(q.trim().toLowerCase())&&(filter==='all'||String(m.session)===filter))
 return <>
  <Heading title={bookmarks?'Saved messages':'History'} lead={bookmarks?'Play your bookmarks or view their signs.':'Your last 300 messages stay in this browser.'}/>
  <div className="row wrap"><input className="search" type="search" placeholder="Search messages" aria-label="Search messages" value={q} onChange={e=>search(e.target.value)}/>
  {!bookmarks&&<select aria-label="Filter by chat" value={filter} onChange={e=>choose(e.target.value)}><option value="all">All messages</option>{[...new Set(messages.map(m=>m.session).filter(Boolean))].map(id=><option key={id} value={id}>Chat • {new Date(id).toLocaleString()}</option>)}</select>}</div>
  <div className="panel library">{filtered.map(m=><div key={m.id} className="row message between"><div>{m.type&&<small>{m.type} · {new Date(m.time).toLocaleString()}</small>}<h3>{m.text}</h3></div><Actions text={m.text} onDelete={bookmarks?undefined:()=>setMessages(l=>l.filter(x=>x.id!==m.id))}/></div>)}
  {!filtered.length&&<Empty title={list.length?'No matching messages':bookmarks?'No saved messages yet':'Your history is empty'} lead={list.length?'Try a different search.':bookmarks?'Select the bookmark icon on a message to keep it here.':'Try a quick phrase or start a conversation.'}/>}</div>
 </>
}
function Dialog({type,sign}){
 const {modal,settings,setSettings,done,saved}=useApp()
 const ref=useRef()
 useEffect(()=>{const d=ref.current;d.showModal();return()=>d.close()},[])
 const set=opts=>setSettings(s=>({...s,...opts}))
 return <dialog ref={ref} aria-label={type} onCancel={()=>modal('')} onClick={e=>{if(e.target===ref.current)modal('')}}>
 <div className="panel"><div className="row between"><h2>{{settings:'Settings',sign:'Indian Sign Language',profile:'My profile'}[type]}</h2><Btn icon={X} title="Close" onClick={()=>modal('')}/></div>
 {type==='sign'?<><h3>{sign}</h3><SignPlayer text={sign}/></>:type==='settings'?<>
 <label>Speech language<select value={settings.lang} onChange={e=>set({lang:e.target.value})}><option value="en-IN">English (India)</option><option value="hi-IN">Hindi (India)</option><option value="en-US">English (US)</option></select></label>
 <label>Voice speed • {settings.rate}× <input type="range" min=".5" max="1.5" step=".1" value={settings.rate} onChange={e=>set({rate:Number(e.target.value)})}/></label>
 <label><input type="checkbox" checked={settings.large} onChange={e=>set({large:e.target.checked})}/> Larger text</label>
 <label><input type="checkbox" checked={settings.auto} onChange={e=>set({auto:e.target.checked})}/> Automatically speak A’s messages and show ISL for B in live chat</label>
 <p>Speech languages depend on your device. Voice input may be processed online. Video recognition runs locally.</p>
 <button className="secondary" onClick={()=>{modal('');go('translate/voice')}}>Try voice input</button>
 </>:<>
 <label>Display name<input placeholder="Your name" value={settings.name} maxLength={16} onChange={e=>set({name:e.target.value})}/></label>
 <p>{done.length} lessons completed · {saved.length} saved messages</p>
 <p>Your profile and messages are stored in this browser. Other people using this browser may see them.</p>
 <button className="primary" onClick={()=>modal('')}><Check/>Done</button>
 </>}</div></dialog>
}
function App(){
 const [path,setPath]=useState(location.hash)
 const [page,part]=path.slice(1).split('/')
 const [type,modal]=useState(''),[sign,setSign]=useState(''),[toast,msg]=useState('')
 const timer=useRef()
 const [settings,setSettings]=useStored('settings',{lang:'en-IN',rate:1,large:false,name:'',auto:false})
 const [done,progress]=useStored('lessons',[])
 const [messages,setMessages]=useStored('history',[])
 const [saved,setSaved]=useStored('saved',[])
 const [session,newSession]=useStored('session',Date.now())
 useEffect(()=>{
  const change=()=>{setPath(location.hash);modal('');window.speechSynthesis?.cancel();window.scrollTo(0,0)}
  window.addEventListener('hashchange',change)
  return ()=>window.removeEventListener('hashchange',change)
 },[])
 useEffect(()=>{document.documentElement.classList.toggle('large',settings.large)},[settings.large])
 function notice(t){clearTimeout(timer.current);msg(t);timer.current=setTimeout(()=>msg(''),3500)}
 function speak(text){
   if(navigator.userAgent.includes('SutraAndroid/')){
     const lang=/[\u0900-\u097f]/.test(text)?'hi-IN':settings.lang
     const ok=window.prompt('sutra-voice',JSON.stringify({lang,text,rate:settings.rate}))
     return notice(ok?text:'Voice unavailable. Check Android text-to-speech settings.')
   }
   if(!window.speechSynthesis)return notice('Voice playback is unavailable on this device.')
   speechSynthesis.cancel()
   const u=new SpeechSynthesisUtterance(text)
   u.rate=settings.rate;u.lang=/[\u0900-\u097f]/.test(text)?'hi-IN':settings.lang
   u.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))notice('Voice unavailable. Check your device’s speech settings.')}
   speechSynthesis.speak(u);notice(text)
 }
 function save(text){
  setSaved(s=>s.includes(text)?s.filter(t=>t!==text):[text,...s])
  notice(saved.includes(text)?'Bookmark removed':'Message saved')
 }
 function add(text,type,session){
  setMessages(l=>[{text,type,session,time:Date.now(),id:crypto.randomUUID()},...l].slice(0,300))
 }
 const mode=tools.some(t=>t[0]===part)?part:'camera'
 return <Context.Provider value={{settings,setSettings,modal,notice,add,speak,save,messages,setMessages,saved,done,progress,session,newSession,showSigns:t=>{setSign(t);modal('sign')}}}>
  <a className="skip" href="#main" onClick={e=>{e.preventDefault();document.getElementById('main').focus()}}>Skip navigation</a>
  <Header page={page||'home'}/><div role="alert" id="storage" hidden>Browser storage unavailable. Changes may be lost on reload.</div>
  <main className="container" id="main" tabIndex="-1">
   {page==='call'?<VideoCall/>:page==='chat'?<Chat/>:page==='translate'?<Translate mode={mode} key={mode}/>:page==='learn'?<Learn key={part} directory={part==='dictionary'}/>:page==='saved'||page==='history'?<Library key={page} bookmarks={page==='saved'}/>:page==='phrases'?<><Heading title="Quick phrases" lead="Tap a message to play it aloud and see its signs."/><Board all/></>:<Landing/>}
  </main>
  {type&&<Dialog type={type} sign={sign}/>}
  <div role="status" className={'toast '+(toast?'shown':'')}>{toast}</div>
 </Context.Provider>
}
createRoot(document.getElementById('root')).render(<App/>)
