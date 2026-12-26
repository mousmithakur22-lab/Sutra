import http from 'node:http'
import {createReadStream,statSync} from 'node:fs'
import {extname,join} from 'node:path'
import {spawn} from 'node:child_process'
const root=join(import.meta.dirname,'dist')
const port=5179
const url='http://127.0.0.1:'+port+'/'
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.wasm':'application/wasm','.woff2':'font/woff2','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.png':'image/png','.webm':'video/webm'}
const app=http.createServer((req,res)=>{
 const route=req.url.split('?')[0]
 if(!['GET','HEAD'].includes(req.method)||!/^\/[A-Za-z0-9_./-]*$/.test(route)||route.includes('..'))return res.writeHead(400).end()
 const file=join(root,route==='/'?'index.html':route)
 const info=statSync(file,{throwIfNoEntry:false})
 if(!info?.isFile())return res.writeHead(404).end()
 let start=0,end=info.size-1
 const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
 if(range){
   start=Number(range[1]);if(range[2])end=Math.min(end,Number(range[2]))
   if(start>end)return res.writeHead(416,{'Content-Range':'bytes */'+info.size}).end()
   res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+info.size)
 }
 res.writeHead(range?206:200,{'Content-Type':types[extname(file)]||'application/octet-stream','Content-Length':end-start+1,'Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff','X-Sutra':'local'})
 if(req.method==='HEAD')return res.end()
 createReadStream(file,{start,end}).on('error',()=>res.destroy()).pipe(res)
})
function open(){
 console.log('SUTRA is ready at '+url)
 if(process.argv.includes('--open')&&process.platform==='win32')spawn('explorer.exe',[url],{windowsHide:true,stdio:'ignore'}).unref()
}
app.on('error',async error=>{
 if(error.code==='EADDRINUSE'){
  const response=await fetch(url,{method:'HEAD'}).catch(()=>null)
  if(response?.headers.get('X-Sutra')==='local')return open()
 }
 console.error(error.message)
 process.exitCode=1
})
app.listen(port,'127.0.0.1',()=>{open();console.log('Keep this window open while using SUTRA. Press Ctrl+C to stop.')})
