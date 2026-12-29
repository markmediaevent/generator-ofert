'use strict';
// Dedicated, short-lived LibreDWG process. No DXF parser loaded in this process.
const fs=require('node:fs');
const path=require('node:path');
(async()=>{
 const [file,out]=process.argv.slice(2);
 const content=fs.readFileSync(file);
 if(!/^AC10\d\d/.test(content.subarray(0,6).toString('ascii')))throw Error('Niepoprawny nagłówek DWG.');
 const {LibreDwg}=await import('@mlightcad/libredwg-web');
 const wasm=path.join(path.dirname(require.resolve('@mlightcad/libredwg-web')),'../wasm/');
 const lib=await LibreDwg.create(wasm);
 const bytes=lib.dwg_write_dxf(content.buffer.slice(content.byteOffset,content.byteOffset+content.byteLength));
 if(!bytes||!bytes.byteLength||bytes.byteLength>48*1024*1024)throw Error('Konwersja DWG nie powiodła się lub przekracza limit.');
 fs.writeFileSync(out,bytes);
})().catch(e=>{console.error(String(e.message).slice(0,250));process.exitCode=1;});
