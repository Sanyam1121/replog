/* RepLog: a fast gym log. Everything is stored on this device (localStorage), weights are kept in kg internally. */
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let toastT;function toast(m,ms){const t=$('toast');t.textContent=m;t.style.display='block';clearTimeout(toastT);toastT=setTimeout(()=>t.style.display='none',ms||2400)}

/* ---------- exercises ---------- */
const MUS={chest:['Chest','var(--chest)'],back:['Back','var(--back)'],legs:['Legs','var(--legs)'],shoulders:['Shoulders','var(--shoulders)'],arms:['Arms','var(--arms)'],core:['Core','var(--core)']};
// id, name, muscle, bodyweight?, default rest (s)
const LIB=[
['bench','Bench press','chest',0,150],['incbench','Incline bench press','chest',0,120],['dbbench','Dumbbell bench press','chest',0,120],['incdb','Incline dumbbell press','chest',0,120],
['flye','Dumbbell flye','chest',0,90],['cablefly','Cable fly','chest',0,90],['pecdeck','Pec deck','chest',0,90],['chestpress','Chest press machine','chest',0,90],['pushup','Push-up','chest',1,60],['dips','Dips','chest',1,90],
['deadlift','Deadlift','back',0,180],['row','Barbell row','back',0,120],['dbrow','One-arm dumbbell row','back',0,90],['pullup','Pull-up','back',1,120],['chinup','Chin-up','back',1,120],
['latpull','Lat pulldown','back',0,90],['seatedrow','Seated cable row','back',0,90],['tbar','T-bar row','back',0,120],['facepull','Face pull','back',0,60],['hyper','Back extension','back',1,60],['shrug','Shrug','back',0,60],
['squat','Back squat','legs',0,180],['frontsq','Front squat','legs',0,150],['legpress','Leg press','legs',0,120],['rdl','Romanian deadlift','legs',0,120],['lunge','Walking lunge','legs',0,90],
['bss','Bulgarian split squat','legs',0,90],['legext','Leg extension','legs',0,60],['legcurl','Leg curl','legs',0,60],['hipthrust','Hip thrust','legs',0,90],['goblet','Goblet squat','legs',0,90],['calf','Calf raise','legs',0,60],['hack','Hack squat','legs',0,120],
['ohp','Overhead press','shoulders',0,150],['dbohp','Dumbbell shoulder press','shoulders',0,90],['lateral','Lateral raise','shoulders',0,60],['cablelat','Cable lateral raise','shoulders',0,60],['reardelt','Rear delt fly','shoulders',0,60],['arnold','Arnold press','shoulders',0,90],['uprow','Upright row','shoulders',0,60],
['curl','Barbell curl','arms',0,60],['dbcurl','Dumbbell curl','arms',0,60],['hammer','Hammer curl','arms',0,60],['preacher','Preacher curl','arms',0,60],['cablecurl','Cable curl','arms',0,60],
['pushdown','Triceps pushdown','arms',0,60],['skull','Skull crusher','arms',0,60],['ohext','Overhead triceps extension','arms',0,60],['cgbench','Close-grip bench press','arms',0,90],
['plank','Plank (seconds)','core',1,60],['crunch','Crunch','core',1,45],['legraise','Hanging leg raise','core',1,60],['cablecrunch','Cable crunch','core',0,45],['russian','Russian twist','core',1,45],['abwheel','Ab wheel rollout','core',1,60]
].map(([id,name,m,bw,rest])=>({id,name,m,bw:!!bw,rest}));
const PLANS=[
  {id:'fbA',name:'Full body A',note:'Beginner · 3 days a week, alternate A and B',ex:[['squat',3,8],['bench',3,8],['row',3,8],['lateral',2,12],['plank',2,30]]},
  {id:'fbB',name:'Full body B',note:'Beginner · 3 days a week, alternate A and B',ex:[['deadlift',3,5],['ohp',3,8],['latpull',3,10],['legcurl',2,12],['dbcurl',2,12]]},
  {id:'push',name:'Push',note:'Push / Pull / Legs · chest, shoulders, triceps',ex:[['bench',4,6],['incdb',3,10],['ohp',3,8],['lateral',3,15],['pushdown',3,12]]},
  {id:'pull',name:'Pull',note:'Push / Pull / Legs · back and biceps',ex:[['deadlift',3,5],['pullup',3,8],['seatedrow',3,10],['facepull',3,15],['hammer',3,12]]},
  {id:'legs',name:'Legs',note:'Push / Pull / Legs · quads, hamstrings, calves',ex:[['squat',4,6],['rdl',3,8],['legpress',3,12],['legcurl',3,12],['calf',4,15]]},
  {id:'upper',name:'Upper',note:'Upper / Lower · 4 days a week',ex:[['bench',4,6],['row',4,8],['dbohp',3,10],['latpull',3,10],['curl',2,12],['skull',2,12]]},
  {id:'lower',name:'Lower',note:'Upper / Lower · 4 days a week',ex:[['squat',4,6],['rdl',3,8],['bss',3,10],['legext',3,12],['calf',3,15],['legraise',3,12]]}
];

