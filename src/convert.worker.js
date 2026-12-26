import createCore from '@ffmpeg/core'
import wasm from '@ffmpeg/core/wasm?url'

// Run only for clips the device cannot decode. Terminating this worker frees
// the decoder, input file and temporary frames together.
self.onmessage=async ({data:file})=>{
 try{
  const response=await fetch(wasm)
  if(!response.ok)throw Error('Decoder unavailable')
  // Static hosting stores this large decoder compressed to stay under its file limit.
  const binary=import.meta.env.VITE_COMPRESSED_DECODER==='1'
   ?new Response(response.body.pipeThrough(new DecompressionStream('gzip'))):response
  const core=await createCore({wasmBinary:await binary.arrayBuffer()})
  core.FS.writeFile('input',new Uint8Array(await file.arrayBuffer()))
  const result=core.exec('-v','error','-protocol_whitelist','file','-threads','1','-i','input',
   '-map','0:v:0','-an','-sn','-t','20','-vf','fps=15,scale=640:640:force_original_aspect_ratio=decrease:force_divisible_by=2',
   '-c:v','libvpx','-pix_fmt','yuv420p','-deadline','realtime','-cpu-used','8','-b:v','1100k','-threads','1','preview.webm')
  if(result!==0)throw Error()
  const bytes=core.FS.readFile('preview.webm')
  self.postMessage(bytes,[bytes.buffer])
 }catch{self.postMessage(null)}
}
