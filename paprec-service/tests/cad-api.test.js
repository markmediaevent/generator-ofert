'use strict';
const assert=require('node:assert/strict');
const express=require('express');
const {setupCadProjects,migrateCadOwner,canUseCad}=require('../cad-projects');
(async()=>{let row=null,binding=null,owner={id:'42',username:'marknet',role:'admin',is_active:true,deleted_at:null};
 const db={query:async(sql,args=[])=>{
  if(sql.startsWith('CREATE TABLE IF NOT EXISTS cad_owner_access'))return{rows:[]};
  if(sql.startsWith('INSERT INTO cad_owner_access')){if(!binding&&owner?.username===args[0]&&owner.role==='admin'&&owner.is_active&&!owner.deleted_at)binding=owner.id;return{rows:[]};}
  if(sql.startsWith('SELECT a.user_id FROM cad_owner_access'))return{rows:binding&&owner?.id===binding&&owner.username===args[0]&&owner.role==='admin'&&owner.is_active&&!owner.deleted_at?[{user_id:binding}]:[]};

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
 assert.equal(canUseCad(owner),false);await migrateCadOwner(db);assert.equal(canUseCad(owner),true);
 assert.equal(canUseCad({...owner,id:'99'}),false);assert.equal(canUseCad({...owner,role:'client'}),false);assert.equal(canUseCad({...owner,username:'other'}),false);
 const app=express();const auth=(q,r,n)=>{let role=q.headers['x-test-role'];if(!role)return r.sendStatus(401);q.user=role==='admin'?{...owner}:role==='other-admin'?{role:'admin',id:'99',username:'other'}:role==='same-login'?{role:'admin',id:'99',username:'marknet'}:{role:'client',id:'7',username:'client'};n();};const admin=(q,r,n)=>q.user.role==='admin'?n():r.sendStatus(403);
 setupCadProjects(app,db,auth,admin);const server=await new Promise(r=>{const s=app.listen(0,'127.0.0.1',()=>r(s));});
 const url='http://127.0.0.1:'+server.address().port+'/api/admin/cad';
 const call=(p,role='admin',opts={})=>fetch(url+p,{...opts,headers:{'x-test-role':role}});
 try{
  assert.equal((await fetch(url+'/projects')).status,401);
  for(const role of ['client','other-admin','same-login'])for(const [p,method] of [['/projects','GET'],['/organizations','GET'],['/projects','POST'],['/projects/1','GET'],['/projects/1/original','GET'],['/projects/1/save','POST']])assert.equal((await call(p,role,{method})).status,403,role+' '+method+' '+p);
 
  const groups=[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',0,'LINE',8,'WALL',10,0,20,0,30,0,11,1000,21,2500,31,0,0,'ENDSEC',0,'EOF'];
  const original=groups.join('\n')+'\n',form=new FormData();form.append('organization','1');form.append('name','Test');form.append('building','Hala');form.append('floor','0');form.append('drawing',new Blob([original]),'test.dxf');
  let r=await call('/projects','admin',{method:'POST',body:form});assert.equal(r.status,201,await r.clone().text());assert.equal(row.geometry.unitMeters,.001);assert.equal(row.geometry.primitives.length,1);
  assert.equal((await call('/projects/1','client')).status,403);assert.equal(await (await call('/projects/1/original')).text(),original);
  const ov={devices:[{id:'x',symbol:'cam-bullet',x:1,y:2,angle:0,size:5}],routes:[],unitMeters:.001};const update=new FormData();update.append('revision','1');update.append('overlay',JSON.stringify(ov));
  r=await call('/projects/1/save','admin',{method:'POST',body:update});assert.equal(r.status,200,await r.clone().text());assert.equal(row.revision,2);assert.equal(row.overlay.devices[0].symbol,'cam-bullet');
  r=await call('/projects/1/save','admin',{method:'POST',body:update});assert.equal(r.status,409);
  assert.equal((await call('/projects/1/original','client')).status,403);owner={...owner,id:'99'};await migrateCadOwner(db);assert.equal(canUseCad(owner),false);assert.equal((await call('/projects')).status,403);console.log('CAD API: owner ID binding, denied all other accounts and replacement login, DXF and save passed (test database adapter).');
 }finally{server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