/* ---------- data ---------- */
const DEF={v:1,workouts:[],active:null,templates:[],body:[],custom:[],settings:{unit:'kg',rest:90,bar:20}};
let D;
try{D=Object.assign({},DEF,JSON.parse(localStorage.getItem('replog')||'{}'));D.settings=Object.assign({},DEF.settings,D.settings)}catch(e){D=structuredClone(DEF)}
let saveT;function save(){clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem('replog',JSON.stringify(D))}catch(e){toast('Phone storage is full. Export a backup in Settings.')}},150)}
function saveNow(){clearTimeout(saveT);try{localStorage.setItem('replog',JSON.stringify(D))}catch(e){}}
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
const exById=id=>LIB.find(e=>e.id===id)||D.custom.find(e=>e.id===id)||{id,name:id,m:'core',bw:false,rest:90};
const allEx=()=>LIB.concat(D.custom);

/* units: stored in kg */
const LB=2.20462;
const U=()=>D.settings.unit;
const toDisp=kg=>kg==null||kg===''?'':U()==='lb'?Math.round(kg*LB*2)/2:Math.round(kg*100)/100;
const fromDisp=v=>v===''||v==null||isNaN(+v)?null:U()==='lb'?+v/LB:+v;
const wtxt=kg=>toDisp(kg)+' '+U();
const e1rm=(w,r)=>!w||!r?0:r===1?w:w*(1+Math.min(r,15)/30);
const fmtDur=ms=>{const m=Math.round(ms/60000);return m<60?m+' min':Math.floor(m/60)+' h '+(m%60)+' min'};
const fmtDay=t=>new Date(t).toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'});

/* ---------- history helpers ---------- */
function lastFor(eid,exclude){
  for(let i=D.workouts.length-1;i>=0;i--){const w=D.workouts[i];if(w.id===exclude)continue;const e=w.ex.find(x=>x.eid===eid);if(e&&e.sets.some(s=>s.done))return e.sets.filter(s=>s.done)}
  return null;
}
function bestE1(eid,exclude){let b=0;for(const w of D.workouts){if(w.id===exclude)continue;const e=w.ex.find(x=>x.eid===eid);if(e)for(const s of e.sets)if(s.done)b=Math.max(b,e1rm(s.w,s.r))}return b}
const setTxt=(s,bw)=>(bw&&!s.w?'':toDisp(s.w)+'×')+s.r;

/* ---------- views ---------- */
let view='workout';
function show(v){
  view=v;document.querySelectorAll('.view').forEach(s=>s.hidden=s.id!=='v-'+v);
  document.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));
  if(v==='workout')renderWorkout();if(v==='history')renderHistory();if(v==='progress')renderProgress();if(v==='plans')renderPlans();
  window.scrollTo({top:0});
}
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>show(b.dataset.v));

