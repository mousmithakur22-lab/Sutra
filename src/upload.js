const unreadable='Could not decode this video. Try a short H.264 MP4 or WebM file.'

function convert(file,signal){
 return new Promise((resolve,reject)=>{
  const worker=new Worker(new URL('./convert.worker.js',import.meta.url),{type:'module'})
  const timer=setTimeout(cancel,60000)
  function cancel(){finish(null)}
  function finish(bytes){
   clearTimeout(timer)
   signal.removeEventListener('abort',cancel)
   worker.terminate()
   if(bytes?.length)resolve(new Blob([bytes],{type:'video/webm'}))
   else reject(Error(unreadable))
  }
  signal.addEventListener('abort',cancel,{once:true})
  worker.onerror=cancel
  worker.onmessage=e=>finish(e.data)
  worker.postMessage(file)
 })
}

function preview(el,file,signal){
 return new Promise((resolve,reject)=>{
  const url=URL.createObjectURL(file)
  const timer=setTimeout(fail,10000)
  function finish(){
   clearTimeout(timer)
   el.onloadeddata=el.onerror=null
   signal.removeEventListener('abort',fail)
  }
  function fail(){
   finish()
   URL.revokeObjectURL(url)
   reject(Error(unreadable))
  }
  signal.addEventListener('abort',fail,{once:true})
  el.onerror=fail
  el.onloadeddata=()=>{
   if(!el.videoWidth||!el.videoHeight)return fail()
   finish()
   signal.addEventListener('abort',()=>URL.revokeObjectURL(url),{once:true})
   resolve()
  }
  el.src=url
  el.load()
 })
}

export async function openClip(el,file,signal,update){
 if(!file.size)throw Error('This file is empty. Choose another video.')
 try{
  await preview(el,file,signal)
  return false
 }catch(e){
  if(signal.aborted)throw e
  if(file.size>96*1024*1024)throw Error('This format needs conversion. Trim the clip to under 96 MB or use H.264 MP4.')
  update('Converting up to 20 seconds on this device…')
  const compatible=await convert(file,signal)
  signal.throwIfAborted()
  await preview(el,compatible,signal)
  return true
 }
}
