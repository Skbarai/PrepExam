const q=new URLSearchParams(location.search),sub=q.get('s');
document.getElementById('t').textContent=q.get('t')||'Time to study';
const a=new Audio('sounds/chime.wav');
a.play().catch(()=>{document.getElementById('hint').hidden=false;addEventListener('pointerdown',()=>a.play().catch(()=>{}),{once:true})});
document.getElementById('go').onclick=()=>{chrome.runtime.sendMessage({type:'open',sub});close()};
document.getElementById('x').onclick=()=>close();
setTimeout(close,90000);