/* ---------- workout ---------- */
function planCard(p,i){
  const ms=[...new Set(p.ex.map(e=>exById(e[0]||e.eid).m))];
  return '<button class="plan" data-plan="'+i+'"><b>'+esc(p.name)+'</b><small>'+esc(p.note||p.ex.length+' exercises')+'</small><small>'+p.ex.map(e=>esc(exById(e[0]||e.eid).name)).join(' · ')+'</small><span class="dots">'+ms.map(m=>'<i style="background:'+MUS[m][1]+'"></i>').join('')+'</span></button>';
}
const plansAll=()=>D.templates.map(t=>({...t,note:'Your plan'})).concat(PLANS);
function renderWorkout(){
  const a=D.active;$('idle').hidden=!!a;$('active').hidden=!a;
  if(!a){
    const wk=D.workouts.filter(w=>w.start>Date.now()-7*864e5).length;
    const h=new Date().getHours();$('hello').textContent=h<12?'Morning. Ready to train?':h<17?'Ready to train?':'Evening session?';
    $('weekLine').textContent=D.workouts.length?(wk===0?'No workouts in the last 7 days yet.':wk===1?'1 workout in the last 7 days.':wk+' workouts in the last 7 days.'):'Log your first workout. Everything stays on this phone.';
    drawStreak();
    $('repeatLast').hidden=!D.workouts.length;
    if(D.workouts.length)$('repeatLast').textContent='Repeat '+D.workouts[D.workouts.length-1].name;
    $('planCards').innerHTML=plansAll().slice(0,4).map(planCard).join('');
    return;
  }
  $('woName').value=a.name;tick();
  $('exList').innerHTML=a.ex.map((e,ei)=>exCard(e,ei)).join('')||'<p class="empty">Add your first exercise.</p>';
}
// last 7 days as a strip of day dots, plus how many weeks in a row had at least one workout
function weekStart(t){const d=new Date(t);d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return d.getTime()}
function drawStreak(){
  const el=$('streak');if(!D.workouts.length){el.hidden=true;return}
  const days=[],today=new Date();today.setHours(0,0,0,0);
  const trained=new Set(D.workouts.map(w=>{const d=new Date(w.start);d.setHours(0,0,0,0);return d.getTime()}));
  for(let i=6;i>=0;i--){const d=new Date(today);d.setDate(d.getDate()-i);days.push({t:d.getTime(),l:'MTWTFSS'[(d.getDay()+6)%7],on:trained.has(d.getTime()),today:i===0})}
  const weeks=new Set(D.workouts.map(w=>weekStart(w.start)));
  let wk=weekStart(Date.now()),n=0;if(!weeks.has(wk))wk-=7*864e5;
  while(weeks.has(wk)){n++;wk=weekStart(wk-3*864e5)}
  el.hidden=false;
  el.innerHTML='<div class="days">'+days.map(d=>'<span class="d'+(d.on?' on':'')+(d.today?' today':'')+'"><i></i>'+d.l+'</span>').join('')+'</div>'+
    (n>=2?'<b class="wk">🔥 '+n+' weeks in a row</b>':n===1?'<b class="wk">1 week going. Train next week to start a streak.</b>':'<b class="wk">Train this week to start a streak.</b>');
}
function exCard(e,ei){
  const x=exById(e.eid),last=lastFor(e.eid,D.active.id);
  const unit=x.bw?'+'+U():U();
  const rows=e.sets.map((s,si)=>{
    const ghost=last&&last[si]?last[si]:null;
    return '<tr class="'+(s.done?'done':'')+(s.pr?' pr':'')+'" data-ei="'+ei+'" data-si="'+si+'"><td class="n">'+(si+1)+'</td>'+
      '<td><input type="number" inputmode="decimal" step="any" min="0" data-k="w" value="'+(s.w==null?'':toDisp(s.w))+'" placeholder="'+(ghost&&ghost.w!=null?toDisp(ghost.w):x.bw?'0':'')+'" aria-label="Set '+(si+1)+' weight in '+U()+'"></td>'+
      '<td><input type="number" inputmode="numeric" step="1" min="0" data-k="r" value="'+(s.r==null?'':s.r)+'" placeholder="'+(ghost?ghost.r:'')+'" aria-label="Set '+(si+1)+' reps"></td>'+
      '<td class="ok"><button class="tick" data-done aria-label="Set '+(si+1)+(s.done?' done, tap to undo':' done')+'" aria-pressed="'+!!s.done+'"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button></td></tr>';
  }).join('');
  return '<div class="ex" style="--mc:'+MUS[x.m][1]+'"><div class="exh"><h3>'+esc(x.name)+'<span class="mus">'+MUS[x.m][0]+'</span></h3><button class="icon" data-exmenu="'+ei+'" aria-label="Options for '+esc(x.name)+'"><svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg></button></div>'+
    '<p class="last">'+(last?'Last time: <b>'+last.map(s=>setTxt(s,x.bw)).join(' · ')+'</b>'+(x.bw?'':' '+U()):'First time doing this one.')+'</p>'+
    '<table class="sets"><thead><tr><th>Set</th><th>'+(x.m==='core'&&x.id==='plank'?'Added '+U():unit)+'</th><th>'+(x.id==='plank'?'Seconds':'Reps')+'</th><th></th></tr></thead><tbody>'+rows+'</tbody></table>'+
    '<div class="exfoot"><button class="ghost" data-addset="'+ei+'">+ Add set</button>'+(x.bw?'':'<button class="plates" data-plates="'+ei+'">Plates</button>')+'</div></div>';
}
function newWorkout(name,exs){
  if(D.active&&!confirm('You have a workout in progress. Start a new one instead?'))return;
  D.active={id:Date.now().toString(36),start:Date.now(),end:null,name,ex:exs};save();keepAwake();show('workout');
}
function fromPlan(p){
  return p.ex.map(e=>{
    if(Array.isArray(e)){const [eid,n,r]=e;return{eid,sets:Array.from({length:n},()=>({w:null,r:null,goal:r,done:false}))}}
    return{eid:e.eid,sets:e.sets.map(s=>({w:null,r:null,goal:s.r,done:false}))};
  });
}
$('startEmpty').onclick=()=>newWorkout('Workout',[]);
$('repeatLast').onclick=()=>{const l=D.workouts[D.workouts.length-1];newWorkout(l.name,l.ex.map(e=>({eid:e.eid,sets:e.sets.filter(s=>s.done).map(()=>({w:null,r:null,done:false}))})))};
document.addEventListener('click',e=>{const b=e.target.closest('[data-plan]');if(b){const p=plansAll()[+b.dataset.plan];newWorkout(p.name,fromPlan(p))}});
$('woName').oninput=()=>{D.active.name=$('woName').value.trim()||'Workout';save()};

