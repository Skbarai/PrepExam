
const K='prepexam_v1',ST=['Not started','Learning','Practicing','Revision','Mastered'],SC=['#64748b','#f59e0b','#3b82f6','#a855f7','#10b981'];
const MT=['Conceptual gap','Wrong formula/assumption','Algebra error','Calculation error','Misread question','Units/sign error','Time management','Guessing','Forgot learned concept'];
const uid=()=>Math.random().toString(36).slice(2,8);
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>ymd(new Date());
const dAgo=n=>{const d=new Date();d.setDate(d.getDate()-n);return ymd(d)};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function seed(){const d=new Date();d.setDate(d.getDate()+90);
return{exam:'',date:ymd(d),time:'10:00',goal:6,subs:[{id:'pyq',name:'Practice tests',topics:[],x:1},{id:'rev',name:'Revision',topics:[],x:1}],routine:[],logs:{},notes:[],timer:{sub:'',total:3000,left:3000,run:false,end:0},profile:{name:''},setup:''}}
let S;try{S=JSON.parse(localStorage.getItem(K))}catch(e){}if(!S||!S.subs)S=seed();

function defs(){S.time=S.time||'10:00';S.rem=Object.assign({on:true,speak:true,lead:0},S.rem||{});
S.water=Object.assign({on:true,every:2,from:'08:00',until:'22:00'},S.water||{});
S.clock=Object.assign({on:true,every:60,quiet:true,qs:'22:00',qe:'07:00'},S.clock||{});
S.profile=Object.assign({name:''},S.profile||{});S.block=Object.assign({on:true,list:[]},S.block||{});S.block.on=true;if(!Array.isArray(S.block.list))S.block.list=[];S.setup=S.setup||'';S.exam=S.exam||'';
S.speed=+S.speed||0;S.voice=(S.voice==='boy'||S.voice==='girl')?S.voice:'';S.theme=S.theme||'dark'}
defs();
function sync(){try{const L=S.logs[today()];desk.storage.local.set({examDate:S.date,examTime:S.time,examName:S.exam,rem:S.rem,water:S.water,clock:S.clock,speed:S.speed,voice:S.voice,blockOn:!!S.block.on,blockList:S.block.list,rtn:S.routine.map(r=>({id:r.id,t:r.t,m:r.m,s:r.s,name:r.l||sn(r.s)})),doneToday:{d:today(),ids:L?Object.keys(L.done).filter(k=>L.done[k]):[]}})}catch(e){}}
const save=()=>{try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}sync()};
let cur='today',hideDone=false,sq='',openSet=new Set();
const lg=d=>S.logs[d]||(S.logs[d]={m:{},done:{}});
const mins=d=>{const l=S.logs[d];return l?Object.values(l.m).reduce((a,b)=>a+b,0):0};
const hh=m=>(m/60).toFixed(1)+'h';
const sn=id=>(S.subs.find(s=>s.id==id)||{name:'—'}).name;
const daysLeft=()=>Math.ceil((new Date(S.date+'T00:00:00')-new Date(today()+'T00:00:00'))/864e5);
const examAt=()=>new Date(S.date+'T'+(S.time||'00:00')+':00');
const examCountdown=()=>{const ms=examAt().getTime()-Date.now();if(ms<=0)return ms>-86400000?'Exam time reached':'Exam date passed';const m=Math.floor(ms/60000);return `${Math.floor(m/1440)} days ${Math.floor(m%1440/60)} hours ${m%60} min remaining`};
const topicsAll=()=>S.subs.flatMap(s=>s.topics);
function streak(){let n=0,i=mins(today())>=S.goal*60?0:1;while(i<400&&mins(dAgo(i))>=S.goal*60){n++;i++}return n}
const subOpts=(v)=>S.subs.map(s=>`<option value="${s.id}" ${s.id==v?'selected':''}>${esc(s.name)}</option>`).join('');
const bar=p=>`<div class="bar"><i style="width:${Math.min(100,p)}%"></i></div>`;
function pct(s){const t=s.topics;return t.length?Math.round(t.reduce((a,x)=>a+Math.min(4,Math.max(0,+x.s||0))*25,0)/t.length):(s.done?100:0)}
const allPct=()=>{const t=topicsAll();return t.length?Math.round(t.reduce((a,x)=>a+Math.min(4,Math.max(0,+x.s||0))*25,0)/t.length):0};
const subDone=s=>s.topics.length?s.topics.every(t=>t.s==4):!!s.done;

