import {existsSync,readdirSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
process.chdir(import.meta.dirname)
const sdk=process.argv[2]||process.env.ANDROID_HOME
if(!sdk) throw Error('Set ANDROID_HOME or pass the SDK path as an argument')
function latest(name){
 const folder=join(sdk,name)
 return join(folder,readdirSync(folder).sort((a,b)=>b.localeCompare(a,'en',{numeric:true}))[0])
}
const tools=latest('build-tools'), android=join(latest('platforms'),'android.jar')
const exe=name=>join(tools,name+(process.platform==='win32'?'.exe':''))
function run(tool,...args){
 const result=spawnSync(tool,args,{stdio:'inherit',windowsHide:true})
 if(result.status!==0)throw result.error||Error(tool+' failed with '+result.status)
}
for(const d of ['classes','dex'])mkdirSync('build/'+d,{recursive:true})
run(exe('aapt2'),'compile','--dir','res','-o','build/res.zip')
run(exe('aapt2'),'link','-I',android,'--manifest','AndroidManifest.xml','-A','../dist','-o','build/app.apk','build/res.zip')
run('javac','-encoding','UTF-8','-source','8','-target','8','-classpath',android,'-d','build/classes','MainActivity.java')
run('jar','cf','build/classes.jar','-C','build/classes','.')
run('java','-cp',join(tools,'lib','d8.jar'),'com.android.tools.r8.D8','--min-api','26','--lib',android,'--output','build/dex','build/classes.jar')
run('jar','uf','build/app.apk','-C','build/dex','classes.dex')
run(exe('zipalign'),'-f','4','build/app.apk','build/aligned.apk')
if(!existsSync('build/debug.jks')){
 run('keytool','-genkeypair','-keystore','build/debug.jks','-storepass','android','-keypass','android','-alias','androiddebugkey','-keyalg','RSA','-keysize','2048','-validity','3650','-dname','CN=Sutra Debug')
}
const signer=join(tools,'lib','apksigner.jar')
run('java','-jar',signer,'sign','--ks','build/debug.jks','--ks-pass','pass:android','--out','../SUTRA-test.apk','build/aligned.apk')
run('java','-jar',signer,'verify','--verbose','../SUTRA-test.apk')