// typing in a set
$('exList').addEventListener('input',e=>{
  const tr=e.target.closest('tr');if(!tr||!e.target.dataset.k)return;
  const s=D.active.ex[+tr.dataset.ei].sets[+tr.dataset.si],v=e.target.value;
  if(e.target.dataset.k==='w')s.w=fromDisp(v);else s.r=v===''?null:Math.max(0,Math.round(+v));
  save();
});
$('exList').addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t)return;
  if(t.hasAttribute('data-done'))return toggleSet(t.closest('tr'));
  if(t.dataset.addset!=null){
    const ex=D.active.ex[+t.dataset.addset],p=[...ex.sets].reverse().find(z=>z.w!=null||z.r!=null)||ex.sets[ex.sets.length-1];
    ex.sets.push({w:p?p.w:null,r:p?p.r:null,goal:p&&p.goal,done:false});save();renderWorkout();return;
  }
  if(t.dataset.plates!=null)return plateSheet(+t.dataset.plates);
  if(t.dataset.exmenu!=null)return exMenu(+t.dataset.exmenu);
});
function toggleSet(tr){
  const ei=+tr.dataset.ei,si=+tr.dataset.si,ex=D.active.ex[ei],s=ex.sets[si],x=exById(ex.eid);
  if(s.done){s.done=false;s.pr=false;save();renderWorkout();return}
  // empty boxes take last time's numbers (shown faintly), so repeating a set is one tap
  const last=lastFor(ex.eid,D.active.id),g=last&&last[si];
  if(s.r==null)s.r=g?g.r:s.goal||null;
  if(s.w==null)s.w=g?g.w:x.bw?0:null;
  if(!s.r){toast('Enter the reps first');return}
  if(s.w==null&&!x.bw){toast('Enter the weight first');return}
  s.done=true;
  const best=bestE1(ex.eid,D.active.id),now=e1rm(s.w,s.r);
  const otherPR=ex.sets.some((o,i)=>i!==si&&o.pr&&e1rm(o.w,o.r)>=now);
  s.pr=!!(best&&now>best&&s.w>0&&!otherPR);
  if(s.pr){ex.sets.forEach((o,i)=>{if(i!==si&&o.pr&&e1rm(o.w,o.r)<now)o.pr=false});toast('★ New personal best on '+x.name+': about '+wtxt(Math.round(now*2)/2)+' for one rep',3200);buzz([60,40,60])}
  save();renderWorkout();startRest(restFor(x));
}
function exMenu(ei){
  const x=exById(D.active.ex[ei].eid);
  sheet('<h2>'+esc(x.name)+'</h2><div class="cards"><button class="plan" data-m="up"><b>Move up</b></button><button class="plan" data-m="down"><b>Move down</b></button><button class="plan" data-m="swap"><b>Swap for another exercise</b></button><button class="plan" data-m="rmset"><b>Remove the last set</b></button><button class="plan" data-m="del"><b style="color:var(--red)">Remove exercise</b></button></div>',el=>{
    el.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{
      const A=D.active.ex,m=b.dataset.m;
      if(m==='up'&&ei>0)[A[ei-1],A[ei]]=[A[ei],A[ei-1]];
      if(m==='down'&&ei<A.length-1)[A[ei+1],A[ei]]=[A[ei],A[ei+1]];
      if(m==='rmset')A[ei].sets.pop();
      if(m==='del')A.splice(ei,1);
      if(m==='swap'){closeSheet();return pickExercise(eid=>{A[ei].eid=eid;save();renderWorkout()})}
      save();closeSheet();renderWorkout();
    });
  });
}
$('addEx').onclick=()=>pickExercise(eid=>{
  const last=lastFor(eid);const n=last?last.length:3;
  D.active.ex.push({eid,sets:Array.from({length:n},()=>({w:null,r:null,done:false}))});save();renderWorkout();
  setTimeout(()=>{const c=document.querySelectorAll('.ex');c[c.length-1].scrollIntoView({behavior:'smooth',block:'center'})},50);
});
function pickExercise(cb){
  let mg='';
  sheet('<h2>Add exercise</h2><div class="exsearch"><input id="exQ" type="search" placeholder="Search exercises" aria-label="Search exercises" autocomplete="off"><div class="mgroups" id="mgs"><button data-g="" class="on">All</button>'+Object.entries(MUS).map(([k,v])=>'<button data-g="'+k+'">'+v[0]+'</button>').join('')+'</div></div><div id="exOpts"></div>',el=>{
    const draw=()=>{
      const q=$('exQ').value.trim().toLowerCase();
      const list=allEx().filter(x=>(!mg||x.m===mg)&&(!q||x.name.toLowerCase().includes(q)));
      // most-used first
      const used={};D.workouts.forEach(w=>w.ex.forEach(e=>used[e.eid]=(used[e.eid]||0)+1));
      list.sort((a,b)=>(used[b.id]||0)-(used[a.id]||0)||a.name.localeCompare(b.name));
      $('exOpts').innerHTML=list.map(x=>'<button class="exopt" data-e="'+x.id+'"><i style="background:'+MUS[x.m][1]+'"></i><span>'+esc(x.name)+'</span><small>'+MUS[x.m][0]+'</small></button>').join('')+
        (q?'<button class="exopt" data-new="1"><i style="background:var(--dim)"></i><span>Create “'+esc($('exQ').value.trim())+'”</span><small>'+(mg?MUS[mg][0]:'pick a muscle')+'</small></button>':'');
    };
    draw();$('exQ').oninput=draw;
    $('mgs').onclick=e=>{const b=e.target.closest('[data-g]');if(!b)return;mg=b.dataset.g;$('mgs').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));draw()};
    $('exOpts').onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.dataset.new){
        if(!mg){toast('Pick a muscle group first, then tap Create');return}
        const nm=$('exQ').value.trim().slice(0,40);const x={id:'c'+Date.now().toString(36),name:nm,m:mg,bw:false,rest:90};D.custom.push(x);save();closeSheet();cb(x.id);return;
      }
      closeSheet();cb(b.dataset.e);
    };
  });
}
$('finishWo').onclick=()=>{
  const a=D.active;
  // only drop the unticked sets once we know the workout is really finishing, so Cancel leaves everything as it was
  const kept=a.ex.map(e=>({...e,sets:e.sets.filter(s=>s.done)})).filter(e=>e.sets.length);
  if(!kept.length){if(confirm('No sets were ticked off. Discard this workout?')){D.active=null;stopRest();releaseAwake();save();renderWorkout()}return}
  a.ex=kept;a.end=Date.now();D.workouts.push(a);D.active=null;stopRest();releaseAwake();saveNow();
  summary(a,true);renderWorkout();
};
$('discardWo').onclick=()=>{if(confirm('Discard this workout? Nothing will be saved.')){D.active=null;stopRest();releaseAwake();save();renderWorkout()}};
function stats(w){
  let sets=0,vol=0,prs=0;w.ex.forEach(e=>e.sets.forEach(s=>{if(s.done){sets++;vol+=(s.w||0)*(s.r||0);if(s.pr)prs++}}));
  return{sets,vol,prs,dur:(w.end||Date.now())-w.start};
}
function summary(w,fresh){
  const s=stats(w);
  sheet('<h2>'+(fresh?'Workout saved':esc(w.name))+'</h2><p class="hint">'+fmtDay(w.start)+' · '+esc(w.name)+'</p><div class="sumgrid"><div><b>'+fmtDur(s.dur)+'</b><small>time</small></div><div><b>'+s.sets+'</b><small>sets</small></div><div><b>'+Math.round(toDisp(s.vol)).toLocaleString('en-IN')+'</b><small>'+U()+' lifted</small></div></div>'+
    (s.prs?'<p>★ '+s.prs+' new personal best'+(s.prs>1?'s':'')+'</p>':'')+
    w.ex.map(e=>{const x=exById(e.eid);return '<p><b>'+esc(x.name)+'</b><br><span class="hint">'+e.sets.map(z=>setTxt(z,x.bw)+(z.pr?' ★':'')).join(' · ')+(x.bw?'':' '+U())+'</span></p>'}).join('')+
    '<a class="wa" target="_blank" rel="noopener" href="https://wa.me/?text='+encodeURIComponent('💪 '+w.name+' done: '+fmtDur(s.dur)+', '+s.sets+' sets, '+Math.round(toDisp(s.vol)).toLocaleString('en-IN')+' '+U()+' lifted'+(s.prs?', '+s.prs+' new personal best'+(s.prs>1?'s':''):'')+'\n'+w.ex.map(e=>{const x=exById(e.eid);return '• '+x.name+': '+e.sets.map(z=>setTxt(z,x.bw)).join(', ')}).join('\n')+'\n(logged with RepLog)')+'">Share on WhatsApp</a>'+
    '<div class="row"><button class="ghost" id="saveTpl">Save as my plan</button>'+(fresh?'':'<button class="ghost danger" id="delWo">Delete</button>')+'<button class="small" id="okSum" style="margin-left:auto">Done</button></div>',el=>{
      $('okSum').onclick=closeSheet;
      $('saveTpl').onclick=()=>{const nm=prompt('Name this plan',w.name);if(!nm)return;D.templates.unshift({id:'t'+Date.now().toString(36),name:nm.slice(0,40),ex:w.ex.map(e=>({eid:e.eid,sets:e.sets.map(z=>({r:z.r}))}))});save();toast('Saved to Plans')};
      if($('delWo'))$('delWo').onclick=()=>{if(confirm('Delete this workout from your history?')){D.workouts=D.workouts.filter(x=>x.id!==w.id);save();closeSheet();renderHistory()}};
    });
}