const ini=n=>{const s=String(n).replace(/^(paper|part|section|unit|chapter|module|group|subject|course)\s+\w+\s*[:\-–.]?\s*/i,'').replace(/[^A-Za-z0-9 ]/g,' ').trim().split(/\s+/).filter(Boolean);return s.length>1?(s[0][0]+s[1][0]).toUpperCase():(s[0]||String(n)).slice(0,2).toUpperCase()};
const AV=['#60a5fa,#2563eb','#f59e0b,#ef4444','#22c55e,#14b8a6','#ec4899,#3b82f6','#06b6d4,#3b82f6'];
const ICO={drop:'<path d="M12 3s6 6.2 6 10.5A6 6 0 016 13.5C6 9.2 12 3 12 3z"/>',bolt:'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".6"/>',cal:'<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>'};
const ic=(n,c='')=>`<svg class="i ${c}" viewBox="0 0 24 24">${ICO[n]||(typeof IC!=='undefined'&&IC[n])||''}</svg>`;
const fmtT=t=>{const h=Math.floor(t/60)%24,m=t%60;return `${h%12||12}:${String(m).padStart(2,'0')} ${h<12?'AM':'PM'}`};
const tmin=s=>{const p=String(s||'').split(':'),h=+p[0],m=+p[1];return isNaN(h)?NaN:h*60+(isNaN(m)?0:m)};
function waterTimes(){const w=S.water;if(!w||!w.on)return[];let st=tmin(w.from),en=tmin(w.until);if(isNaN(st))st=480;if(isNaN(en)||en<=st)en=1439;const step=Math.max(15,Math.round((+w.every||1)*60)),a=[];for(let t=st;t<=en;t+=step)a.push(t);return a}
function waterInfo(){const d=new Date(),now=d.getHours()*60+d.getMinutes(),t=waterTimes().find(x=>x>now);return t==null?null:{label:fmtT(t),inMin:t-now}}
const fmtIn=m=>m<60?m+' min':Math.floor(m/60)+'h '+String(m%60).padStart(2,'0')+'m';
function nextBlock(){const d=new Date(),now=d.getHours()*60+d.getMinutes(),L=S.logs[today()]||{done:{}};const c=[...S.routine].filter(r=>!L.done[r.id]&&tmin(r.t)>now).sort((a,b)=>tmin(a.t)-tmin(b.t))[0];return c?{r:c,label:fmtT(tmin(c.t)),inMin:tmin(c.t)-now}:null}
function cdParts(){const ms=examAt().getTime()-Date.now();if(ms<=0)return null;const s=Math.floor(ms/1000);return{d:Math.floor(s/86400),h:Math.floor(s%86400/3600),m:Math.floor(s%3600/60),s:s%60}}
function cdTick(){const p=cdParts(),set=(id,v)=>{const e=document.getElementById(id);if(e&&e.textContent!==v)e.textContent=v};
const tx=document.querySelector('#tbExam span');
if(p){set('cdD',String(p.d));set('cdH',String(p.h).padStart(2,'0'));set('cdM',String(p.m).padStart(2,'0'));set('cdS',String(p.s).padStart(2,'0'));set('cdMsg','');if(tx&&!document.getElementById('tbExamT'))tx.innerHTML='Exam in <b id="tbExamT">…</b>';set('tbExamT',p.d+'d '+p.h+'h '+p.m+'m')}
else{const m=examCountdown();set('cdMsg',m);if(tx&&tx.textContent!==m)tx.innerHTML='<b id="tbExamT">'+m+'</b>';const e=document.getElementById('cd');if(e)e.classList.add('over')}
if(typeof quoteTick==='function')quoteTick()}
function nosyl(){return `<div class="c nosyl"><div class="ei sm">${UPI}</div><div class="f"><b>Add your syllabus</b><div class="mu">Upload it and we’ll build your subjects and topics.</div></div><button class="p" data-oc="impPick()">⬆ Upload</button></div>`}
function line(n){const a=[...Array(n)].map((_,i)=>dAgo(n-1-i)),v=a.map(mins),top=Math.max(S.goal*60,...v)*1.1||60,W=420,H=200,L=34,R=16,T=18,B=24;
const X=i=>L+i*(W-L-R)/(n-1),Y=x=>T+(H-T-B)*(1-x/top);let d=`M${X(0)} ${Y(v[0])}`;
for(let i=1;i<n;i++){const m=(X(i-1)+X(i))/2;d+=` C${m} ${Y(v[i-1])} ${m} ${Y(v[i])} ${X(i)} ${Y(v[i])}`}
const area=d+` L${X(n-1)} ${H-B} L${X(0)} ${H-B}Z`;
const grid=[0,.25,.5,.75,1].map(f=>{const y=Y(top*f);return `<line x1="${L}" x2="${W-R}" y1="${y}" y2="${y}"/><text x="${L-7}" y="${y+3.5}" text-anchor="end">${(top*f/60).toFixed(1)}h</text>`}).join('');
const lx=X(n-1),ly=Y(v[n-1]),lab=hh(v[n-1]),gy=Y(S.goal*60);
return `<svg class="lc" viewBox="0 0 ${W} ${H}"><defs><linearGradient id="lcL" x1="0" x2="1"><stop offset="0" stop-color="#3b82f6"/><stop offset="1" stop-color="#2563eb"/></linearGradient><linearGradient id="lcA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#60a5fa" stop-opacity=".45"/><stop offset="1" stop-color="#60a5fa" stop-opacity="0"/></linearGradient></defs>${grid}<line class="gl" x1="${L}" x2="${W-R}" y1="${gy}" y2="${gy}"/><path d="${area}" fill="url(#lcA)"/><path class="ln" pathLength="1" d="${d}"/><circle cx="${lx}" cy="${ly}" r="5" fill="#fff" stroke="#60a5fa" stroke-width="3"/><g class="tip"><rect x="${lx-58}" y="${Math.max(2,ly-34)}" width="52" height="22" rx="11"/><text x="${lx-32}" y="${Math.max(2,ly-34)+15}" text-anchor="middle">${lab}</text></g><text x="${L}" y="${H-6}">${a[0].slice(5)}</text><text x="${W-R}" y="${H-6}" text-anchor="end">${a[n-1].slice(5)}</text></svg>`}
const TG={
t:'<circle class="a" cx="60" cy="70" r="40"/><rect class="a" x="49" y="12" width="22" height="12" rx="5"/><rect class="a" x="86" y="29" width="15" height="9" rx="4" transform="rotate(40 93 34)"/><circle cx="60" cy="70" r="30" fill="rgba(20,20,70,.3)"/><path d="M60 70V47M60 70l15 9" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/>',
s:'<path class="a" d="M12 32q24-9 46 4v64q-22-13-46-4z"/><path class="a" d="M108 32q-24-9-46 4v64q22-13 46-4z" opacity=".8"/><path d="M26 50q14-4 24 2M26 64q14-4 24 2M70 52q10-6 24-2M70 66q10-6 24-2" stroke="rgba(20,20,70,.32)" stroke-width="5" stroke-linecap="round" fill="none"/>',
m:'<path class="a" d="M60 18L104 96H16z" stroke="url(#gl)" stroke-width="12" stroke-linejoin="round"/><path d="M60 48v25" stroke="rgba(130,20,45,.6)" stroke-width="9" stroke-linecap="round"/><circle cx="60" cy="87" r="5.5" fill="rgba(130,20,45,.6)"/>'};
const tile=(cls,go,t,sub,g)=>`<button class="tile ${cls}" data-oc="go('${go}')"><span class="tt"><b>${t}</b><small>${sub}</small></span><svg class="tg" viewBox="0 0 120 120">${TG[g]}</svg></button>`;
function today_(){const t=today(),L=lg(t),m=mins(t),g=S.goal*60,dl=daysLeft(),all=topicsAll(),rem=all.filter(x=>x.s<4).length,done=S.routine.filter(r=>L.done[r.id]).length;
const y=mins(dAgo(1)),has=Object.keys(S.logs).length>1,pc=Math.min(100,Math.round(m/g*100));
const rt=[...S.routine].sort((a,b)=>a.t.localeCompare(b.t)),wi=waterInfo();
return `${has&&y<g&&dl>0?`<div class="c warnc">Yesterday: ${hh(y)} of ${S.goal}h. <b>Don’t miss twice.</b></div>`:''}
${S.subs.some(x=>!x.x)?'':nosyl()}<div class="dash">
<div class="col"><div class="c cp"><div class="cph">${ic('hist')}<h2>Study hours</h2><span class="mu">last 14 days</span></div>${line(14)}</div>
<div class="pills"><div class="gp p1">${ic('drop')}<span>Water <small>${wi?wi.label+' · in '+fmtIn(wi.inMin):(S.water.on?'done for today':'off')}</small></span></div><div class="gp p2">${ic('bolt')}<span>Streak <small>${streak()} days</small></span></div><div class="gp p3">${ic('target')}<span>Goal <small>${S.goal}h</small></span></div><div class="gp p4">${ic('cal')}<span>Exam <small>${dl>0?dl+' days':'today'}</small></span></div></div></div>
<div class="c hp"><div class="ringill"><svg class="rg" viewBox="0 0 220 220"><circle class="rb2" cx="110" cy="110" r="96"/><circle class="rf2" cx="110" cy="110" r="96" transform="rotate(-90 110 110)" stroke-dasharray="603.2" stroke-dashoffset="${(603.2*(1-pc/100)).toFixed(1)}"/></svg><svg class="ill" viewBox="0 0 120 120"><use href="#ill" width="120" height="120"/></svg><span class="rglab">${pc}% of goal</span></div>
<div class="info"><div class="infot">Countdown</div><div class="cdl">Time left${S.exam?' for <b>'+esc(S.exam)+'</b>':''}</div><div class="cd" id="cd"><div class="cb c1"><b id="cdD">0</b><small>days</small></div><div class="cb c2"><b id="cdH">00</b><small>hours</small></div><div class="cb c3"><b id="cdM">00</b><small>mins</small></div><div class="cb c4"><b id="cdS">00</b><small>secs</small></div></div><div class="cdmsg" id="cdMsg"></div><div class="duo"><b>${hh(m)}</b><i>»</i><b>${S.goal}h</b></div><div class="boxes"><div class="bx"><small>Left today</small>${Math.max(0,g-m)>0?hh(g-m):'done ✓'}</div><label class="bx out" title="Change exam date"><small>Exam date</small><input class="inl" type="date" value="${S.date}" data-ch="setExamDate(this.value)"></label></div></div></div>
<div class="c rp"><div class="rph">${ic('rout')}<h2>Today’s routine</h2><span class="mu pc">${done}/${S.routine.length} done</span></div><div class="rpl">${rt.map((r,i)=>{const lm=L.m[r.s]||0,nm=r.l||sn(r.s);return `<div class="ri ${L.done[r.id]?'dn':''}"><div class="av" style="background:linear-gradient(135deg,${AV[i%5]})">${esc(ini(nm))}</div><div class="rm"><b>${esc(nm)}</b><span class="mu">${r.m}m · logged ${lm}m</span></div><span class="mu tm2">${r.t}</span><input type="checkbox" ${L.done[r.id]?'checked':''} data-ch="tog('${r.id}')"><button class="x" title="Start timer" data-oc="go('timer','${r.s}')">▶</button></div>`}).join('')||'<span class="mu">No blocks yet. Add them in Routine.</span>'}</div></div>
</div>
<div class="tiles">${tile('t1','timer','Focus timer','Start a session','t')}${tile('t2','syl','Syllabus',all.length?rem+' topics left':'Add your syllabus','s')}${tile('t3','mist','Mistakes','Review weak spots','m')}</div>
${all.length?`<div class="c"><h2>Syllabus progress</h2><div class="mu">${all.length-rem}/${all.length} mastered · ${allPct()}% overall${dl>0&&rem?` · ${(rem/dl).toFixed(1)} topics/day needed`:''}</div>${bar(allPct())}
${S.subs.filter(s=>s.topics.length&&!s.x).map(s=>`<div class="row"><span class="f">${esc(s.name)}</span><span class="mu">${pct(s)}%</span></div>${bar(pct(s))}`).join('')}</div>`:''}`}
function chart(n){const a=[...Array(n)].map((_,i)=>dAgo(n-1-i)),mx=Math.max(S.goal*60,...a.map(mins));
return `<div class="ch">${a.map(d=>`<div title="${d}: ${hh(mins(d))}" style="height:${mins(d)/mx*100}%;${mins(d)>=S.goal*60?'':'opacity:.55'}"></div>`).join('')}</div><div class="row mu"><span class="f">${a[0].slice(5)}</span><span>${a[n-1].slice(5)}</span></div>`}

