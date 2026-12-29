/* PDF.js, rendered locally in the browser. The saved source is never sent to any third-party service. */
'use strict';
(()=>{
 const backend=['marknet.com.pl','www.marknet.com.pl'].includes(location.hostname)?'https://marknet-serwis-test.onrender.com':'';
 const base=backend+'/cad-assets/';let libPromise;
 function lib(){return libPromise||=(import(base+'pdf.mjs').then(m=>{m.GlobalWorkerOptions.workerSrc=new URL(base+'pdf.worker.mjs',location.href).href;return m;}).catch(e=>{libPromise=null;throw e;}));}
 async function documentOf(data){const m=await lib();const task=m.getDocument({data:new Uint8Array(data),isEvalSupported:false,enableXfa:false,useSystemFonts:true,cMapUrl:new URL(base+'cmaps/',location.href).href,cMapPacked:true,standardFontDataUrl:new URL(base+'standard_fonts/',location.href).href,canvasMaxAreaInBytes:64*1024*1024});return task;}
 async function getCount(file){const task=await documentOf(await file.arrayBuffer());try{const doc=await task.promise;return doc.numPages;}finally{await task.destroy();}}
 class View{
  constructor(onChange,onError){this.onChange=onChange;this.onError=onError;this.generation=0;this.tile=null;this.preview=null;this.task=null;this.page=null;this.timer=null;this.renderTask=null;this.requestKey='';}
  close(){this.generation++;clearTimeout(this.timer);this.renderTask?.cancel();this.task?.destroy().catch(()=>{});this.task=null;this.renderTask=null;this.doc=null;this.page=null;this.meta=null;this.preview=null;this.tile=null;this.requestKey='';}
  async open(data,meta){this.close();const gen=this.generation;this.meta=meta;const task=await documentOf(data);if(gen!==this.generation){await task.destroy();return false;}this.task=task;try{const doc=await task.promise;if(gen!==this.generation)return false;this.doc=doc;const page=await doc.getPage(meta.page);if(gen!==this.generation)return false;this.page=page;
    const unit=page.getViewport({scale:1});this.baseScale=unit.width/meta.width;
    if(Math.abs(unit.height/meta.height-this.baseScale)>.005*Math.max(1,this.baseScale))throw Error('Niezgodne wymiary podkładu PDF.');
    const scale=Math.min(2,2400/Math.max(meta.width,meta.height));const vp=page.getViewport({scale:scale/this.baseScale});const cn=document.createElement('canvas');cn.width=Math.max(1,Math.ceil(vp.width));cn.height=Math.max(1,Math.ceil(vp.height));const t=page.render({canvasContext:cn.getContext('2d',{alpha:false}),viewport:vp,background:'#fff'});this.renderTask=t;await t.promise;if(gen!==this.generation)return false;this.renderTask=null;this.preview=cn;this.onChange();return true;
   }catch(e){if(gen!==this.generation)return false;this.close();throw e;}}
  draw(c,v){if(!this.meta||!this.preview)return;const {width,height}=this.meta;c.drawImage(this.preview,v.x,v.y-height*v.scale,width*v.scale,height*v.scale);const t=this.tile;if(t)c.drawImage(t.canvas,v.x+t.left*v.scale,v.y-height*v.scale+t.top*v.scale,t.width*v.scale,t.height*v.scale);}
  schedule(v,w,h,dpr=1){if(!this.page||!this.preview||!w||!h)return;const {width,height}=this.meta,scale=Math.max(.00001,v.scale);const topY=v.y-height*scale;
   const left=Math.max(0,(-v.x-100)/scale),top=Math.max(0,(-topY-100)/scale),right=Math.min(width,(w-v.x+100)/scale),bottom=Math.min(height,(h-topY+100)/scale);if(right<=left||bottom<=top)return;
   const desired=Math.min(scale*Math.min(dpr,2),Math.sqrt(9e6/((right-left)*(bottom-top))));if(desired<.001)return;
   const key=[left,top,right,bottom,desired].map(n=>n.toFixed(3)).join(':');if(key===this.requestKey)return;this.requestKey=key;clearTimeout(this.timer);this.timer=setTimeout(()=>this.renderTile({left,top,right,bottom,desired,key}),100);
  }
  async renderTile(q){const gen=this.generation;if(!this.page||q.key!==this.requestKey)return;const old=this.renderTask;if(old){old.cancel();try{await old.promise;}catch{}if(gen!==this.generation||q.key!==this.requestKey)return;}
   const {left,top,right,bottom,desired}=q;let task;const cn=document.createElement('canvas');cn.width=Math.max(1,Math.ceil((right-left)*desired));cn.height=Math.max(1,Math.ceil((bottom-top)*desired));try{task=this.page.render({canvasContext:cn.getContext('2d',{alpha:false}),viewport:this.page.getViewport({scale:desired/this.baseScale}),transform:[1,0,0,1,-left*desired,-top*desired],background:'#fff'});this.renderTask=task;await task.promise;if(gen!==this.generation||q.key!==this.requestKey)return;this.tile={canvas:cn,left,top,width:cn.width/desired,height:cn.height/desired};this.onChange();}catch(e){if(e?.name!=='RenderingCancelledException'&&gen===this.generation)this.onError('Nie udało się dorysować szczegółów PDF.');}finally{if(gen===this.generation&&this.renderTask===task)this.renderTask=null;}}
 }
 window.MarkNetPdfView={View,getCount};
})();
