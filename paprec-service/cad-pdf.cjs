'use strict';
// Isolated PDF parser and vector-overlay exporter. The source bytes are never edited.
const fs=require('node:fs/promises');
const {PDFDocument,PDFName,PDFNumber,PDFRawStream,PDFDict,PDFArray,decodePDFRawStream,StandardFonts,rgb,degrees}=require('pdf-lib');
const {deflateSync}=require('node:zlib');
const C=require('./public/cad/catalog');
async function read(input,pageNumber){
 const bytes=await fs.readFile(input);if(!bytes.subarray(0,1024).includes(Buffer.from('%PDF-')))throw Error('Niepoprawny plik PDF.');
 const doc=await PDFDocument.load(bytes,{updateMetadata:false});const count=doc.getPageCount();
 if(!Number.isInteger(pageNumber)||pageNumber<1||pageNumber>count||count>200)throw Error('Niepoprawna strona PDF (limit 200 stron).');
 const page=doc.getPage(pageNumber-1),crop=page.getCropBox(),media=page.getMediaBox();
 // PDF.js renders the intersection of CropBox and MediaBox (or MediaBox when disjoint).
 const x=Math.max(crop.x,media.x),y=Math.max(crop.y,media.y),right=Math.min(crop.x+crop.width,media.x+media.width),top=Math.min(crop.y+crop.height,media.y+media.height);
 const box=right>x&&top>y?{x,y,width:right-x,height:top-y}:media;
 const rotation=((page.getRotation().angle%360)+360)%360;
 if(![0,90,180,270].includes(rotation)||!Object.values(box).every(Number.isFinite)||box.width<1||box.height<1||box.width>20000||box.height>20000)throw Error('Nieobsługiwane wymiary lub obrót strony PDF.');
 const width=rotation%180?box.height:box.width,height=rotation%180?box.width:box.height;
 const pdf={page:pageNumber,count,width,height,rotation,crop:box};
 return {doc,page,pdf,geometry:{pdf,bounds:[0,0,width,height],primitives:[],layers:['PDF – podkład'],layerDefaults:{'PDF – podkład':true},unitMeters:null,warnings:[],version:1}};
}
function nativePoint(p,pdf){const {x,y,width:w,height:h}=pdf.crop,[a,b]=p;switch(pdf.rotation){case 90:return {x:x+w-b,y:y+a};case 180:return {x:x+w-a,y:y+h-b};case 270:return {x:x+b,y:y+h-a};default:return {x:x+a,y:y+b};}}
const colour=hex=>rgb(parseInt(hex.slice(1,3),16)/255,parseInt(hex.slice(3,5),16)/255,parseInt(hex.slice(5,7),16)/255);
const safeLabel=s=>String(s||'').replace(/[Łł]/g,c=>c==='Ł'?'L':'l').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\x20-\x7e]/g,'?');
// Remove only PDF text-show operands, never original source bytes or vector geometry.
// Conservative tokenizer: skip streams with inline images, clipping text, or invalid tokens.
function stripTextOperators(source){
 const ws=c=>c==='\0'||c===' '||c==='\r'||c==='\n'||c==='\t'||c==='\f';
 const delim=c=>!c||ws(c)||'()<>[]{}/%'.includes(c);let i=0,steps=0;
 function skip(){while(i<source.length){if(ws(source[i]))i++;else if(source[i]==='%'){while(i<source.length&&!'\r\n'.includes(source[i]))i++;}else break;}}
 function token(depth=0){
  if(depth>32||++steps>2000000)throw Error('Zbyt złożony strumień.');
  skip();const start=i;if(i>=source.length)return null;const c=source[i++];
  if(c==='('){let nested=1;while(i<source.length&&nested){const ch=source[i++];if(ch==='\\'){if(i<source.length)i++;}else if(ch==='(')nested++;else if(ch===')')nested--;}if(nested)throw Error('Niepełny napis');return {start,end:i,kind:'string'};}
  if(c==='<'){if(source[i]==='<'){i++;while(true){skip();if(source.slice(i,i+2)==='>>'){i+=2;break;}if(!token(depth+1))throw Error('Niepełny słownik');}return {start,end:i,kind:'dict'};}while(i<source.length&&source[i]!=='>')i++;if(i>=source.length)throw Error('Niepełny napis HEX');i++;return {start,end:i,kind:'string'};}
  if(c==='['){while(true){skip();if(source[i]===']'){i++;break;}if(!token(depth+1))throw Error('Niepełna tablica');}return {start,end:i,kind:'array'};}
  if(c==='/'){while(!delim(source[i]))i++;return {start,end:i,kind:'name'};}
  if(')]>{}'.includes(c))throw Error('Nieznany separator');
  while(!delim(source[i]))i++;return {start,end:i,kind:'word',value:source.slice(start,i)};
 }
 const edits=[];let inText=false,previous=null;
 try{
  let t;while((t=token())){
   if(t.kind==='word'){
    if(t.value==='BI')return {source,count:0,skipped:true};
    if(t.value==='BT'){if(inText)throw Error('Zagnieżdżony tekst');inText=true;}
    if(t.value==='ET'){if(!inText)throw Error('Niepełny tekst');inText=false;}
    if(t.value==='Tr'&&(!previous||!['0','1','2','3'].includes(previous.value)))return {source,count:0,skipped:true};
    if(inText&&['Tj','TJ',"'",'"'].includes(t.value)){
     const array=t.value==='TJ';if(previous?.kind!==(array?'array':'string'))throw Error('Niepoprawny operand tekstu');
     edits.push({start:previous.start,end:previous.end,value:array?'[]':'()'});
    }
   }
   previous=t;
  }
  if(inText)throw Error('Niepełny obiekt tekstu');
 }catch{return {source,count:0,skipped:true};}
 if(!edits.length)return {source,count:0,skipped:false};
 let out='',pos=0;for(const e of edits){out+=source.slice(pos,e.start)+e.value;pos=e.end;}out+=source.slice(pos);return {source:out,count:edits.length,skipped:false};
}
function stripPageText(doc,page){
 const ctx=doc.context,N=PDFName.of,visited=new Set(),replacement=new Map();let count=0,skipped=0,totalBytes=0;
 const decoded=stream=>{if(!(stream instanceof PDFRawStream))throw Error('Nietypowy strumień PDF');const b=decodePDFRawStream(stream).decode();totalBytes+=b.length;if(totalBytes>48*1024*1024)throw Error('Zbyt duży podkład.');return Buffer.from(b).toString('latin1');};
 const rebuilt=(stream,content)=>{const dict=stream.dict.clone(ctx),bytes=deflateSync(Buffer.from(content,'latin1'));dict.delete(N('DecodeParms'));dict.delete(N('Length'));dict.set(N('Filter'),N('FlateDecode'));return PDFRawStream.of(dict,new Uint8Array(bytes));};
 const processResource=res=>{
  if(!(res instanceof PDFDict)||visited.has(res))return;visited.add(res);
  const items=res.lookupMaybe(N('XObject'),PDFDict);if(!items)return;
  for(const [key,value] of items.entries()){
   const stream=ctx.lookup(value);if(!(stream instanceof PDFRawStream)||stream.dict.get(N('Subtype'))?.toString()!=='/Form')continue;
   if(replacement.has(stream)){items.set(key,replacement.get(stream));continue;}
   // Set before visiting nested forms to break cycles.
   replacement.set(stream,value);processResource(stream.dict.lookupMaybe(N('Resources'),PDFDict));
   try{const r=stripTextOperators(decoded(stream));if(r.skipped){skipped++;continue;}if(r.count){const ref=ctx.register(rebuilt(stream,r.source));replacement.set(stream,ref);items.set(key,ref);count+=r.count;}}catch{skipped++;}
  }
 };
 const contents=page.node.Contents();
 if(contents){try{
  const streams=contents instanceof PDFArray?Array.from({length:contents.size()},(_,i)=>contents.lookup(i)): [contents];
  const r=stripTextOperators(streams.map(decoded).join('\n'));
  if(r.skipped)skipped++;else if(r.count){page.node.set(N('Contents'),ctx.register(ctx.flateStream(Buffer.from(r.source,'latin1'))));count+=r.count;}
 }catch{skipped++;}}
 processResource(page.node.Resources());
 return {count,skipped};
}
async function cleanUnderlay(input,pageNumber){
 const {doc}=await read(input,pageNumber),result=await PDFDocument.create(),[page]=await result.copyPages(doc,[pageNumber-1]);result.addPage(page);
 const info=stripPageText(result,page);return {bytes:await result.save({useObjectStreams:true}),...info};
}