function timer_(){const T=S.timer;return `<div class="c"><h2>Focus timer</h2><div class="row"><select class="f" data-ch="setSub(this.value)">${subOpts(T.custom?'':T.sub)}<option value="__custom" ${T.custom?'selected':''}>✎ Type my own subject…</option></select>
${[25,50,90].map(x=>`<button data-oc="setT(${x})">${x}m</button>`).join('')}<input id="cm" type="number" min="1" max="600" placeholder="min" style="width:80px" data-ch="setT(+this.value)">${T.custom?'':'<button class="p stb" data-oc="startT()">▶ Start</button>'}</div>
${T.custom?`<div class="row"><input id="cs" class="f" maxlength="60" placeholder="Your own subject, e.g. Mock test review" value="${esc(T.cname||'')}"><button class="p stb" data-oc="startT()">▶ Start</button></div>`:''}
<div class="tring"><svg viewBox="0 0 120 120"><circle class="rb" cx="60" cy="60" r="54"/><circle class="rf" id="tring" cx="60" cy="60" r="54"/></svg><div class="tm" id="tdisp">00:00</div></div><div class="row" style="justify-content:center">
<button class="p stb" data-oc="startT()" id="tb">▶ Start</button><button data-oc="finT()">Finish &amp; log</button><button data-oc="resT()">Reset</button>${window.documentPictureInPicture?'<button data-oc="popOut()" title="Keep the timer floating above other tabs and apps">⧉ Pop out</button>':''}</div>
<div class="mu" style="text-align:center">Elapsed time is logged to the chosen (or typed) subject. Timer keeps running if you switch tabs or pages — a small floating timer follows you.</div></div>
<div class="c"><h2>Add study time manually</h2><div class="row"><input type="date" id="md" value="${today()}"><select id="ms" class="f">${subOpts(T.sub)}</select><input id="mc" class="f" maxlength="60" placeholder="or type your own subject"><input id="mm" type="number" placeholder="minutes" style="width:100px"><button class="p" data-oc="addM()">Add</button></div></div>
<div class="c"><h2>Today’s log</h2>${Object.entries(lg(today()).m).filter(e=>e[1]).map(e=>`<div class="row"><span class="f">${esc(sn(e[0]))}</span>${e[1]} min</div>`).join('')||'<span class="mu">Nothing logged yet.</span>'}</div>`}
const fmt=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
function paint(){const T=S.timer,d=document.getElementById('tdisp');cdTick();if(T.run){T.left=Math.max(0,Math.ceil((T.end-Date.now())/1000));if(!T.left){finT(true);return}}
if(d)d.textContent=fmt(T.left);const tr=document.getElementById('tring');if(tr)tr.style.strokeDashoffset=(339.3*(1-(T.total?T.left/T.total:0))).toFixed(1);document.querySelectorAll('.stb').forEach(b=>{const t=T.run?'⏸ Pause':'▶ Start';if(b.textContent!==t)b.textContent=t});document.title=T.run?fmt(T.left)+' · Study':'PrepExam'}
function setT(m){if(!m||m<1)return;S.timer.total=m*60;S.timer.left=m*60;S.timer.run=false;save();paint()}
function startT(){const T=S.timer;if(!T.run&&T.custom){if(!commitCustom())return;render()}if(!T.run&&!S.subs.some(x=>x.id===T.sub)){const f=S.subs.find(x=>!x.x)||S.subs[0];if(f)T.sub=f.id;else{go('syl');return}}if(T.run){paint();T.run=false}else{if(!T.left)T.left=T.total;T.end=Date.now()+T.left*1000;T.run=true}save();paint()}
function resT(){const T=S.timer;T.run=false;T.left=T.total;save();paint()}
function finT(auto){const T=S.timer;if(T.custom&&!commitCustom())return;const el=Math.round((T.total-T.left)/60);T.run=false;if(el>0){const L=lg(today());L.m[T.sub]=(L.m[T.sub]||0)+el}T.left=T.total;save();if(auto){beep();notify()}render()}
function beep(){try{const a=new AudioContext(),o=a.createOscillator();o.connect(a.destination);o.frequency.value=880;o.start();o.stop(a.currentTime+.6)}catch(e){}}
function addM(){const m=+document.getElementById('mm').value,d=document.getElementById('md').value;if(!m||!d)return;const L=lg(d),cv=(document.getElementById('mc')||{}).value||'',s=(cv.trim()&&customSub(cv))||document.getElementById('ms').value;L.m[s]=(L.m[s]||0)+m;save();render()}

