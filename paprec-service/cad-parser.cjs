'use strict';
// Separate short-lived process for untrusted drawings. Output JSON only.
// DWG conversion is provided by server-side LibreDWG (GPL-3.0).
const fs=require('node:fs');
const path=require('node:path');
const DxfParser=require('dxf-parser');
const finite=v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<1e12;
const identity=[1,0,0,1,0,0];
const transform=(m,p)=>[m[0]*p.x+m[2]*p.y+m[4],m[1]*p.x+m[3]*p.y+m[5]];
const mul=(a,b)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
const validPoint=p=>p&&finite(p.x)&&finite(p.y);
const vertex=(x,y)=>({x,y});
const unitMeters={1:.0254,2:.3048,4:.001,5:.01,6:1,7:1000,8:2.54e-8,9:2.54e-5,10:.9144,14:.1};
function geometry(dxf){
 if(!dxf||!Array.isArray(dxf.entities))throw Error('Brak encji modelu DXF.');
 const primitives=[], warnings=new Set(), layers=new Set();let vertices=0;
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 function bounds(p){minX=Math.min(minX,p[0]);minY=Math.min(minY,p[1]);maxX=Math.max(maxX,p[0]);maxY=Math.max(maxY,p[1]);}
 function emit(points,m,layer,closed=false){
  if(points.length<2||points.some(p=>!validPoint(p)))return;
  const ps=points.map(p=>transform(m,p));if(ps.some(p=>p.some(x=>!finite(x))))return;
  if(closed)ps.push(ps[0]);
  vertices+=ps.length;if(vertices>250000||primitives.length>40000)throw Error('Rzut przekracza limit złożoności.');
  for(const p of ps)bounds(p);layers.add(layer);primitives.push({kind:'line',points:ps,layer});
 }
 function arc(cx,cy,r,a,b,m,layer){
  if(![cx,cy,r,a,b].every(finite)||r<=0)return;
  while(b<a)b+=2*Math.PI;
  const span=Math.min(2*Math.PI,b-a),n=Math.max(6,Math.ceil(span/(Math.PI/24)));
  emit(Array.from({length:n+1},(_,i)=>vertex(cx+r*Math.cos(a+i*span/n),cy+r*Math.sin(a+i*span/n))),m,layer);
 }
 function bulgeSegment(a,b){
  const q=Number(a.bulge)||0;if(!q)return [a,b];
  const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(!d)return [a,b];
  const theta=4*Math.atan(q),offset=d*(1-q*q)/(4*q),cx=(a.x+b.x)/2-dy/d*offset,cy=(a.y+b.y)/2+dx/d*offset,r=Math.hypot(a.x-cx,a.y-cy),ang=Math.atan2(a.y-cy,a.x-cx),n=Math.max(4,Math.min(96,Math.ceil(Math.abs(theta)/(Math.PI/24))));
  return Array.from({length:n+1},(_,i)=>vertex(cx+r*Math.cos(ang+theta*i/n),cy+r*Math.sin(ang+theta*i/n)));
 }
 function walk(entities,m,depth,inherited='0',seen=new Set()){
  if(depth>12){warnings.add('Pominięto zagnieżdżone bloki >12 poziomów');return;}
  for(const e of entities||[]){
   if(e.inPaperSpace===true)continue;
   const layer=String(e.layer==='0'?inherited:e.layer||inherited).slice(0,120),type=e.type;
   if(e.visible===false)continue;
   if(type==='LINE')emit(e.vertices||[],m,layer);
   else if(type==='LWPOLYLINE'||type==='POLYLINE'){
    const vs=(e.vertices||[]).filter(validPoint),closed=!!e.shape;
    if(vs.length>1){let out=[];for(let i=0;i<vs.length-1+(closed?1:0);i++)out.push(...bulgeSegment(vs[i],vs[(i+1)%vs.length]).slice(0,-1));out.push(closed?vs[0]:vs.at(-1));emit(out,m,layer);}
   }else if(type==='CIRCLE'||type==='ARC')arc(e.center?.x,e.center?.y,e.radius,type==='CIRCLE'?0:e.startAngle,type==='CIRCLE'?2*Math.PI:e.endAngle,m,layer);
   else if(type==='ELLIPSE'){
    const c=e.center,v=e.majorAxisEndPoint,r=e.axisRatio,a=e.startAngle??0,b=e.endAngle??2*Math.PI;
    if(validPoint(c)&&validPoint(v)&&finite(r)&&finite(a)&&finite(b)){const n=64,span=(b<a?b+2*Math.PI:b)-a;emit(Array.from({length:n+1},(_,i)=>{let t=a+span*i/n;return vertex(c.x+v.x*Math.cos(t)-v.y*r*Math.sin(t),c.y+v.y*Math.cos(t)+v.x*r*Math.sin(t));}),m,layer);}
   }else if(type==='INSERT'){
    const block=dxf.blocks?.[e.name];if(!block||seen.has(e.name)){warnings.add('Pominięto brakujący lub cykliczny blok');continue;}
    const pos=e.position||{x:0,y:0},base=block.position||{x:0,y:0};
    if(!validPoint(pos)||!validPoint(base))continue;
    const a=(e.rotation||0)*Math.PI/180,sx=e.xScale??1,sy=e.yScale??1,cs=Math.cos(a),sn=Math.sin(a);
    const rc=Math.max(1,Math.min(20,e.rowCount||1)),cc=Math.max(1,Math.min(20,e.columnCount||1));const next=new Set(seen).add(e.name);
    if((e.rowCount||1)>20||(e.columnCount||1)>20)warnings.add('Ograniczono wielokrotne wstawienie bloku');
    for(let i=0;i<rc;i++)for(let j=0;j<cc;j++){
     let x=j*(e.columnSpacing||0)-base.x,y=i*(e.rowSpacing||0)-base.y;
     let t=[cs*sx,sn*sx,-sn*sy,cs*sy,pos.x+cs*sx*x-sn*sy*y,pos.y+sn*sx*x+cs*sy*y];walk(block.entities,mul(m,t),depth+1,layer,next);
    }
   }else if(type==='TEXT'||type==='MTEXT'){
    let p=e.startPoint||e.position,h=e.textHeight||e.height;
    if(!validPoint(p)||!finite(h)||h<=0)continue;
    const xy=transform(m,p),scale=Math.hypot(m[0],m[1]),size=h*scale;
    let value=String(e.text||'').replace(/\\P/g,' ').replace(/\\[^;{}]*;/g,'').replace(/[{}]/g,'').slice(0,300);
    if(!value||!finite(size)||xy.some(x=>!finite(x)))continue;
    if(primitives.length>=40000)throw Error('Rzut przekracza limit encji.');
    bounds(xy);bounds([xy[0]+size*value.length*.55,xy[1]+size]);layers.add(layer);primitives.push({kind:'text',x:xy[0],y:xy[1],size,text:value,layer});
   }else if(type==='SOLID'||type==='3DFACE'){emit(e.points||e.vertices||[],m,layer,true);}
   else if(type==='SPLINE'){warnings.add('Splajny pokazano w uproszczeniu');emit(e.fitPoints?.length>1?e.fitPoints:e.controlPoints||[],m,layer);}
   else if(type==='POINT'){let p=e.position;if(validPoint(p))emit([vertex(p.x-.01,p.y),vertex(p.x+.01,p.y)],m,layer);}
   else if(type==='DIMENSION'&&e.block&&dxf.blocks?.[e.block]){walk(dxf.blocks[e.block].entities,m,depth+1,layer,seen);}
   else warnings.add('Pominięto typ encji: '+String(type).slice(0,35));
  }
 }
 walk(dxf.entities,identity,0);
 if(!primitives.length||!finite(minX)||!finite(minY)||maxX-minX+maxY-minY<=0)throw Error('Rysunek nie zawiera obsługiwanej geometrii 2D.');
 const unit=Number(dxf.header?.['$INSUNITS']);
 return {primitives,bounds:[minX,minY,maxX,maxY],layers:[...layers].sort(),unitMeters:unitMeters[unit]||null,warnings:[...warnings],version:1};
}
async function run(){
 const [filename,format,outfile]=process.argv.slice(2);
 let content=fs.readFileSync(filename);
 if(format==='dwg'){
  if(!/^AC10\d\d/.test(content.subarray(0,6).toString('ascii')))throw Error('Plik nie ma poprawnego nagłówka DWG.');
  const {LibreDwg}=await import('@mlightcad/libredwg-web');
  const wasm=path.join(path.dirname(require.resolve('@mlightcad/libredwg-web')),'../wasm/');
  const lib=await LibreDwg.create(wasm);
  const bytes=lib.dwg_write_dxf(content.buffer.slice(content.byteOffset,content.byteOffset+content.byteLength));
  if(!bytes||!bytes.byteLength||bytes.byteLength>48*1024*1024)throw Error('Konwersja DWG nie powiodła się lub przekracza limit.');
  content=Buffer.from(bytes);
 }
 if(content.subarray(0,22).toString().startsWith('AutoCAD Binary DXF'))throw Error('Wgraj tekstowy plik DXF lub DWG.');
 const raw=content.toString('utf8');
 const dxf=new DxfParser().parseSync(raw);
 const result=geometry(dxf);
 // The DXF parser does not recognize every entity; mark these before viewing.
 const unsupported=new Set();
 const supported=new Set(['LINE','LWPOLYLINE','POLYLINE','VERTEX','SEQEND','CIRCLE','ARC','ELLIPSE','INSERT','TEXT','MTEXT','SOLID','3DFACE','SPLINE','POINT','DIMENSION','ATTRIB','ATTDEF']);
 let inEntities=false;let lines=raw.split(/\r?\n/);
 for(let i=0;i+1<lines.length;i+=2){if(lines[i].trim()==='0'&&lines[i+1].trim()==='SECTION'&&lines[i+2]?.trim()==='2'){inEntities=['ENTITIES','BLOCKS'].includes(lines[i+3]?.trim());}if(lines[i].trim()==='0'&&inEntities){const name=lines[i+1].trim();if(!supported.has(name)&&!['SECTION','ENDSEC','BLOCK','ENDBLK'].includes(name))unsupported.add(name);}}
 result.warnings.push(...[...unsupported].slice(0,50).map(x=>'Nieobsługiwany typ DXF: '+x.slice(0,40)));
 fs.writeFileSync(outfile,JSON.stringify(result)); 
}
module.exports={geometry};
if(require.main===module)run().catch(e=>{console.error(String(e.message).slice(0,250));process.exitCode=1;});