/* workout clock */
function tick(){if(D.active)$('woClock').textContent=(()=>{const s=Math.floor((Date.now()-D.active.start)/1000),h=Math.floor(s/3600),m=Math.floor(s%3600/60);return(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s%60).padStart(2,'0')})()}
setInterval(tick,1000);

/* ---------- rest timer ---------- */
// each exercise's rest is set for the standard 90 s default; the user's default scales all of them (big lifts stay longer)
const restFor=x=>Math.max(15,Math.min(600,Math.round((x.rest||90)*D.settings.rest/90/5)*5));
let rest={end:0,len:0,t:null,beeped:false};
function startRest(sec){
  stopRest();rest={end:Date.now()+sec*1000,len:sec,t:setInterval(restTick,250),beeped:false};
  $('rest').hidden=false;document.body.classList.add('resting');restTick();
}
function stopRest(){clearInterval(rest.t);rest.t=null;$('rest').hidden=true;$('rest').classList.remove('over');document.body.classList.remove('resting')}
function restTick(){
  const left=Math.round((rest.end-Date.now())/1000);
  $('restTime').textContent=(left<0?'+':'')+Math.floor(Math.abs(left)/60)+':'+String(Math.abs(left)%60).padStart(2,'0');
  $('restBar').style.width=Math.max(0,Math.min(100,left/rest.len*100))+'%';
  if(left<=0&&!rest.beeped){rest.beeped=true;$('rest').classList.add('over');beep();buzz([200,100,200]);if(document.hidden)notifyRest()}
  if(left<-120)stopRest();
}
$('restSkip').onclick=stopRest;
$('restPlus').onclick=()=>{rest.end+=15000;rest.len+=15;rest.beeped=false;$('rest').classList.remove('over');restTick()};
$('restMinus').onclick=()=>{rest.end-=15000;restTick()};
let actx;function beep(){try{actx=actx||new AudioContext();[0,.22].forEach(d=>{const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=880;o.connect(g);g.connect(actx.destination);const t=actx.currentTime+d;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.3,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.18);o.start(t);o.stop(t+.2)})}catch(e){}}
function buzz(p){try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}}
function notifyRest(){try{if('Notification' in window&&Notification.permission==='granted')navigator.serviceWorker.getRegistration().then(r=>r&&r.showNotification('Rest over',{body:'Time for your next set.',tag:'rest',icon:'icon-192.png'}))}catch(e){}}

