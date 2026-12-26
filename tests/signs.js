import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {localVideos} from '../src/data.js'
let server=await preview({preview:{host:'127.0.0.1',port:4199}})
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const p=await browser.newPage({viewport:{width:1240,height:860}})
 p.setDefaultTimeout(14000)
 const errors=[]
 p.on('pageerror',err=>errors.push(err.message))
 await p.route('https://**',r=>r.abort())
 const url=server.resolvedUrls.local[0]
 await p.goto(url+'#learn/dictionary')
 await p.waitForFunction(()=>document.querySelector('video')?.currentTime>.2)
 await p.screenshot({path:'tests/dictionary.png'})
 const btn=name=>p.getByRole('button',{name,exact:true}).first().click()
 await btn('Camera words')
 await btn('Absent')
 await p.waitForSelector('.motion svg polyline')
 await btn('Letters & numbers')
 await btn('M')
 await p.waitForFunction(()=>document.querySelector('figure img')?.naturalWidth>0)
 await p.goto(url+'#translate/text')
 const input=p.getByLabel('Message',{exact:true})
 await input.fill('Xyzzqx')
 await btn('Show signs')
 await p.waitForFunction(()=>document.querySelectorAll('figure img').length===6)
 console.log('Pass dictionary, motion and fingerspelling')
 await p.goto(url+'#translate/video')
 await p.locator('input[type=file]').setInputFiles('public/signs/hello.webm')
 await p.waitForSelector('.matches')
 console.log('ISL video results',await p.locator('.matches').innerText())
 await btn('+ Hello')
 assert.equal(await input.inputValue(),'Hello')
 await p.setViewportSize({width:390,height:844})
 await p.screenshot({path:'tests/word-camera.png'})
 await p.goto(url+'#translate/camera')
 await p.getByText('Live gestures',{exact:true}).waitFor()
 await p.evaluate(async()=>{
   const video=document.createElement('video')
   video.muted=true;video.loop=true;video.src='/signs/water.webm';await video.play()
   window.sample=video
   navigator.mediaDevices.getUserMedia=async()=>video.captureStream()
 })
 await btn('Start camera')
 await p.getByText('Capture one sign').waitFor()
 await p.evaluate(()=>window.sample.currentTime=0)
 await btn('Capture one sign')
 await p.waitForSelector('.matches')
 console.log('ISL camera results',await p.locator('.matches').innerText())
 await p.getByText('Save this movement as my sign').click()
 await p.getByLabel('My sign name').fill('test pose')
 await btn('Save sign')
 await p.getByText('My signs (1)').click()
 await btn('Test pose')
 await p.waitForSelector('dialog .motion polyline')
 await btn('Close')
 await btn('+ Water')
 assert.equal(await input.inputValue(),'Water')
 await btn('Stop')
 await btn('Letters')
 assert.equal(await p.locator('.reader .mappings img').count(),23)
 await p.goto(url+'#translate/text')
 let clips=Object.values(localVideos)
 const failed=await p.evaluate(async names=>{
   const failures=[]
   for(const name of names){
    const v=document.createElement('video')
    v.muted=true;v.src='/signs/'+name
    try{await v.play();if(!v.videoWidth||!v.duration)failures.push(name)}
    catch{failures.push(name)}
    v.pause();v.removeAttribute('src');v.load()
   }
   return failures
 },clips)
 console.log('Offline videos played',clips.length-failed.length,'of',clips.length)
 assert.deepEqual(failed,[])
 assert.deepEqual(errors,[])
}finally{await browser.close(); server.httpServer.close()}
