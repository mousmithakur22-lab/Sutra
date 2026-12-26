import {chromium} from 'playwright-core'
import {preview} from 'vite'
const server=await preview({preview:{port:4177,host:'127.0.0.1',open:false}})
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const page=await browser.newPage()
 page.on('pageerror',console.error)
 page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
 await page.goto(server.resolvedUrls.local[0])
 await page.evaluate(()=>document.fonts.ready)
 for(const width of [1366,390,950]){
  await page.setViewportSize({width,height:width===390?844:920})
  await page.screenshot({path:'tests/home'+width+'.png'})
 }
 for(const size of [192,512]){
  await page.setViewportSize({width:size,height:size})
  await page.setContent('<body style="margin:0;background:#efe6ff;display:grid;place-items:center"><img width="90%" src="/flower.svg"/></body>')
  await page.screenshot({path:'public/icon-'+size+'.png'})
 }
}finally{await browser.close();server.httpServer.close()}