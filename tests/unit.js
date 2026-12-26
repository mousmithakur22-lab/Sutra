import {test} from 'node:test'
import assert from 'node:assert/strict'
import {makeFilter,lookup,phrases,courses} from '../src/data.js'
import {closestWords,decodeMotions,match,vocabulary} from '../src/match.js'
import {readFileSync} from 'node:fs'
test('bounded heap matches a stable full sort, including ties at the cutoff',()=>{
 for(const n of [0,1,4,5,6,30,535]){
  const scores=new Map(Array.from({length:n},(_,i)=>['word '+i,(i*13+7)%19]))
  for(const k of [0,1,2,5,8]){
   const expected=[...scores].sort((a,b)=>a[1]-b[1]).slice(0,k).map(([word])=>word)
   assert.deepEqual(closestWords(scores,k),expected)
  }
 }
})
test('the same word has one suggestion across recordings and spacing variants',()=>{
 const bank=decodeMotions(readFileSync(new URL('../public/models/motion.bin',import.meta.url)).buffer)
 assert.equal(new Set(vocabulary.map(w=>w.replaceAll(' ',''))).size,vocabulary.length)
 const samples=bank.filter(s=>s.word==='thank you')
 assert.ok(samples.length>=2)
 for(const sample of samples){
  const results=match(sample.frames,bank)
  assert.equal(results[0],'thank you')
  assert.equal(results.filter(w=>w.replaceAll(' ','')==='thankyou').length,1)
 }
 assert.deepEqual(match([[],[],[]],bank),[])
})
test('lessons and quick phrases have video IDs',()=>{
 for(const text of [...courses.flatMap(c=>c.terms),...phrases.map(p=>p[1])]){
  const {clips,missing}=lookup(text)
  assert.ok(clips.length,text)
  assert.deepEqual(missing,[],text)
  for(const clip of clips)assert.match(clip.id,/^[\w-]{11}$/)
 }
})
test('dictionary prioritizes phrases and flags unknown terms',()=>{
 assert.deepEqual(lookup('Thank you!').clips.map(c=>c.word),['thank you'])
 assert.deepEqual(lookup('I need water.').clips.map(c=>c.word),['i','need','water'])
 assert.deepEqual(lookup('मुझे पानी चाहिए।').clips.map(c=>c.word),['i','water','need'])
 assert.deepEqual(lookup('unknownzz constructor').missing,['unknownzz','constructor'])
})
test('reject uncertain frames and suppress held poses',()=>{
 const pose=makeFilter()
 for(let i=0;i<5;i++)assert.equal(pose('Thumb_Up',.5),null)
 for(let i=0;i<8;i++)assert.equal(pose('Thumb_Up',.92),i===3?'Yes':null)
 for(let i=0;i<4;i++)pose()
 for(let i=0;i<4;i++)assert.equal(pose('Thumb_Up',.92),i===3?'Yes':null)
})