/* keep the screen on during a workout */
let wake=null;
async function keepAwake(){try{if('wakeLock' in navigator&&D.active&&!wake){wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>{wake=null})}}catch(e){}}
function releaseAwake(){try{wake&&wake.release()}catch(e){}wake=null}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&D.active)keepAwake()});

/* ---------- plate calculator ---------- */
const PLATE_COL={25:'#e63946',20:'#2f6fed',15:'#f5c518',10:'#22a06b',5:'#e6e8ee',2.5:'#e63946',1.25:'#c9ced8'};
function plateSheet(ei){
  const ex=D.active.ex[ei];const last=[...ex.sets].reverse().find(s=>s.w)||{};
  sheet('<h2>Plates per side</h2><div class="row"><input id="plW" type="number" inputmode="decimal" step="any" value="'+(last.w?toDisp(last.w):'')+'" placeholder="Total weight" aria-label="Total weight in '+U()+'" style="flex:1;width:auto"><span class="unit">'+U()+'</span></div><p class="hint">Bar: '+wtxt(D.settings.bar)+' (change in Settings)</p><div id="plOut"></div><div class="row"><button class="small" id="plOk" style="margin-left:auto">Done</button></div>',el=>{
    const draw=()=>{
      const tot=fromDisp($('plW').value);if(!tot){$('plOut').innerHTML='';return}
      let side=(tot-D.settings.bar)/2;
      if(side<0){$('plOut').innerHTML='<p class="hint">That\'s less than the bar.</p>';return}
      const sizes=U()==='lb'?[45,35,25,10,5,2.5].map(p=>p/LB):[25,20,15,10,5,2.5,1.25],used=[];
      for(const p of sizes){while(side>=p-1e-6){used.push(p);side-=p}}
      const labels=used.map(p=>U()==='lb'?Math.round(p*LB*2)/2:p);
      $('plOut').innerHTML='<div class="plt" aria-hidden="true"><span class="bar2"></span>'+used.map((p,i)=>{const kg=U()==='lb'?[25,20,15,10,5,2.5][[45,35,25,10,5,2.5].indexOf(labels[i])]||5:p;return '<span class="pl" style="height:'+(40+kg*3.2)+'px;background:'+(PLATE_COL[kg]||'#ccc')+'">'+labels[i]+'</span>'}).join('')+'</div><p><b>Each side:</b> '+(labels.length?labels.join(' + ')+' '+U():'no plates, just the bar')+(side>.01?' <span class="hint">('+wtxt(side*2)+' can\'t be made with standard plates)</span>':'')+'</p>';
    };
    draw();$('plW').oninput=draw;$('plOk').onclick=closeSheet;
  });
}

/* ---------- history ---------- */
function renderHistory(){
  if(!D.workouts.length){$('histList').innerHTML='<p class="empty">Finished workouts show up here.</p>';return}
  $('histList').innerHTML=[...D.workouts].reverse().map(w=>{
    const s=stats(w),ms=[...new Set(w.ex.map(e=>exById(e.eid).m))];
    return '<button class="hist" data-w="'+w.id+'"><b>'+esc(w.name)+'</b><small>'+fmtDay(w.start)+' · '+fmtDur(s.dur)+' · '+s.sets+' sets'+(s.prs?' · ★ '+s.prs:'')+'</small><span class="chips">'+ms.map(m=>'<span class="chip"><i style="background:'+MUS[m][1]+'"></i>'+MUS[m][0]+'</span>').join('')+'</span></button>';
  }).join('');
}
$('histList').onclick=e=>{const b=e.target.closest('[data-w]');if(b)summary(D.workouts.find(w=>w.id===b.dataset.w),false)};

