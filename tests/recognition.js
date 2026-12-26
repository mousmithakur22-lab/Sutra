import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {decodeMotions,match,vocabulary} from '../src/match.js'
import assert from 'node:assert/strict'
const bank=decodeMotions(readFileSync('public/models/motion.bin').buffer)
console.log(bank.length,vocabulary.length)
assert.deepEqual(match([[],[]],bank),[])
for(const w of ['water','hello','happy','thank you','help']){
 const example=bank.find(v=>v.word===w)
 if(example)assert.equal(match(example.frames,bank)[0],w)
}
const held=JSON.parse(readFileSync(join(tmpdir(),'sutra-held.json')))
let first=0,top=0
for(const [word,frames] of held){
 const result=match(frames,bank)
 if(result[0]===word)first++
 if(result.includes(word))top++
}
console.log({first,top,total:held.length})
