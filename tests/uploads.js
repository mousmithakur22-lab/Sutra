import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {preview} from 'vite'
import {existsSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'

const server=await preview({preview:{host:'127.0.0.1',port:4197}})
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const p=await browser.newPage({viewport:{width:390,height:844}})
 p.setDefaultTimeout(70000)
 const errors=[]
 p.on('pageerror',err=>errors.push(err.message))
 await p.route('https://**',r=>r.abort())
 await p.goto(server.resolvedUrls.local[0]+'#translate/video')
 const file=p.locator('input[type=file]')
 const video=p.locator('.screen video')
 const samples=['help','hello','water','thank-you','happy','i']
 const sources=new Set()
 const results=new Set()
 for(const word of samples){
   const mp4=join(tmpdir(),'sutra-isl',word[0].toUpperCase()+word.slice(1)+'.mp4')
   const path=word==='help'&&existsSync(mp4)?mp4:'public/signs/'+word+'.webm'
   const [picker]=await Promise.all([p.waitForEvent('filechooser'),p.getByRole('button',{name:'Choose video'}).click()])
   await picker.setFiles(path)
   await p.locator('.reader p').filter({hasText:/Opening|Converting|Video ready|Matching|Could not/}).waitFor()
   assert.equal(await p.locator('.matches').count(),0)
   await p.waitForFunction(()=>document.querySelector('.reader p')?.textContent.match(/Select the word|No clear|Unable|Could not|stalled/))
   const choices=await p.locator('.matches .secondary').allTextContents()
   console.log(path,await p.locator('.reader p').innerText(),choices)
   assert.ok(choices.length)
   assert.equal(new Set(choices.map(x=>x.toLowerCase().replaceAll(' ',''))).size,choices.length)
   results.add(choices.join('|'))
   await p.waitForFunction(()=>{const v=document.querySelector('.screen video');return v.controls&&!v.seeking&&v.readyState>=2})
   assert.ok(await video.isVisible())
   const info=await video.evaluate(v=>{
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
    ctx.drawImage(v,0,0,32,24)
    const pixels=ctx.getImageData(0,0,32,24).data
    return {src:v.src,visible:pixels.some((x,i)=>i%4!==3&&x>64)}
   })
   assert.ok(info.visible,'black preview for '+word)
   sources.add(info.src)
   if(word==='help'){
    await p.screenshot({path:'tests/upload-preview.png',fullPage:true})
    await p.getByRole('button',{name:'Replay',exact:true}).click()
    await p.waitForFunction(()=>{const v=document.querySelector('.screen video');return !v.paused&&v.currentTime>.25})
    assert.deepEqual(await p.locator('.matches .secondary').allTextContents(),choices)
   }
 }
 assert.equal(results.size,samples.length)
 assert.equal(sources.size,samples.length)
 await file.setInputFiles({name:'bad.mp4',mimeType:'video/mp4',buffer:Buffer.from('broken')})
 await p.getByText(/Could not decode/).waitFor()
 assert.equal(await p.locator('.matches').count(),0)
 assert.equal(await video.isVisible(),false)
 await file.setInputFiles('public/signs/hello.webm')
 await p.getByRole('button',{name:'Stop',exact:true}).click()
 await p.getByRole('button',{name:'Choose video'}).waitFor()
 assert.equal(await video.getAttribute('src'),null)
 console.log('PASS different clips, visible previews, replay, invalid input, cancel')
 assert.deepEqual(errors,[])
}finally{await browser.close();server.httpServer.close()}