/* ---------- progress ---------- */
function renderProgress(){
  // sets per muscle in the last 7 days
  const since=Date.now()-7*864e5,cnt={};Object.keys(MUS).forEach(k=>cnt[k]=0);
  D.workouts.filter(w=>w.start>=since).forEach(w=>w.ex.forEach(e=>{cnt[exById(e.eid).m]+=e.sets.filter(s=>s.done).length}));
  const max=Math.max(24,...Object.values(cnt));
  $('weekBars').innerHTML=Object.entries(MUS).map(([k,[n,c]])=>'<div class="bar"><span>'+n+'</span><span class="track"><span class="band" style="left:'+(10/max*100)+'%;width:'+(10/max*100)+'%"></span><i style="width:'+(cnt[k]/max*100)+'%;background:'+c+'"></i></span><b>'+cnt[k]+'</b></div>').join('');
  // exercise picker: exercises you've done
  const done=[...new Set(D.workouts.flatMap(w=>w.ex.map(e=>e.eid)))];
  const sel=$('progEx'),prev=sel.value;
  sel.innerHTML=done.length?done.map(id=>'<option value="'+id+'">'+esc(exById(id).name)+'</option>').join(''):'<option>No exercises logged yet</option>';
  if(done.includes(prev))sel.value=prev;
  drawProgress();drawBody();
}
$('progEx').onchange=drawProgress;
function lineChart(pts,label,one){
  if(pts.length<2)return '<p class="hint">'+(pts.length?(one||'One session so far. The chart appears after the next one.'):'Nothing to show yet.')+'</p>';
  const W=400,H=200,P={l:46,r:10,t:12,b:30};
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
  const x0=Math.min(...xs),x1=Math.max(...xs),lo=Math.min(...ys),hi=Math.max(...ys),pad=(hi-lo)*.15||1;
  const y0=lo-pad,y1=hi+pad;
  const X=x=>P.l+(x-x0)/(x1-x0||1)*(W-P.l-P.r),Y=y=>P.t+(1-(y-y0)/(y1-y0))*(H-P.t-P.b);
  const path=pts.map((p,i)=>(i?'L':'M')+X(p[0]).toFixed(1)+' '+Y(p[1]).toFixed(1)).join('');
  const ticks=[y0+pad,(y0+y1)/2,y1-pad];
  return '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(label)+'">'+
    ticks.map(t=>'<line x1="'+P.l+'" x2="'+(W-P.r)+'" y1="'+Y(t)+'" y2="'+Y(t)+'" stroke="#2a3456"/><text class="ax" x="'+(P.l-6)+'" y="'+(Y(t)+4)+'" text-anchor="end">'+Math.round(t)+'</text>').join('')+
    '<text class="ax" x="'+P.l+'" y="'+(H-8)+'">'+new Date(x0).toLocaleDateString('en-IN',{day:'numeric',month:'short'})+'</text><text class="ax" x="'+(W-P.r)+'" y="'+(H-8)+'" text-anchor="end">'+new Date(x1).toLocaleDateString('en-IN',{day:'numeric',month:'short'})+'</text>'+
    '<path d="'+path+'" fill="none" stroke="#f5c518" stroke-width="3" stroke-linejoin="round"/>'+pts.map(p=>'<circle cx="'+X(p[0])+'" cy="'+Y(p[1])+'" r="4" fill="#f5c518"/>').join('')+'</svg>';
}
function drawProgress(){
  const id=$('progEx').value,x=exById(id);
  const sess=D.workouts.map(w=>({t:w.start,sets:(w.ex.find(e=>e.eid===id)||{sets:[]}).sets.filter(s=>s.done)})).filter(s=>s.sets.length);
  if(!sess.length){$('progChart').innerHTML='<p class="hint">Log a workout to see your progress here.</p>';$('progBest').innerHTML='';return}
  const metric=x.bw?s=>Math.max(...s.sets.map(z=>z.r)):s=>Math.max(...s.sets.map(z=>e1rm(z.w,z.r)));
  $('progChart').innerHTML='<p class="hint">'+(x.bw?'Most reps in a set':'Estimated one-rep max ('+U()+'), best set each session')+'</p>'+lineChart(sess.map(s=>[s.t,x.bw?metric(s):toDisp(metric(s))]),x.name+' progress');
  const all=sess.flatMap(s=>s.sets);
  const heavy=Math.max(...all.map(z=>z.w||0)),best=Math.max(...all.map(z=>e1rm(z.w,z.r))),reps=Math.max(...all.map(z=>z.r||0));
  $('progBest').innerHTML=x.bw?'<div><small>Most reps</small><b>'+reps+'</b></div><div><small>Sessions</small><b>'+sess.length+'</b></div><div><small>Total sets</small><b>'+all.length+'</b></div>'
    :'<div><small>Heaviest</small><b>'+toDisp(heavy)+'</b></div><div><small>Est. 1-rep max</small><b>'+toDisp(Math.round(best*2)/2)+'</b></div><div><small>Sessions</small><b>'+sess.length+'</b></div>';
}
function drawBody(){
  $('bwUnit').textContent=U();
  const pts=[...D.body].sort((a,b)=>a.t-b.t).map(b=>[b.t,toDisp(b.kg)]);
  $('bwChart').innerHTML=(pts.length?'<p class="hint">Latest: <b>'+pts[pts.length-1][1]+' '+U()+'</b>'+(pts.length>1?' · change since first entry: '+(Math.round((pts[pts.length-1][1]-pts[0][1])*10)/10)+' '+U():'')+'</p>':'')+lineChart(pts,'Body weight','One entry so far. Log your weight on another day to see the trend.');
}
$('bwForm').onsubmit=e=>{
  e.preventDefault();const kg=fromDisp($('bwIn').value);if(!kg||kg<20||kg>400)return toast('Enter a weight between 20 and 400');
  const day=new Date().toDateString();D.body=D.body.filter(b=>new Date(b.t).toDateString()!==day);D.body.push({t:Date.now(),kg});save();$('bwIn').value='';drawBody();toast('Saved');
};

