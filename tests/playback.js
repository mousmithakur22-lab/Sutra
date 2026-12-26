import {chromium} from 'playwright-core'
import {preview} from 'vite'
let server=await preview({preview:{host:'127.0.0.1',port:4198}})
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
const page=await browser.newPage({viewport:{width:1250,height:830}})
page.on('requestfailed', r=>{if(r.isNavigationRequest())console.log(r.url().slice(0,90),r.failure())})
await page.goto(server.resolvedUrls.local[0]+'#translate/text')
await page.getByText('👋 Hello!',{exact:true}).click({timeout:4000})
await page.waitForTimeout(5000)
for(const f of page.frames())console.log(f.url().slice(0,85), (await f.locator('body').innerText({timeout:5000})).slice(0,300))
await page.screenshot({path:'tests/playback.png'})
}finally{await browser.close(); server.httpServer.close()}