function stgLegend(){return `<div class="legend">${ST.map((n,i)=>`<span class="lg" style="--c:${SC[i]}"><i></i>${n} ${i*25}%</span>`).join('<span class="arr">→</span>')}</div>`}
function stackBar(s){const c=[0,0,0,0,0];s.topics.forEach(t=>c[t.s]++);return `<div class="stk">${c.map((v,k)=>v?`<i style="flex:${v};background:${SC[k]}" title="${ST[k]}: ${v}"></i>`:'').join('')}</div>`}
function sylList(){const q=sq.trim().toLowerCase();let g='',n=0,out='';
S.subs.filter(s=>!s.x).forEach(s=>{const nm=s.name.toLowerCase().includes(q);
 const it=s.topics.map((t,i)=>({t,i})).filter(o=>(!hideDone||o.t.s<4)&&(!q||nm||o.t.n.toLowerCase().includes(q)));
 if(q&&!it.length)return;n+=it.length;
 const k=s.g?'g:'+s.g:'';
 if(k&&k!==g){g=k;out+=`<h2 style="margin:18px 0 8px">${esc(s.g)}</h2>`}
 const prog=s.topics.filter(t=>t.s>0&&t.s<4).length;
 out+=`<details class="c" data-id="${s.id}" ${q||openSet.has(s.id)?'open':''}><summary style="cursor:pointer"><input type="checkbox" class="sdn" title="Mark subject completed" ${subDone(s)?'checked':''} data-ch="togSub('${s.id}',this.checked)"><b>${esc(s.name)}</b> <span class="mu">· ${pct(s)}% complete · ${s.topics.length} topics${prog?` · ${prog} in progress`:''}</span></summary>${stackBar(s)}
${it.map(o=>`<div class="tp"><div class="tn">${esc(o.t.n)}</div><div class="stg" role="group" aria-label="Study stage">${ST.map((nm,k2)=>`<button class="sg ${o.t.s===k2?'on':''}" style="--c:${SC[k2]}" title="${nm} · ${k2*25}%" data-oc="setSt('${s.id}',${o.i},${k2})">${nm}</button>`).join('')}</div><button class="x" title="Delete topic" data-oc="delT('${s.id}',${o.i})">✕</button></div>`).join('')}
<div class="row"><input class="f" id="nt_${s.id}" placeholder="Add topic…"><button data-oc="addT('${s.id}')">Add</button><select data-ch="setAll('${s.id}',+this.value)"><option value="-1">Set all topics to…</option>${ST.map((nm,k2)=>`<option value="${k2}">${nm}</option>`).join('')}</select><button class="x" data-oc="delS('${s.id}')">delete subject</button></div></details>`});
return (q?`<div class="mu">${n} matching topic${n==1?'':'s'}</div>`:'')+(out||'<div class="mu">Nothing found.</div>')}
const UPI='<svg class="i" viewBox="0 0 24 24"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg>';
function syl(){const subs=S.subs.filter(s=>!s.x);
const add=`<div class="c"><div class="row"><input class="f" id="ns" placeholder="New subject name"><button class="p" data-oc="addS()">Add subject</button></div></div>`;
if(!subs.length)return `<div class="c empty"><div class="ei">${UPI}</div><h2>Add your syllabus</h2><div class="mu eh">Upload it and we’ll build your subjects and topics.</div><div class="eact"><button class="p big" data-oc="impPick()">⬆ Upload file</button><button data-oc="impPaste()">Paste text</button><button data-oc="focusAddS()">Add manually</button></div><div class="pills" style="justify-content:center"><div class="gp p3"><small>1</small>Upload</div><div class="gp p4"><small>2</small>Check</div><div class="gp p1"><small>3</small>Track</div></div><div class="mu" style="margin-top:14px">PDF, Word or text. Scanned PDFs can’t be read — paste the text.</div></div>${add}`;
return `<div class="c sylhead"><div class="sh1"><div><h2>Syllabus</h2><div class="mu">Pick a stage for each topic (each stage adds 25%), or tick a subject when it is completed.</div>${bar(allPct())}<div class="mu">Overall progress: <b>${allPct()}%</b></div></div><div class="row" style="margin:0"><button class="p" data-oc="impPick()">⬆ Upload</button><button data-oc="impPaste()">Paste text</button></div></div>${stgLegend()}<div class="row" style="margin-top:12px"><input class="f" id="sq" type="search" placeholder="Search topics…" value="${esc(sq)}"><label><input type="checkbox" ${hideDone?'checked':''} data-ch="setHide(this.checked)"> Hide mastered</label><button data-oc="expAll(1)">Expand</button><button data-oc="expAll(0)">Collapse</button></div></div><div id="sylres">${sylList()}</div>${add}`}
function expAll(v){openSet=v?new Set(S.subs.map(x=>x.id)):new Set();render()}
function cyc(s,i){const t=S.subs.find(x=>x.id==s).topics[i];t.s=(t.s+1)%5;save();render()}
function delT(s,i){S.subs.find(x=>x.id==s).topics.splice(i,1);save();render()}
function addT(s){const v=document.getElementById('nt_'+s).value.trim();if(v){S.subs.find(x=>x.id==s).topics.push({n:v,s:0});save();render()}}
function addS(){const v=document.getElementById('ns').value.trim();if(v){const i=S.subs.findIndex(x=>x.x);S.subs.splice(i<0?S.subs.length:i,0,{id:'s'+uid(),name:v,topics:[]});save();render()}}
function delS(s){if(confirm('Delete this subject and its topics?')){S.subs=S.subs.filter(x=>x.id!=s);save();render()}}

