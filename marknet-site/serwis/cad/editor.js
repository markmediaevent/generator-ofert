'use strict';
(()=>{
const C=window.MarkNetCadCatalog,$=id=>document.getElementById(id),canvas=$('canvas'),ctx=canvas.getContext('2d');
const API_BASE=['marknet.com.pl','www.marknet.com.pl'].includes(location.hostname)?'https://marknet-serwis-test.onrender.com':'';
const headers=()=>{const token=API_BASE?sessionStorage.getItem('marknet_serwis_access'):null;return token?{Authorization:'Bearer '+token}:{};};
const cables=Object.fromEntries(C.cables.map(c=>[c.id,c])),category=Object.fromEntries(C.categories.map(c=>[c.id,c]));
let project=null,overlay={devices:[],routes:[],unitMeters:null},selected=null,mode='select',chosen=null,activeRoute=null,hover=null,dirty=false,drag=null,undo=[],redo=[],saving=false,admin=false,viewport={x:0,y:0,scale:1},visible={},baseVisible={},list=[],orgs=[],requestId=0;
let measurePoints=[],basePaths=new Map(),baseText=[],focusBounds=null,calibrating=false;
const pdfView=new window.MarkNetPdfView.View(()=>render(),status=>$('status').textContent=status);
const maxUndo=35,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),copy=v=>JSON.parse(JSON.stringify(v));
const id=()=>crypto.randomUUID?.()||'d-'+Date.now()+'-'+Math.random().toString(36).slice(2);
const status=t=>{$('status').textContent=t;};
const make=(tag,text,cls)=>{let n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const option=(el,value,label)=>{let n=make('option',label);n.value=value;el.append(n);};
const show=(n,yes)=>n.classList.toggle('hidden',!yes);
const world=([x,y])=>[(x-viewport.x)/viewport.scale,(viewport.y-y)/viewport.scale];
const screen=([x,y])=>[x*viewport.scale+viewport.x,viewport.y-y*viewport.scale];
const eventPos=e=>{let b=canvas.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top];};
const geom=()=>project?.geometry;
const selectedObject=()=>selected?.type==='device'?overlay.devices.find(d=>d.id===selected.id):selected?.type==='route'?overlay.routes.find(r=>r.id===selected.id):null;
function warnUnsaved(){return !dirty||confirm('Projekt ma niezapisane zmiany. Opuścić bez zapisu?');}
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
async function api(url,options={}){
 const response=await fetch(API_BASE+url,{credentials:API_BASE?'omit':'same-origin',...options,headers:{...headers(),...(options.headers||{})}});
 if(response.status===401||response.status===403)lockCad('Moduł CAD dostępny wyłącznie dla właściciela MarkNet. ');
 let data={};try{data=await response.json();}catch{}
 if(!response.ok)throw Error(data.error||'Błąd serwera ('+response.status+').');
 return data;
}
function lockCad(message){
 admin=false;pdfView.close();project=null;overlay={devices:[],routes:[],unitMeters:null};selected=null;dirty=false;undo=[];redo=[];basePaths.clear();baseText=[];focusBounds=null;requestId++;
 if($('import-dialog').open)$('import-dialog').close();
 document.body.classList.add('cad-locked');$('workspace').inert=true;document.querySelector('.top-tools').inert=true;
 $('projects').replaceChildren();$('new').disabled=true;$('save').disabled=true;
 if($('legend-dialog').open)$('legend-dialog').close();$('print-image').removeAttribute('src');$('print-legend').replaceChildren();
 show($('auth-error'),true);$('auth-error').replaceChildren(make('span',message+' '),Object.assign(make('a','Wróć do panelu serwisu'),{href:'../'}));
}
function unlockCad(){admin=true;document.body.classList.remove('cad-locked');$('workspace').inert=false;document.querySelector('.top-tools').inert=false;show($('auth-error'),false);$('new').disabled=false;render();}
function setMode(m){calibrating=false;mode=m;activeRoute=null;hover=null;measurePoints=[];chosen=m==='place'?chosen:null;for(const k of ['select','pan','route','area','measure'])$(k).classList.toggle('active',k===m);$('finish').disabled=true;canvas.style.cursor=m==='pan'?'grab':m==='select'?'default':'crosshair';renderLibrary();render();status(m==='route'?'Kliknij pierwszy punkt trasy.':m==='place'?'Kliknij rzut, aby wstawić symbol.':m==='area'?'Przeciągnij prostokąt przybliżenia.':m==='measure'?'Kliknij pierwszy punkt pomiaru.':'Gotowy');}
function checkpoint(){undo.push(copy(overlay));if(undo.length>maxUndo)undo.shift();redo=[];dirty=true;buttons();}
function buttons(){
 $('save').disabled=!admin||!project||project.demo||!dirty||saving;
 $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;
 $('orig').disabled=!project||!!project.demo;
 for(const k of ['dxf','csv','print','calibrate'])$(k).disabled=!project;
 $('full-dxf').disabled=!project||!!geom()?.pdf;$('projects').disabled=saving;
 $('export-pdf').disabled=!project||!geom()?.pdf||saving;show($('export-pdf'),!!geom()?.pdf);
 $('include-legend').disabled=!project||saving;$('include-legend').checked=overlay.includeLegend===true;$('preview-legend').disabled=!project;$('finish').disabled=!(activeRoute?.points.length>=2);
}
function fitBounds(bounds){
 if(!project||!bounds)return;
 const [x0,y0,x1,y1]=bounds,w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 viewport.scale=clamp(Math.min((w-65)/Math.max(x1-x0,1e-8),(h-65)/Math.max(y1-y0,1e-8)),1e-10,1e9);viewport.x=w/2-(x0+x1)/2*viewport.scale;viewport.y=h/2+(y0+y1)/2*viewport.scale;render();
}
function fit(){if(project)fitBounds(geom().bounds);}
function fitMain(){if(project){fitBounds(focusBounds||geom().bounds);status('Główny rzut · Całość pokazuje także elementy poza budynkiem.');}}
// Isolate dominant cluster only for initial zoom, never delete or change objects.
function mainBounds(g){
 if(g.primitives.length<50)return g.bounds;
 const centers=g.primitives.filter(p=>g.layerDefaults?.[p.layer]!==false).map(p=>p.kind==='text'?[p.x,p.y]:p.points.reduce((a,x)=>[a[0]+x[0]/p.points.length,a[1]+x[1]/p.points.length],[0,0]));
 if(centers.length<50)return g.bounds;
 let group=centers;
 for(let pass=0;pass<6;pass++){
  let split=null;
  for(let axis=0;axis<2;axis++){
   const sorted=group.slice().sort((a,b)=>a[axis]-b[axis]),range=sorted.at(-1)[axis]-sorted[0][axis];if(!range)continue;
   for(let i=1;i<sorted.length;i++){
    const gap=(sorted[i][axis]-sorted[i-1][axis])/range,retained=Math.max(i,sorted.length-i);
    if(gap>=.055&&retained>=group.length*.85&&(!split||gap>split.gap))split={gap,next:i>sorted.length/2?sorted.slice(0,i):sorted.slice(i)};
   }
  }
  if(!split||split.next.length<centers.length*.85)break;group=split.next;
 }
 if(group.length===centers.length)return g.bounds;
 const a=group.map(x=>x[0]),b=group.map(x=>x[1]),x0=Math.min(...a),x1=Math.max(...a),y0=Math.min(...b),y1=Math.max(...b),pad=Math.max(x1-x0,y1-y0)*.05;
 return [x0-pad,y0-pad,x1+pad,y1+pad];
}
function cacheBase(){
 basePaths=new Map();baseText=[];
 for(const p of geom().primitives){
  if(p.kind==='text'){baseText.push(p);continue;}
  let path=basePaths.get(p.layer);if(!path){path=new Path2D();basePaths.set(p.layer,path);}
  p.points.forEach((v,i)=>{if(i)path.lineTo(v[0],v[1]);else path.moveTo(v[0],v[1]);});
 }
 focusBounds=mainBounds(geom());
}
function zoom(f,p=[canvas.clientWidth/2,canvas.clientHeight/2]){let [x,y]=world(p);viewport.scale=clamp(viewport.scale*f,1e-10,1e9);viewport.x=p[0]-x*viewport.scale;viewport.y=p[1]+y*viewport.scale;render();}
function drawShape(c,shape,color,scale=1){
 c.strokeStyle=color;c.fillStyle=color;c.lineWidth=1.5/scale;c.lineJoin='round';c.lineCap='round';
 for(const p of C.shapes[shape]||C.shapes.box){c.beginPath();if(p.t==='l'){c.moveTo(p.x1,p.y1);c.lineTo(p.x2,p.y2);c.stroke();}
 else if(p.t==='r'){c.rect(p.x,p.y,p.w,p.h);c.stroke();}
 else if(p.t==='c'){c.arc(p.x,p.y,p.r,0,Math.PI*2);c.stroke();}
 else if(p.t==='p'){p.p.forEach((v,i)=>{if(i%2===0)(i===0?c.moveTo:c.lineTo).call(c,v,p.p[i+1]);});c.stroke();}
 else if(p.t==='t'){c.font=p.size+'px sans-serif';c.fillText(p.s,p.x,p.y);}}
}
function renderLibrary(){
 const q=$('search').value.toLowerCase(),cat=$('category').value,brand=$('brand').value;
 const found=C.library.filter(x=>(!cat||x.category===cat)&&(!brand||x.brand===brand)&&(!q||[x.label,x.id,x.code,x.category,x.brand||'',x.model||''].join(' ').toLowerCase().includes(q)));
 $('lib-count').textContent=found.length+' / '+C.library.length;
 const pane=$('symbols');pane.replaceChildren();
 // Large libraries are deliberately paged to keep mobile scrolling responsive.
 let count=0;const more=make('button','Pokaż kolejne pozycje');const add=()=>{more.remove();const end=Math.min(found.length,count+80);for(;count<end;count++){let v=found[count],b=make('button',null,'symbol');b.type='button';b.classList.toggle('active',mode==='place'&&chosen===v.id);
 const preview=make('canvas');preview.width=72;preview.height=64;const cc=preview.getContext('2d');cc.translate(36,32);cc.scale(2.1,2.1);drawShape(cc,v.shape,v.color,1.05);
 const t=make('span',v.label);t.append(make('small',category[v.category].name+(v.brand?' · '+v.brand:'')));b.append(preview,t);b.addEventListener('click',()=>{if(!project){status('Najpierw otwórz rzut.');return;}chosen=v.id;setMode('place');});pane.append(b);}
 if(count<found.length)pane.append(more);};more.addEventListener('click',add);add();
}
function renderLayers(){const target=$('layers');target.replaceChildren();for(const c of C.categories){const l=make('label',null,'check'),inp=make('input');inp.type='checkbox';inp.checked=visible[c.id]!==false;inp.onchange=()=>{visible[c.id]=inp.checked;render();};l.append(inp,make('span',c.name));l.style.color=c.color;target.append(l);}
 renderBaseLayers();}
function filteredLayers(){const q=$('base-search').value.toLocaleLowerCase('pl');return (geom()?.layers||[]).filter(n=>n.toLocaleLowerCase('pl').includes(q));}
function renderBaseLayers(){const b=$('base-layers');b.replaceChildren();const all=geom()?.layers||[];$('base-count').textContent=all.length?'('+all.filter(n=>baseVisible[n]!==false).length+'/'+all.length+')':'';
 for(const name of filteredLayers()){const l=make('label',null,'check'),i=make('input');i.type='checkbox';i.checked=baseVisible[name]!==false;i.onchange=()=>{baseVisible[name]=i.checked;$('base-count').textContent='('+all.filter(n=>baseVisible[n]!==false).length+'/'+all.length+')';render();};l.append(i,make('span',name));b.append(l);}}
function bulkLayers(on){for(const name of filteredLayers())baseVisible[name]=on;renderBaseLayers();render();}
function drawDrawing(c,w,h,v=viewport,showSelection=true){
 const s=([x,y])=>[x*v.scale+v.x,v.y-y*v.scale];c.fillStyle='#fff';c.fillRect(0,0,w,h);
 if(!project)return;
 if(geom().pdf&&baseVisible['PDF – podkład']!==false)pdfView.draw(c,v);
 c.strokeStyle='#7d8897';c.fillStyle='#687584';
 c.save();c.translate(v.x,v.y);c.scale(v.scale,-v.scale);c.lineWidth=.85/v.scale;
 for(const [name,path] of basePaths)if(baseVisible[name]!==false)c.stroke(path);
 c.restore();
 for(const p of baseText){if(baseVisible[p.layer]===false)continue;const size=p.size*v.scale;if(size<3||size>800)continue;const [x,y]=s([p.x,p.y]);if(x<-w||x>w*1.5||y<-50||y>h+50)continue;c.font=clamp(size,3,200)+'px sans-serif';c.fillText(p.text,x,y);}
 for(const r of overlay.routes){
  const type=cables[r.cable];if(!type||visible[type.category]===false)continue;
  c.lineWidth=showSelection&&selected?.id===r.id?4:2.1;c.strokeStyle=type.color;c.setLineDash(type.id.startsWith('TRAY')||type.id==='LADDER'?[7,3]:[]);
  c.beginPath();r.points.forEach((xy,i)=>{const [x,y]=s(xy);if(i)c.lineTo(x,y);else c.moveTo(x,y);});c.stroke();c.setLineDash([]);
  if(showSelection&&selected?.id===r.id){c.fillStyle=type.color;for(const p of r.points){const [x,y]=s(p);c.fillRect(x-3,y-3,6,6);}}
  const p=s(r.points[Math.floor(r.points.length/2)]);c.font='11px sans-serif';c.fillStyle=type.color;c.fillText(r.tag||type.label,p[0]+5,p[1]-5);
 }
 for(const d of overlay.devices){
  const def=C.byId[d.symbol];if(!def||visible[def.category]===false)continue;const [x,y]=s([d.x,d.y]),size=clamp(d.size*v.scale/24,.18,60);
  if(d.fov&&d.range&&overlay.unitMeters){const rad=d.range/overlay.unitMeters*v.scale,angle=-d.angle*Math.PI/180,half=d.fov*Math.PI/360;c.beginPath();c.moveTo(x,y);c.arc(x,y,Math.min(rad,100000),angle-half,angle+half);c.closePath();c.fillStyle=def.color+'20';c.fill();c.strokeStyle=def.color+'77';c.lineWidth=1;c.stroke();}
  c.save();c.translate(x,y);c.rotate(-d.angle*Math.PI/180);c.scale(size,size);
  if(showSelection&&selected?.id===d.id){c.strokeStyle='#1976c9';c.lineWidth=1/size;c.setLineDash([3/size,2/size]);c.strokeRect(-15,-14,30,28);c.setLineDash([]);}
  c.fillStyle='rgba(255,255,255,.82)';c.fillRect(-13,-12,26,24);drawShape(c,def.shape,def.color,size);c.restore();
  c.font='600 '+clamp(11*size,9,20)+'px sans-serif';c.textAlign='center';c.fillStyle=def.color;const label=d.tag||def.code;c.fillText(label,x,y+size*14+10);c.textAlign='start';
 }
 if(showSelection&&drag?.kind==='area'&&drag.end){const [x,y]=drag.p,[xx,yy]=drag.end;c.strokeStyle='#1268ae';c.fillStyle='#1268ae20';c.fillRect(x,y,xx-x,yy-y);c.lineWidth=1;c.strokeRect(x,y,xx-x,yy-y);}
 if(showSelection&&measurePoints.length){const a=s(measurePoints[0]),b=measurePoints[1]?s(measurePoints[1]):hover?s(hover):a;c.strokeStyle='#1268ae';c.lineWidth=2;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();}
 if(showSelection&&activeRoute){c.strokeStyle=cables[activeRoute.cable].color;c.lineWidth=2;c.setLineDash([5,4]);c.beginPath();[...activeRoute.points,...(hover?[hover]:[])].forEach((p,i)=>{let [x,y]=s(p);if(i)c.lineTo(x,y);else c.moveTo(x,y);});c.stroke();c.setLineDash([]);}
}
function render(){
 let dpr=Math.min(window.devicePixelRatio||1,2),w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
 ctx.setTransform(dpr,0,0,dpr,0,0);drawDrawing(ctx,w,h);buttons();if(geom()?.pdf&&baseVisible['PDF – podkład']!==false)pdfView.schedule(viewport,w,h,dpr);
}
const rz=new ResizeObserver(()=>render());rz.observe(canvas);
function addSymbol(p){
 const def=C.byId[chosen];if(!def)return;
 if(overlay.devices.length>=1000){status('Limit 1000 urządzeń.');return;}
 checkpoint();const range=Math.max(geom().bounds[2]-geom().bounds[0],geom().bounds[3]-geom().bounds[1]);let size=clamp(24/viewport.scale,range/3000,range/6);
 let n=1,tag;do{tag=def.code+'-'+String(n++).padStart(3,'0');}while(overlay.devices.some(d=>d.tag===tag));
 const d={id:id(),symbol:def.id,x:p[0],y:p[1],angle:0,size,tag,brand:def.brand||'',model:def.model||'',ip:'',serial:'',port:'',rack:'',notes:'',fov:def.extra==='camera'?90:0,range:def.extra==='camera'?10:0};
 overlay.devices.push(d);visible[def.category]=true;selected={type:'device',id:d.id};renderProperties();renderLayers();render();status('Dodano '+d.tag+' · '+def.label);
}
const lengthOf=r=>r.points.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p[0]-r.points[i][0],p[1]-r.points[i][1]),0);
const routeLen=r=>overlay.unitMeters?(lengthOf(r)*overlay.unitMeters).toFixed(2)+' m':lengthOf(r).toFixed(2)+' j. CAD (ustaw skalę)';
function distSegment(p,a,b){const x=b[0]-a[0],y=b[1]-a[1],t=clamp(((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y||1),0,1);return Math.hypot(p[0]-a[0]-x*t,p[1]-a[1]-y*t);}
function hit(p){
 for(let i=overlay.devices.length-1;i>=0;i--){let d=overlay.devices[i];if(visible[C.byId[d.symbol]?.category]===false)continue;let xy=screen([d.x,d.y]);if(Math.hypot(xy[0]-p[0],xy[1]-p[1])<=Math.max(11,d.size*viewport.scale*.65))return {type:'device',id:d.id};}
 for(let i=overlay.routes.length-1;i>=0;i--){let r=overlay.routes[i];if(visible[cables[r.cable]?.category]===false)continue;for(let j=1;j<r.points.length;j++)if(distSegment(p,screen(r.points[j-1]),screen(r.points[j]))<=7)return {type:'route',id:r.id};}
 return null;
}
function snap(p){let best=null,min=14;for(const d of overlay.devices){if(visible[C.byId[d.symbol]?.category]===false)continue;const q=screen([d.x,d.y]),ds=Math.hypot(p[0]-q[0],p[1]-q[1]);if(ds<min){min=ds;best=d;}}return best?{p:[best.x,best.y],id:best.id}:{p:world(p),id:''};}
function addPoint(p){const v=snap(p);if(!activeRoute){activeRoute={points:[],cable:$('cable').value,from:v.id,to:''};}const a=activeRoute.points.at(-1);if(!a||Math.hypot(v.p[0]-a[0],v.p[1]-a[1])>1e-8){activeRoute.points.push(v.p);activeRoute.to=v.id;}if(activeRoute.points.length>=500)finish();render();status('Punkty trasy: '+(activeRoute?.points.length||0)+' · zakończ przyciskiem lub Enter.');}
function finish(){if(!activeRoute||activeRoute.points.length<2)return;if(overlay.routes.length>=500){status('Limit tras w projekcie.');return;}checkpoint();let n=1,tag;do{tag='TR-'+String(n++).padStart(3,'0');}while(overlay.routes.some(r=>r.tag===tag));const r={...activeRoute,id:id(),tag,port:'',notes:''};overlay.routes.push(r);selected={type:'route',id:r.id};activeRoute=null;visible[cables[r.cable].category]=true;renderLayers();renderProperties();render();status('Dodano trasę '+r.tag+' · '+routeLen(r));}
canvas.onpointerdown=e=>{
 if(!project||saving)return;
 canvas.focus();const p=eventPos(e);if(e.button===1||e.button===2||mode==='pan'){drag={kind:'pan',p,x:viewport.x,y:viewport.y};canvas.setPointerCapture(e.pointerId);e.preventDefault();return;}
 if(e.button!==0)return;
 if(mode==='area'){drag={kind:'area',p,end:p};canvas.setPointerCapture(e.pointerId);return;}
 if(mode==='measure'){const q=snap(p).p;if(measurePoints.length===2)measurePoints=[];measurePoints.push(q);if(measurePoints.length===2){const [a,b]=measurePoints,d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(calibrating&&d>0){const input=prompt('Podaj rzeczywistą odległość między punktami w metrach, np. 5.20');const m=Number(String(input||'').replace(',','.'));if(Number.isFinite(m)&&m>0&&m/d>=1e-10&&m/d<=1e6){checkpoint();overlay.unitMeters=m/d;$('unit').value=overlay.unitMeters;renderProperties();status('Skalibrowano: '+m+' m.');}else status('Kalibracja anulowana.');calibrating=false;render();return;}status('Pomiar: '+(overlay.unitMeters?(d*overlay.unitMeters).toFixed(3)+' m':d.toFixed(2)+' j. CAD — ustaw skalę'));}else status('Kliknij drugi punkt.');render();return;}
 if(mode==='place'){addSymbol(world(p));return;}if(mode==='route'){addPoint(p);return;}
 selected=hit(p);renderProperties();render();
 if(selected?.type==='device'){let d=selectedObject();drag={kind:'device',p,orig:[d.x,d.y],id:d.id,started:false};canvas.setPointerCapture(e.pointerId);}
};
canvas.onpointermove=e=>{let p=eventPos(e);if(!project)return;const w=world(p);$('coordinates').textContent='X '+w[0].toFixed(1)+'  Y '+w[1].toFixed(1);
 if(drag?.kind==='pan'){viewport.x=drag.x+p[0]-drag.p[0];viewport.y=drag.y+p[1]-drag.p[1];render();}
 else if(drag?.kind==='device'){let d=overlay.devices.find(x=>x.id===drag.id);if(!d)return;const dx=p[0]-drag.p[0],dy=p[1]-drag.p[1];if(!drag.started&&Math.hypot(dx,dy)>3){checkpoint();drag.started=true;}if(drag.started){d.x=drag.orig[0]+dx/viewport.scale;d.y=drag.orig[1]-dy/viewport.scale;for(const r of overlay.routes){if(r.from===d.id)r.points[0]=[d.x,d.y];if(r.to===d.id)r.points[r.points.length-1]=[d.x,d.y];}render();}}
 else if(drag?.kind==='area'){drag.end=p;render();}
 else if((mode==='route'&&activeRoute)||(mode==='measure'&&measurePoints.length===1)){hover=snap(p).p;render();}
};
canvas.onpointerup=()=>{let a=drag;drag=null;if(a?.kind==='area'&&a.end&&Math.abs(a.p[0]-a.end[0])>8&&Math.abs(a.p[1]-a.end[1])>8){const p=world(a.p),q=world(a.end);fitBounds([Math.min(p[0],q[0]),Math.min(p[1],q[1]),Math.max(p[0],q[0]),Math.max(p[1],q[1])]);}else if(a?.kind==='area')render();};canvas.onpointercancel=()=>{drag=null;render();};
canvas.oncontextmenu=e=>e.preventDefault();canvas.ondblclick=()=>{if(mode==='route')finish();};
canvas.addEventListener('wheel',e=>{if(project){e.preventDefault();zoom(e.deltaY<0?1.18:1/1.18,eventPos(e));}},{passive:false});
function inputField(parent,label,value,onChange,{type='text',min,max,step}={}){
 let l=make('label',label),i=make(type==='textarea'?'textarea':'input');if(type!=='textarea')i.type=type;if(min!=null)i.min=min;if(max!=null)i.max=max;if(step!=null)i.step=step;i.value=value??'';i.onchange=()=>onChange(type==='number'?Number(i.value):i.value);l.append(i);parent.append(l);return i;
}
function update(obj,key,v){if(obj[key]===v)return;checkpoint();obj[key]=v;render();}
function renderProperties(){
 const obj=selectedObject(),p=$('properties');p.replaceChildren();$('selection-label').textContent=obj?.tag||'';
 if(!obj){p.textContent='Wybierz urządzenie lub trasę.';return;}
 if(selected.type==='device'){
  const def=C.byId[obj.symbol];p.append(make('strong',def.label));inputField(p,'Oznaczenie',obj.tag,v=>update(obj,'tag',v.slice(0,80)));inputField(p,'Producent',obj.brand,v=>update(obj,'brand',v.slice(0,80)));inputField(p,'Dokładny model',obj.model,v=>update(obj,'model',v.slice(0,160)));inputField(p,'Adres IP',obj.ip,v=>update(obj,'ip',v.slice(0,80)));inputField(p,'Numer seryjny',obj.serial,v=>update(obj,'serial',v.slice(0,100)));inputField(p,'Port switcha',obj.port,v=>update(obj,'port',v.slice(0,100)));inputField(p,'Szafa / obudowa / pozycja U',obj.rack,v=>update(obj,'rack',v.slice(0,100)));inputField(p,'Obrót (°)',obj.angle,v=>Number.isFinite(v)&&update(obj,'angle',clamp(v,-360,360)),{type:'number',step:5,min:-360,max:360});inputField(p,'Rozmiar w jednostkach CAD',obj.size,v=>v>0&&update(obj,'size',clamp(v,1e-8,1e10)),{type:'number',step:'any',min:0.00000001});
  if(def.extra==='camera'||def.extra==='detector'){inputField(p,'Kąt pola detekcji / widzenia (°)',obj.fov,v=>Number.isFinite(v)&&update(obj,'fov',clamp(v,0,360)),{type:'number',min:0,max:360});inputField(p,'Zasięg umowny (m)',obj.range,v=>v>=0&&update(obj,'range',clamp(v,0,100000)),{type:'number',step:'any',min:0});}
  if(def.category==='SSWIN'){
   for(const [key,label,max] of [['zone','Strefa',80],['input','Wejście centrali / ekspandera',80],['wire','Typ przewodu',100]])inputField(p,label,obj[key],v=>update(obj,key,v.slice(0,max)));
   for(const [key,label,max] of [['mountHeight','Wysokość montażu [m]',1000],['wireLength','Długość przewodu [m]',100000]]){const f=inputField(p,label,obj[key],v=>update(obj,key,Number.isFinite(v)&&v>=0&&v<=max?v:null),{type:'number',step:'any',min:0,max});f.onchange=()=>update(obj,key,f.value===''?null:Number.isFinite(f.valueAsNumber)&&f.valueAsNumber>=0&&f.valueAsNumber<=max?f.valueAsNumber:null);}
   const l=make('label','Konfiguracja linii'),sel=make('select');for(const v of ['','NC','NO','EOL','2EOL/NC','2EOL/NO','3EOL','BUS','RF'])option(sel,v,v||'Nie określono');sel.value=obj.connection||'';sel.onchange=()=>update(obj,'connection',sel.value);l.append(sel);p.append(l);
  }
 }else{
  p.append(make('strong',cables[obj.cable].label),make('p','Długość: '+routeLen(obj)));inputField(p,'Oznaczenie',obj.tag,v=>update(obj,'tag',v.slice(0,80)));
  for(const [key,label] of [['from','Od urządzenia'],['to','Do urządzenia']]){let l=make('label',label),sel=make('select');option(sel,'','Bez powiązania');for(const d of overlay.devices)option(sel,d.id,d.tag+' · '+(d.model||C.byId[d.symbol].label));sel.value=obj[key];sel.onchange=()=>{checkpoint();obj[key]=sel.value;const d=overlay.devices.find(x=>x.id===sel.value);if(d)obj.points[key==='from'?0:obj.points.length-1]=[d.x,d.y];renderProperties();render();};l.append(sel);p.append(l);}inputField(p,'Port docelowy',obj.port,v=>update(obj,'port',v.slice(0,100)));
 }
 inputField(p,'Notatki',obj.notes,v=>update(obj,'notes',v.slice(0,400)),{type:'textarea'});
 const del=make('button','Usuń element','danger');del.onclick=remove; p.append(del);
}
function remove(){const obj=selectedObject();if(!obj||saving)return;checkpoint();if(selected.type==='device'){overlay.devices=overlay.devices.filter(d=>d.id!==obj.id);for(const r of overlay.routes){if(r.from===obj.id)r.from='';if(r.to===obj.id)r.to='';}}else overlay.routes=overlay.routes.filter(d=>d.id!==obj.id);selected=null;renderProperties();render();}
function applyUndo(direction){const from=direction<0?undo:redo,to=direction<0?redo:undo;if(!from.length||saving)return;to.push(copy(overlay));overlay=from.pop();dirty=true;selected=null;$('unit').value=overlay.unitMeters??'';renderProperties();render();}
function openProject(p){
 pdfView.close();
 project=p;overlay=copy(p.overlay);visible={};baseVisible=Object.assign(Object.create(null),p.geometry.layerDefaults||{});cacheBase();$('base-search').value='';undo=[];redo=[];activeRoute=null;selected=null;dirty=false;
 $('project-name').textContent=p.name;$('project-details').textContent=[p.organization_name,p.building,p.floor,p.filename,p.geometry.pdf?'Strona '+p.geometry.pdf.page+'/'+p.geometry.pdf.count:''].filter(Boolean).join(' · ');
 $('unit').value=overlay.unitMeters??'';show($('empty'),false);
 $('warnings').replaceChildren();if(p.geometry.warnings.length){$('warnings').append(make('strong','Uwaga: podgląd uproszczony'),...p.geometry.warnings.slice(0,20).map(w=>make('div',w)));}
 renderLayers();renderProperties();setMode('select');requestAnimationFrame(fitMain);
}
async function load(id){let seq=++requestId;status('Otwieranie rzutu…');const p=await api('/api/admin/cad/projects/'+encodeURIComponent(id));if(seq!==requestId)return;openProject(p);if(p.geometry.pdf){status('Odczyt podkładu PDF…');try{const r=await fetch(API_BASE+'/api/admin/cad/projects/'+encodeURIComponent(id)+'/original',{credentials:API_BASE?'omit':'same-origin',headers:headers()});if(r.status===401||r.status===403)lockCad('Brak dostępu do modułu CAD.');if(!r.ok)throw Error('Nie udało się pobrać podkładu PDF.');const data=await r.arrayBuffer();if(seq!==requestId)return;const ok=await pdfView.open(data,p.geometry.pdf);if(ok&&seq===requestId){render();status('PDF · strona '+p.geometry.pdf.page+'/'+p.geometry.pdf.count+' · kliknij Kalibruj skalę przed pomiarem.');}}catch(e){if(seq===requestId){status('Błąd PDF: '+e.message);}}}}

async function refresh(){list=(await api('/api/admin/cad/projects')).projects;$('projects').replaceChildren();option($('projects'),'','Wybierz projekt');for(const p of list)option($('projects'),p.id,p.organization_name+' · '+p.name+(p.floor?' · '+p.floor:''));if(project&&!project.demo)$('projects').value=project.id;}
async function newProject(){if(!admin){status('Zaloguj się jako administrator.');return;}if(!warnUnsaved())return;try{orgs=(await api('/api/admin/cad/organizations')).organizations;$('org').replaceChildren();option($('org'),'','Wybierz klienta');for(const o of orgs)option($('org'),o.id,o.name);$('import-status').textContent='';$('import-dialog').showModal();}catch(e){status(e.message);}}
async function save(){
 if(!admin||!project||project.demo||saving)return;
 if(activeRoute){status('Najpierw zakończ trasę.');return;}
 saving=true;buttons();try{const snapshot=JSON.stringify(overlay),data=new FormData();data.append('revision',String(project.revision));data.append('overlay',snapshot);status('Zapisywanie…');const r=await api('/api/admin/cad/projects/'+project.id+'/save',{method:'POST',body:data});project.revision=r.revision;if(JSON.stringify(overlay)===snapshot)dirty=false;status('Zapisano · wersja '+r.revision);}catch(e){status(e.message);}finally{saving=false;buttons();}
}
function download(file,content,type){const url=URL.createObjectURL(new Blob([content],{type})),a=make('a');a.href=url;a.download=file;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);}
function filename(){return (project?.name||'MarkNet').replace(/[^a-zA-Z0-9ąćęłńóśźżĄĆĘŁŃÓŚŹŻ_-]+/g,'_').slice(0,80);}
function exportDxf(withBase){
 if(withBase&&geom()?.pdf){status('Podkład PDF nie jest konwertowany do DXF. Wybierz eksport PDF lub DXF nakładki.');return;}
 if(!project)return;
 const out=[];const group=(...values)=>out.push(...values.map(v=>String(v)));const line=(a,b,l)=>group(0,'LINE',8,l,10,a[0],20,a[1],30,0,11,b[0],21,b[1],31,0);
 const c=(p,r,l)=>group(0,'CIRCLE',8,l,10,p[0],20,p[1],30,0,40,r);
 const dxfText=s=>String(s).replace(/[\r\n]/g,' ').replace(/[^\x20-\x7e]/g,v=>'\\U+'+v.charCodeAt(0).toString(16).padStart(4,'0'));
 const text=(p,v,h,l)=>group(0,'TEXT',8,l,10,p[0],20,p[1],30,0,40,h,1,dxfText(v));
 const poly=(ps,l,closed=false)=>{for(let i=1;i<ps.length;i++)line(ps[i-1],ps[i],l);if(closed)line(ps.at(-1),ps[0],l);};
 const aci={CCTV:5,SSWIN:1,SKD:2,LAN:6,FIBER:6,RACK:4,SSP:1,TEL:4,AUTO:2,CABLE:8};
 const layer=c=>'MARKNET_'+c,routeLayer=r=>['ALARM6','ALARM8'].includes(r.cable)?'MARKNET_SSWIN_PRZEWODY':r.cable==='BUS'?'MARKNET_MAGISTRALA':r.cable.startsWith('PWR')?'MARKNET_ZASILANIE':layer(cables[r.cable].category);group(0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1015');
 const unit=Object.entries({1:.0254,2:.3048,4:.001,5:.01,6:1,7:1000,10:.9144,14:.1}).find(([,v])=>v===overlay.unitMeters)?.[0];if(unit)group(9,'$INSUNITS',70,unit);group(0,'ENDSEC',0,'SECTION',2,'TABLES',0,'TABLE',2,'LAYER',70,C.categories.length+(withBase?2:1)+(overlay.includeLegend?1:0)+5,0,'LAYER',2,'0',70,0,62,7,6,'CONTINUOUS');
 if(withBase)group(0,'LAYER',2,'MARKNET_BASE_SIMPLIFIED',70,0,62,8,6,'CONTINUOUS');
 for(const [name,col] of [['MARKNET_SSWIN_PRZEWODY',3],['MARKNET_MAGISTRALA',5],['MARKNET_ZASILANIE',30],['MARKNET_SSWIN_ZASIEGI',4],['MARKNET_SSWIN_OPISY',8]])group(0,'LAYER',2,name,70,0,62,col,6,'CONTINUOUS');
 if(overlay.includeLegend)group(0,'LAYER',2,'MARKNET_LEGENDA',70,0,62,7,6,'CONTINUOUS');
 for(const cat of C.categories)group(0,'LAYER',2,layer(cat.id),70,0,62,aci[cat.id]||7,6,'CONTINUOUS');
 group(0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'ENTITIES');
 if(withBase)for(const p of geom().primitives){if(p.kind==='line')poly(p.points,'MARKNET_BASE_SIMPLIFIED');else text([p.x,p.y],p.text,p.size,'MARKNET_BASE_SIMPLIFIED');}
 for(const r of overlay.routes){const l=routeLayer(r);poly(r.points,l);text(r.points[0],r.tag+' '+cables[r.cable].label,Math.max(geom().bounds[2]-geom().bounds[0],geom().bounds[3]-geom().bounds[1])/180,l);}
 for(const d of overlay.devices){const def=C.byId[d.symbol],l=layer(def.category),f=d.size/24,a=d.angle*Math.PI/180,transform=(x,y)=>[d.x+f*(x*Math.cos(a)+y*Math.sin(a)),d.y+f*(x*Math.sin(a)-y*Math.cos(a))];for(const p of C.shapes[def.shape]){
  if(p.t==='l')line(transform(p.x1,p.y1),transform(p.x2,p.y2),l);
  else if(p.t==='r')poly([[p.x,p.y],[p.x+p.w,p.y],[p.x+p.w,p.y+p.h],[p.x,p.y+p.h]].map(p=>transform(...p)),l,true);
  else if(p.t==='p'){let arr=[];for(let i=0;i<p.p.length;i+=2)arr.push(transform(p.p[i],p.p[i+1]));poly(arr,l);}
  else if(p.t==='c')c(transform(p.x,p.y),p.r*f,l);
 }if(def.category==='SSWIN'&&d.fov&&d.range&&overlay.unitMeters){const rad=d.range/overlay.unitMeters,pts=[[d.x,d.y]];for(let i=0;i<=36;i++){const angle=a+(i/36-.5)*d.fov*Math.PI/180;pts.push([d.x+rad*Math.cos(angle),d.y+rad*Math.sin(angle)]);}poly(pts,'MARKNET_SSWIN_ZASIEGI',true);}text([d.x+d.size*.55,d.y-d.size*.55],d.tag+' '+(d.model||def.label),d.size*.35,def.category==='SSWIN'?'MARKNET_SSWIN_OPISY':l);}
 if(overlay.includeLegend){
  const b=geom().bounds,span=Math.max(b[2]-b[0],b[3]-b[1],1e-8),u=span/90,rows=C.legendRows(overlay),x=Math.max(b[2],...overlay.devices.map(d=>d.x+d.size),...overlay.routes.map(r=>Math.max(...r.points.map(p=>p[0]))))+u*5,y=b[3],l='MARKNET_LEGENDA';
  text([x,y],'LEGENDA - MarkNet',u*1.6,l);
  rows.forEach((row,i)=>{const yy=y-u*(4+i*3),t=(a,b)=>[x+u*1.1+a*u/13,yy-b*u/13],sl=row.kind==='device'?layer(row.category):routeLayer({cable:row.code});
   if(row.kind==='route')line(t(-12,0),t(12,0),sl);else for(const p of C.shapes[row.shape]){if(p.t==='l')line(t(p.x1,p.y1),t(p.x2,p.y2),sl);else if(p.t==='r')poly([[p.x,p.y],[p.x+p.w,p.y],[p.x+p.w,p.y+p.h],[p.x,p.y+p.h]].map(a=>t(...a)),sl,true);else if(p.t==='p'){const pts=[];for(let j=0;j<p.p.length;j+=2)pts.push(t(p.p[j],p.p[j+1]));poly(pts,sl);}else if(p.t==='c')c(t(p.x,p.y),p.r*u/13,sl);}
   text([x+u*3,yy-u*.4],row.code+' | '+row.label+' | '+row.count,u*.8,l);
  });
 }
 group(0,'ENDSEC',0,'EOF');download(filename()+(withBase?'_rzut_uproszczony':'_nakladka')+'.dxf',out.join('\n')+'\n','application/dxf');
}
function csv(){const dev=id=>overlay.devices.find(d=>d.id===id)?.tag||'';const sanitize=v=>{let s=String(v??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};const rows=[['Typ','Oznaczenie','System','Symbol / trasa','Producent','Model','Adres IP','Numer seryjny','Szafa/U','Port','Od','Do','Długość [m]','Notatki','Strefa','Wejście centrali','Wysokość montażu [m]','Konfiguracja','Przewód','Długość przewodu [m]']];
 for(const d of overlay.devices){const def=C.byId[d.symbol];rows.push(['Urządzenie',d.tag,category[def.category].name,def.label,d.brand,d.model,d.ip,d.serial,d.rack,d.port,'','','',d.notes,d.zone,d.input,d.mountHeight,d.connection,d.wire,d.wireLength]);}
 for(const r of overlay.routes){const k=cables[r.cable];rows.push(['Trasa',r.tag,category[k.category].name,k.label,'','','','','',r.port,dev(r.from),dev(r.to),overlay.unitMeters?(lengthOf(r)*overlay.unitMeters).toFixed(2):'',r.notes,'','','','','','']);}
 download(filename()+'_zestawienie.csv','\uFEFF'+rows.map(r=>r.map(sanitize).join(';')).join('\r\n'),'text/csv;charset=utf-8');}
function legendTable(){
 const rows=C.legendRows(overlay),table=make('table',null,'legend-table'),head=make('thead'),hr=make('tr'),body=make('tbody');for(const x of ['Symbol','Kod','Opis / model','Ilość'])hr.append(make('th',x));head.append(hr);table.append(head,body);
 for(const row of rows){const tr=make('tr'),td=make('td'),icon=make('canvas');icon.width=80;icon.height=50;const c=icon.getContext('2d');c.translate(40,25);c.scale(2,2);
  if(row.kind==='device')drawShape(c,row.shape,row.color,1);else{c.strokeStyle=row.color;c.lineWidth=2;c.beginPath();c.moveTo(-16,0);c.lineTo(16,0);c.stroke();}
  td.append(icon);tr.append(td,make('td',row.code),make('td',row.label),make('td',String(row.count)));body.append(tr);
 }
 if(!rows.length){const tr=make('tr'),td=make('td','Brak urządzeń i tras');td.colSpan=4;tr.append(td);body.append(tr);}return table;
}
$('include-legend').onchange=()=>{if(project&&!saving){const checked=$('include-legend').checked;checkpoint();overlay.includeLegend=checked;render();}};
$('preview-legend').onclick=()=>{if(project){$('legend-preview').replaceChildren(legendTable());$('legend-dialog').showModal();}};
$('close-legend').onclick=()=>$('legend-dialog').close();
function print(){if(!project)return;const b=geom().bounds,w=2200,h=1450,v={scale:Math.min((w-110)/Math.max(b[2]-b[0],1e-8),(h-110)/Math.max(b[3]-b[1],1e-8))};v.x=w/2-(b[0]+b[2])/2*v.scale;v.y=h/2+(b[1]+b[3])/2*v.scale;let cn=make('canvas');cn.width=w;cn.height=h;drawDrawing(cn.getContext('2d'),w,h,v,false);$('print-title').textContent='MarkNet · '+project.name+' · '+(project.floor||'');$('print-image').src=cn.toDataURL();const p=$('print-legend');p.replaceChildren();if(overlay.includeLegend){p.append(make('h2','Legenda projektu'),legendTable());}if(geom().warnings.length)$('print-title').textContent+=' · Rzut uproszczony – zweryfikuj z oryginałem';window.print();}
async function exportPdf(){if(!admin||!project||!geom()?.pdf||saving)return;const pid=project.id,outName=filename()+'_strona_'+geom().pdf.page+'.pdf';const form=new FormData();form.append('overlay',JSON.stringify(overlay));saving=true;buttons();status('Generowanie wektorowej nakładki PDF…');try{const r=await fetch(API_BASE+'/api/admin/cad/projects/'+encodeURIComponent(pid)+'/export-pdf',{method:'POST',credentials:API_BASE?'omit':'same-origin',headers:headers(),body:form});if(r.status===401||r.status===403)lockCad('Brak dostępu do modułu CAD.');if(!r.ok){const e=await r.json().catch(()=>({}));throw Error(e.error||'Błąd eksportu PDF');}download(outName,await r.blob(),'application/pdf');status('Pobrano PDF – strona z oznaczeniami.');}catch(e){status(e.message);}finally{saving=false;buttons();}}
function demo(){
 if(!admin||!warnUnsaved())return;
 ++requestId;const ls=[],l=(a,b)=>ls.push({kind:'line',points:[a,b],layer:'ŚCIANY'}),r=(x,y,w,h)=>{l([x,y],[x+w,y]);l([x+w,y],[x+w,y+h]);l([x+w,y+h],[x,y+h]);l([x,y+h],[x,y]);};r(0,0,24000,15000);r(500,500,23000,14000);l([8500,500],[8500,14500]);l([16000,500],[16000,14500]);l([8500,7500],[23500,7500]);for(const [x,y,t] of [[2500,7500,'Hala'],[11000,3500,'Biuro'],[18000,3500,'Serwerownia'],[11000,11000,'Korytarz'],[18000,11000,'Magazyn']])ls.push({kind:'text',x,y,size:390,text:t,layer:'OPISY'});
 openProject({id:'demo',demo:true,name:'Rzut demonstracyjny',filename:'Przykład – nie zapisuje się na serwerze',geometry:{bounds:[0,0,24000,15000],primitives:ls,layers:['ŚCIANY','OPISY'],warnings:[],unitMeters:.001},overlay:{devices:[],routes:[],unitMeters:.001}});$('projects').value='';}
$('calibrate').onclick=()=>{if(!project)return;setMode('measure');calibrating=true;status('Kalibracja: kliknij pierwszy punkt znanego wymiaru.');};$('export-pdf').onclick=exportPdf;
let fileSeq=0;$('drawing-file').onchange=async()=>{const seq=++fileSeq,file=$('drawing-file').files[0],isPdf=!!file&&/\.pdf$/i.test(file.name);show($('pdf-page-field'),isPdf);$('pdf-page').value=1;$('pdf-page').max=200;if(!isPdf)return;$('pdf-page-info').textContent='Odczyt liczby stron…';try{const n=await window.MarkNetPdfView.getCount(file);if(seq!==fileSeq)return;$('pdf-page').max=Math.min(n,200);$('pdf-page-info').textContent='Plik zawiera '+n+' stron. Wybierz stronę do tego projektu.';}catch{if(seq===fileSeq)$('pdf-page-info').textContent='Nie odczytano liczby stron. Podaj numer ręcznie; plik zweryfikuje serwer.';}};
$('new').onclick=$('empty-import').onclick=newProject;$('cancel-import').onclick=()=>$('import-dialog').close();$('sample').onclick=demo;
$('import-form').onsubmit=async e=>{e.preventDefault();const form=e.currentTarget,button=$('submit-import');button.disabled=true;$('cancel-import').disabled=true;$('import-status').textContent='Konwersja i zapis rzutu…';try{const data=await api('/api/admin/cad/projects',{method:'POST',body:new FormData(form)});form.reset();++fileSeq;show($('pdf-page-field'),false);$('import-dialog').close();await refresh();await load(data.id);$('projects').value=data.id;}catch(e){$('import-status').textContent=e.message;}finally{button.disabled=false;$('cancel-import').disabled=false;}};
$('projects').onchange=async e=>{const val=e.target.value;if(!val)return;if(!warnUnsaved()){e.target.value=project&&!project.demo?project.id:'';return;}try{await load(val);}catch(e){status(e.message);}};
$('save').onclick=save;$('select').onclick=()=>setMode('select');$('pan').onclick=()=>setMode('pan');$('route').onclick=()=>{if(project)setMode('route');};$('finish').onclick=finish;$('undo').onclick=()=>applyUndo(-1);$('redo').onclick=()=>applyUndo(1);$('fit').onclick=fit;$('fit-main').onclick=fitMain;$('area').onclick=()=>{if(project)setMode('area');};$('measure').onclick=()=>{if(project)setMode('measure');};$('base-search').oninput=renderBaseLayers;$('base-all').onclick=()=>bulkLayers(true);$('base-none').onclick=()=>bulkLayers(false);$('base-reset').onclick=()=>{if(project){baseVisible=Object.assign(Object.create(null),geom().layerDefaults||{});renderBaseLayers();render();}};$('zoom-in').onclick=()=>zoom(1.25);$('zoom-out').onclick=()=>zoom(.8);$('search').oninput=renderLibrary;$('category').onchange=$('brand').onchange=renderLibrary;
$('unit').onchange=()=>{if(!project)return;const v=Number($('unit').value);update(overlay,'unitMeters',v>=1e-10&&v<=1e6?v:null);renderProperties();};
$('orig').onclick=async()=>{if(!project||project.demo)return;try{const r=await fetch(API_BASE+'/api/admin/cad/projects/'+project.id+'/original',{credentials:API_BASE?'omit':'same-origin',headers:headers()});if(r.status===401||r.status===403)lockCad('Brak dostępu do modułu CAD.');if(!r.ok)throw Error('Nie udało się pobrać oryginału.');download(project.filename,await r.blob(),'application/octet-stream');}catch(e){status(e.message);}};$('dxf').onclick=()=>exportDxf(false);$('full-dxf').onclick=()=>exportDxf(true);$('csv').onclick=csv;$('print').onclick=print;
document.addEventListener('keydown',e=>{if(!admin)return;if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)||$('import-dialog').open)return;if(e.key==='Escape')setMode('select');else if(e.key==='Enter'&&mode==='route')finish();else if(e.key==='Delete')remove();else if((e.ctrlKey||e.metaKey)&&e.key==='z'){e.preventDefault();applyUndo(e.shiftKey?1:-1);}else if((e.ctrlKey||e.metaKey)&&e.key==='s'){e.preventDefault();save();}});
for(const c of C.categories)option($('category'),c.id,c.name);
for(const b of [...new Set(C.library.map(x=>x.brand).filter(Boolean))].sort())option($('brand'),b,b);
for(const c of C.cables)option($('cable'),c.id,c.label);
renderLibrary();renderLayers();api('/api/me').then(async me=>{if(me.cadAccess!==true)throw Error('Moduł CAD dostępny wyłącznie dla właściciela MarkNet.');await refresh();unlockCad();}).catch(e=>lockCad(e.message));
})();
