import React,{useState} from 'react'
import {ArrowRight,ArrowLeft,Check,ChevronRight,Trophy,Medal,RotateCcw} from 'lucide-react'
import {useApp,SignPlayer} from './shared'
import {courses,label,lookup,words,localVideos,signFor,alphabet} from './data'
import {SignMedia} from './SignMedia'
import {vocabulary} from './match'
import Reader from './Camera'

const all=courses.flatMap(c=>c.terms)
function Quiz(){
 const [round,start]=useState(0)
 const [ix,next]=useState(0),[answers,answer]=useState([])
 const questions=['hello','water','thank you','help','doctor','hungry','happy','good morning','sorry','home']
 const index=(new Date().getDate()+round+ix*3)%questions.length
 const options=[0,1,2].map(i=>questions[(index+i*4)%questions.length])
 const correct=(index+ix+round)%3
 const word=options[correct]
 const clip=lookup(word).clips[0]
 if(ix===3)return <div className="panel"><h2>Daily challenge • {answers.filter(Boolean).length}/3 correct</h2><p>{answers.every(Boolean)?'🏆 Perfect round!':'Review those signs in Greetings and Daily needs.'}</p><button className="secondary" onClick={()=>{next(0);answer([]);start(r=>r+1)}}><RotateCcw/>Try again</button></div>
 return <div className="panel quiz"><small>Daily challenge · {ix+1} of 3</small><h2>Which sign is this?</h2>
 <p>Watch the movement, then choose its meaning. Some clips include captions.</p>
 <SignMedia key={word} clip={clip} quiz/>
 <div className="row wrap">{options.map((w,i)=><button key={w} className="secondary" disabled={answers.length>ix} onClick={()=>answer([...answers,i===correct])}>{label(w)}</button>)}</div>
 {answers.length>ix&&<><p role="status">{answers[ix]?'Correct!':'The answer was '+label(word)+'.'}</p><button className="primary" onClick={()=>next(ix+1)}>{ix===2?'See score':'Next question'} <ArrowRight/></button></>}
 </div>
}
function Dictionary(){
 const [q,search]=useState(''),[filter,select]=useState('All signs'),[word,show]=useState('hello'),[limit,more]=useState(48)
 const list=filter==='Camera words'?vocabulary:filter==='Offline videos'?Object.keys(localVideos):filter==='Letters & numbers'?[...alphabet+'0123456789']:words
 const matches=list.filter(w=>w.includes(q.trim().toLowerCase()))
 const entry=filter==='Letters & numbers'?{word,spell:true}:signFor(word)
 return <div className="split directory">
  <div className="panel">
   <h2>Sign dictionary</h2>
   <div className="row wrap tokens">{['All signs','Offline videos','Camera words','Letters & numbers'].map(f=><button key={f} aria-pressed={filter===f} onClick={()=>{select(f);show(f==='Letters & numbers'?'a':'hello');more(48);search('')}}>{f}</button>)}</div>
   <input type="search" value={q} placeholder="Search for a sign" aria-label="Search for a sign" onChange={e=>{search(e.target.value);more(48)}}/>
   <small>{matches.length.toLocaleString('en-IN')} results · Select a sign to view it</small>
   <div className="row wrap tokens list">{matches.slice(0,limit).map(w=><button key={w} aria-pressed={word===w} onClick={()=>{show(w);if(innerWidth<791)document.querySelector('.directory .player')?.scrollIntoView({block:'center'})}}>{filter==='Letters & numbers'?w.toUpperCase():label(w)}</button>)}
   {matches.length>limit&&<button onClick={()=>more(limit+72)}>Show more</button>}</div>
  </div>
  <div className="panel"><SignPlayer text={word} entry={entry} key={filter+word}/></div>
 </div>
}
export default function Learn({directory}){
 const {done,progress}=useApp()
 const [view,change]=useState(directory?'Dictionary':'Lessons'),[lesson,select]=useState(null)
 const [at,set]=useState(0)
 const word=lesson?.terms[at]
 function finish(){
  if(!done.includes(word))progress(d=>[...d,word])
  if(at===lesson.terms.length-1)select(null)
  else set(at+1)
 }
 return <>
 <div className="heading"><h1>Learn ISL</h1><p>Explore Indian Sign Language with video lessons and practice.</p></div>
 <div className="tabs row wrap">{['Lessons','Dictionary','Daily quiz','Gesture practice'].map(t=><button aria-pressed={view===t} key={t} onClick={()=>{change(t);select(null)}}>{t}</button>)}</div>
 {view==='Dictionary'?<Dictionary/>:view==='Lessons'?<div className="split">
 {lesson?<div className="panel"><button className="link" onClick={()=>select(null)}><ArrowLeft/> All lessons</button>
 <h2>{lesson.title} • {at+1}/{lesson.terms.length}</h2><div className="row wrap tokens">{lesson.terms.map((w,i)=><button key={w} aria-pressed={i===at} onClick={()=>set(i)}>{label(w)} {done.includes(w)&&'✓'}</button>)}</div>
 <SignPlayer key={word} text={word}/>
 <button className="primary" onClick={finish}><Check/>{at===lesson.terms.length-1?'Complete lesson':'Mark done & continue'}</button>
 </div>:<div className="panel courses">{courses.map(c=><button className="row" key={c.title} onClick={()=>{select(c);set(Math.max(0,c.terms.findIndex(t=>!done.includes(t))))}}>
 <span>{c.emoji}</span><div><h3>{c.title}</h3><small>{c.level} · {c.terms.filter(w=>done.includes(w)).length}/{c.terms.length} completed</small></div><ChevronRight/></button>)}</div>}
 <div className="panel"><h2>Your progress</h2>
 <p>{done.length} of {all.length} videos marked complete</p><progress value={done.length} max={all.length} aria-label="Completed videos"/>
 <h3>Achievement badges</h3>{[[1,'First step'],[10,'Sign explorer'],[all.length,'Course complete']].map(([n,t])=><p key={n} className="row">{done.length>=n?<Trophy color="#a45912"/>:<Medal/>}{t} · {done.length>=n?'Earned':n+' completed'}</p>)}
 <button className="secondary" onClick={()=>change('Daily quiz')}>Try today’s quiz <ArrowRight/></button>
 <hr/><small>Video index by <a href="https://github.com/AI4Bharat/sign-language.ai4bharat.org/blob/master/docs/dictionary.md" target="_blank" rel="noreferrer">AI4Bharat</a>. With thanks to ISLRTC, Department of Empowerment of Persons with Disabilities, Ministry of Social Justice and Empowerment, Government of India, RKMVERI, WinVinaya and PM e-Vidya.</small>
 </div></div>:view==='Daily quiz'?<Quiz/>:<div className="panel quiz"><h2>Gesture practice</h2><p>Choose a word, letter or quick pose below. Feedback is experimental. Check the reference before practicing.</p><Reader practice/></div>}
 </>
}