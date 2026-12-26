// Exchange complete descriptions in two messages, without a signaling account.
// Each code belongs to the current peer connection and is never persisted.
export async function makeCode(pc,signal){
 await pc.setLocalDescription()
 if(pc.iceGatheringState!=='complete'&&!signal.aborted){
  await new Promise(resolve=>{
   const timer=setTimeout(done,6500)
   function done(){
    clearTimeout(timer)
    pc.removeEventListener('icegatheringstatechange',check)
    signal.removeEventListener('abort',done)
    resolve()
   }
   function check(){if(pc.iceGatheringState==='complete')done()}
   pc.addEventListener('icegatheringstatechange',check)
   signal.addEventListener('abort',done,{once:true})
  })
 }
 if(signal.aborted)return ''
 const {type,sdp}=pc.localDescription
 if(!sdp.includes('a=candidate:'))throw Error('No network route found. Check Wi-Fi and try again.')
 const zip=typeof CompressionStream!=='undefined'
 const data=new Blob([sdp])
 const bytes=zip?await new Response(data.stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer():await data.arrayBuffer()
 return ['SUTRA1',type,zip?'gz':'raw',btoa(String.fromCharCode(...new Uint8Array(bytes)))].join('.')
}

export async function readCode(input,type){
 const message=type==='offer'?'Paste the complete invite code.':'Paste the complete reply code.'
 try{
  const parts=input.replace(/\s/g,'').split('.')
  const [prefix,kind,format,payload]=parts
  if(parts.length!==4||prefix!=='SUTRA1'||kind!==type||!['gz','raw'].includes(format)||payload.length>48000)throw Error()
  let stream=new Blob([Uint8Array.from(atob(payload),c=>c.charCodeAt(0))]).stream()
  if(format==='gz')stream=stream.pipeThrough(new DecompressionStream('gzip'))
  const reader=stream.getReader(),decoder=new TextDecoder()
  let sdp=''
  while(true){
   const {done,value}=await reader.read()
   if(done)break
   sdp+=decoder.decode(value)
   if(sdp.length>64000){reader.cancel();throw Error()}
  }
  if(!sdp.startsWith('v=0')||!sdp.includes('m=video ')||!sdp.includes('m=application '))throw Error()
  return {type,sdp}
 }catch{throw Error(message)}
}