function rout(){const rt=[...S.routine].sort((a,b)=>a.t.localeCompare(b.t)),tot=S.routine.reduce((a,r)=>a+r.m,0);
return `<div class="c"><h2>Add a block</h2><div class="mu">Pick a subject or type your own, then press Add (or Enter). No syllabus needed.</div><div class="row"><input type="time" id="rt" value="20:00"><select id="rs" class="f">${subOpts('')}</select><input id="rc" class="f" maxlength="60" placeholder="or type your own subject"><input type="number" id="rm" value="60" min="5" max="600" style="width:80px"> min<button class="p" data-oc="addRB()">Add</button></div></div>
<div class="c"><h2>Daily routine</h2><div class="mu">Planned: ${hh(tot)} per day. Tick blocks off on the Today tab.</div>
${rt.map(r=>`<div class="row"><input type="time" value="${r.t}" data-ch="eR('${r.id}','t',this.value)"><select class="f" data-ch="eR('${r.id}','s',this.value)">${subOpts(r.s)}</select><input type="number" value="${r.m}" style="width:80px" data-ch="eR('${r.id}','m',+this.value)"> min<input value="${esc(r.l)}" placeholder="label (optional)" style="width:140px" data-ch="eR('${r.id}','l',this.value)"><button class="x" data-oc="dR('${r.id}')">✕</button></div>`).join('')}
<button class="p" data-oc="aR()">+ Add block</button></div>`}
const eR=(id,k,v)=>{S.routine.find(r=>r.id==id)[k]=v;save();render()};
const dR=id=>{S.routine=S.routine.filter(r=>r.id!=id);save();render()};
const aR=()=>{if(!S.subs.length)return;S.routine.push({id:uid(),t:'20:00',s:S.subs[0].id,m:60,l:''});save();render()};
function addRB(){const g=id=>document.getElementById(id),cv=(g('rc').value||'').trim(),s=(cv&&customSub(cv))||g('rs').value;
if(!s){g('rc').focus();g('rc').placeholder='Type a subject name first';return}
S.routine.push({id:uid(),t:g('rt').value||'20:00',s,m:Math.max(5,+g('rm').value||60),l:''});save();render()}
const tog=id=>{const L=lg(today());L.done[id]=!L.done[id];save();render()};

