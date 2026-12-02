chrome.runtime.onMessage.addListener((m,_s,send)=>{
  if(!m||m.type!=='chime')return;
  play().then(()=>send({ok:true}),e=>send({ok:false,err:String(e&&e.message||e)}));
  return true;
});
async function play(){
  try{const a=new Audio('sounds/chime.wav');a.volume=1;await a.play();return}
  catch(e1){
    const ac=new AudioContext();await ac.resume();
    if(ac.state!=='running')throw new Error('audio blocked: '+(e1&&e1.message||e1));
    [784,988,1318].forEach((f,i)=>{const t=ac.currentTime+i*.28,o=ac.createOscillator(),g=ac.createGain();
      o.frequency.value=f;o.connect(g);g.connect(ac.destination);
      g.gain.setValueAtTime(.3,t);g.gain.exponentialRampToValueAtTime(.001,t+.6);o.start(t);o.stop(t+.62)});
  }
}
