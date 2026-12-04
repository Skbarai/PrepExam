// ================= syllabus import (upload / paste / review) =================
let IMP=null;
function mRender(){const m=document.getElementById('modal');if(!m)return;if(!IMP){m.hidden=true;m.innerHTML='';return}
const old=m.querySelector('.mcard'),st=old?old.scrollTop:0;let body='';
if(IMP.step==='busy')body=`<div class="mh"><h2 id="imptitle">${impTitle()}</h2></div><div class="impsteps" id="impsteps">${IMP_STEPS.map((n,i)=>`<span class="ist ${i<(IMP.stage||0)?'done':i===(IMP.stage||0)?'now':''}" id="ist${i}"><i>${i<(IMP.stage||0)?'✓':i+1}</i>${n}</span>`).join('<b class="isl"></b>')}</div><div class="mu" id="impmsg">${esc(IMP.msg||'One moment.')}</div><div class="bar"><i id="impbar" style="width:${Math.max(4,IMP.pct||0)}%"></i></div>${IMP.ocr?'<div class="mu">OCR runs on your computer, so nothing is uploaded. It can take several seconds per page.</div>':''}<div class="row"><button data-oc="impCancel()">Cancel</button></div>`;
else if(IMP.step==='paste')body=`<div class="mh"><h2>Paste your syllabus</h2><button class="x" data-oc="impClose()">✕</button></div>${IMP.err?`<div class="warn">${esc(IMP.err)}</div>`:''}<div class="mu">One topic per line, or use headings like “Unit 1” or “Paper II”.</div><label class="mu" style="display:flex;gap:8px;align-items:center;margin:8px 0"><input type="checkbox" ${(()=>{try{return localStorage.getItem('prepexam_ocr')==='always'}catch(e){return false}})()?'checked':''} data-ch="impOcrPref(this.checked)"> Always read PDFs with OCR (slower, but better for scans and Nepali)</label><textarea id="imptxt" class="big" placeholder="Paste syllabus text here…">${esc(IMP.text||'')}</textarea><div class="row"><button class="p" data-oc="impBuild()">Build syllabus</button><button data-oc="impPick()">Upload a file</button><button data-oc="impClose()">Cancel</button></div>`;
else{const subs=IMP.subs,tot=subs.filter(s=>s.inc).reduce((a,s)=>a+s.topics.length,0),sk=(IMP.stats.skippedSections||[]);
body=`<div class="mh"><h2>Review your syllabus</h2><button class="x" data-oc="impClose()">✕</button></div>
<div class="mu">Found <b>${subs.length} subject${subs.length==1?'':'s'}</b> · <b>${IMP.stats.topics} topics</b>${IMP.files&&IMP.files.length>1?` from <b>${IMP.files.length} files</b>`:''}. Edit anything, then import.</div>
${IMP.note?`<div class="mu">${esc(IMP.note)}</div>`:''}
${IMP.files&&IMP.files.length&&!IMP.forced?`<div class="warn" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span class="f">Not satisfied? Try again building with OCR.</span><button class="p" data-oc="impRetryOcr()">Build with OCR</button></div>`:''}
${sk.length?`<div class="mu">Skipped: ${sk.map(esc).join(', ')}</div>`:''}
<div class="msubs">${subs.map((s,i)=>`<div class="ms ${s.inc?'':'off'}"><div class="row"><input type="checkbox" ${s.inc?'checked':''} data-ch="impInc(${i},this.checked)"><input class="f" value="${esc(s.name)}" data-ch="impName(${i},this.value)"><span class="chip" id="ic${i}">${s.topics.length} topics</span></div>${s.g?`<div class="mu gtag">${esc(s.g)}</div>`:''}${s.nep?`<div class="mu gtag warnt">⚠ Nepali text in PDFs is often extracted with wrong letters. Check the name and topics below.</div>`:''}<details><summary class="mu">View / edit topics</summary><textarea data-ch="impTopics(${i},this.value)">${esc(s.topics.join('\n'))}</textarea><div class="mu">One topic per line.</div></details></div>`).join('')}</div>
<div class="mopts"><div class="mo"><label><input type="radio" name="impmode" ${IMP.mode==='replace'?'checked':''} data-ch="impMode('replace')"> Replace current syllabus</label><label><input type="radio" name="impmode" ${IMP.mode==='add'?'checked':''} data-ch="impMode('add')"> Add to it</label></div><label><input type="checkbox" ${IMP.routine?'checked':''} data-ch="impRoutine(this.checked)"> Make me a daily routine (if mine is empty)</label></div>
<div class="row"><button class="p" data-oc="impGo()">Import ${tot} topics</button><button data-oc="impAdd()" title="Read another file and add its subjects to this list">＋ Add another file</button><button data-oc="impPaste()">Back</button><button data-oc="impClose()">Cancel</button></div>`}
m.hidden=false;m.innerHTML=`<div class="mcard">${body}</div>`;const nc=m.querySelector('.mcard');if(nc)nc.scrollTop=st}
const IMP_STEPS=['Reading','Building','Organizing'],IMP_TITLES=['Reading your file…','Building your syllabus…','Organizing subjects and topics…'];
const impTitle=()=>(IMP.prefix||'')+IMP_TITLES[IMP.stage||0];
let IMP_RUN=0;const impTick=ms=>new Promise(r=>setTimeout(r,ms));
// Moves the busy screen forward (never backward) and repaints it in place, so the bar and steps glide instead of restarting.
function impStage(n,msg,pct){if(!IMP||IMP.step!=='busy')return;
 IMP.stage=Math.max(IMP.stage||0,n);IMP.pct=Math.max(IMP.pct||0,pct);if(msg!=null)IMP.msg=msg;
 const g=id=>document.getElementById(id);if(!g('imptitle')){mRender();return}
 g('imptitle').textContent=impTitle();if(msg!=null&&g('impmsg'))g('impmsg').textContent=msg;
 const bar=g('impbar');if(bar)bar.style.width=Math.max(4,IMP.pct)+'%';
 IMP_STEPS.forEach((_,i)=>{const e=g('ist'+i);if(!e)return;e.className='ist '+(i<IMP.stage?'done':i===IMP.stage?'now':'');e.firstChild.textContent=i<IMP.stage?'✓':String(i+1)})}