function hist(){const days=Object.keys(S.logs).filter(d=>mins(d)||Object.values(S.logs[d].done).some(Boolean)).sort().reverse(),all=Object.keys(S.logs).reduce((a,d)=>a+mins(d),0),n=days.length;
const bySub={};Object.values(S.logs).forEach(l=>Object.entries(l.m).forEach(([k,v])=>bySub[k]=(bySub[k]||0)+v));
return `<div class="g"><div class="c"><div class="mu">Total studied</div><div class="big">${hh(all)}</div></div><div class="c"><div class="mu">Study days</div><div class="big">${n}</div></div><div class="c"><div class="mu">Daily average</div><div class="big">${n?hh(all/n):'0h'}</div></div></div>
<div class="c"><h2>Last 30 days</h2>${chart(30)}</div>
<div class="c"><h2>Consistency · last 56 days</h2><div class="hm">${[...Array(56)].map((_,i)=>{const d=dAgo(55-i),m=mins(d);return `<div title="${d}: ${hh(m)}" style="${m?`background:var(--ac);opacity:${Math.max(.25,Math.min(1,m/(S.goal*60)))}`:''}"></div>`}).join('')}</div></div>
<div class="c"><h2>Time by subject</h2>${Object.entries(bySub).sort((a,b)=>b[1]-a[1]).map(e=>`<div class="row"><span class="f">${esc(sn(e[0]))}</span>${hh(e[1])}</div>${bar(e[1]/all*100)}`).join('')||'<span class="mu">No data yet.</span>'}</div>
<div class="c"><h2>Daily history</h2><table><tr><th>Date</th><th>Hours</th><th>Goal</th><th>Routine</th></tr>${days.map(d=>{const l=S.logs[d],dn=Object.values(l.done).filter(Boolean).length;return `<tr><td>${d}</td><td>${hh(mins(d))}</td><td class="${mins(d)>=S.goal*60?'ok':'bad'}">${mins(d)>=S.goal*60?'✓ met':'✗'}</td><td>${dn}/${S.routine.length}</td></tr>`}).join('')}</table></div>`}

function mist(){return `<div class="c"><h2>Mistake log</h2><div class="row"><select id="mb">${subOpts('')}</select><select id="mt">${MT.map(t=>`<option>${t}</option>`).join('')}</select></div><div class="row"><input class="f" id="mx" placeholder="What went wrong and what is the fix?"><button class="p" data-oc="addN()">Log</button></div></div>
${S.notes.map((n,i)=>`<div class="c"><div class="row"><b class="f">${esc(sn(n.s))}</b><span class="mu">${n.d} · ${esc(n.t)}</span><button class="x" data-oc="dN(${i})">✕</button></div>${esc(n.x)}</div>`).reverse().join('')}`}
function addN(){const x=document.getElementById('mx').value.trim();if(!x)return;S.notes.push({d:today(),s:document.getElementById('mb').value,t:document.getElementById('mt').value,x});save();render()}

function sett(){const W=S.water,C=S.clock,R=S.rem,eo=[0.5,1,1.5,2,3,4].map(v=>`<option value="${v}" ${+W.every===v?'selected':''}>${v===1?'1 hour':v+' hours'}</option>`).join('');
return `<div class="c"><h2>Profile</h2><div class="row"><label class="f">Your name<br><input id="pn" value="${esc(S.profile.name)}" placeholder="Your name" style="width:100%"></label><label class="f">Exam name<br><input id="en" value="${esc(S.exam)}" placeholder="Exam name" style="width:100%"></label></div><div class="row"><label>Exam date<br><input type="date" id="ed" value="${S.date}"></label><label>Exam time<br><input type="time" id="et" value="${S.time}"></label><label>Daily goal (h)<br><input type="number" id="eg" min="1" max="16" value="${S.goal}" style="width:90px"></label></div><button class="p" data-oc="sS()">Save</button></div>
<div class="c"><h2>Study reminders</h2>
<div class="row"><label><input type="checkbox" ${R.on?'checked':''} data-ch="setRem('on',this.checked)"> Remind me at each routine block</label><label><input type="checkbox" ${R.speak?'checked':''} data-ch="setRem('speak',this.checked)"> Speak it</label></div>
<div class="row"><label>Remind <input type="number" min="0" max="120" value="${R.lead}" style="width:70px" data-ch="setRem('lead',+this.value)"> min before</label><button data-oc="testRem()">Test</button></div>
<div class="mu">Last alert: <span id="snd">—</span></div></div>
<div class="c"><h2>💧 Water reminder</h2>
<div class="row"><label><input type="checkbox" ${W.on?'checked':''} data-ch="setWater('on',this.checked)"> Remind me to drink water</label></div>
<div class="row"><label>Every <select data-ch="setWater('every',+this.value)">${eo}</select></label><label>From <input type="time" value="${W.from}" data-ch="setWater('from',this.value)"></label><label>Until <input type="time" value="${W.until}" data-ch="setWater('until',this.value)"></label><button data-oc="testNative('water')">Test</button></div>
<div class="mu">Starts at “From”, then repeats on the clock (8:00, 10:00… for every 2 hours).</div></div>
<div class="c"><h2>Say the time</h2>
<div class="row"><label><input type="checkbox" ${C.on?'checked':''} data-ch="setClock('on',this.checked)"> Speak the time</label><label>Every <select data-ch="setClock('every',+this.value)">${[1,5,15,30,60].map(v=>`<option value="${v}" ${+C.every===v?'selected':''}>${v===60?'1 hour':v+' min'}</option>`).join('')}</select></label><button data-oc="testNative('clock')">Test</button></div>
<div class="row"><label><input type="checkbox" ${C.quiet?'checked':''} data-ch="setClock('quiet',this.checked)"> Quiet hours</label><label>from <input type="time" value="${C.qs}" data-ch="setClock('qs',this.value)"></label><label>to <input type="time" value="${C.qe}" data-ch="setClock('qe',this.value)"></label></div>
<div class="row"><label>Voice speed <input type="range" min="-5" max="5" step="1" value="${S.speed}" data-ch="setSpeed(+this.value)"></label></div></div>
<div class="c"><h2>Setup & data</h2><div class="row"><button data-oc="wizOpen()">Run setup again</button></div><div class="mu">Backup: copy this text. To restore, paste it and press Import.</div><textarea id="bk">${esc(JSON.stringify(S))}</textarea><div class="row"><button data-oc="imp()">Import</button><button class="x" data-oc="resetAll()">Reset all</button></div></div>`}
function sS(){S.profile.name=(document.getElementById('pn').value||'').trim();S.exam=(document.getElementById('en').value||'').trim();S.date=document.getElementById('ed').value||S.date;S.time=document.getElementById('et').value||S.time;S.goal=Math.max(1,+document.getElementById('eg').value||S.goal);save();render()}
function imp(){try{const d=JSON.parse(document.getElementById('bk').value);if(!d.subs)throw 0;S=d;defs();save();render()}catch(e){alert('Invalid backup text')}}

