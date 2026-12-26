from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED,ZIP_STORED
folders=['public','src','dist','android/res','licenses','scripts','tests']
files=[Path(f) for f in ['README.md','index.html','Start SUTRA.cmd','serve.mjs','package.json','package-lock.json','SUTRA-test.apk','.gitignore','android/AndroidManifest.xml','android/MainActivity.java','android/build.mjs']]
for d in folders:files.extend(p for p in Path(d).rglob('*') if p.is_file() and '__pycache__' not in p.parts)
zipname=Path('SUTRA-project.zip')
temp=zipname.with_suffix('.new.zip')
with ZipFile(temp,'w',ZIP_DEFLATED,compresslevel=4) as z:
 for f in files:z.write(f,'Sutra/'+f.as_posix(),compress_type=ZIP_STORED if f.suffix in {'.webm','.apk','.png'} else ZIP_DEFLATED)
with ZipFile(temp) as z:
 assert not z.testzip()
 assert not any('.jks' in name or 'node_modules' in name for name in z.namelist())
 assert z.read('Sutra/SUTRA-test.apk')==Path('SUTRA-test.apk').read_bytes()
 print('ZIP verified',len(z.namelist()),temp.stat().st_size)
temp.replace(zipname)
