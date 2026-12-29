'use strict';
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const {execFile}=require('node:child_process');
const syncFs=require('node:fs');
// A 512 MiB service must not allow an untrusted DWG converter to exhaust the
// portal's cgroup. Conservative combined RSS and per-child ceilings.
const MiB=1024*1024;
function processRss(pid){
 try{const m=syncFs.readFileSync('/proc/'+pid+'/status','utf8').match(/^VmRSS:\s+(\d+)\s+kB/m);return m?Number(m[1])*1024:0;}catch{return 0;}
}
function cgroupPressure(){
 for(const [usage,limit] of [['/sys/fs/cgroup/memory.current','/sys/fs/cgroup/memory.max'],['/sys/fs/cgroup/memory/memory.usage_in_bytes','/sys/fs/cgroup/memory/memory.limit_in_bytes']]){
  try{const l=Number(syncFs.readFileSync(limit,'utf8').trim()),u=Number(syncFs.readFileSync(usage,'utf8').trim());if(Number.isFinite(l)&&l>0&&l<2**40&&Number.isFinite(u))return u>l*.88;}catch{}
 }
 return false;
}
function stage(args,{timeout,maxRss}){
 return new Promise((resolve,reject)=>{
  let tripped=false,timer;
  const child=execFile(process.execPath,args,{timeout,maxBuffer:1024*1024,windowsHide:true},(error)=>{
   clearInterval(timer);if(tripped)return reject(Error('Zbyt duże zużycie pamięci importu.'));if(error)return reject(error);resolve();
  });
  timer=setInterval(()=>{const rss=processRss(child.pid);if(rss>maxRss*MiB||rss+process.memoryUsage().rss>430*MiB||cgroupPressure()){tripped=true;child.kill('SIGKILL');}},40);timer.unref();
 });
}
async function parseCad(input,ext,output,dir,page=1){
 if(!['dwg','dxf','pdf'].includes(ext))throw Error('Nieobsługiwany format CAD.');
 if(process.memoryUsage().rss>(ext==='pdf'?220:150)*MiB||cgroupPressure())throw Error('Serwer zajęty. Spróbuj ponownie później.');
 if(ext==='pdf'){await stage(['--max-old-space-size=125',path.join(__dirname,'cad-pdf.cjs'),'info',input,String(page),output],{timeout:18000,maxRss:300});return;}
 let dxf=input;
 if(ext==='dwg'){
  dxf=path.join(dir,'converted.dxf');
  await stage(['--max-old-space-size=80','--liftoff-only','--no-wasm-tier-up',path.join(__dirname,'cad-dwg-convert.cjs'),input,dxf],{timeout:18000,maxRss:260});
 }
 await stage(['--max-old-space-size=100',path.join(__dirname,'cad-parser.cjs'),dxf,'dxf',output],{timeout:18000,maxRss:330});
}
const multer=require('multer');
const {byId,cables,normalizeRouteColor}=require('./public/cad/catalog');
const cableMap=new Set(cables.map(c=>c.id));
const maxFile=12*1024*1024,maxProjects=60;
const text=(v,len)=>typeof v==='string'?v.trim().slice(0,len):'';
const number=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const safeId=v=>typeof v==='string'&&/^[1-9]\d{0,15}$/.test(v);
function validate(data){
 if(!data||typeof data!=='object'||!Array.isArray(data.devices)||!Array.isArray(data.routes)||data.devices.length>1000||data.routes.length>500)throw Error('Niepoprawna liczba elementów projektu.');
 const ids=new Set(),devIds=new Set(),routeIds=new Set();let vertices=0;
 const id=v=>{if(typeof v!=='string'||!/^[a-z0-9-]{1,60}$/i.test(v)||ids.has(v))throw Error('Niepoprawny identyfikator elementu.');ids.add(v);return v;};
 const coord=v=>{if(!number(v,-1e12,1e12))throw Error('Niepoprawna współrzędna.');return v;};
 const devices=data.devices.map(d=>{
  if(!d||!Object.hasOwn(byId,d.symbol)||!number(d.angle,-360,360)||!number(d.size,1e-8,1e10))throw Error('Niepoprawny symbol lub rozmiar.');
  const did=id(d.id);devIds.add(did);
  return {id:did,symbol:d.symbol,x:coord(d.x),y:coord(d.y),angle:d.angle,size:d.size,tag:text(d.tag,80),brand:text(d.brand,80),model:text(d.model,160),ip:text(d.ip,80),serial:text(d.serial,100),port:text(d.port,100),rack:text(d.rack,100),notes:text(d.notes,400),zone:text(d.zone,80),input:text(d.input,80),mountHeight:number(d.mountHeight,0,1000)?d.mountHeight:null,connection:['NC','NO','EOL','2EOL/NC','2EOL/NO','3EOL','BUS','RF'].includes(d.connection)?d.connection:'',wire:text(d.wire,100),wireLength:number(d.wireLength,0,100000)?d.wireLength:null,fov:number(d.fov,0,360)?d.fov:0,range:number(d.range,0,100000)?d.range:0};
 });
 const routes=data.routes.map(r=>{
  if(!r||!cableMap.has(r.cable)||!Array.isArray(r.points)||r.points.length<2||r.points.length>500)throw Error('Niepoprawna trasa.');
  vertices+=r.points.length;if(vertices>12000)throw Error('Za dużo punktów tras.');
  const rid=id(r.id);routeIds.add(rid);
  return {id:rid,cable:r.cable,color:normalizeRouteColor(r.color),points:r.points.map(p=>{if(!Array.isArray(p)||p.length!==2)throw Error('Niepoprawny punkt.');return [coord(p[0]),coord(p[1])];}),tag:text(r.tag,80),from:text(r.from,60),to:text(r.to,60),port:text(r.port,100),notes:text(r.notes,400)};
 });
 for(const r of routes){if(r.from&&!devIds.has(r.from))r.from='';if(r.to&&!devIds.has(r.to))r.to='';}
 const baseMasks=data.baseMasks??[];if(!Array.isArray(baseMasks)||baseMasks.length>500||baseMasks.some(m=>!m||!number(m.x,-1e12,1e12)||!number(m.y,-1e12,1e12)||!number(m.width,1e-8,1e10)||!number(m.height,1e-8,1e10)))throw Error('Niepoprawne zasłony podkładu.');
 let legendPlacement=null;if(data.legendPlacement!=null){const l=data.legendPlacement;if(!l||!number(l.x,-1e12,1e12)||!number(l.y,-1e12,1e12)||!number(l.width,1e-8,1e10))throw Error('Niepoprawne położenie legendy.');legendPlacement={x:l.x,y:l.y,width:l.width};}
 return {devices,routes,includeLegend:data.includeLegend===true,hideBaseText:data.hideBaseText===true,baseMasks:baseMasks.map(({x,y,width,height})=>({x,y,width,height})),legendPlacement,unitMeters:number(data.unitMeters,1e-10,1e6)?data.unitMeters:null};
}
// Bind the confirmed personal owner account once. No admin-wide access or
// reassignment on later startups (even if a username is recreated).
const CAD_OWNER_LOGIN='marknet';
let cadOwnerId=null;
function canUseCad(user){return cadOwnerId!==null&&user?.role==='admin'&&user.username===CAD_OWNER_LOGIN&&String(user.id)===cadOwnerId;}
function cadOwnerOnly(req,res,next){if(!canUseCad(req.user))return res.status(403).json({error:'Moduł CAD jest dostępny wyłącznie dla właściciela MarkNet.'});next();}
async function getCadAccess(db,user){
 if(canUseCad(user))return 'owner';
 if(cadOwnerId===null||!user)return null;
 const r=await db.query('SELECT user_id FROM cad_editor_access WHERE user_id=$1',[user.id]);
 return r.rows.length?'shared':null;
}
function cadAccessOnly(db){return async(req,res,next)=>{
 try{const access=await getCadAccess(db,req.user);if(!access)return res.status(403).json({error:'Nie masz dostępu do modułu CAD.'});req.cadOwner=access==='owner';next();}catch(e){next(e);}
};}
async function migrateCadOwner(db){
 await db.query(`CREATE TABLE IF NOT EXISTS cad_owner_access (
 singleton BOOLEAN PRIMARY KEY DEFAULT true CHECK (singleton), user_id BIGINT NOT NULL REFERENCES users(id)
 )`);
 await db.query(`INSERT INTO cad_owner_access (singleton,user_id)
 SELECT true,id FROM users WHERE username=$1 AND role='admin' AND is_active=true AND deleted_at IS NULL
 ON CONFLICT (singleton) DO NOTHING`,[CAD_OWNER_LOGIN]);
 const result=await db.query(`SELECT a.user_id FROM cad_owner_access a JOIN users u ON u.id=a.user_id
 WHERE a.singleton=true AND u.username=$1 AND u.role='admin' AND u.is_active=true AND u.deleted_at IS NULL`,[CAD_OWNER_LOGIN]);
 cadOwnerId=result.rows.length===1?String(result.rows[0].user_id):null;
 console.log('CAD owner access:',cadOwnerId!==null?'configured':'disabled (owner unavailable)');
}
async function migrateCadProjects(db){
 await migrateCadOwner(db);
 await db.query(`CREATE TABLE IF NOT EXISTS cad_projects (
 id BIGSERIAL PRIMARY KEY, organization_id BIGINT NOT NULL REFERENCES organizations(id),
 name TEXT NOT NULL, building TEXT NOT NULL DEFAULT '', floor TEXT NOT NULL DEFAULT '',
 filename TEXT NOT NULL, format TEXT NOT NULL CHECK(format IN ('dwg','dxf','pdf')),
 original BYTEA NOT NULL, geometry JSONB NOT NULL, overlay JSONB NOT NULL DEFAULT '{"devices":[],"routes":[],"unitMeters":null}',
 revision INTEGER NOT NULL DEFAULT 1, created_by BIGINT REFERENCES users(id), updated_by BIGINT REFERENCES users(id),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
 )`);
 await db.query("ALTER TABLE cad_projects DROP CONSTRAINT IF EXISTS cad_projects_format_check, ADD CONSTRAINT cad_projects_format_check CHECK (format IN ('dwg','dxf','pdf'))");
 await db.query('CREATE INDEX IF NOT EXISTS cad_projects_org ON cad_projects(organization_id,updated_at DESC)');
 await db.query(`CREATE TABLE IF NOT EXISTS cad_editor_access (
 user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 granted_by BIGINT NOT NULL REFERENCES users(id), granted_at TIMESTAMPTZ NOT NULL DEFAULT now()
 )`);
 await db.query(`CREATE TABLE IF NOT EXISTS cad_project_access (
 project_id BIGINT NOT NULL REFERENCES cad_projects(id) ON DELETE CASCADE,
 user_id BIGINT NOT NULL REFERENCES cad_editor_access(user_id) ON DELETE CASCADE,
 access_level TEXT NOT NULL CHECK(access_level IN ('view','edit')),
 granted_by BIGINT NOT NULL REFERENCES users(id), granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 PRIMARY KEY(project_id,user_id)
 )`);
 await db.query('CREATE INDEX IF NOT EXISTS cad_project_access_user ON cad_project_access(user_id)');
}
let parsing=false;
function setupCadProjects(app,db,auth,adminOnly){
 const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:maxFile,files:1,fields:5,fieldSize:1000}});
 const form=multer({storage:multer.memoryStorage(),limits:{files:0,fields:2,fieldSize:1500000}});
 const error=(res,status,message)=>res.status(status).json({error:message});
 const route=(fn)=>(req,res,next)=>Promise.resolve(fn(req,res)).catch(next);
 const mid=(req,res,next)=>safeId(req.params.id)?next():error(res,400,'Niepoprawny identyfikator projektu.');
 const fileUpload=(req,res,next)=>upload.single('drawing')(req,res,e=>e?error(res,400,'Wybierz jeden plik DWG, DXF lub PDF do 12 MB.'):next());
 const overlayUpload=(req,res,next)=>form.none()(req,res,e=>e?error(res,400,'Zbyt duży lub niepoprawny projekt.'):next());
 const p='/api/admin/cad',accessOnly=cadAccessOnly(db);
 // All data queries for shared accounts are scoped to a current project grant.
 const scope=(req,alias,idx,edit=false)=>req.cadOwner?'':` AND EXISTS (SELECT 1 FROM cad_project_access a WHERE a.project_id=${alias}.id AND a.user_id=$${idx}${edit?" AND a.access_level='edit'":''})`;
 const args=(req,values)=>req.cadOwner?values:[...values,req.user.id];
 const projectEdit=async(req,res,next)=>{
  try{
  if(req.cadOwner)return next();
  const r=await db.query("SELECT access_level FROM cad_project_access WHERE project_id=$1 AND user_id=$2",[req.params.id,req.user.id]);
  if(!r.rows.length)return error(res,404,'Projekt nie istnieje.');
  if(r.rows[0].access_level!=='edit')return error(res,403,'Projekt jest dostępny tylko do podglądu.');
  next();
  }catch(e){next(e);}
 };
 app.get(p+'/access',auth,adminOnly,cadOwnerOnly,route(async(req,res)=>{
  const users=(await db.query(`SELECT u.id,u.username,u.first_name,u.last_name,u.role,o.name AS organization_name,
  (a.user_id IS NOT NULL) AS enabled FROM users u LEFT JOIN organizations o ON o.id=u.organization_id
  LEFT JOIN cad_editor_access a ON a.user_id=u.id WHERE u.is_active=true AND u.deleted_at IS NULL
  AND (u.role='admin' OR o.is_active=true) AND u.id<>$1 ORDER BY u.username`,[req.user.id])).rows;
  const shares=(await db.query('SELECT project_id,user_id,access_level FROM cad_project_access')).rows;
  res.json({users,shares});
 }));
 app.post(p+'/access',auth,adminOnly,cadOwnerOnly,route(async(req,res)=>{
  const uid=String(req.body?.user_id||''),enabled=req.body?.enabled;
  if(!safeId(uid)||uid===String(req.user.id)||typeof enabled!=='boolean')return error(res,400,'Niepoprawne konto lub uprawnienie.');
  if(enabled){
   const r=await db.query(`INSERT INTO cad_editor_access(user_id,granted_by)
   SELECT u.id,$2 FROM users u LEFT JOIN organizations o ON o.id=u.organization_id
   WHERE u.id=$1 AND u.is_active=true AND u.deleted_at IS NULL AND (u.role='admin' OR o.is_active=true)
   ON CONFLICT(user_id) DO UPDATE SET granted_by=EXCLUDED.granted_by RETURNING user_id`,[uid,req.user.id]);
   if(!r.rows.length)return error(res,404,'Nie znaleziono aktywnego konta.');
  }else await db.query('DELETE FROM cad_editor_access WHERE user_id=$1',[uid]);
  res.json({ok:true});
 }));
 app.post(p+'/projects/:id/access',auth,adminOnly,cadOwnerOnly,mid,route(async(req,res)=>{
  const uid=String(req.body?.user_id||''),level=req.body?.access_level;
  if(!safeId(uid)||uid===String(req.user.id)||!['none','view','edit'].includes(level))return error(res,400,'Niepoprawne uprawnienie.');
  if(level==='none')await db.query('DELETE FROM cad_project_access WHERE project_id=$1 AND user_id=$2',[req.params.id,uid]);
  else{
   const r=await db.query(`INSERT INTO cad_project_access(project_id,user_id,access_level,granted_by)
   SELECT c.id,a.user_id,$3,$4 FROM cad_projects c JOIN cad_editor_access a ON a.user_id=$2
   JOIN users u ON u.id=a.user_id LEFT JOIN organizations o ON o.id=u.organization_id
   WHERE c.id=$1 AND u.is_active=true AND u.deleted_at IS NULL AND (u.role='admin' OR o.is_active=true)
   ON CONFLICT(project_id,user_id) DO UPDATE SET access_level=EXCLUDED.access_level,granted_by=EXCLUDED.granted_by,granted_at=now() RETURNING project_id`,[req.params.id,uid,level,req.user.id]);
   if(!r.rows.length)return error(res,404,'Projekt nie istnieje lub użytkownik nie ma dostępu do edytora.');
  }
  res.json({ok:true});
 }));
 app.get(p+'/projects',auth,accessOnly,route(async(req,res)=>{
  const query='SELECT c.id,c.organization_id,o.name AS organization_name,c.name,c.building,c.floor,c.filename,c.format,c.revision,c.updated_at'+(req.cadOwner?"":", a.access_level")+' FROM cad_projects c JOIN organizations o ON o.id=c.organization_id'+(req.cadOwner?'':' JOIN cad_project_access a ON a.project_id=c.id AND a.user_id=$1')+' ORDER BY c.updated_at DESC LIMIT 500';
  res.json({projects:(await db.query(query,args(req,[]))).rows});
 }));
 app.get(p+'/organizations',auth,adminOnly,cadOwnerOnly,route(async(req,res)=>{
  const rows=(await db.query('SELECT id,name FROM organizations WHERE is_active=true ORDER BY name')).rows;res.json({organizations:rows});
 }));
 app.post(p+'/projects',auth,adminOnly,cadOwnerOnly,fileUpload,route(async(req,res)=>{
  const file=req.file,name=text(req.body.name,150),building=text(req.body.building,120),floor=text(req.body.floor,70),organization=String(req.body.organization||'');
  if(!file||!name||!safeId(organization))return error(res,400,'Wybierz klienta, nazwę projektu i plik CAD.');
  const ext=path.extname(file.originalname).toLowerCase().slice(1);
  if(!['dwg','dxf','pdf'].includes(ext))return error(res,400,'Dozwolone są pliki DWG, DXF i PDF.');
  const page=Number(req.body.page||1);if(ext==='pdf'&&(!Number.isInteger(page)||page<1||page>200))return error(res,400,'Wybierz stronę PDF od 1 do 200.');
  const org=(await db.query('SELECT id FROM organizations WHERE id=$1 AND is_active=true',[organization])).rows[0];if(!org)return error(res,400,'Klient nie istnieje lub jest nieaktywny.');
  const total=(await db.query('SELECT count(*)::int AS n FROM cad_projects')).rows[0].n;if(total>=maxProjects)return error(res,409,'Osiągnięto limit projektów CAD. Skontaktuj się z administratorem.');
  if(parsing)return error(res,429,'Trwa inny import CAD. Spróbuj ponownie za chwilę.');parsing=true;
  let dir;try{
   dir=await fs.mkdtemp(path.join(os.tmpdir(),'marknet-cad-'));
   const input=path.join(dir,'drawing.'+ext),output=path.join(dir,'geometry.json');
   await fs.writeFile(input,file.buffer);
   try{await parseCad(input,ext,output,dir,page);}
   catch(e){if(e.message==='Serwer zajęty. Spróbuj ponownie później.')return error(res,429,e.message);if(e.message==='Zbyt duże zużycie pamięci importu.')return error(res,422,'Rzut przekracza limit pamięci importu. Spróbuj zapisać go jako tekstowy DXF lub uprościć rysunek.');return error(res,422,ext==='pdf'?'Nie udało się odczytać PDF. Sprawdź numer strony, zabezpieczenia i poprawność pliku.':'Nie udało się odczytać rzutu CAD. Spróbuj zapisać go jako tekstowy DXF lub uprościć rysunek.');}
   const stat=await fs.stat(output);if(stat.size>16*1024*1024)return error(res,422,'Rzut jest zbyt złożony.');
   const geometry=JSON.parse(await fs.readFile(output,'utf8'));
   const overlay={devices:[],routes:[],unitMeters:geometry.unitMeters};
   const row=(await db.query('INSERT INTO cad_projects(organization_id,name,building,floor,filename,format,original,geometry,overlay,created_by,updated_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$10) RETURNING id,revision',[organization,name,building,floor,path.basename(file.originalname).replace(/[\x00-\x1f]/g,'').slice(0,200),ext,file.buffer,JSON.stringify(geometry),JSON.stringify(overlay),req.user.id])).rows[0];
   await fs.rm(dir,{recursive:true,force:true});dir=null;
   res.status(201).json(row);
  }finally{try{if(dir)await fs.rm(dir,{recursive:true,force:true});}finally{parsing=false;}}
 }));
 app.get(p+'/projects/:id',auth,accessOnly,mid,route(async(req,res)=>{
  const row=(await db.query('SELECT c.id,c.organization_id,o.name AS organization_name,c.name,c.building,c.floor,c.filename,c.format,c.revision,c.geometry,c.overlay,c.updated_at'+(req.cadOwner?"":", a.access_level")+' FROM cad_projects c JOIN organizations o ON o.id=c.organization_id'+(req.cadOwner?'':' JOIN cad_project_access a ON a.project_id=c.id AND a.user_id=$2')+' WHERE c.id=$1',args(req,[req.params.id]))).rows[0];
  if(!row)return error(res,404,'Projekt nie istnieje.');res.json(row);
 }));
 app.get(p+'/projects/:id/original',auth,accessOnly,mid,route(async(req,res)=>{
  const row=(await db.query('SELECT filename,original FROM cad_projects WHERE id=$1'+scope(req,'cad_projects',2),args(req,[req.params.id]))).rows[0];
  if(!row)return error(res,404,'Projekt nie istnieje.');
  res.set('X-Content-Type-Options','nosniff');res.type('application/octet-stream');res.attachment(row.filename);res.send(row.original);
 }));
 app.get(p+'/projects/:id/clean-base',auth,accessOnly,mid,route(async(req,res)=>{
  if(parsing||process.memoryUsage().rss>220*MiB||cgroupPressure())return error(res,429,'Serwer zajęty. Spróbuj ponownie później.');parsing=true;
  let dir;try{
   const row=(await db.query("SELECT filename,original,geometry FROM cad_projects WHERE id=$1 AND format='pdf'"+scope(req,'cad_projects',2),args(req,[req.params.id]))).rows[0];
   if(!row||!row.geometry?.pdf)return error(res,404,'Projekt PDF nie istnieje.');
   dir=await fs.mkdtemp(path.join(os.tmpdir(),'marknet-clean-'));
   const input=path.join(dir,'source.pdf'),output=path.join(dir,'base.pdf'),info=path.join(dir,'info.json');
   await fs.writeFile(input,row.original);
   try{await stage(['--max-old-space-size=125',path.join(__dirname,'cad-pdf.cjs'),'clean',input,String(row.geometry.pdf.page),output,info],{timeout:25000,maxRss:310});}catch{return error(res,422,'Nie udało się oczyścić podkładu PDF.');}
   const stat=await fs.stat(output);if(stat.size>24*MiB)return error(res,422,'Podkład jest za duży.');
   const bytes=await fs.readFile(output),meta=JSON.parse(await fs.readFile(info,'utf8'));await fs.rm(dir,{recursive:true,force:true});dir=null;
   res.set('Access-Control-Expose-Headers','X-CAD-Text-Removed, X-CAD-Text-Skipped');res.set('X-CAD-Text-Removed',String(meta.count));res.set('X-CAD-Text-Skipped',String(meta.skipped));
   res.type('application/pdf');res.send(bytes);
  }finally{try{if(dir)await fs.rm(dir,{recursive:true,force:true});}finally{parsing=false;}}
 }));
 app.post(p+'/projects/:id/export-pdf',auth,accessOnly,mid,overlayUpload,route(async(req,res)=>{
  let overlay;try{overlay=validate(JSON.parse(req.body.overlay));}catch(e){return error(res,400,'Niepoprawne dane nakładki.');}
  if(parsing||process.memoryUsage().rss>220*MiB||cgroupPressure())return error(res,429,'Serwer zajęty. Spróbuj ponownie później.');parsing=true;
  let dir;try{
   const row=(await db.query("SELECT filename,original,geometry FROM cad_projects WHERE id=$1 AND format='pdf'"+scope(req,'cad_projects',2),args(req,[req.params.id]))).rows[0];
   if(!row||!row.geometry?.pdf)return error(res,404,'Projekt PDF nie istnieje.');
   dir=await fs.mkdtemp(path.join(os.tmpdir(),'marknet-pdf-'));
   const input=path.join(dir,'source.pdf'),output=path.join(dir,'export.pdf'),ov=path.join(dir,'overlay.json');
   await fs.writeFile(input,row.original);await fs.writeFile(ov,JSON.stringify(overlay));
   try{await stage(['--max-old-space-size=125',path.join(__dirname,'cad-pdf.cjs'),'export',input,String(row.geometry.pdf.page),output,ov],{timeout:25000,maxRss:310});}catch{return error(res,422,'Nie udało się wygenerować PDF. Spróbuj użyć funkcji Drukuj / PDF.');}
   const stat=await fs.stat(output);if(stat.size>24*MiB)return error(res,422,'Wynikowy PDF jest za duży.');
   const bytes=await fs.readFile(output);await fs.rm(dir,{recursive:true,force:true});dir=null;
   res.type('application/pdf');res.attachment('MarkNet_projekt_strona_'+row.geometry.pdf.page+'.pdf');res.send(bytes);
  }finally{try{if(dir)await fs.rm(dir,{recursive:true,force:true});}finally{parsing=false;}}
 }));
 app.post(p+'/projects/:id/save',auth,accessOnly,mid,projectEdit,overlayUpload,route(async(req,res)=>{
  const revision=Number(req.body.revision);if(!Number.isSafeInteger(revision)||revision<1)return error(res,400,'Niepoprawna wersja projektu.');
  let overlay;try{overlay=validate(JSON.parse(req.body.overlay));}catch(e){return error(res,400,'Niepoprawne dane projektu: '+text(e.message,200));}
  const row=(await db.query('UPDATE cad_projects SET overlay=$1,revision=revision+1,updated_by=$2,updated_at=now() WHERE id=$3 AND revision=$4'+scope(req,'cad_projects',5,true)+' RETURNING revision,updated_at',args(req,[JSON.stringify(overlay),req.user.id,req.params.id,revision]))).rows[0];
  if(!row)return error(res,409,'Ktoś zmienił projekt. Pobierz własną nakładkę DXF przed ponownym otwarciem.');
  res.json(row);
 }));
}
module.exports={setupCadProjects,migrateCadProjects,migrateCadOwner,canUseCad,cadOwnerOnly,getCadAccess,cadAccessOnly,validate,parseCad};