const ring=(p,txt)=>`<div class="ringw"><svg viewBox="0 0 120 120"><circle class="rb" cx="60" cy="60" r="52"/><circle class="rf" cx="60" cy="60" r="52" style="stroke-dasharray:326.7;stroke-dashoffset:${(326.7*(1-Math.min(100,Math.max(0,p))/100)).toFixed(1)}"/></svg><div class="rt">${txt}</div></div>`;
const IC={today:'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',timer:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',syl:'<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 19V5"/>',rout:'<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 10h18M9 15l2 2 4-4"/>',hist:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',mist:'<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',block:'<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',sett:'<path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>'};
const TABS=[['today','Today'],['timer','Timer'],['syl','Syllabus'],['rout','Routine'],['hist','History'],['mist','Mistakes'],['block','Block sites'],['sett','Settings']],V={today:today_,timer:timer_,syl,rout,hist,mist,block:block_,sett};
function go(t,s){cur=t;if(s)S.timer.sub=s;const m=document.getElementById('main');if(m){m.classList.remove('enter');void m.offsetWidth;m.classList.add('enter');clearTimeout(go._t);go._t=setTimeout(()=>m.classList.remove('enter'),1200)}render()}
function render(){document.documentElement.dataset.theme=S.theme||'dark';
document.getElementById('nav').innerHTML=TABS.map(t=>`<button class="${t[0]==cur?'on':''}" data-oc="go('${t[0]}')"><svg viewBox="0 0 24 24">${IC[t[0]]}</svg><span>${t[1]}</span></button>`).join('');
const nm=(S.profile.name||'').trim();
document.getElementById('ttl').textContent=cur==='today'?(nm?'Hi, '+nm:'Welcome'):TABS.find(t=>t[0]===cur)[1];
const hq=document.getElementById('hq');if(hq)hq.innerHTML=cur==='today'?quoteCard():'';document.getElementById('main').classList.toggle('tdy',cur==='today');
document.getElementById('sub').textContent=new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'})+(S.exam?' · '+S.exam:'');
const dl=daysLeft();document.getElementById('sf').innerHTML=`<div class="sc"><span class="mu">Exam in</span><b>${dl>0?dl+' days':dl==0?'Today':'—'}</b><span class="mu">${esc(S.date)} · ${esc(S.time||'')}</span></div><button class="ghost" data-oc="setTheme()">${(S.theme||'dark')==='dark'?'☀ Light mode':'☾ Dark mode'}</button>`;
document.getElementById('main').innerHTML=V[cur]();paint();
if(cur==='sett')try{desk.storage.local.get('sndLog',r=>{const e=document.getElementById('snd');if(e)e.textContent=r.sndLog||'none yet'})}catch(e){}}
const hm=location.hash.match(/^#timer:(\w+)/);if(hm){cur='timer';if(S.subs.some(s=>s.id===hm[1]))S.timer.sub=hm[1]}
setInterval(paint,500);render();

function customSub(name){name=String(name||'').trim().replace(/\s+/g,' ').slice(0,60);if(!name)return null;
const e=S.subs.find(x=>x.name.toLowerCase()===name.toLowerCase());if(e)return e.id;const id='c'+uid();S.subs.push({id,name,topics:[],x:1});return id}
function commitCustom(){const T=S.timer;if(!T.custom)return true;const id=customSub(T.cname);if(!id){const e=document.getElementById('cs');if(e){e.focus();e.placeholder='Type a subject name first'}return false}
T.sub=id;T.custom=false;T.cname='';save();return true}
// ---------- website blocker ----------
var BLMSG='';
function normSite(x){x=String(x||'').trim().toLowerCase();if(!x)return'';x=x.replace(/^[a-z][a-z0-9+.-]*:\/\//,'').replace(/^www\./,'');x=x.split(/[\/?#]/)[0].replace(/:\d+$/,'');return /^([a-z0-9-]+\.)+[a-z0-9-]{2,}$/.test(x)?x:''}
function block_(){const B=S.block;
return `<div class="c"><div class="bh"><div class="bic">${ic('block')}</div><div><h2>Block websites</h2><div class="mu">Type a website and press Enter. It is blocked and saved straight away. Subdomains are blocked too (youtube.com also blocks m.youtube.com). A site can only be removed with its Remove button, after two warnings.</div></div></div>
<div class="row"><input id="bladd" class="f" placeholder="e.g. youtube.com, then press Enter" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="p" data-oc="addBlock()">Block</button></div>
<div class="mu" id="blmsg" style="min-height:20px;margin-top:8px">${esc(BLMSG)}</div>
<div class="bll">${B.list.map(d=>`<div class="bli"><span class="bdot"></span><b class="f">${esc(d)}</b><button class="x bx2" data-oc="askUnblock('${d}')">Remove</button></div>`).join('')||'<div class="mu">No websites blocked yet.</div>'}</div>
<div class="mu">${B.list.length} site${B.list.length==1?'':'s'} blocked. Tabs that are already open on a blocked site are closed off automatically.</div></div>`}
let UNB=null;
function unbRender(){let m=document.getElementById('unb');if(!UNB){if(m)m.remove();return}
if(!m){m=document.createElement('div');m.id='unb';m.className='modal top';document.body.appendChild(m)}
const d=esc(UNB.d),dl=daysLeft(),ex=S.exam?esc(S.exam):'your exam',left=dl>0?`Only <b>${dl} day${dl==1?'':'s'}</b> left for ${ex}.`:'';
m.innerHTML=UNB.step==1?`<div class="mcard unbc"><div class="unbi">💔</div><h2>Wait. Think about your future.</h2>
<p>You blocked <b>${d}</b> because you made yourself a promise: that you would pass and build the life you and your family deserve.</p>
<p>Somewhere, people who love you are hoping you make it. Every minute you give to ${d} is a minute taken from the person you are working so hard to become. ${left}</p>
<p>Is it really worth it?</p>
<div class="row unbr"><button class="p" data-oc="unbNo()">Keep it blocked</button><button class="ghost" data-oc="unbNext()">I still want to unblock</button></div></div>`
:`<div class="mcard unbc"><div class="unbi">🥺</div><h2>Do you really want to unblock ${d}?</h2>
<p>This is your last chance to stay strong. Your future self is watching this moment. Tomorrow you will either be proud of the choice you make now, or wish you had held on a little longer.</p>
<p>Everything you have sacrificed so far, the early mornings and the long nights, deserves better than a distraction.</p>
<div class="row unbr"><button class="p" data-oc="unbNo()">No, keep it blocked</button><button class="ghost dng" data-oc="unbYes()">Yes, unblock it</button></div></div>`}
document.addEventListener('keydown',e=>{if(e.target&&e.target.id==='bladd'&&e.key==='Enter'){e.preventDefault();H.addBlock()}});

function setSub(v){if(v==='__custom'){S.timer.custom=true;save();render();const e=document.getElementById('cs');if(e)e.focus();return}S.timer.custom=false;S.timer.sub=v;save();render()}
function setHide(v){hideDone=v;render()}
function dN(i){S.notes.splice(i,1);save();render()}
function resetAll(){if(confirm('Erase everything? Your blocked websites stay blocked.')){const bl=S.block.list.slice();S=seed();defs();S.block.list=bl;save();render();if(typeof wizOpen==='function')wizOpen()}}
function notify(){try{desk.notifications.create({type:'basic',iconUrl:'icons/icon128.png',title:'Session complete',message:'Logged to '+sn(S.timer.sub)})}catch(e){}}
const H={go,tog,setT,startT,finT,resT,addM,addN,cyc,delT,addT,addS,delS,eR,dR,aR,sS,imp,setSub,setHide,dN,resetAll};
function call(el,ex){const m=ex.match(/^(\w+)\((.*)\)$/);if(!m||!H[m[1]])return;const a=[];m[2].split(',').forEach(t=>{t=t.trim();if(!t)return;a.push(t==='this.value'?el.value:t==='+this.value'?+el.value:t==='this.checked'?el.checked:t[0]==="'"?t.slice(1,-1):+t)});H[m[1]](...a)}
document.addEventListener('click',e=>{const el=e.target.closest('[data-oc]');if(el)call(el,el.dataset.oc)});
document.addEventListener('change',e=>{const el=e.target.closest('[data-ch]');if(el)call(el,el.dataset.ch)});
save();

H.expAll=expAll;
H.togSub=(id,v)=>{const s=S.subs.find(x=>x.id==id);if(!s)return;if(v){s.prev=s.topics.map(t=>t.s);s.topics.forEach(t=>{t.s=4});s.done=true}else{const pv=s.prev;s.topics.forEach((t,i)=>{t.s=(pv&&pv.length===s.topics.length&&pv[i]<4)?pv[i]:0});s.done=false;delete s.prev}save();render()};
document.addEventListener('input',e=>{if(e.target.id==='cs'){S.timer.cname=e.target.value;return}if(e.target.id==='sq'){sq=e.target.value;document.getElementById('sylres').innerHTML=sylList()}});
document.addEventListener('toggle',e=>{const d=e.target;if(!sq&&d.dataset&&d.dataset.id){d.open?openSet.add(d.dataset.id):openSet.delete(d.dataset.id)}},true);

function setNtab(v){S.ntab=v;save()}
function setRem(k,v){S.rem[k]=v;save()}
function testRem(){try{desk.runtime.sendMessage({type:'test',name:sn(S.timer.sub),sub:S.timer.sub})}catch(e){alert('Open this from the extension to test reminders.')}}
H.setNtab=setNtab;H.setRem=setRem;H.testRem=testRem;H.addRB=addRB;
try{desk.runtime.onMessage.addListener(m=>{if(m&&m.type==='goto')go('timer',m.sub)})}catch(e){}

function setTheme(){S.theme=(S.theme||'dark')==='dark'?'light':'dark';save();render()}
H.setTheme=setTheme;
H.askUnblock=d=>{UNB={d,step:1};unbRender()};
H.unbNo=()=>{UNB=null;unbRender()};
H.unbNext=()=>{if(UNB){UNB.step=2;unbRender()}};
H.unbYes=()=>{if(!UNB||UNB.step!==2)return;const d=UNB.d;UNB=null;unbRender();S.block.list=S.block.list.filter(x=>x!==d);BLMSG=d+' was unblocked.';save();render()};
H.addBlock=()=>{const e=document.getElementById('bladd');if(!e)return;const raw=e.value.trim();if(!raw)return;const n=normSite(raw);
if(!n){BLMSG='“'+raw+'” is not a valid website. Use a full address like youtube.com.';render();const i=document.getElementById('bladd');if(i){i.value=raw;i.focus()}return}
if(S.block.list.includes(n))BLMSG=n+' is already blocked.';else{S.block.list.push(n);BLMSG=n+' is now blocked and saved.';save()}
render();const i=document.getElementById('bladd');if(i)i.focus()};
H.setSub=setSub;
try{desk.storage.onChanged.addListener(c=>{if(c.sndLog){const e=document.getElementById('snd');if(e)e.textContent=c.sndLog.newValue}})}catch(e){}