/* ---------- plans ---------- */
function renderPlans(){
  $('planList').innerHTML=plansAll().map(planCard).join('');
  if(D.templates.length)$('planList').insertAdjacentHTML('beforeend','<button class="ghost" id="manageTpl">Delete one of my plans</button>');
  const m=$('manageTpl');if(m)m.onclick=()=>{
    sheet('<h2>My plans</h2><div class="cards">'+D.templates.map((t,i)=>'<button class="plan" data-del="'+i+'"><b>'+esc(t.name)+'</b><small>Tap to delete</small></button>').join('')+'</div>',el=>{
      el.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{if(confirm('Delete this plan?')){D.templates.splice(+b.dataset.del,1);save();closeSheet();renderPlans()}});
    });
  };
}

/* ---------- settings, backup ---------- */
$('setBtn').onclick=()=>{
  const st=D.settings;
  sheet('<h2>Settings</h2><div class="field"><label>Units</label><div class="seg" id="unitSeg"><button data-u="kg">kg</button><button data-u="lb">lb</button></div></div>'+
    '<div class="field"><label for="restIn">Default rest between sets (seconds)</label><input id="restIn" type="number" inputmode="numeric" min="15" max="600" value="'+st.rest+'"><p class="hint">Big lifts like squats get longer rest automatically.</p></div>'+
    '<div class="field"><label for="barIn">Barbell weight ('+U()+')</label><input id="barIn" type="number" inputmode="decimal" step="any" value="'+toDisp(st.bar)+'"></div>'+
    '<div class="field"><label>Backup</label><p class="hint">Your log lives only on this phone. Save a backup file now and then, and use it to move to a new phone.</p><div class="row"><button class="ghost" id="expJson">Save backup</button><button class="ghost" id="impJson">Restore backup</button><button class="ghost" id="expCsv">Export for Excel</button></div><input type="file" id="impFile" accept=".json,application/json" hidden></div>'+
    '<div class="field"><label>Rest alerts in the background</label><button class="ghost" id="notifBtn">Allow notifications</button></div>'+
    '<div class="row"><button class="ghost danger" id="wipe">Delete all data</button><button class="small" id="setOk" style="margin-left:auto">Done</button></div>',el=>{
      const seg=()=>$('unitSeg').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.u===st.unit));seg();
      $('unitSeg').onclick=e=>{const b=e.target.closest('[data-u]');if(!b)return;st.unit=b.dataset.u;save();seg();$('barIn').value=toDisp(st.bar);el.querySelector('label[for=barIn]').textContent='Barbell weight ('+U()+')'};
      $('restIn').onchange=()=>{st.rest=Math.max(15,Math.min(600,+$('restIn').value||90));save()};
      $('barIn').onchange=()=>{const v=fromDisp($('barIn').value);if(v!=null&&v>=0)st.bar=v;else $('barIn').value=toDisp(st.bar);save()};
      $('expJson').onclick=()=>download('replog-backup-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(D),'application/json');
      $('expCsv').onclick=()=>{
        const rows=[['date','workout','exercise','set','weight_'+U(),'reps','personal_best']];
        D.workouts.forEach(w=>w.ex.forEach(e=>e.sets.forEach((s,i)=>rows.push([new Date(w.start).toISOString().slice(0,10),w.name,exById(e.eid).name,i+1,toDisp(s.w),s.r,s.pr?'yes':'']))));
        download('replog-'+new Date().toISOString().slice(0,10)+'.csv',rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\n'),'text/csv');
      };
      $('impJson').onclick=()=>$('impFile').click();
      $('impFile').onchange=async()=>{
        const f=$('impFile').files[0];if(!f)return;
        try{const d=JSON.parse(await f.text());if(!Array.isArray(d.workouts))throw 0;
          if(!confirm('Replace everything on this phone with the backup from '+f.name+'? ('+d.workouts.length+' workouts)'))return;
          D=Object.assign({},DEF,d);D.settings=Object.assign({},DEF.settings,d.settings);saveNow();closeSheet();show('workout');toast('Backup restored');
        }catch(e){toast('That file isn\'t a RepLog backup.')}
      };
      $('notifBtn').onclick=async()=>{if(!('Notification' in window))return toast('This browser can\'t show notifications');const p=await Notification.requestPermission();toast(p==='granted'?'You\'ll get a ping when rest is over':'Notifications are blocked in browser settings')};
      $('wipe').onclick=()=>{if(confirm('Delete every workout, plan and body-weight entry on this phone? This can\'t be undone.')&&confirm('Really delete everything?')){D=structuredClone(DEF);saveNow();closeSheet();show('workout')}};
      $('setOk').onclick=()=>{closeSheet();show(view)};
    });
};
function download(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}

/* ---------- bottom sheet ---------- */
let lastFocus=null;
function sheet(html,init){lastFocus=document.activeElement;$('sheet').innerHTML=html;$('modal').hidden=false;init&&init($('sheet'));const f=$('sheet').querySelector('input,button');f&&f.focus({preventScroll:true})}
function closeSheet(){$('modal').hidden=true;$('sheet').innerHTML='';lastFocus&&lastFocus.focus&&lastFocus.focus({preventScroll:true})}
$('modal').onclick=e=>{if(e.target===$('modal'))closeSheet()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('modal').hidden)closeSheet()});

/* boot */
show('workout');if(D.active)keepAwake();
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
