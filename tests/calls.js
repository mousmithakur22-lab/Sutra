import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=await preview({preview:{host:'127.0.0.1',port:4196}})
const browser=await chromium.launch({channel:'chrome',headless:true})
const errors=[]
const button=(p,name)=>p.getByRole('button',{name,exact:true})
async function device(sign,width){
 const p=await browser.newPage({viewport:{width,height:850}})
 p.setDefaultTimeout(18000)
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,150))})
 await p.route('https://**',r=>r.abort())
 await p.goto(server.resolvedUrls.local[0])
 await p.getByRole('link',{name:'Video call with captions'}).click()
 await p.getByLabel('Try across networks').uncheck()
 await p.evaluate(sign=>{
  navigator.mediaDevices.getUserMedia=async({audio})=>{
   const el=document.createElement('video')
   el.src='/signs/'+sign+'.webm'
   el.loop=el.muted=true
   await el.play()
   window.fixture=el
   const stream=window.stream=el.captureStream()
   if(audio){
    const context=new AudioContext(),sink=context.createMediaStreamDestination()
    const osc=context.createOscillator(),gain=context.createGain()
    gain.gain.value=0
    osc.connect(gain).connect(sink)
    osc.start()
    stream.addTrack(sink.stream.getAudioTracks()[0])
   }
   return stream
  }
 },sign)
 return p
}
async function code(p){
 await p.waitForFunction(()=>document.querySelector('[aria-label="My code"]')||document.querySelector('.video-call [role=alert]'))
 const err=await p.locator('.video-call [role=alert]').allTextContents()
 assert.deepEqual(err,[])
 return p.getByLabel('My code').inputValue()
}
try{
 const a=await device('hello',1200),b=await device('water',390)
 for(const width of [320,390,768,900,1200]){
  await a.setViewportSize({width,height:850})
  assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Call page overflow at '+width)
 }
 await button(b,'Join call').click()
 await b.getByLabel('Paste invite code').fill('invalid')
 await button(b,'Create reply').click()
 await b.getByText('Paste the complete invite code.').waitFor()
 assert.ok(await b.evaluate(()=>!window.stream))
 await b.getByLabel('Include microphone').check()
 await button(a,'Create invite').click()
 await button(b,'Join call').click()
 await b.getByLabel('Paste invite code').fill(await code(a))
 await button(b,'Create reply').click()
 await a.getByLabel('Paste reply code').fill(await code(b))
 await button(a,'Connect').click()
 for(const p of [a,b]){
  await p.waitForFunction(()=>document.querySelector('[aria-label="Other person"]')?.videoWidth>0)
  await p.getByText('My sign captions',{exact:true}).waitFor()
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 console.log('Connected, both video streams visible')
 assert.equal(await a.locator('[aria-label="Other person"]').evaluate(el=>el.srcObject.getAudioTracks().length),1)
 await button(b,'Mute').click()
 assert.ok(await b.evaluate(()=>!stream.getAudioTracks()[0].enabled))
 await button(b,'Unmute').click()
 await a.locator('.their-caption strong').waitFor()
 await b.locator('.their-caption strong').waitFor()
 console.log('Automatic captions',await a.locator('.their-caption').innerText(),await b.locator('.their-caption').innerText())
 await a.screenshot({path:'tests/call.png',fullPage:true})
 await b.screenshot({path:'tests/call-mobile.png',fullPage:true})
 for(const p of [a,b])await button(p,'Off').click()
 await a.locator('.my-caption button').first().click()
 await b.locator('.their-caption').getByText('Correction',{exact:true}).waitFor()
 await b.getByLabel('Type a caption').fill('See you tomorrow')
 await button(b,'Send caption').click()
 await a.locator('.their-caption').getByText('See you tomorrow').waitFor()
 await button(a,'Camera off').click()
 assert.ok(await a.evaluate(()=>!stream.getVideoTracks()[0].enabled))
 await button(a,'Camera on').click()
 await button(b,'End call').click()
 for(const p of [a,b]){
  await p.getByText('New call',{exact:true}).waitFor()
  assert.ok(await p.evaluate(()=>stream.getTracks().every(t=>t.readyState==='ended')))
 }
 assert.deepEqual(errors,[])
 console.log('PASS live captions, correction, text, mute, camera, hangup')
}finally{await browser.close();server.httpServer.close()}
