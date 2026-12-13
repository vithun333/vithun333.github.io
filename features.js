/* ===== Intellink Features page: interactive demos (skill upload, telepathy, health, OS, relive, enhance) ===== */
(function(){ /* wrapped so it never clashes with your site's own code (e.g. jQuery's $) */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const pad=n=>String(n).padStart(2,'0');
let curView='features';           /* the demos only animate while this is 'features' */

(function(){
  /* 01 skill upload */
  const SK=[
    [['Cardiothoracic surgery','v4.2 · 1.8 TB'],['Field trauma','v7.0 · 640 GB'],['Neural diagnostics','v2.1 · 2.4 TB']],
    [['Atmospheric flight','v9.3 · 1.1 TB'],['Orbital docking','v1.4 · 3.0 TB'],['Drone swarm control','v3.8 · 720 GB']],
    [['Structural welding','v5.5 · 380 GB'],['Chip lithography','v12 · 4.6 TB'],['Reactor maintenance','v2.0 · 1.3 TB']],
    [['Mandarin · Native','v8.1 · 210 GB'],['Portuguese · Native','v6.4 · 190 GB'],['Sign language · ASL','v3.0 · 120 GB']],
    [['Close-quarters combat','v4.9 · 900 GB'],['Lockpicking','v2.2 · 80 GB'],['Threat assessment','v6.6 · 1.5 TB']]
  ];
  const installed=new Set(['1-0','3-1']);let busy=false,sec=0;
  function renderSk(){
    $('#sklist').innerHTML=SK[sec].map(([n,m],i)=>{const k=sec+'-'+i,d=installed.has(k);
      return `<button class="sk${d?' done':''}" data-k="${k}"><span><b>${n}</b><small>${m}</small></span><span class="lbl st">${d?'Installed ✓':'Upload'}</span></button>`}).join('');
    $$('#sklist .sk').forEach(b=>b.addEventListener('click',()=>upload(b)));
    $('#skSlots').textContent=installed.size+' / 3 active';
  }
  function upload(b){
    if(busy||b.classList.contains('done'))return;
    if(installed.size>=3){const first=[...installed][0];installed.delete(first)}
    busy=true;b.classList.add('busy');const name=b.querySelector('b').textContent;
    $('#insName').textContent='Uploading · '+name;
    const steps=['Verifying license','Mapping to motor cortex','Writing procedural memory','Calibrating reflexes','Complete'];
    let p=0;const iv=setInterval(()=>{p=Math.min(100,p+2+Math.random()*4);$('#insBar').style.width=p+'%';$('#insPct').textContent=Math.round(p)+'%';
      $('#insStep').textContent=steps[Math.min(4,Math.floor(p/25))];
      if(p>=100){clearInterval(iv);installed.add(b.dataset.k);busy=false;renderSk();$('#insName').textContent=name+' · ready to use'}},60);
  }
  $$('#sectors .sec').forEach(s=>s.addEventListener('click',()=>{sec=+s.dataset.s;$$('#sectors .sec').forEach(x=>x.classList.toggle('on',x===s));renderSk()}));
  renderSk();

  /* 02 telepathy */
  const wave=$('#wave');wave.innerHTML='<i></i>'.repeat(40);const bars=$$('i',wave);
  let thinking=1;
  setInterval(()=>{bars.forEach((b,i)=>{const h=thinking?(4+Math.abs(Math.sin(Date.now()/240+i*.5))*24*Math.random()+4):3;b.style.height=h+'px'})},120);
  const THOUGHTS=['Meet me at Pier 40. Come alone','Don\'t think about me. They can hear','I need to show you something'];let ti=0,holdT;
  const sendBtn=$('#sendThought');
  function send(){sendBtn.classList.remove('hold');const t=THOUGHTS[ti++%THOUGHTS.length];
    const th=$('#thread');const d=document.createElement('div');d.className='tm out';d.innerHTML='<span class="lbl">You · thought</span><p></p>';d.querySelector('p').textContent=t;th.appendChild(d);
    while(th.children.length>4)th.removeChild(th.firstElementChild);
    $('#compTxt').textContent='Delivered · 11 ms';thinking=0;setTimeout(()=>{thinking=1;$('#compTxt').textContent='Thinking…'},1600)}
  const start=()=>{sendBtn.classList.add('hold');$('#compTxt').textContent='Holding the thought…';holdT=setTimeout(send,420)};
  const stop=()=>{clearTimeout(holdT);if(sendBtn.classList.contains('hold')){sendBtn.classList.remove('hold');$('#compTxt').textContent='Thinking…'}};
  sendBtn.addEventListener('mouseenter',start);sendBtn.addEventListener('mouseleave',stop);sendBtn.addEventListener('click',()=>{clearTimeout(holdT);send()});

  /* 03 health ECG */
  const cv=$('#ecg'),g=cv.getContext('2d');let W=0,H=0,x=0,hr=64,lastBeat=0;
  function sz(){const r=cv.getBoundingClientRect();const d=Math.min(2,devicePixelRatio||1);W=r.width;H=r.height;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W,H);x=0}
  function beatY(t){ // t in [0,1] within beat
    if(t<.08)return Math.sin(t/.08*Math.PI)*.08;
    if(t<.16)return 0;if(t<.19)return -.12;if(t<.22)return .9;if(t<.25)return -.25;
    if(t<.42)return 0;if(t<.55)return Math.sin((t-.42)/.13*Math.PI)*.18;return 0}
  let py=null,feat=false;
  new IntersectionObserver(es=>{feat=es[0].isIntersecting;if(feat){sz();requestAnimationFrame(ecg)}}).observe(cv);
  let lt=performance.now();
  function ecg(now){if(!feat||curView!=='features')return;
    const dt=now-lt;lt=now;const per=60000/hr;const t=((now)%per)/per;
    const step=dt*.09;x+=step;if(x>W){x=0;py=null}
    g.clearRect(x,0,26,H);
    const y=H*.62-beatY(t)*H*.55;
    g.strokeStyle='#fff';g.lineWidth=1.6;g.beginPath();g.moveTo(Math.max(0,x-step),py==null?y:py);g.lineTo(x,y);g.stroke();py=y;
    requestAnimationFrame(ecg)}
  addEventListener('resize',()=>{if(curView==='features')sz()});
  setInterval(()=>{hr=60+Math.round(Math.random()*8);$('#hHr').textContent=hr},2400);
  let alertOn=false;setInterval(()=>{alertOn=!alertOn;$('#hAlert').classList.toggle('on',alertOn);
    $('#hCort').textContent=alertOn?'Elevated':'Low';$('#hCortBar').style.width=alertOn?'64%':'28%'},5000);

  /* 04 search */
  const QS=[
    {q:'Who built the Hudson Wall?',r:[['Civic archive','2094','Built after the Second Surge by the World Government. 21 km, 41 piers.'],['Your memory','2098','You walked it with your father. Pier 12, sunset.']]},
    {q:'Best noodles near me',r:[['Map · 140 m','Open','Halcyon Noodle Bar · 4.8 · Wait 6 min'],['Map · 300 m','Open','Pier 40 Night Market · 4.6']]},
    {q:'What happened at Intellink sublevel nine?',r:[['Search','Policy 7.1','No results. This query has been logged.']],blocked:true}
  ];let qi=0;
  function runQ(){const Q=QS[qi++%QS.length];const qt=$('#qText');qt.textContent='';$('#results').innerHTML='';let k=0;
    const iv=setInterval(()=>{qt.textContent=Q.q.slice(0,++k);if(k>=Q.q.length){clearInterval(iv);setTimeout(()=>{
      $('#results').innerHTML=Q.r.map(([a,b,c],i)=>`<div class="res${Q.blocked?' blocked':''}" style="animation-delay:${i*.12}s"><div class="lbl"><span>${a}</span><span>${b}</span></div><p>${c}</p></div>`).join('')},300)}},45)}
  runQ();setInterval(()=>{if(curView==='features')runQ()},6000);

  /* 05 relive */
  const RL=[{t:'Lisbon',s:'Aug 14 2097 · 19:42 · With Maya',rec:'● Rec 2097',dur:252},{t:'Everest · Summit',s:'Custom trip · Recorded by K. Oduya · 4.9',rec:'Trip · Licensed',dur:1140}];
  let rm=0,pos=.18;
  function setMode(m){rm=m;$$('#rlMode button').forEach(b=>b.classList.toggle('on',+b.dataset.m===m));const d=RL[m];
    $('#rlTitle').textContent=d.t;$('#rlSub').textContent=d.s;$('#rlRec').textContent=d.rec;$('#rlBg').className='scr-bg m'+m;
    const mm=s=>pad(Math.floor(s/60))+':'+pad(Math.floor(s%60));$('#rlDur').textContent=mm(d.dur);pos=0;}
  $$('#rlMode button').forEach(b=>b.addEventListener('click',()=>setMode(+b.dataset.m)));
  const track=$('#rlTrack');
  function upd(){track.style.setProperty('--p',(pos*100)+'%');$('#rlHead').style.left=(pos*100)+'%';const s=pos*RL[rm].dur;$('#rlTime').textContent=pad(Math.floor(s/60))+':'+pad(Math.floor(s%60))}
  let dragging=false;const seek=e=>{const r=track.getBoundingClientRect();pos=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width));upd()};
  track.addEventListener('pointerdown',e=>{dragging=true;track.setPointerCapture(e.pointerId);seek(e)});track.addEventListener('pointermove',e=>{if(dragging)seek(e)});track.addEventListener('pointerup',()=>dragging=false);
  setInterval(()=>{if(!dragging&&curView==='features'){pos=(pos+.004)%1;upd()}},200);
  const ch=$$('#chans input');
  function applyCh(){const [sight,sound,touch,emo]=ch.map(i=>+i.value/100);$('#rlBg').style.filter=`brightness(${.3+sight*.9}) saturate(${emo*1.6}) blur(${(1-sight)*4}px)`}
  ch.forEach(i=>i.addEventListener('input',applyCh));setMode(0);applyCh();

  /* 06 enhancement */
  const EN=[['Reaction time',[250,90,18],'ms',true],['Memory recall',[34,92,100],'%'],['Processing speed',[1,3.2,40],'×'],['Grip strength',[45,78,140],'kg'],['Pain threshold',[1,4,10],'/10']];
  $('#enBars').innerHTML=EN.map(([n])=>`<div class="bar"><div class="bt"><span class="lbl">${n}</span><span class="px"></span></div><div class="tr"><i></i><b></b></div></div>`).join('');
  function setTier(t){$$('#enTier button').forEach(b=>b.classList.toggle('on',+b.dataset.t===t));
    $$('#enBars .bar').forEach((el,i)=>{const [n,v,u,inv]=EN[i];const max=Math.max(...v),min=Math.min(...v);
      const frac=inv?(max-v[t]+min*.2)/(max-min+min*.2):v[t]/max;el.querySelector('i').style.width=(Math.max(.06,frac)*100)+'%';
      const fb=inv?(max-v[1]+min*.2)/(max-min+min*.2):v[1]/max;el.querySelector('b').style.left=(fb*100)+'%';
      el.querySelector('.px').textContent=v[t]+(u==='%'||u==='/10'||u==='×'?u:' '+u)});
    $('#enBars').classList.toggle('red',t===2);
    const f=$('#enFoot');f.textContent=['Unaugmented human · Reference','Civilian limit · Licensed','No limit · Unregistered process'][t];f.classList.toggle('red',t===2)}
  $$('#enTier button').forEach(b=>b.addEventListener('click',()=>setTier(+b.dataset.t)));setTier(1);
})();

/* fade in blocks as they scroll into view */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});
$$('#v-features .reveal').forEach(el=>io.observe(el));
})();
