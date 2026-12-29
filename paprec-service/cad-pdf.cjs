'use strict';
// Isolated PDF parser and vector-overlay exporter. The source bytes are never edited.
const fs=require('node:fs/promises');
const {PDFDocument,PDFName,PDFNumber,StandardFonts,rgb,degrees}=require('pdf-lib');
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
async function exported(input,pageNumber,overlay){
 const {doc,pdf}=await read(input,pageNumber);const result=await PDFDocument.create();const [page]=await result.copyPages(doc,[pageNumber-1]);result.addPage(page);
 const font=await result.embedFont(StandardFonts.Helvetica);const base=Math.max(pdf.width,pdf.height),stroke=Math.max(.35,Math.min(2.5,base/950));
 const map=p=>nativePoint(p,pdf);const line=(a,b,color,width=stroke)=>page.drawLine({start:map(a),end:map(b),color,thickness:width});
 const label=(p,s,size,color,angle=0)=>{const a=map(p);page.drawText(safeLabel(s).slice(0,160),{...a,font,size,color,rotate:degrees(pdf.rotation+angle)});};
 const category=Object.fromEntries(C.categories.map(x=>[x.id,x]));const cables=Object.fromEntries(C.cables.map(x=>[x.id,x]));
 const inPage=p=>p[0]>=-pdf.width&&p[0]<=2*pdf.width&&p[1]>=-pdf.height&&p[1]<=2*pdf.height;
 // Limit off-page or pathological coordinates; all coordinates have already been validated by API.
 for(const r of overlay.routes){if(!r.points.every(inPage))continue;const col=colour(cables[r.cable].color);for(let i=1;i<r.points.length;i++)line(r.points[i-1],r.points[i],col,stroke*1.6);const xy=r.points[Math.floor(r.points.length/2)];label([xy[0]+stroke*2,xy[1]+stroke*2],r.tag,Math.max(4,base/160),col);}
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
 result.setTitle('MarkNet CAD – rzut z oznaczeniami');result.setCreator('MarkNet CAD');
 return result.save({useObjectStreams:true});
}
module.exports={read,nativePoint,exported};
if(require.main===module)(async()=>{const [mode,input,page,out,overlay]=process.argv.slice(2);if(mode==='info'){const r=await read(input,Number(page));await fs.writeFile(out,JSON.stringify(r.geometry));}else if(mode==='export'){const ov=JSON.parse(await fs.readFile(overlay,'utf8'));await fs.writeFile(out,await exported(input,Number(page),ov));}else throw Error('Tryb PDF');})().catch(e=>{console.error(String(e.message).slice(0,300));process.exit(1);});
