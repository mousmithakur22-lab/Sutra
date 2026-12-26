import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const server=await preview({preview:{port:4188,host:'127.0.0.1',open:false}})
const browser=await chromium.launch({channel:'chrome',headless:true})
const errors=[]
try{
 const p=await browser.newPage({viewport:{width:1280,height:820}})
 p.setDefaultTimeout(8000)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error'||m.text().includes('Graph'))console.log(m.text().slice(0,220))})
 await p.route('https://**',r=>r.fulfill({body:'External content disabled during tests'}))
 await p.goto(server.resolvedUrls.local[0])
 const btn=name=>p.getByRole('button',{name,exact:true})
 const click=async name=>btn(name).first().click()
 const nav=async name=>p.getByRole('link',{name,exact:true}).first().click()
 const tab=async name=>p.locator('.tabs').getByText(name,{exact:true}).click()
 await click('I need water')
 await p.waitForFunction(()=>document.querySelector('dialog video')?.currentTime>0)
 await click('Close')
 await nav('History')
 await click('Save message')
 await nav('Saved')
 await p.reload()
 await p.getByText('I need water',{exact:true}).waitFor()
 await click('Show ISL')
 assert.equal(await p.locator('.local-clip').getAttribute('src'),'/signs/i.webm')
 await click('Next sign')
 await click('Next sign')
 assert.equal(await p.locator('.local-clip').getAttribute('src'),'/signs/water.webm')
 await click('Close')
 await nav('Learn ISL')
 await p.getByText('Greetings',{exact:true}).click()
 await click('Mark done & continue')
 await p.reload()
 await p.getByText('1 of 40 videos marked complete').waitFor()
 await tab('Daily quiz')
 for(let i=0;i<3;i++){
   await p.locator('.quiz .secondary').first().click()
   await click(i===2?'See score':'Next question')
 }
 await nav('Home')
 await nav('Start live conversation')
 await p.getByLabel('Chat message').fill('Hello!')
 await click('Send as A')
 await p.getByLabel('Chat message').fill('How are you?')
 await click('Send as B')
 assert.equal(await p.locator('.bubble').count(),2)
 await nav('Translate')
 await tab('Text to Sign')
 await p.getByText('Enter your message',{exact:true}).waitFor()
 await p.getByLabel('Message',{exact:true}).fill('I need water.')
 await click('Show signs')
 assert.equal(await p.locator('.player .tokens button').count(),3)
 console.log('PASS history, bookmarks, sign playback links, quiz, lessons, chat, text input')
 await tab('Sign to Text')
 await click('Quick poses')
 await p.evaluate(()=>{navigator.mediaDevices.getUserMedia=()=>Promise.reject(new DOMException('Denied','NotAllowedError'))})
 await click('Start camera')
 await p.getByText(/access was denied/).waitFor()
 const samples=['thumbs_up','thumbs_down','victory'].map(name=>join(tmpdir(),'sutra-'+name+'.jpg'))
 if(samples.every(file=>existsSync(file))){
  const photos=samples.map(file=>'data:image/jpeg;base64,'+readFileSync(file).toString('base64'))
  await p.evaluate(async photos=>{
   const images=await Promise.all(photos.map(async src=>{const im=new Image(); im.src=src;await im.decode();return im}))
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
   canvas.width=640;canvas.height=480
   window.paint=i=>{
    const image=images[i],scale=Math.min(canvas.width/image.width,canvas.height/image.height)
    const w=image.width*scale,h=image.height*scale
    ctx.fillStyle='#eee';ctx.fillRect(0,0,640,480)
    ctx.drawImage(image,(640-w)/2,(480-h)/2,w,h)
   }
   window.ix=0
   setInterval(()=>window.paint(window.ix),65)
   navigator.mediaDevices.getUserMedia=async()=>canvas.captureStream(15)
  },photos)
  await click('Start camera')
  await p.waitForTimeout(4100)
  const output=()=>p.locator('textarea').inputValue()
  console.log('Camera test',await p.locator('.reader p').innerText(),await output())
  assert.equal(await output(),'Yes')
  await click('Stop')
  await tab('Video to Text')
  await click('Quick poses')
  await p.evaluate(async()=>{
    const stream=await navigator.mediaDevices.getUserMedia()
    const rec=new MediaRecorder(stream,{mimeType:'video/webm'})
    const chunks=[]
    rec.ondataavailable=e=>chunks.push(e.data)
    const done=new Promise(resolve=>rec.onstop=resolve)
    rec.start()
    for(const i of [0,1,2]){window.ix=i;await new Promise(r=>setTimeout(r,1400))}
    rec.stop();await done
    stream.getTracks().forEach(t=>t.stop())
    const dt=new DataTransfer()
    dt.items.add(new File(chunks,'samples.webm',{type:'video/webm'}))
    const file=document.querySelector('input[type=file]')
    file.files=dt.files;file.dispatchEvent(new Event('change',{bubbles:true}))
  })
  await p.waitForTimeout(6800)
  console.log('Video test',await p.locator('.reader p').innerText(),await output())
  assert.equal(await output(),'Yes No Peace')
 }else console.log('Skipped sample inference. Fixtures unavailable.')
 for(const width of [320,390,768,820,1280]){
  await p.setViewportSize({width,height:840})
  for(const route of ['home','chat','call','learn','translate','saved','history','phrases','translate/voice']){
   await p.evaluate(hash=>location.hash=hash,route)
   await p.waitForTimeout(110)
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route+' overflows at '+width)
  }
 }
 console.log('PASS responsive pages, camera permission handling')
 assert.deepEqual(errors,[])
}finally{await browser.close();server.httpServer.close()}
