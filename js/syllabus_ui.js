// ================= syllabus import (upload / paste / review) =================
let IMP=null;
function mRender(){const m=document.getElementById('modal');if(!m)return;if(!IMP){m.hidden=true;m.innerHTML='';return}
const old=m.querySelector('.mcard'),st=old?old.scrollTop:0;let body='';
if(IMP.step==='busy')body='<div class="mh"><h2>Reading your file…</h2></div><div class="mu">One moment.</div>';
else if(IMP.step==='paste')body=`<div class="mh"><h2>Paste your syllabus</h2><button class="x" data-oc="impClose()">✕</button></div>${IMP.err?`<div class="warn">${esc(IMP.err)}</div>`:''}<div class="mu">One topic per line, or use headings like “Unit 1” or “Paper II”.</div><textarea id="imptxt" class="big" placeholder="Paste syllabus text here…">${esc(IMP.text||'')}</textarea><div class="row"><button class="p" data-oc="impBuild()">Build syllabus</button><button data-oc="impPick()">Upload a file</button><button data-oc="impClose()">Cancel</button></div>`;
else{const subs=IMP.subs,tot=subs.filter(s=>s.inc).reduce((a,s)=>a+s.topics.length,0),sk=(IMP.stats.skippedSections||[]);
body=`<div class="mh"><h2>Review your syllabus</h2><button class="x" data-oc="impClose()">✕</button></div>
<div class="mu">Found <b>${subs.length} subject${subs.length==1?'':'s'}</b> · <b>${IMP.stats.topics} topics</b>. Edit anything, then import.</div>
${sk.length?`<div class="mu">Skipped: ${sk.map(esc).join(', ')}</div>`:''}
<div class="msubs">${subs.map((s,i)=>`<div class="ms ${s.inc?'':'off'}"><div class="row"><input type="checkbox" ${s.inc?'checked':''} data-ch="impInc(${i},this.checked)"><input class="f" value="${esc(s.name)}" data-ch="impName(${i},this.value)"><span class="chip" id="ic${i}">${s.topics.length} topics</span></div>${s.g?`<div class="mu gtag">${esc(s.g)}</div>`:''}${s.nep?`<div class="mu gtag warnt">⚠ Nepali text in PDFs is often extracted with wrong letters. Check the name and topics below.</div>`:''}<details><summary class="mu">View / edit topics</summary><textarea data-ch="impTopics(${i},this.value)">${esc(s.topics.join('\n'))}</textarea><div class="mu">One topic per line.</div></details></div>`).join('')}</div>
<div class="mopts"><div class="mo"><label><input type="radio" name="impmode" ${IMP.mode==='replace'?'checked':''} data-ch="impMode('replace')"> Replace current syllabus</label><label><input type="radio" name="impmode" ${IMP.mode==='add'?'checked':''} data-ch="impMode('add')"> Add to it</label></div><label><input type="checkbox" ${IMP.routine?'checked':''} data-ch="impRoutine(this.checked)"> Make me a daily routine (if mine is empty)</label></div>
<div class="row"><button class="p" data-oc="impGo()">Import ${tot} topics</button><button data-oc="impPaste()">Back</button><button data-oc="impClose()">Cancel</button></div>`}
m.hidden=false;m.innerHTML=`<div class="mcard">${body}</div>`;const nc=m.querySelector('.mcard');if(nc)nc.scrollTop=st}
function impReview(text,name){let r;try{r=parseSyllabus(text,name)}catch(e){r={subjects:[],stats:{}}}
if(!r.subjects.length){IMP={step:'paste',text:text||'',err:'Couldn’t find topics in that. Try pasting it with one topic per line.'};mRender();return}
const prog=S.subs.some(x=>!x.x&&x.topics.some(t=>t.s>0));
IMP={step:'review',name,subs:r.subjects.map(s=>({...s,inc:true})),stats:r.stats,mode:prog?'add':'replace',routine:true};mRender()}
function impPick(){const f=document.getElementById('sfile');if(f){f.value='';f.click()}}
function impPaste(){IMP={step:'paste',text:'',err:''};mRender()}
function impBuild(){const t=document.getElementById('imptxt');impReview(t?t.value:'','Pasted text')}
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
H.impPick=impPick;H.impPaste=impPaste;H.impBuild=impBuild;H.impClose=impClose;H.impGo=impGo;
H.impInc=(i,v)=>{IMP.subs[i].inc=v;mRender()};
H.impName=(i,v)=>{IMP.subs[i].name=v};
H.impTopics=(i,v)=>{IMP.subs[i].topics=v.split('\n').map(x=>x.trim()).filter(Boolean);const c=document.getElementById('ic'+i);if(c)c.textContent=IMP.subs[i].topics.length+' topics'};
H.impMode=v=>{IMP.mode=v};H.impRoutine=v=>{IMP.routine=v};
H.setSt=(s,i,k)=>{S.subs.find(x=>x.id==s).topics[i].s=k;save();render()};
H.setAll=(s,k)=>{if(k<0)return;S.subs.find(x=>x.id==s).topics.forEach(t=>{t.s=k});save();render()};
H.focusAddS=()=>{const e=document.getElementById('ns');if(e){e.scrollIntoView({behavior:'smooth',block:'center'});e.focus()}};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&IMP)impClose()});
(function(){const f=document.getElementById('sfile');if(!f)return;
f.addEventListener('change',async()=>{const file=f.files&&f.files[0];if(!file)return;
 IMP={step:'busy'};mRender();
 try{const r=await readSyllabusFile(file);impReview(r.text,r.name)}
 catch(e){IMP={step:'paste',text:'',err:(e&&e.message)||'Could not read that file.'};mRender()}})})();
