'use strict';
const assert=require('node:assert/strict');
const express=require('express');
const {setupCadProjects}=require('../cad-projects');
(async()=>{let row=null;
 const db={query:async(sql,args=[])=>{
  if(sql.startsWith('SELECT id FROM organizations'))return{rows:[{id:'1'}]};
  if(sql.startsWith('SELECT count(*)'))return{rows:[{n:0}]};
  if(sql.startsWith('INSERT INTO cad_projects')){row={id:'1',organization_id:args[0],name:args[1],filename:args[4],original:args[6],geometry:JSON.parse(args[7]),overlay:JSON.parse(args[8]),revision:1};return{rows:[{id:'1',revision:1}]};}
  if(sql.startsWith('SELECT c.id')&&sql.includes('WHERE c.id'))return{rows:row?[row]:[]};
  if(sql.startsWith('SELECT filename,original'))return{rows:row?[row]:[]};
  if(sql.startsWith('UPDATE cad_projects')){if(!row||row.revision!==args[3])return{rows:[]};row.overlay=JSON.parse(args[0]);row.revision++;return{rows:[{revision:row.revision}]};}
  if(sql.startsWith('SELECT c.id'))return{rows:row?[{id:'1',name:row.name}]:[]};
  if(sql.startsWith('SELECT id,name'))return{rows:[{id:'1',name:'TEST'}]};
  throw Error('Unhandled query: '+sql);
 }};
 const app=express();const auth=(q,r,n)=>{let role=q.headers['x-test-role'];if(!role)return r.sendStatus(401);q.user={role,id:'1'};n();};const admin=(q,r,n)=>q.user.role==='admin'?n():r.sendStatus(403);
 setupCadProjects(app,db,auth,admin);const server=await new Promise(r=>{const s=app.listen(0,'127.0.0.1',()=>r(s));});
 const url='http://127.0.0.1:'+server.address().port+'/api/admin/cad';
 const call=(p,role='admin',opts={})=>fetch(url+p,{...opts,headers:{'x-test-role':role}});
 try{
  assert.equal((await fetch(url+'/projects')).status,401);assert.equal((await call('/projects','client')).status,403);
  const groups=[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',0,'LINE',8,'WALL',10,0,20,0,30,0,11,1000,21,2500,31,0,0,'ENDSEC',0,'EOF'];
  const original=groups.join('\n')+'\n',form=new FormData();form.append('organization','1');form.append('name','Test');form.append('building','Hala');form.append('floor','0');form.append('drawing',new Blob([original]),'test.dxf');
  let r=await call('/projects','admin',{method:'POST',body:form});assert.equal(r.status,201,await r.clone().text());assert.equal(row.geometry.unitMeters,.001);assert.equal(row.geometry.primitives.length,1);
  assert.equal((await call('/projects/1','client')).status,403);assert.equal(await (await call('/projects/1/original')).text(),original);
  const ov={devices:[{id:'x',symbol:'cam-bullet',x:1,y:2,angle:0,size:5}],routes:[],unitMeters:.001};const update=new FormData();update.append('revision','1');update.append('overlay',JSON.stringify(ov));
  r=await call('/projects/1/save','admin',{method:'POST',body:update});assert.equal(r.status,200,await r.clone().text());assert.equal(row.revision,2);assert.equal(row.overlay.devices[0].symbol,'cam-bullet');
  r=await call('/projects/1/save','admin',{method:'POST',body:update});assert.equal(r.status,409);
  assert.equal((await call('/projects/1/original','client')).status,403);console.log('CAD API: import DXF, original bytes, admin-only access, optimistic revision save passed (test database adapter).');
 }finally{server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
