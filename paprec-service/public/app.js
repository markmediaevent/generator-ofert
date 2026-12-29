'use strict';
const $=id=>document.getElementById(id);
const state={me:null,meta:null,tickets:[],selectedId:null,detail:null,sessionEpoch:0};
function show(id,yes=true){$(id).classList.toggle('hide',!yes);}
function pop(text,error=false){const el=$('toast');el.textContent=text;el.classList.toggle('error',error);show('toast',true);clearTimeout(pop.timer);pop.timer=setTimeout(()=>show('toast',false),4200);}
const API_BASE = (location.hostname==='marknet.com.pl'||location.hostname==='www.marknet.com.pl') ? 'https://marknet-serwis-test.onrender.com' : '';
const AUTH_KEY = 'marknet_serwis_access';
function token(){return API_BASE?sessionStorage.getItem(AUTH_KEY):null;}
function reqHeaders(body,headers={}){
 const h={...(body instanceof FormData?{}:{'Content-Type':'application/json'}),...headers};
 if(token())h.Authorization='Bearer '+token();
 return h;
}
async function api(url,options={}){
  const res=await fetch(API_BASE+url,{credentials:API_BASE?'omit':'same-origin',...options,headers:reqHeaders(options.body,options.headers)});
  let data={};try{data=await res.json();}catch{}
  if(!res.ok)throw Error(data.error||'Wystąpił błąd. Spróbuj ponownie.');
  return data;
}
async function downloadFile(url,filename){
 const response=await fetch(API_BASE+url,{credentials:API_BASE?'omit':'same-origin',headers:reqHeaders(undefined,{})});
 if(!response.ok)throw Error('Nie udało się pobrać pliku ('+response.status+').');
 const b=await response.blob();
 const href=URL.createObjectURL(b);
 const a=document.createElement('a');a.href=href;a.download=filename;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(href),15000);
}
const date=v=>v?new Intl.DateTimeFormat('pl-PL',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Warsaw'}).format(new Date(v)):'—';
function node(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=String(text);return el;}
function clear(el){el.replaceChildren();}
function option(select,label,value=label){const el=node('option','',label);el.value=value;select.append(el);}
function modal(id){show(id,true);}
function closeModal(id){show(id,false);}
const adminSectionIds=['cad-open','admin-reports','admin-push','admin-status','admin-users','admin-organizations','admin-archive','admin-login-history'];
function restrictAdminSections(isAdmin){
 for(const id of adminSectionIds){
  const el=$(id),allowed=isAdmin&&(id!=='cad-open'||state.me?.cadAccess===true);show(id,allowed);el.inert=!allowed;
  el.setAttribute('aria-hidden',String(!allowed));
 }
}
function purgeAdminData(){
 restrictAdminSections(false);
 for(const id of ['login-history-list','organization-list','user-list','archive-list',
   'ticket-list','summary','detail-information','detail-events','attachment-list','cal-selected-list',
   'cal-list-area','cal-month-grid','cal-report-activity'])clear($(id));
 for(const id of ['login-history-org','login-history-user','filter-org','report-org','new-organization','new-user-organization'])clear($(id));
 $('login-history-result').value='';
 $('login-history-caption').textContent='Historia logowań dostępna tylko dla administratora MarkNet.';
 $('notification-summary').textContent='';
 $('push-status').textContent='';
 $('user-label').textContent='';
 state.organizations=[];state.users=[];
}
function logoutLocal(){
 state.sessionEpoch++;
 purgeAdminData();
 state.me=null;state.meta=null;state.tickets=[];state.selectedId=null;state.detail=null;
 if(typeof workCal!=='undefined'){workCal.visible=false;workCal.seq++;workCal.events=[];show('work-calendar',false);}
 if(typeof closeWorkReport==='function'&&typeof calReport!=='undefined'&&calReport.current)closeWorkReport();
 for(const overlay of document.querySelectorAll('.overlay'))show(overlay.id,false);
 show('portal-view',false);show('login-view',true);
}
async function initialize(){
 if(new URLSearchParams(window.location.search).has('aktywacja')){
  show('portal-view',false);show('login-view',false);show('activate-view',true);
  return;
 }
 show('activate-view',false);
 try{state.me=await api('/api/me');await setupPortal();}
 catch(e){logoutLocal();}
}
async function setupPortal(){
 const epoch=++state.sessionEpoch;
 // Cleanup before new identity data is rendered, including cached admin audit records.
 purgeAdminData();
 const [meta,tickets]=await Promise.all([api('/api/meta'),api('/api/tickets')]);
 if(epoch!==state.sessionEpoch||!state.me)return;
 state.meta=meta;state.tickets=tickets.tickets;show('login-view',false);show('portal-view',true);
 // Po zalogowaniu usuń przesunięcie poprzedniego widoku na iPhonie.
 requestAnimationFrame(()=>{window.scrollTo(0,0);document.documentElement.scrollLeft=0;});
 // Firma klienta pochodzi wyłącznie z sesji serwera. Nie ma możliwości wyboru innej firmy.
 const isAdmin=state.me.role==='admin';
 restrictAdminSections(isAdmin);
 const cadAllowed=state.me.cadAccess===true;show('cad-open',cadAllowed);$('cad-open').inert=!cadAllowed;$('cad-open').setAttribute('aria-hidden',String(!cadAllowed));
 show('new-org-wrap',isAdmin);
 show('client-org-wrap',!isAdmin);
 $('new-organization').disabled=!isAdmin;
 $('client-org-name').textContent=isAdmin?'':(state.me.clientName||'Firma nieprzypisana');
 show('filter-org',isAdmin);
 $('user-label').textContent=state.me.username+' • '+(isAdmin?'Administrator':state.me.clientName);
 const nameInput=$('requester-name');
 const profileName=[state.me.first_name,state.me.last_name].filter(Boolean).join(' ').trim();
 nameInput.readOnly=state.me.role==='client'&&Boolean(profileName);
 nameInput.value=state.me.role==='client'?profileName:'';
 nameInput.placeholder=profileName?'Imię i nazwisko z profilu':'Imię i nazwisko (uzupełnij profil użytkownika)';
 const emailInput=$('requester-email');
 emailInput.readOnly=state.me.role==='client';
 emailInput.value=state.me.role==='client'?(state.me.email||''):'';
 emailInput.placeholder=state.me.role==='client'?'E-mail przypisany do konta':'Adres odbiorcy potwierdzenia';
 $('page-title').textContent=state.me.role==='admin'?'Panel administratora MarkNet':'Panel zgłoszeń — '+state.me.clientName;
 $('page-subtitle').textContent=state.me.role==='admin'?'Zarządzanie serwisem, dokumentacją i raportami':'Zgłoś usterkę lub awarię i śledź historię obsługi';
 // Audit and all administration modules are restricted together by restrictAdminSections().
 if(state.me.role==='admin')refreshArchive().catch(()=>{});
 if(state.me.role==='admin')refreshNotifications().catch(()=>{});
 const category=$('new-category'),filter=$('filter-category'),status=$('filter-status');
 clear(category);clear(filter);clear(status);
 option(filter,'Wszystkie systemy','');option(status,'Wszystkie statusy','');
 for(const c of meta.categories){option(category,c);option(filter,c);}
 for(const s of meta.statuses)option(status,s);
 const d=$('detail-status');clear(d);for(const s of meta.statuses)option(d,s);
 if(!$('report-month').value)$('report-month').value=new Date().toISOString().slice(0,7);
 if(state.me.role==='admin')await loadManagement();
 if(epoch!==state.sessionEpoch||!state.me)return;
 renderTickets();
 if(typeof setupWorkCalendar==='function')setupWorkCalendar();
}
async function refreshArchive(){
 if(state.me?.role!=='admin')return;
 const epoch=state.sessionEpoch;
 const response=await api('/api/admin/archived-tickets');
 if(epoch!==state.sessionEpoch||state.me?.role!=='admin')return;
 const box=$('archive-list');clear(box);
 if(!response.tickets.length){box.append(node('p','subtle','Brak zgłoszeń w archiwum.'));return;}
 for(const t of response.tickets){
  const entry=node('div','archive-item');
  const desc=node('div','');
  desc.append(node('strong','',t.number+' • '+t.title),node('small','',t.organization_name+' • Usunięto: '+date(t.deleted_at)));
  const restore=node('button','btn outline small','Przywróć');restore.type='button';
  restore.addEventListener('click',async()=>{
   restore.disabled=true;
   try{
    await api('/api/admin/tickets/'+t.id+'/restore',{method:'POST'});
    await refreshArchive();await refresh();
    pop('Przywrócono zgłoszenie '+t.number+'.');
   }catch(err){pop(err.message,true);}finally{restore.disabled=false;}
  });
  entry.append(desc,restore);box.append(entry);
 }
}
async function refreshNotifications(){
 if(state.me?.role!=='admin')return;
 const epoch=state.sessionEpoch;
 const data=await api('/api/admin/notifications');
 if(epoch!==state.sessionEpoch||state.me?.role!=='admin')return;
 const jobs=data.jobs||[];
 const counts=(kind,status)=>jobs.filter(x=>x.kind===kind&&x.status===status).length;
 const pending=jobs.filter(x=>x.status==='pending');
 const failed=pending.filter(x=>x.attempt_count>0);
 const emailConfig=data.configured?.email?'Aktywna':'Nieaktywna';
 const phoneConfig=data.configured?.phone?'Aktywne':'Nieaktywne — włącz na iPhonie';
 const lastError=failed.slice(0,1).map(x=>x.kind+': '+(x.last_error||'błąd wysyłki')).join('');
 $('notification-summary').textContent=
  'Poczta: '+emailConfig+
  ' • PDF do zgłaszających: wysłane '+counts('confirmation','delivered')+', oczekujące '+counts('confirmation','pending')+
  ' • E-mail do MarkNet: wysłane '+counts('admin_email','delivered')+', oczekujące '+counts('admin_email','pending')+
  ' • Telefon: '+phoneConfig+
  ' • Ponowne próby: '+failed.length+
  (lastError?' • Ostatni błąd: '+lastError:'');
}
function renderTickets(){
 const all=state.tickets||[],status=$('filter-status').value,category=$('filter-category').value,org=state.me?.role==='admin'?$('filter-org').value:'',search=$('filter-search').value.toLocaleLowerCase('pl-PL').trim();
 const filtered=all.filter(t=>(!status||t.status===status)&&(!category||t.category===category)&&(!org||String(t.organization_id)===org)&&(!search||[t.number,t.title,t.area,t.device,t.description,t.category,t.organization_name].some(x=>String(x||'').toLocaleLowerCase('pl-PL').includes(search))));
 const summary=$('summary');clear(summary);
 const values=[['Wszystkie zgłoszenia',all.length],['Nowe',all.filter(t=>t.status==='Nowe').length],['Aktywne',all.filter(t=>!['Rozwiązane','Zamknięte'].includes(t.status)).length],['Krytyczne aktywne',all.filter(t=>t.priority==='Krytyczny'&&!['Rozwiązane','Zamknięte'].includes(t.status)).length]];
 values.forEach(([label,val])=>{const card=node('div','kpi');card.append(node('small','',label),node('strong','',val));summary.append(card);});
 const list=$('ticket-list');clear(list);
 if(!filtered.length){list.append(node('div','empty','Brak zgłoszeń spełniających wybrane kryteria.'));return;}
 for(const t of filtered){
  const btn=node('button','ticket-row');btn.type='button';
  if(String(t.id)===String(state.lastCreatedId||''))btn.classList.add('ticket-highlight');
  const a=node('div');a.append(node('div','ticket-number',t.number),node('div','ticket-meta',date(t.created_at)));
  const b=node('div');b.append(node('div','ticket-title',t.title),node('div','ticket-meta',t.kind+' • '+t.priority));
  const c=node('div');c.append(node('div','',t.category),node('div','ticket-meta',(state.me.role==='admin'?(t.organization_name||'Klient')+' • ':'')+(t.area||'Lokalizacja niepodana')));
  const d=node('span','status ticket-status'+(t.priority==='Krytyczny'?' critical':''),t.status);
  btn.append(a,b,c,d);btn.addEventListener('click',()=>openTicket(t.id));list.append(btn);
 }
}
async function refresh(){
 const epoch=state.sessionEpoch;
 const r=await api('/api/tickets');
 if(epoch!==state.sessionEpoch||!state.me)return;
 state.tickets=r.tickets;renderTickets();
}
function info(target,label,text){
 const box=node('div');box.append(node('small','',label),node('strong','',text||'—'));target.append(box);
}
async function openTicket(id){
 try{
  const epoch=state.sessionEpoch;
  const detail=await api('/api/tickets/'+id);
  if(epoch!==state.sessionEpoch||!state.me)return;
  state.selectedId=id;state.detail=detail;
  const {ticket:t,events,files}=state.detail;
  $('detail-number').textContent=t.number+' • '+t.kind+' / '+t.priority;
  $('detail-title').textContent=t.title;
  const infoBox=$('detail-information');clear(infoBox);
  const grid=node('div','detail-grid');
  info(grid,'Status',t.status);info(grid,'Klient',t.organization_name||'—');info(grid,'System',t.category);info(grid,'Zgłoszono',date(t.created_at));info(grid,'Zgłaszający',t.requester_name||t.author);info(grid,'E-mail zgłaszającego',t.requester_email);
  info(grid,'Lokalizacja',t.area);info(grid,'Urządzenie',t.device);info(grid,'Weryfikacja',date(t.acknowledged_at));info(grid,'Na obiekcie',date(t.on_site_at));
  info(grid,'Rozwiązanie',date(t.resolved_at));
  infoBox.append(grid,node('div','description-box',t.description));
  const admin=state.me.role==='admin';show('admin-controls',admin);
  $('detail-status').value=t.status;$('admin-note').value='';
  show('service-protocol-pdf',t.status==='Zamknięte'&&Boolean(state.detail.completion));
  if(admin)$('complete-ticket').textContent=state.detail.completion?'Edytuj protokół wykonanych prac':'Zakończ i wygeneruj protokół';
  const list=$('detail-events');clear(list);
  const timeline=node('div','timeline');
  for(const e of events){
    const line=node('div','event');
    line.append(node('div','event-meta',date(e.created_at)+' • '+(e.author||'system')),node('div','event-title',e.action));
    if(e.details)line.append(node('div','event-description',e.details));timeline.append(line);
  }
  list.append(timeline);
  const filesBox=$('attachment-list');clear(filesBox);
  if(!files.length)filesBox.append(node('p','subtle','Brak załączników.'));
  for(const file of files){
    const a=node('a','attachment-link',(String(file.mime).startsWith('image/')?'📷 ':'📄 ')+file.filename+' ('+Math.round(Number(file.size)/1024)+' KB)');
    a.href='#';a.addEventListener('click',async e=>{e.preventDefault();try{await downloadFile('/api/attachments/'+file.id,file.filename);}catch(err){pop(err.message,true);}});filesBox.append(a);
  }
  modal('detail-modal');
 }catch(e){pop(e.message,true);}
}
function openCompletionForm(){
 if(state.me?.role!=='admin'||!state.detail?.ticket)return;
 const form=$('completion-form'),r=state.detail.completion;
 form.reset();
 const src=r?.work_date ? String(r.work_date).slice(0,10) : new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
 form.elements.work_date.value=src;
 form.elements.technicians.value=r?.technicians||([state.me.first_name,state.me.last_name].filter(Boolean).join(' ')||'Marek Wyganowski');
 form.elements.hours.value=r?.hours||'';
 form.elements.work_done.value=r?.work_done||'';
 form.elements.system_operational.value=r?.system_operational||'nie_oceniono';
 form.elements.fit_for_use.value=r?.fit_for_use||'nie_oceniono';
 modal('completion-modal');
}
async function updateTicket(payload){
 if(!state.selectedId)return;
 try{
  await api('/api/tickets/'+state.selectedId,{method:'PATCH',body:JSON.stringify(payload)});
  await refresh();await openTicket(state.selectedId);pop('Zaktualizowano zgłoszenie.');
 }catch(e){pop(e.message,true);}
}
async function enablePhoneAlerts(){
 if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window))throw Error('Przeglądarka nie obsługuje powiadomień PWA. Na iPhonie dodaj stronę do ekranu początkowego.');
 const permission=await Notification.requestPermission();
 if(permission!=='granted')throw Error('Nie przyznano zgody na powiadomienia. Sprawdź ustawienia Safari/iOS.');
 const registration=await navigator.serviceWorker.register('/serwis/sw.js',{scope:'/serwis/'});
 await navigator.serviceWorker.ready;
 const {publicKey}=await api('/api/push/public-key');
 const base64=publicKey.replace(/-/g,'+').replace(/_/g,'/');
 const bytes=Uint8Array.from(atob(base64.padEnd(Math.ceil(base64.length/4)*4,'=')),c=>c.charCodeAt(0));
 let sub=await registration.pushManager.getSubscription();
 if(!sub)sub=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes});
 await api('/api/push/subscribe',{method:'POST',body:JSON.stringify({subscription:sub.toJSON()})});
 $('push-status').textContent='Powiadomienia aktywne na tym urządzeniu.';
}

