'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {validate}=require('../cad-projects');
const {geometry}=require('../cad-parser.cjs');
const C=require('../public/cad/catalog');
assert.equal(new Set(C.library.map(x=>x.id)).size,C.library.length);
assert.ok(C.library.length>=1400);
for(const x of C.library)assert.ok(C.shapes[x.shape],x.id+' shape missing');
for(const brand of ['MikroTik','Aruba/HPE','Hikvision','Dahua','ATTE','SATEL'])assert.ok(C.library.filter(x=>x.brand===brand).length>=20);
const p=geometry({header:{$INSUNITS:4},entities:[{type:'LINE',layer:'WALL',vertices:[{x:0,y:0},{x:1000,y:1000}]},{type:'CIRCLE',layer:'WALL',center:{x:500,y:500},radius:100},{type:'INSERT',name:'A',position:{x:200,y:400},rotation:90}],blocks:{A:{position:{x:0,y:0},entities:[{type:'LINE',vertices:[{x:0,y:0},{x:100,y:0}]}]}}});
assert.equal(p.unitMeters,.001);assert.equal(p.primitives.length,3);assert.deepEqual(p.bounds,[0,0,1000,1000]);assert.ok(Math.abs(p.primitives[2].points[1][1]-500)<1e-7);
const layers=geometry({tables:{layer:{layers:{HIDDEN:{visible:false},FROZEN:{frozen:true},ON:{visible:true}}}},entities:['HIDDEN','FROZEN','ON'].map(layer=>({type:'LINE',layer,vertices:[{x:0,y:0},{x:1,y:1}]}))});
assert.deepEqual({...layers.layerDefaults},{HIDDEN:false,FROZEN:false,ON:true});
const d={id:'a',symbol:'cam-bullet',x:200,y:400,angle:0,size:30,tag:'CAM-001'};
const r={id:'b',cable:'UTP6',points:[[200,400],[1000,0]],from:'a',to:'missing'};
const result=validate({devices:[d],routes:[r],unitMeters:.001});assert.equal(result.routes[0].to,'');assert.equal(result.routes[0].from,'a');assert.equal(result.devices[0].symbol,'cam-bullet');
assert.throws(()=>validate({devices:[{...d,symbol:'__proto__'}],routes:[]}));
assert.throws(()=>validate({devices:[d,d],routes:[]}));
assert.throws(()=>validate({devices:[],routes:[{...r,points:[[Infinity,0],[1,1]]}]}));
const source=fs.readFileSync(require.resolve('../cad-projects'),'utf8');
for(const m of source.matchAll(/app\.(get|post)\(p\+[^,]+,([^\n]+)/g))assert.match(m[2],/^auth,(?:adminOnly,cadOwnerOnly|accessOnly),/);
console.log('MarkNet CAD: katalog, geometria, walidacja i uprawnienia OK.');

assert.notEqual(C.byId.pir.shape,C.byId.dual.shape);assert.equal(C.byId['satel-slim-dual'].shape,C.byId.dual.shape);
const legend=validate({devices:[{...d,symbol:'pir',zone:'01',input:'Z1',mountHeight:2.4,connection:'2EOL/NC',wire:'YTDY',wireLength:12},{...d,id:'c',symbol:'pir'}],routes:[],includeLegend:true});assert.equal(legend.includeLegend,true);assert.equal(legend.devices[0].connection,'2EOL/NC');assert.equal(legend.devices[0].mountHeight,2.4);assert.equal(C.legendRows(legend)[0].count,2);assert.equal(validate({devices:[],routes:[]}).includeLegend,false);

const placement={x:10,y:100,width:80},ov=validate({devices:[{...d,symbol:'pir'}],routes:[],includeLegend:true,legendPlacement:placement});
assert.deepEqual(ov.legendPlacement,placement);assert.equal(validate({devices:[],routes:[]}).legendPlacement,null);
assert.throws(()=>validate({devices:[],routes:[],legendPlacement:{x:0,y:0,width:-2}}));
const ld=C.legendDrawing(ov);assert.ok(ld.items.some(p=>p.t==='t'&&p.s==='PIR'));assert.ok(ld.height>54);assert.ok(C.legendFits(placement,ld,[0,0,100,100]));assert.equal(C.legendFits({...placement,x:60},ld,[0,0,100,100]),false);
const sized=C.resizeSymbols([{id:'a',size:10,x:5},{id:'b',size:20,x:6}],['a'],{factor:2});assert.equal(sized[0].size,20);assert.equal(sized[0].x,5);assert.equal(sized[1].size,20);assert.equal(C.resizeSymbols(sized,['a','b'],{size:15})[1].size,15);assert.throws(()=>C.resizeSymbols(sized,['a'],{factor:NaN}));

const redRoute={...r,id:'red',cable:'ALARM6',color:'#FF0011'},blueRoute={...r,id:'blue',cable:'ALARM6',color:'#123ABC'},defRoute={...r,id:'default',cable:'ALARM6'},sameRed={...redRoute,id:'red2'};
const colorOv=validate({devices:[d],routes:[redRoute,blueRoute,defRoute,sameRed]});assert.equal(colorOv.routes[0].color,'#ff0011');assert.equal(colorOv.routes[2].color,null);assert.equal(C.routeColor(colorOv.routes[2]),'#198754');assert.equal(C.routeColor({cable:'ALARM6',color:'invalid'}),'#198754');const colorRows=C.legendRows(colorOv).filter(x=>x.kind==='route');assert.equal(colorRows.length,3);assert.equal(colorRows.find(x=>x.color==='#ff0011').count,2);assert.ok(C.legendDrawing(colorOv).items.some(p=>p.routeColor&&p.color==='#123abc'));

const addedCables=[["ALARM4","YTDY 4×0,5","SSWIN","#198754"],["YDYP-3X15","YDYp 3×1,5","RACK","#f57c00"],["YDYP-3X25","YDYp 3×2,5","RACK","#f57c00"],["YDY-3X15","YDY 3×1,5","RACK","#f57c00"],["YDY-3X25","YDY 3×2,5","RACK","#f57c00"],["YDY-5X15","YDY 5×1,5","RACK","#f57c00"],["YDY-5X25","YDY 5×2,5","RACK","#f57c00"]];
assert.equal(new Set(C.cables.map(c=>c.id)).size,C.cables.length);
for(const [id,label,category,color] of addedCables){const cable=C.cables.find(c=>c.id===id);assert.deepEqual(cable,{id,label,category,color});const ov=validate({devices:[],routes:[{id:'new-route',cable:id,points:[[0,0],[1,1]],color:'#123ABC'}]});assert.equal(ov.routes[0].cable,id);assert.equal(C.routeColor(ov.routes[0]),'#123abc');assert.ok(C.legendRows(ov)[0].label.includes(label));}
console.log('MarkNet CAD: przewody YTDY 4×0,5, YDYp, YDY – katalog, walidacja i legenda OK.');

const hiddenBase=validate({devices:[{...d,tag:'KEEP-MARKNET'}],routes:[],hideBaseText:true});assert.equal(hiddenBase.hideBaseText,true);assert.equal(hiddenBase.devices[0].tag,'KEEP-MARKNET');assert.equal(validate({devices:[],routes:[]}).hideBaseText,false);
const {stripTextOperators}=require('../cad-pdf.cjs');const simple='q 1 0 0 1 0 0 cm BT /F1 10 Tf (literal BT \\) ET) Tj [(hello) -10 <4142>] TJ ET 0 0 m 100 100 l S Q';const clean=stripTextOperators(simple);assert.equal(clean.count,2);assert.equal(clean.skipped,false);assert.ok(clean.source.includes('() Tj [] TJ'));assert.ok(clean.source.includes('0 0 m 100 100 l S'));assert.equal(stripTextOperators('BT 7 Tr (clip) Tj ET').skipped,true);assert.equal(stripTextOperators('BI /W 10 ID random EI').skipped,true);

assert.deepEqual(validate({devices:[],routes:[],baseMasks:[{x:1,y:2,width:3,height:4}]}).baseMasks,[{x:1,y:2,width:3,height:4}]);assert.throws(()=>validate({devices:[],routes:[],baseMasks:[{x:1,y:2,width:-1,height:4}]}));