let IMP_FORCE=false,IMP_CTL=null;
function impPick(){IMP_FORCE=false;IMP_APPEND=false;const f=document.getElementById('sfile');if(f){f.value='';f.click()}}
function impPickOcr(){IMP_FORCE=true;const f=document.getElementById('sfile');if(f){f.value='';f.click()}}
let IMP_PREV=null;
function impCancel(){if(IMP_CTL)IMP_CTL.abort();IMP_RUN++;IMP=(IMP_PREV&&(IMP_PREV.step==='review'||IMP_PREV.step==='paste'))?IMP_PREV:null;IMP_PREV=null;mRender()}
function impPaste(){IMP={step:'paste',text:'',err:''};mRender()}
function impBuild(){const t=document.getElementById('imptxt');impPipeline([{text:t?t.value:'',name:'Pasted text'}],false,false)}
function impClose(){IMP=null;mRender()}
function autoRoutine(){const subs=S.subs.filter(x=>!x.x).slice(0,8);if(!subs.length)return[];const times=['06:00','08:30','11:00','13:30','16:00','18:30','20:00','21:15'],per=Math.max(30,Math.min(120,Math.round(S.goal*60/subs.length/15)*15));return subs.map((s,i)=>({id:uid(),t:times[i],s:s.id,m:per,l:''}))}
function impGo(){if(!IMP||IMP.step!=='review')return;const picked=IMP.subs.filter(s=>s.inc&&s.name.trim());if(!picked.length){alert('Tick at least one subject.');return}
const news=picked.map(s=>({id:'s'+uid(),name:s.name.trim(),g:s.g||'',topics:s.topics.map(n=>({n,s:0}))})),extras=S.subs.filter(x=>x.x);
if(IMP.mode==='replace'){const prog=S.subs.some(x=>!x.x&&x.topics.some(t=>t.s>0));
 if(prog&&!confirm('Replace your current subjects and their progress? Study history is kept.'))return;
 S.subs=[...news,...extras];S.routine=S.routine.filter(r=>S.subs.some(x=>x.id===r.s))}
else{news.forEach(n=>{const e=S.subs.find(x=>!x.x&&x.name.toLowerCase()===n.name.toLowerCase());
 if(e){n.topics.forEach(t=>{if(!e.topics.some(q=>q.n===t.n))e.topics.push(t)})}
 else{const i=S.subs.findIndex(x=>x.x);S.subs.splice(i<0?S.subs.length:i,0,n)}})}
if(IMP.routine&&!S.routine.length)S.routine=autoRoutine();
if(!S.subs.some(x=>x.id===S.timer.sub)){const f=S.subs.find(x=>!x.x)||S.subs[0];S.timer.sub=f?f.id:''}
const first=S.subs.find(x=>!x.x);openSet=new Set(first?[first.id]:[]);
IMP=null;mRender();save();if(typeof WIZ!=='undefined'&&WIZ){render();wizRender()}else go('syl')}
H.impOcrPref=v=>{try{localStorage.setItem('prepexam_ocr',v?'always':'auto')}catch(e){}};H.impPick=impPick;H.impPickOcr=impPickOcr;H.impCancel=impCancel;H.impPaste=impPaste;H.impBuild=impBuild;H.impClose=impClose;H.impGo=impGo;
H.impInc=(i,v)=>{IMP.subs[i].inc=v;mRender()};
H.impName=(i,v)=>{IMP.subs[i].name=v};
H.impTopics=(i,v)=>{IMP.subs[i].topics=v.split('\n').map(x=>x.trim()).filter(Boolean);const c=document.getElementById('ic'+i);if(c)c.textContent=IMP.subs[i].topics.length+' topics'};
H.impMode=v=>{IMP.mode=v};H.impRoutine=v=>{IMP.routine=v};
H.setSt=(s,i,k)=>{S.subs.find(x=>x.id==s).topics[i].s=k;save();render()};
H.setAll=(s,k)=>{if(k<0)return;S.subs.find(x=>x.id==s).topics.forEach(t=>{t.s=k});save();render()};
H.focusAddS=()=>{const e=document.getElementById('ns');if(e){e.scrollIntoView({behavior:'smooth',block:'center'});e.focus()}};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&IMP)impClose()});
// One pipeline for every import: each file (or the pasted text) is read, built and organized one after another.
// Results pile up in a single review list; a file that fails is skipped and reported, it does not stop the others.
async function impPipeline(items,force,append){
 const run=++IMP_RUN,n=items.length,base=(append&&IMP&&IMP.step==='review')?IMP:null;
 IMP_PREV=base||((IMP&&(IMP.step==='review'||IMP.step==='paste'))?IMP:IMP_PREV);
 IMP={step:'busy',stage:0,msg:'Opening the file…',pct:3,ocr:false,prefix:''};mRender();
 const ctl=new AbortController();IMP_CTL=ctl;
 const alive=()=>run===IMP_RUN&&IMP&&IMP.step==='busy'&&!ctl.signal.aborted;
 const subs=base?base.subs.slice():[],notes=base&&base.note?[base.note]:[],failed=[],skipped=base?(base.stats.skippedSections||[]).slice():[],files=base?base.files.slice():[];
 let usedOcrAll=true;
 const overall=(i,inner)=>Math.round(((i+inner)/n)*100);
 for(let i=0;i<n;i++){
  const it=items[i],nm=it.file?it.file.name:(it.name||'Pasted text'),tag=n>1?'File '+(i+1)+' of '+n+' · ':'';
  if(!alive())return;
  IMP.prefix=tag;IMP.stage=0;impStage(0,(n>1?nm+' — ':'')+'Opening the file…',overall(i,0.03));
  let text=it.text,note='',rname=nm;
  if(it.file){
   const onProgress=(msg,pct)=>{if(!alive()||IMP.stage>0)return;const first=!IMP.ocr;IMP.ocr=true;if(first)mRender();impStage(0,(n>1?nm+' — ':'')+msg,overall(i,0.05+(pct||0)/100*0.5))};
   try{const r=await readSyllabusFile(it.file,{onProgress,signal:ctl.signal,forceOcr:force});text=r.text;note=r.note||'';rname=r.name||nm;
    if(!(force||/^image\//.test(it.file.type||'')||/\.(png|jpe?g|webp|bmp|gif)$/i.test(nm)||ocrAlways()))usedOcrAll=false}
   catch(e){if(!alive())return;if(e&&e.message==='Cancelled.')return;failed.push(nm+': '+((e&&e.message)||'could not be read'));continue}
   if(!alive())return;files.push(it.file);impStage(0,'File read.',overall(i,0.55));
  }else usedOcrAll=false;
  impStage(1,'Finding units, sections and topics…',overall(i,0.62));await impTick(n>1?250:450);if(!alive())return;
  let r;try{r=parseSyllabus(text,rname)}catch(e){r={subjects:[],stats:{}}}
  if(!alive())return;
  if(!r.subjects.length){failed.push(nm+': no topics found');continue}
  impStage(2,'Grouping '+r.subjects.reduce((a,x)=>a+x.topics.length,0)+' topics under '+r.subjects.length+' subject'+(r.subjects.length==1?'':'s')+'…',overall(i,0.86));await impTick(n>1?250:450);if(!alive())return;
  const stem=String(rname).replace(/\.[^.]+$/,'').replace(/[_\-]+/g,' ').trim();
  r.subjects.forEach(x=>{const o={...x,inc:true};if(n>1||files.length>1)o.g=x.g?stem+' · '+x.g:stem;subs.push(o)});
  (r.stats.skippedSections||[]).forEach(x=>skipped.push(x));
  if(note&&!notes.includes(note))notes.push(note);
 }
 if(!alive())return;
 if(!subs.length){IMP_PREV=null;IMP={step:'paste',text:(items[0]&&items[0].text)||'',err:failed.length?failed.join(' · '):'Couldn’t find topics in that. Try pasting it with one topic per line.'};mRender();return}
 impStage(2,'Almost done…',100);await impTick(250);if(!alive())return;
 if(failed.length)notes.push('Skipped: '+failed.join(' · '));
 const prog=S.subs.some(x=>!x.x&&x.topics.some(t=>t.s>0));
 IMP_PREV=null;IMP={step:'review',files,forced:!!force||(files.length>0&&usedOcrAll),name:files.length?files.map(f=>f.name).join(', '):'Pasted text',note:notes.join(' '),subs,stats:{topics:subs.reduce((a,x)=>a+x.topics.length,0),subjects:subs.length,skippedSections:skipped},mode:base?base.mode:(prog?'add':'replace'),routine:base?base.routine:true};
 mRender();
 if(IMP_CTL===ctl)IMP_CTL=null;IMP_FORCE=false}
let IMP_APPEND=false;
const impRead=(files,force,append)=>impPipeline(files.map(f=>({file:f})),force,append);
function impAdd(){IMP_APPEND=true;IMP_FORCE=false;const f=document.getElementById('sfile');if(f){f.value='';f.click()}}
H.impAdd=impAdd;
H.impRetryOcr=()=>{if(IMP&&IMP.files&&IMP.files.length)impRead(IMP.files,true,false)};
(function(){const f=document.getElementById('sfile');if(!f)return;
f.addEventListener('change',async()=>{const files=[...(f.files||[])];const ap=IMP_APPEND;IMP_APPEND=false;if(!files.length)return;impRead(files,IMP_FORCE,ap)})})();