function wireEvents(){
 $('login-form').addEventListener('submit',async e=>{
  e.preventDefault();const btn=e.target.querySelector('button[type=submit]');btn.disabled=true;
  try{const result=await api('/api/login',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});if(API_BASE){if(!result.accessToken)throw Error('Brak tokenu dostępu.');sessionStorage.setItem(AUTH_KEY,result.accessToken);}e.target.reset();state.me=await api('/api/me');await setupPortal();}
  catch(err){pop(err.message,true);}finally{btn.disabled=false;}
 });
 $('logout-button').addEventListener('click',async()=>{
   // Remove sensitive content immediately instead of waiting for the network.
   const previousToken=token();
   logoutLocal();sessionStorage.removeItem(AUTH_KEY);
   if(previousToken){
    try{
     await fetch(API_BASE+'/api/logout',{method:'POST',credentials:API_BASE?'omit':'same-origin',
       headers:{'Content-Type':'application/json','Authorization':'Bearer '+previousToken}});
    }catch{}
   }else{
    try{await api('/api/logout',{method:'POST'});}catch{}
   }
  });
 $('submission-dismiss').addEventListener('click',()=>show('submission-success',false));
  $('add-button').addEventListener('click',()=>{
  if(state.me?.role==='client'){
   if(!state.me.email){pop('Brak przypisanego adresu e-mail. Poproś MarkNet o uzupełnienie adresu na swoim koncie.',true);return;}
   $('requester-email').value=state.me.email;
   $('requester-name').value=[state.me.first_name,state.me.last_name].filter(Boolean).join(' ').trim();
  }
  modal('new-ticket-modal');
 });
 $('password-button').addEventListener('click',()=>modal('password-modal'));
 $('enable-push').addEventListener('click',async()=>{
  const b=$('enable-push');b.disabled=true;
  try{await enablePhoneAlerts();pop('Powiadomienia na telefon zostały włączone.');}
  catch(e){$('push-status').textContent=e.message;pop(e.message,true);}
  finally{b.disabled=false;}
 });
 $('refresh-archive').addEventListener('click',async()=>{try{await refreshArchive();pop('Odświeżono archiwum zgłoszeń.');}catch(e){pop(e.message,true);}});
 $('delete-ticket').addEventListener('click',async()=>{
  if(state.me?.role!=='admin'||!state.selectedId||!state.detail?.ticket)return;
  const t=state.detail.ticket;
  if(!window.confirm('Usunąć zgłoszenie '+t.number+' („'+t.title+'”) z aktywnego rejestru? Zniknie u klientów i z raportów. Będzie można je przywrócić z archiwum.'))return;
  const button=$('delete-ticket');button.disabled=true;
  try{
   await api('/api/tickets/'+state.selectedId,{method:'DELETE'});
   closeModal('detail-modal');state.selectedId=null;state.detail=null;state.lastCreatedId=null;
   await Promise.all([refresh(),refreshArchive()]);
   pop('Zgłoszenie '+t.number+' usunięto z rejestru. Można je przywrócić z archiwum.');
  }catch(err){pop(err.message,true);}finally{button.disabled=false;}
 });
  $('test-email').addEventListener('click',async()=>{
  const button=$('test-email');button.disabled=true;
  try{await api('/api/admin/notifications/test-email',{method:'POST'});pop('Testowy e-mail wysłano do administratora.');await refreshNotifications();}
  catch(err){pop(err.message,true);}
  finally{button.disabled=false;}
 });
 $('refresh-notifications').addEventListener('click',async()=>{try{await refreshNotifications();pop('Odświeżono stan wysyłek.');}catch(e){pop(e.message,true);}});
  $('test-push').addEventListener('click',async()=>{
  const b=$('test-push');b.disabled=true;
  try{await api('/api/push/test',{method:'POST'});pop('Wysłano próbny alert na telefon.');}
  catch(e){pop(e.message,true);}
  finally{b.disabled=false;}
 });
 document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>closeModal(b.dataset.close)));
 for(const id of ['filter-status','filter-category'])$(id).addEventListener('change',renderTickets);
 $('filter-search').addEventListener('input',renderTickets);
 $('ticket-form').addEventListener('submit',async e=>{
  e.preventDefault();const form=e.target,btn=form.querySelector('[type=submit]');btn.disabled=true;
  try{
    const fd=new FormData(form);
    const images=[...$('new-ticket-files').files];
    if(images.length>10 || images.some(file=>file.size>5*1024*1024 || file.size===0))throw Error('Maksymalnie 10 plików, do 5 MB każdy.');
    const data=Object.fromEntries(fd);delete data.photos;
    if(state.me?.role==='client')delete data.organization_id;
    const r=await api('/api/tickets',{method:'POST',body:JSON.stringify(data)});
    let errors=0;
    for(const file of images){
      const item=new FormData();item.append('file',file,file.name);
      try{await api('/api/tickets/'+r.ticket.id+'/attachments',{method:'POST',body:item});}catch(err){errors++;console.warn('Załącznik nie został dodany:',file.name);}
    }
    form.reset();if(state.me?.role==='client'){
      $('requester-email').value=state.me.email||'';
      $('requester-name').value=[state.me.first_name,state.me.last_name].filter(Boolean).join(' ').trim();
    }
    closeModal('new-ticket-modal');
    state.lastCreatedId=r.ticket.id;
    $('filter-status').value='';
    $('filter-category').value='';
    $('filter-search').value='';
    if(state.me?.role==='admin')$('filter-org').value='';
    $('submission-title').textContent='Zgłoszenie '+r.ticket.number+' zostało przekazane do serwisu MarkNet.';
    const emailInfo=r.notification?.email==='queued'?'E-mail z potwierdzeniem i PDF został dodany do kolejki wysyłki.':'Potwierdzenie PDF możesz pobrać ze szczegółów zgłoszenia.';
    $('submission-info').textContent=(errors?'Nie udało się dołączyć '+errors+' plików. ':'')+emailInfo+' Status zgłoszenia możesz śledzić na liście poniżej.';
    show('submission-success',true);
    closeModal('detail-modal');
    window.scrollTo({top:0,behavior:'smooth'});
    try{await refresh();}catch(err){pop('Zgłoszenie zostało zapisane, ale nie udało się odświeżyć listy. Odśwież stronę.',true);}
    window.scrollTo({top:0,behavior:'smooth'});
  }catch(err){pop(err.message,true);}finally{btn.disabled=false;}
 });
 $('comment-form').addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target,btn=f.querySelector('button');btn.disabled=true;
  try{await api('/api/tickets/'+state.selectedId+'/events',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(f)))});f.reset();await openTicket(state.selectedId);pop('Zapisano komentarz.');}
  catch(err){pop(err.message,true);}finally{btn.disabled=false;}
 });
 $('attachment-form').addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target,btn=f.querySelector('button');btn.disabled=true;
  try{
    const files=[...f.elements.file.files];if(!files.length||files.length>10)throw Error('Wybierz od 1 do 10 plików.');
    for(const file of files){const data=new FormData();data.append('file',file,file.name);await api('/api/tickets/'+state.selectedId+'/attachments',{method:'POST',body:data});}
    f.reset();await openTicket(state.selectedId);pop('Dodano '+files.length+' plików.');
  }
  catch(err){pop(err.message,true);}finally{btn.disabled=false;}
 });
 $('save-status').addEventListener('click',()=>{
  if($('detail-status').value==='Zamknięte'){openCompletionForm();return;}
  updateTicket({status:$('detail-status').value,details:$('admin-note').value});
 });
 $('complete-ticket').addEventListener('click',openCompletionForm);
 $('completion-form').addEventListener('submit',async e=>{
  e.preventDefault();
  const form=e.target,button=form.querySelector('[type=submit]');
  if(!state.selectedId||state.me?.role!=='admin')return;
  button.disabled=true;
  const id=state.selectedId;
  try{
   const payload=Object.fromEntries(new FormData(form));
   payload.hours=Number(payload.hours);
   await api('/api/tickets/'+id+'/service-completion',{method:'POST',body:JSON.stringify(payload)});
   closeModal('completion-modal');
   await refresh();
   await openTicket(id);
   pop('Zapisano zakończenie prac. Protokół PDF jest gotowy.');
   try{await downloadFile('/api/tickets/'+id+'/service-protocol.pdf','Protokol-serwisowy-MarkNet-'+id+'.pdf');}
   catch(err){pop('Protokół zapisany. Pobierz go przyciskiem w szczegółach zgłoszenia.',true);}
  }catch(err){pop(err.message,true);}
  finally{button.disabled=false;}
 });
 $('ack-button').addEventListener('click',()=>updateTicket({event:'acknowledge',details:$('admin-note').value}));
 $('onsite-button').addEventListener('click',()=>updateTicket({event:'on_site',details:$('admin-note').value}));
 $('resolved-button').addEventListener('click',()=>updateTicket({event:'resolve',details:$('admin-note').value}));
 $('service-protocol-pdf').addEventListener('click',async()=>{
  if(!state.selectedId)return;
  try{await downloadFile('/api/tickets/'+state.selectedId+'/service-protocol.pdf','Protokol-serwisowy-'+state.selectedId+'.pdf');}
  catch(e){pop(e.message,true);}
 });
  $('confirmation-pdf').addEventListener('click',async()=>{if(state.selectedId)try{await downloadFile('/api/tickets/'+state.selectedId+'/confirmation.pdf','Potwierdzenie-MarkNet-'+state.selectedId+'.pdf');}catch(err){pop(err.message,true);}});
 $('ticket-pdf').addEventListener('click',async()=>{if(state.selectedId)try{await downloadFile('/api/reports/tickets/'+state.selectedId+'.pdf','MarkNet-'+state.selectedId+'.pdf');}catch(err){pop(err.message,true);}});
 $('month-pdf').addEventListener('click',async()=>{const m=$('report-month').value,org=$('report-org').value;if(m)try{await downloadFile('/api/reports/month.pdf?month='+encodeURIComponent(m)+(org?'&organization_id='+encodeURIComponent(org):''),'Raport-MarkNet-'+m+'.pdf');}catch(err){pop(err.message,true);}else pop('Wybierz miesiąc.',true);});
 $('month-csv').addEventListener('click',async()=>{const m=$('report-month').value,org=$('report-org').value;if(m)try{await downloadFile('/api/reports/month.csv?month='+encodeURIComponent(m)+(org?'&organization_id='+encodeURIComponent(org):''),'Zgloszenia-MarkNet-'+m+'.csv');}catch(err){pop(err.message,true);}else pop('Wybierz miesiąc.',true);});
 $('activation-form').addEventListener('submit',async e=>{
  e.preventDefault();
  const f=e.target,button=f.querySelector('button[type=submit]');button.disabled=true;
  try{
    const tokenValue=new URLSearchParams(location.search).get('aktywacja')||'';
    const password=f.elements.password.value,confirmPassword=f.elements.confirmPassword.value;
    if(password.length<8||password!==confirmPassword)throw Error('Hasła muszą być identyczne i mieć co najmniej 8 znaków.');
    const result=await api('/api/activate',{method:'POST',body:JSON.stringify({token:tokenValue,password,confirmPassword})});
    history.replaceState(null,'',location.pathname);
    f.reset();show('activate-view',false);show('login-view',true);
    $('login-form').elements.username.value=result.username;
    $('login-form').elements.password.focus();
    pop('Konto aktywowane! Zaloguj się własnym hasłem.');
  }catch(err){pop(err.message,true);}
  finally{button.disabled=false;}
 });
  $('password-form').addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target,btn=f.querySelector('button');btn.disabled=true;
  try{await api('/api/change-password',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(f)))});f.reset();closeModal('password-modal');pop('Hasło zostało zmienione.');}
  catch(err){pop(err.message,true);}finally{btn.disabled=false;}
 });
 document.querySelectorAll('.overlay').forEach(x=>x.addEventListener('click',e=>{if(e.target===x)closeModal(x.id);}));
 document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.overlay').forEach(x=>show(x.id,false));});
}
wireEvents();initialize();