async function exported(input,pageNumber,overlay){
 const {doc,pdf}=await read(input,pageNumber);const result=await PDFDocument.create();const [page]=await result.copyPages(doc,[pageNumber-1]);result.addPage(page);
 if(overlay.hideBaseText===true)stripPageText(result,page);
 const font=await result.embedFont(StandardFonts.Helvetica);const base=Math.max(pdf.width,pdf.height),stroke=Math.max(.35,Math.min(2.5,base/950));
 const map=p=>nativePoint(p,pdf);const line=(a,b,color,width=stroke)=>page.drawLine({start:map(a),end:map(b),color,thickness:width});
 const label=(p,s,size,color,angle=0)=>{const a=map(p);page.drawText(safeLabel(s).slice(0,160),{...a,font,size,color,rotate:degrees(pdf.rotation+angle)});};
 const category=Object.fromEntries(C.categories.map(x=>[x.id,x]));const cables=Object.fromEntries(C.cables.map(x=>[x.id,x]));
 const inPage=p=>p[0]>=-pdf.width&&p[0]<=2*pdf.width&&p[1]>=-pdf.height&&p[1]<=2*pdf.height;
 // White masks are placed only on the source, before installation symbols/routes.
 for(const r of overlay.baseMasks||[]){const x=Math.max(0,r.x),y=Math.max(0,r.y),right=Math.min(pdf.width,r.x+r.width),top=Math.min(pdf.height,r.y+r.height);if(right>x&&top>y)page.drawRectangle({...map([x,y]),width:right-x,height:top-y,color:rgb(1,1,1),rotate:degrees(pdf.rotation)});}
 // Limit off-page or pathological coordinates; all coordinates have already been validated by API.
 for(const r of overlay.routes){if(!r.points.every(inPage))continue;const col=colour(C.routeColor(r));for(let i=1;i<r.points.length;i++)line(r.points[i-1],r.points[i],col,stroke*1.6);const xy=r.points[Math.floor(r.points.length/2)];label([xy[0]+stroke*2,xy[1]+stroke*2],r.tag,Math.max(4,base/160),col);}
 for(const d of overlay.devices){if(!inPage([d.x,d.y]))continue;const def=C.byId[d.symbol],col=colour(def.color),size=Math.min(d.size,base/3),f=size/24,a=d.angle*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a);
  const t=(x,y)=>[d.x+f*(x*cs+y*sn),d.y+f*(x*sn-y*cs)];
  if(d.fov&&d.range&&overlay.unitMeters){const rad=Math.min(base*2,d.range/overlay.unitMeters),start=a-d.fov*Math.PI/360,end=a+d.fov*Math.PI/360;let prev=[d.x,d.y];for(let i=0;i<=24;i++){let b=start+(end-start)*i/24,q=[d.x+Math.cos(b)*rad,d.y+Math.sin(b)*rad];line(prev,q,col,stroke*.6);prev=q;}line(prev,[d.x,d.y],col,stroke*.6);}
  for(const s of C.shapes[def.shape]||C.shapes.box){
   if(s.t==='l')line(t(s.x1,s.y1),t(s.x2,s.y2),col,Math.max(.25,f*1.25));
   else if(s.t==='r'){let pts=[t(s.x,s.y),t(s.x+s.w,s.y),t(s.x+s.w,s.y+s.h),t(s.x,s.y+s.h),t(s.x,s.y)];for(let i=1;i<pts.length;i++)line(pts[i-1],pts[i],col,Math.max(.25,f*1.25));}
   else if(s.t==='p'){for(let i=2;i<s.p.length;i+=2)line(t(s.p[i-2],s.p[i-1]),t(s.p[i],s.p[i+1]),col,Math.max(.25,f*1.25));}
   else if(s.t==='c'){const p=map(t(s.x,s.y));page.drawCircle({...p,size:f*s.r,borderColor:col,borderWidth:Math.max(.25,f*1.25)});}
   else if(s.t==='t')label(t(s.x,s.y),s.s,Math.max(2,f*s.size),col,d.angle);
  }
  label([d.x+f*10,d.y-f*16],d.tag||def.code,Math.max(4,f*8),col);
 }
 if(overlay.includeLegend&&overlay.legendPlacement){
  const layout=C.legendDrawing(overlay),l=overlay.legendPlacement;
  if(!C.legendFits(l,layout,[0,0,pdf.width,pdf.height]))throw Error('Legenda poza stroną PDF. Zmniejsz lub przenieś legendę.');
  const f=l.width/layout.width,t=(x,y)=>[l.x+x*f,l.y-y*f],h=layout.height*f;
  page.drawRectangle({...map([l.x,l.y-h]),width:l.width,height:h,color:rgb(1,1,1),rotate:degrees(pdf.rotation)});
  for(const s of layout.items){const col=colour(s.color),w=Math.max(.025,f);
   if(s.t==='l')line(t(s.x1,s.y1),t(s.x2,s.y2),col,w);
   else if(s.t==='r'){const arr=[t(s.x,s.y),t(s.x+s.w,s.y),t(s.x+s.w,s.y+s.h),t(s.x,s.y+s.h),t(s.x,s.y)];for(let j=1;j<arr.length;j++)line(arr[j-1],arr[j],col,w);}
   else if(s.t==='p'){for(let j=2;j<s.p.length;j+=2)line(t(s.p[j-2],s.p[j-1]),t(s.p[j],s.p[j+1]),col,w);}
   else if(s.t==='c')page.drawCircle({...map(t(s.x,s.y)),size:s.r*f,borderColor:col,borderWidth:w});
   else if(s.t==='t'){const str=safeLabel(s.s),nom=s.size*f,measured=font.widthOfTextAtSize(str,nom),size=s.maxWidth&&measured>s.maxWidth*f?nom*s.maxWidth*f/measured:nom;if(size>0)label(t(s.x,s.y),str,size,col);}
  }
 }else if(overlay.includeLegend){
  const rows=C.legendRows(overlay),perPage=24,black=rgb(.12,.16,.2),gray=rgb(.82,.85,.88);
  for(let offset=0;offset<Math.max(1,rows.length);offset+=perPage){
   const lp=result.addPage([842,595]);lp.drawText('LEGENDA PROJEKTU - MarkNet CAD',{x:30,y:558,size:18,font,color:black});
   lp.drawText('Symbol       Kod                 Opis / model                                         Ilosc',{x:30,y:532,size:10,font,color:black});
   for(const [i,row] of rows.slice(offset,offset+perPage).entries()){
    const yy=510-i*19,col=colour(row.color),t=(x,y)=>({x:48+x*.56,y:yy-y*.56}),ln=(a,b)=>lp.drawLine({start:a,end:b,color:col,thickness:.8});
    if(row.kind==='route')ln(t(-14,0),t(14,0));else for(const s of C.shapes[row.shape]){if(s.t==='l')ln(t(s.x1,s.y1),t(s.x2,s.y2));else if(s.t==='r'){const a=[t(s.x,s.y),t(s.x+s.w,s.y),t(s.x+s.w,s.y+s.h),t(s.x,s.y+s.h),t(s.x,s.y)];for(let j=1;j<a.length;j++)ln(a[j-1],a[j]);}else if(s.t==='p'){for(let j=2;j<s.p.length;j+=2)ln(t(s.p[j-2],s.p[j-1]),t(s.p[j],s.p[j+1]));}else if(s.t==='c')lp.drawCircle({...t(s.x,s.y),size:s.r*.56,borderColor:col,borderWidth:.8});}
    let label=safeLabel(row.label);while(label.length&&font.widthOfTextAtSize(label,10)>600)label=label.slice(0,-1);if(label.length<safeLabel(row.label).length)label=label.slice(0,-3)+'...';
    lp.drawText(safeLabel(row.code),{x:80,y:yy-3,size:10,font,color:black});lp.drawText(label,{x:180,y:yy-3,size:10,font,color:black});lp.drawText(String(row.count),{x:790,y:yy-3,size:10,font,color:black});lp.drawLine({start:{x:30,y:yy-9},end:{x:812,y:yy-9},color:gray,thickness:.4});
   }
   if(!rows.length)lp.drawText('Brak urzadzen i tras.',{x:30,y:500,size:11,font,color:black});
   lp.drawText('Strona legendy '+(Math.floor(offset/perPage)+1)+' / '+Math.max(1,Math.ceil(rows.length/perPage)),{x:30,y:22,size:9,font,color:black});
  }
 }
 result.setTitle('MarkNet CAD – rzut z oznaczeniami');result.setCreator('MarkNet CAD');
 return result.save({useObjectStreams:true});
}
module.exports={read,nativePoint,exported,stripTextOperators,stripPageText,cleanUnderlay};
if(require.main===module)(async()=>{const [mode,input,page,out,overlay]=process.argv.slice(2);if(mode==='info'){const r=await read(input,Number(page));await fs.writeFile(out,JSON.stringify(r.geometry));}else if(mode==='clean'){const r=await cleanUnderlay(input,Number(page));await fs.writeFile(out,r.bytes);await fs.writeFile(overlay,JSON.stringify({count:r.count,skipped:r.skipped}));}else if(mode==='export'){const ov=JSON.parse(await fs.readFile(overlay,'utf8'));await fs.writeFile(out,await exported(input,Number(page),ov));}else throw Error('Tryb PDF');})().catch(e=>{console.error(String(e.message).slice(0,300));process.exit(1);});
