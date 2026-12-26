const key='sutra.personalSigns'
export function personalSigns(){
 try{return JSON.parse(localStorage.getItem(key))||[]}catch{return []}
}
export function savePersonal(name,frames){
 const word=name.trim().replace(/\s+/g,' ').toLowerCase()
 if(!word)throw Error('Enter a name first.')
 const current=personalSigns()
 if(current.some(item=>item.word===word))throw Error('This label exists. Remove the old example before replacing it.')
 const compact=frames.filter(f=>f.length).map(f=>f.map(hand=>hand.map(p=>p.map(n=>Math.round(n*1000)/1000))))
 if(compact.length<3)throw Error('Try again with your hands visible.')
 const entries=[...current,{word,frames:compact}]
 try{localStorage.setItem(key,JSON.stringify(entries))}catch{throw Error('Storage full or unavailable. Remove an older example and retry.')}
 return entries
}
export function removePersonal(word){
 const entries=personalSigns().filter(sample=>sample.word!==word)
 localStorage.setItem(key,JSON.stringify(entries))
 return entries
}