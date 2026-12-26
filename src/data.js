import {personalSigns} from './personal.js'
import dictionary from './dictionary.json' with {type:'json'}
import clipsByName from './clips.json' with {type:'json'}
import motionList from './motions.json' with {type:'json'}
export const localVideos=clipsByName
const motions=new Set(motionList.map(row=>row[0]))
export const words=[...new Set([...Object.keys(dictionary),...Object.keys(clipsByName),...motions])].sort()
export const alphabet='abcdefghijklmnopqrstuvwxyz'
export function signFor(word){
 const [id,source]=Object.hasOwn(dictionary,word)?dictionary[word]:[]
 const video=Object.hasOwn(clipsByName,word)?clipsByName[word]:null
 const motion=motions.has(word)
 return (id||video||motion)?{word,id,source,video,motion}:null
}
export const phrases=[
  ['👋','Hello!'],['🙏','Thank you'],['💧','I need water'],['🍲','I am hungry'],
  ['🆘','I need help'],['🩺','I need a doctor'],['😊','I am happy'],['🏠','I want to go home'],
  ['🌞','Good morning'],['🌙','Good night'],['🙋','How are you?'],['👌','I am fine'],
  ['👍','Yes'],['👎','No'],['🤔',"I don't understand"],['🫶','Sorry'],
  ['🚰','I am thirsty'],['🛑','Stop'],['💬','What is your name?'],['✨','Goodbye']
]
export const courses=[
 {title:'Greetings',level:'Beginner',emoji:'👋',terms:['hello','thank you','good morning','good night','sorry','please','goodbye']},
 {title:'Alphabet',level:'Beginner',emoji:'🔤',terms:['a-z','a-d','e-h','i-l','m-p','q-t','u-x','y-z']},
 {title:'Numbers',level:'Beginner',emoji:'🔢',terms:['1-5','6-10','numbers']},
 {title:'Daily needs',level:'Intermediate',emoji:'💧',terms:['i','need','water','hungry','food','thirsty','help','doctor','home','happy']},
 {title:'Conversations',level:'Intermediate',emoji:'💬',terms:['yes','no','how are you','i am fine','what is your name','i understand',"i don't understand",'i want to learn isl']},
 {title:'Longer sentences',level:'Advanced',emoji:'🎓',terms:['i went out with my friends',"i went to my friend's marriage function",'please come to the office early','i came by bike with my uncle']}
]
export const gestures={
  Open_Palm:['🖐️','Open palm','Hello'],
  Thumb_Up:['👍','Thumb up','Yes'],
  Thumb_Down:['👎','Thumb down','No'],
  Closed_Fist:['✊','Closed fist','Stop'],
  Victory:['✌️','V shape','Peace'],
  Pointing_Up:['☝️','Index up','One'],
  ILoveYou:['🤟','Three fingers','I love you']
}
const aliases={mujhe:'i',mujhey:'i',mujko:'i',chahiye:'need',chaiye:'need',bhook:'hungry',bhukh:'hungry',ghar:'home',khana:'food',haan:'yes',nahi:'no',shukriya:'thank you',pyaar:'love','धन्यवाद जी':'thank you','चाहिये':'need','आप':'you','तुम':'you','प्यार':'love','स्कूल':'school','चाय':'tea','दूध':'milk','सुप्रभात':'good morning','शुभ रात्रि':'good night',hi:'hello',hey:'hello',thanks:'thank you',bye:'goodbye',one:'1-5',
 namaste:'hello',paani:'water',pani:'water',madad:'help',dhanyavad:'thank you',
 'नमस्ते':'hello','हेलो':'hello','हैलो':'hello','धन्यवाद':'thank you','शुक्रिया':'thank you',
 'मुझे':'i','मैं':'i','पानी':'water','चाहिए':'need','मदद':'help','डॉक्टर':'doctor','भूख':'hungry','घर':'home',
 'हाँ':'yes','हां':'yes','नहीं':'no','खुश':'happy','खाना':'food','माफ़':'sorry','जाना':'go'}
const filler=new Set(['to','a','the','an','is','am','are','हूँ','हूं','है','लगी','hai','lagi','toh'])
export function lookup(input) {
  const custom=personalSigns().find(item=>item.word===input.toLowerCase().trim().replace(/\s+/g,' '))
  if(custom)return {clips:[{word:custom.word,personal:custom.frames,motion:true}],missing:[]}
  const clean=input.toLowerCase().replace(/[०-९]/g,d=>String(d.charCodeAt(0)-2406)).replaceAll('’',"'").replace(/[^a-z0-9'\u0900-\u0963\u0966-\u097f-]+/g,' ').trim()
  if(/^letter [a-z]$/.test(clean))return {clips:[{word:clean.at(-1),spell:true}],missing:[]}
  const words=clean?clean.split(' '):[]
  const clips=[],missing=[]
  for(let n=0; n<words.length;) {
    let found=false
    for(let size=Math.min(17,words.length-n);size>0;size--){
      const original=words.slice(n,n+size).join(' ')
      let word=Object.hasOwn(aliases,original)?aliases[original]:original
      if (size===1 && words.length>1 && filler.has(word)) continue
      const direct=signFor(word)
      if(word==='0')clips.push(signFor('zero'))
      else if(/^[0-9]+$/.test(word)||(/^[a-z]$/.test(word)&&word!=='i'))clips.push({word,spell:true})
      else if(direct)clips.push(direct)
      else continue
      found=true
      n+=size
      break
    }
    if(!found){
      if(!filler.has(words[n])){
        missing.push(words[n])
        if(/^[a-z0-9'-]+$/.test(words[n]))clips.push({word:words[n],spell:true})
      }
      n++
    }
  }
  return {clips,missing}
}
export const label=word=>word.length===3 && word[1]==='-'?word.toUpperCase():word[0].toUpperCase()+word.slice(1).replace(/\bisl\b/g,'ISL')
export function makeFilter(){
  let previous='', count=0, last='', empty=0
  return (name,score,frames=4)=>{
    if(!Object.hasOwn(gestures,name)||score<0.65){
      if(++empty>=frames)last=''
      count=0
      return null
    }
    empty=0
    count=previous===name?count+1:1
    previous=name
    if(count<frames || last===name)return null
    last=name
    return gestures[name][2]
  }
}
