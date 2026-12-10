const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=t=>String(t??'').replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const page=document.body.dataset.page;
if(page==="login"){
  const f=$("#login-form");
  f.addEventListener("submit",e=>{e.preventDefault();
    if(!f.user.value.trim()||!f.pass.value){$("#msg").textContent="Enter a username and password to continue.";return}
    sessionStorage.setItem("lm-user",f.user.value.trim());
    location.href=window.LIFE_MAPPER_CONFIG.LOGIN_REDIRECT;});
}else main();

async function main(){
if(!sessionStorage.getItem("lm-user")){location.replace("index.html");return}
const get=async n=>{try{const r=await fetch('data/'+n+'.json');if(!r.ok)throw 0;return await r.json()}catch(e){return (window.LM_DATA||{})[n]}};
const [T,RP,M,P]=await Promise.all(['skill_tree','role_paths','role_meta','profiles'].map(get));
const R=RP.roles,SK=Object.fromEntries(T.skills.map(s=>[s.id,s])),CR=Object.fromEntries(T.careers.map(c=>[c.id,c]));
const COL={creative:'#cbb8f5',technical:'#b5ecd2',people:'#f7bfd0',start:'#a3dff0'};
const S=Object.assign({pid:P.profiles[0].id,aud:'i',ev:{},ctx:{}},JSON.parse(localStorage.getItem('lm-state')||'{}'));
const save=()=>localStorage.setItem('lm-state',JSON.stringify(S));
const prof=()=>P.profiles.find(p=>p.id===S.pid)||P.profiles[0];
const evs=()=>[...prof().evidence,...(S.ev[S.pid]||[])];
const ctx=()=>S.ctx[S.pid]||prof().context;
const AUD={i:['Individual','Everything, including life context you choose to record.'],p:['Parent or guardian','Capability, paths, and the support needs you share. Free-text notes are visible.'],s:['School','Capability, evidence, upskilling and support needs. Free-text notes are hidden.'],o:['Employer or organisation','Verified evidence and capability only. Life context is hidden.'],g:['Government (anonymised)','Name hidden. Capability, verified evidence share and support needs for planning.']};
/* ---- engine ---- */
const W={transcript:1,certificate:1,digital:.85,reference:.7,self:.4};
const wt=e=>(e.verified?W[e.type]:.4)*(e.progress==null?1:.5+.5*e.progress);
const scores=()=>{const m={};evs().forEach(e=>(e.skills||[]).forEach(k=>m[k]=1-(1-(m[k]||0))*(1-wt(e))));return m};
const SC=scores(),has=k=>(SC[k]||0)>=.3;
const career=c=>{const r=c.requires,h=r.filter(has);return{c,n:h.length,tot:r.length,unl:h.length===r.length,miss:r.filter(k=>!has(k)),ready:Math.round(100*r.reduce((a,k)=>a+Math.min(1,(SC[k]||0)/.8),0)/r.length)}};
const ALL=T.careers.map(career).sort((a,b)=>b.ready-a.ready);const CA=Object.fromEntries(ALL.map(x=>[x.c.id,x]));
const cost=l=>/none/i.test(l)?0:/short/i.test(l)?1:/certif/i.test(l)?2:3;
const fit=id=>{const x=ctx(),m=M.roles[id],adj=m.d.filter(t=>x.limits.includes(t)).map(t=>M.adjust[t]);
  if(x.finance==='high'&&cost(R[id].training.level)>0)adj.push(M.adjust.cost);
  const f=Math.max(1,15/(+x.hours||15));return{adj,f,hrs:x.hours,label:!adj.length?'Good fit as is':adj.length<2?'Fits with adjustments':'Fits with a support plan'}};
const aiLv=x=>x>=65?['High','hi']:x>=40?['Medium','warn']:['Lower','ok'];
const fluency=(ids,br)=>{const l=br?T.skills.filter(s=>s.branch===br).map(s=>s.id):ids;return Math.round(5*l.filter(has).length/l.length)};
const bar=(p,l='')=>`<div class="bar" role="progressbar" aria-label="${esc(l)}" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><b style="width:${p}%"></b></div>`;
const dots=n=>`<div class="dots" aria-label="${n} of 5">${[1,2,3,4,5].map(i=>`<i class="${i<=n?'on':''}"></i>`).join('')}</div>`;
const map=txt=>Object.entries(M.kw).filter(([k,r])=>new RegExp(r,'i').test(txt)).map(([k])=>k);
const AV='<svg class="avatar" viewBox="0 0 200 200" role="img" aria-label="Profile portrait"><circle cx="100" cy="100" r="62" fill="#c5dcff"/><circle cx="100" cy="100" r="88" fill="none" stroke="#c5dcff" stroke-width="4" stroke-dasharray="60 20 8 14"/><path d="M100 60c-18 0-26 14-26 30 0 8 2 14-2 22-4 8-14 10-24 18 12 20 34 28 52 28s40-8 52-28c-10-8-20-10-24-18-4-8-2-14-2-22 0-16-8-30-26-30z" fill="#1f1f1f"/></svg>';
function parse(t){let a;try{const j=JSON.parse(t);a=Array.isArray(j)?j:j.evidence||j.badges||[j]}catch(e){
  const L=t.split(/\r?\n/).filter(x=>x.trim());
  if(L[0]&&L[0].includes(',')&&/title|course|name/i.test(L[0])){const h=L[0].split(',').map(x=>x.trim().toLowerCase());
    a=L.slice(1).map(l=>{const c=l.split(',').map(x=>x.trim()),o={};h.forEach((k,i)=>o[k]=c[i]);return{type:'transcript',title:[o.course||o.title||o.name,o.grade].filter(Boolean).join(' – '),issuer:o.school||o.issuer||''}})}
  else a=L.map(l=>({type:'self',title:l}))}
  return a.map(o=>{const title=o.title||o.name||o.badge?.name||'Untitled',txt=[title,o.description,o.criteria?.narrative].join(' ');
    return{id:'x'+Math.random().toString(36).slice(2,8),type:o.type==='OpenBadgeCredential'||o['@context']?'digital':(o.type||'self'),title,issuer:o.issuer?.name||o.issuer||'Imported',date:o.date||o.issuedOn||'',verified:!!o.verified,skills:o.skills||map(txt),auto:!o.skills}})}
function addEv(items){S.ev[S.pid]=[...(S.ev[S.pid]||[]),...items];save();location.reload()}
/* ---- shared chrome ---- */
$("#nav").innerHTML=`<nav class="top" aria-label="Main"><div>${[["dashboard.html","Snapshot","dashboard"],["skills.html","Skill tree & credentials","skills"],["paths.html","Paths","paths"]].map(n=>`<a href="${n[0]}" ${n[2]===page?'aria-current="page"':''}>${n[1]}</a>`).join("")}</div><div><a href="index.html" id="logout">Log out</a></div></nav>`;
$("#logout").onclick=()=>sessionStorage.removeItem("lm-user");
$("#bar").innerHTML=`<div class="toolbar"><label>Profile <select id="sp">${P.profiles.map(p=>`<option value="${p.id}" ${p.id===S.pid?'selected':''}>${esc(p.name)}</option>`).join('')}</select></label><label>View as <select id="sa">${Object.entries(AUD).map(([k,v])=>`<option value="${k}" ${k===S.aud?'selected':''}>${v[0]}</option>`).join('')}</select></label><button id="rs" type="button">Reset demo data</button></div><p class="lens">${AUD[S.aud][1]}</p>`;
$("#sp").onchange=e=>{S.pid=e.target.value;save();location.reload()};$("#sa").onchange=e=>{S.aud=e.target.value;save();location.reload()};
$("#rs").onclick=()=>{localStorage.removeItem('lm-state');location.reload()};
const a=S.aud,seeCtx=a!=='o',seeNotes=a==='i'||a==='p',p=prof(),name=a==='g'?'Anonymised learner':p.name;
if(p.rootDesc){SK.anim.name=p.root;SK.anim.description=p.rootDesc}
if(p.flow)SK.flow={id:'flow',name:p.flow,branch:'start',description:p.flowDesc||'',parents:['anim']};
const shown=()=>evs().filter(e=>a!=='o'||e.verified);
const ev=(e)=>`<div class="ev"><b>${esc(e.title)}</b> <span class="pill ${e.verified?'ok':'warn'}">${e.verified?'verified':'unverified'}</span><span class="pill">${e.type}</span><br><span class="note">${esc(e.issuer)}${e.date?' · '+esc(e.date):''}</span><br>${(e.skills||[]).map(k=>`<span class="pill">${SK[k]?.name||k}</span>`).join('')||'<span class="note">No skill mapped</span>'}${e.auto?' <span class="note">auto-mapped</span>':''}</div>`;
const ctxBlock=()=>{const x=ctx(),ed=a==='i'||a==='p';if(!seeCtx)return'<p class="note">Hidden in this view.</p>';
 return `<p class="note">Context changes <b>capacity and supports</b>. It never lowers a skill score.</p>`+(ed?`<form id="cf" class="grid" style="gap:.6rem"><label>Money pressure <select name="finance">${[['low','Low'],['mid','Moderate'],['high','High']].map(o=>`<option value="${o[0]}" ${x.finance===o[0]?'selected':''}>${o[1]}</option>`).join('')}</select></label><label>Hours a week for study or work <input name="hours" type="number" min="1" max="60" value="${x.hours}" style="width:5rem"></label><fieldset style="border:1px solid #444;border-radius:6px"><legend class="note">Things that need adjusting</legend>${Object.entries(M.labels).map(([k,v])=>`<label style="display:block"><input type="checkbox" name="limits" value="${k}" ${x.limits.includes(k)?'checked':''}> ${v}</label>`).join('')}</fieldset><label>Private notes <textarea name="notes">${esc(x.notes)}</textarea></label></form>`:
 `<p>Money pressure: <b>${x.finance}</b> · Hours a week: <b>${x.hours}</b></p><p>Adjustments: ${x.limits.map(k=>`<span class="pill warn">${M.labels[k]}</span>`).join('')||'none recorded'}</p>`+(seeNotes&&x.notes?`<p class="note">${esc(x.notes)}</p>`:''))};
const bindCtx=()=>{const f=$('#cf');if(f)f.onchange=()=>{const d=new FormData(f);S.ctx[S.pid]={finance:d.get('finance'),hours:+d.get('hours')||15,limits:d.getAll('limits'),notes:d.get('notes')};save();location.reload()}};
const aiBlock=id=>{const m=M.roles[id].ai,[l,c]=aiLv(m[0]);return `<p><span class="pill ${c}">${l} AI exposure</span> ${bar(m[0],'AI exposure')}</p><p><b>AI is likely to speed up:</b> ${m[1]}.</p><p><b>Stays human-led:</b> ${m[2]}.</p><p><b>To stay in the field:</b> ${m[3]}</p><p><b>Natural pivots:</b> ${m[4].map(i=>`${CR[i].name} <span class="pill">${CA[i].ready}% ready</span>`).join(' ')}</p>`};
const held=Object.keys(SC).filter(has).filter(k=>SK[k]);const ai={h:0,a:0,x:0};held.forEach(k=>M.skill_ai[k]&&ai[M.skill_ai[k]]++);
/* ---- dashboard ---- */
if(page==='dashboard'){
 const top=ALL.slice(0,5),tgt=ALL.find(x=>x.unl)||ALL[0],ver=Math.round(100*evs().filter(e=>e.verified).length/evs().length);
 const edu=shown().filter(e=>e.progress!=null||e.type==='transcript'||e.type==='certificate');
 $("#app").innerHTML=`<div class="grid dash"><section class="panel" aria-labelledby="h1"><h2 id="h1">Portrait</h2>${AV}<p><span class="small">Name</span><br>${esc(name)}</p>${a==='g'?'':`<p><span class="small">Details</span><br>${esc(p.details)}</p>`}<div class="fl"><div>Tech fluency${dots(fluency(0,'technical'))}</div><div>Leadership fluency${dots(fluency(['pr','es','mt','dr','pu']))}</div><div>Creative fluency${dots(fluency(0,'creative'))}</div><div>Communication fluency${dots(fluency(['wr','pp','cc','st','mt']))}</div></div></section>
 <div class="main"><section class="panel p-purple s3"><h2>Opportunities</h2>${top.map(x=>`<div class="row"><span>${x.c.name}</span>${bar(x.ready,x.c.name)}<span>${x.ready}%</span></div>`).join('')}<p class="note">% ready is worked out from the evidence behind each skill the role needs. ${ALL.filter(x=>x.unl).length} roles fully unlocked. <a href="paths.html">Open Paths</a></p></section>
 <section class="panel s3"><h2>AI outlook</h2><p>Skills held: <span class="pill ok">${ai.h} human-led</span><span class="pill">${ai.a} AI-augmented</span><span class="pill hi">${ai.x} most exposed</span></p><p class="note">For ${esc(tgt.c.name)}:</p>${aiBlock(tgt.c.id)}</section>
 <section class="panel p-green s2"><h2>Education and evidence</h2>${edu.map(e=>`<div class="edu">${esc(e.title)}${e.progress!=null?bar(Math.round(e.progress*100),e.title):'<br><span class="pill ok">completed</span>'}</div>`).join('')}<p>${evs().length} pieces of evidence · ${ver}% verified</p><p><a href="skills.html">Add evidence</a></p></section>
 <section class="panel s2"><h2>Skill tree build</h2>${held.map(k=>`<span class="chip ${SK[k].branch==='technical'?'g':''}">${SK[k].name}</span>`).join('')}</section>
 <section class="panel p-pink s2"><h2>Life context and capacity</h2>${ctxBlock()}${seeCtx?`<p><b>${esc(tgt.c.name)}:</b> <span class="pill ${fit(tgt.c.id).adj.length?'warn':'ok'}">${fit(tgt.c.id).label}</span></p>`:''}</section>
 </div></div>`;bindCtx()}
/* ---- skills ---- */
if(page==='skills'){
 let sel='anim';
 const pos=s=>[60+s.layout.x_percent*9.8,40+s.layout.level*95+(s.layout.level>0&&p.flow?60:0)],fx=60+SK.anim.layout.x_percent*9.8,fy=100,wrap=n=>{if(n.length<=15)return[n];const w=n.split(' '),m=Math.ceil(w.length/2);return[w.slice(0,m).join(' '),w.slice(m).join(' ')]};
 const tree=()=>{let e='',n='';T.skills.forEach(s=>{const[x,y]=pos(s);s.parents.forEach(q=>{const[px,py]=q==='anim'&&p.flow?[fx,fy]:pos(SK[q]);e+=`<line x1="${px}" y1="${py+18}" x2="${x}" y2="${y-18}" stroke="${has(q)||q==='anim'?'#f7bfd0':'#444'}" stroke-width="1"/>`});
   const st=s.id==='anim'?'s':SC[s.id]>=.8?'s':has(s.id)?'p':'',c=COL[s.branch];const L=wrap(s.id==='anim'?p.root:s.name);
   n+=`<g class="nd ${st} ${sel===s.id?'sel':''}" data-id="${s.id}" tabindex="0" role="button" aria-label="${esc(s.name)}"><rect x="${x-68}" y="${y-18}" width="136" height="36" rx="8" ${st?`style="stroke:${c};${st==='s'?`fill:${c}33`:''}"`:''}/>${L.map((t,i)=>`<text x="${x}" y="${y+(L.length>1?(i?12:-2):4)}">${esc(t)}</text>`).join('')}</g>`});
   if(p.flow){const[rx,ry]=pos(SK.anim),c=COL.start;e+=`<line x1="${rx}" y1="${ry+18}" x2="${fx}" y2="${fy-18}" stroke="#f7bfd0"/>`;n+=`<g class="nd s ${sel==='flow'?'sel':''}" data-id="flow" tabindex="0" role="button" aria-label="${esc(p.flow)}"><rect x="${fx-68}" y="${fy-18}" width="136" height="36" rx="8" style="stroke:${c};fill:${c}33"/><text x="${fx}" y="${fy+4}">${esc(p.flow)}</text></g>`}
   return `<svg viewBox="0 0 1100 640" role="group" aria-label="Skill tree">${e}${n}</svg>`};
 const det=()=>{const s=SK[sel],l=evs().filter(e=>(e.skills||[]).includes(sel)),sc=SC[sel]||0;return `<h3>${esc(s.id==='anim'?p.root:s.name)}</h3><p>${esc(s.description)}</p><p><span class="pill ${sc>=.8?'ok':sc>=.3?'warn':''}">${sel==='anim'||sel==='flow'?'Starting skill':sc>=.8?'Strong evidence':sc>=.3?'Some evidence':'No evidence yet'}</span>${M.skill_ai[sel]?`<span class="pill">AI: ${{h:'human-led',a:'augmented',x:'most exposed'}[M.skill_ai[sel]]}</span>`:''}</p>${l.map(ev).join('')||(sel==='anim'||sel==='flow'?'':'<p class="note">Add a transcript, certificate, badge or experience to unlock this.</p>')}`};
 $("#app").innerHTML=`<div class="g2 w32"><section class="panel p-purple"><h2>Skill trees</h2><div class="svgwrap" id="tw">${tree()}</div><p class="note">Solid = strong evidence · dashed = some evidence · grey = none yet. Skills unlock from evidence in any order; lines show a natural learning route.</p><div class="panel" id="det" aria-live="polite">${det()}</div></section>
 <section class="panel p-pink"><h2 style="color:var(--pink)">Credentials</h2>${['transcript','certificate','digital','reference','self'].map(t=>{const l=shown().filter(e=>e.type===t);return l.length?`<h3>${{transcript:'Education transcripts',certificate:'Certificates',digital:'Digital achievements',reference:'References and records',self:'Self-declared experience'}[t]}</h3>${t==='digital'?`<div class="hex">${l.map(e=>`<div class="badge" title="${esc(e.issuer)}"><span>${esc(e.title)}</span></div>`).join('')}</div>`:l.map(ev).join('')}`:''}).join('')}
 ${a==='i'||a==='p'?`<h3>Add evidence</h3><p class="note">Upload a transcript (.csv), certificate or badge (.json), or notes (.txt), or paste text. Items map to skills by keyword and stay <b>unverified</b> until an issuer check is added.</p><input type="file" id="fi" accept=".json,.csv,.txt" aria-label="Upload evidence file"><textarea id="ta" placeholder="Or paste lines of experience, e.g. Volunteer mentor for younger students" aria-label="Paste evidence"></textarea><button id="add" type="button">Add pasted text</button><p class="note">Samples: <a href="samples/transcript.csv">transcript</a> · <a href="samples/certificate.json">certificate</a> · <a href="samples/digital_badge.json">digital badge</a> · <a href="samples/life_experience.txt">experience</a></p>`:'<p class="note">Evidence can be added by the individual or a guardian.</p>'}</section></div>`;
 const pick=e=>{const g=e.target.closest('.nd');if(g){sel=g.dataset.id;$('#tw').innerHTML=tree();$('#det').innerHTML=det()}};
 $('#tw').onclick=pick;$('#tw').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(e)}};
 const fi=$('#fi');if(fi){fi.onchange=async()=>{const f=fi.files[0];if(f)addEv(parse(await f.text()))};$('#add').onclick=()=>{const t=$('#ta').value.trim();if(t)addEv(parse(t))}}}
/* ---- paths ---- */
if(page==='paths'){
 let picks=ALL.slice(0,2).map(x=>x.c.id);
 const adj=p.adjacent||T.careers.filter(c=>c.group==='creative_adjacent').map(c=>c.id);
 const card=x=>{const f=fit(x.c.id),[l,c]=aiLv(M.roles[x.c.id].ai[0]);return `<button class="card ${adj.includes(x.c.id)?'':'out'} ${picks.includes(x.c.id)?'sel':''}" data-id="${x.c.id}"><strong>${x.c.name}</strong>${x.unl?'<span class="un">Unlocked</span>':`${x.n} of ${x.tot} skills`}<span class="sm">${x.ready}% ready · AI: ${l.toLowerCase()}${seeCtx?` · ${f.label}`:''}</span></button>`};
 const TY={transcript:'Education',certificate:'Certificate',digital:'Digital achievement',reference:'Reference',self:'Self-declared'};
 const stt=k=>{const v=SC[k]||0;return v>=.8?['Strong evidence','ok']:v>=.3?['Some evidence','warn']:['Not yet','hi']};
 const src=k=>shown().filter(e=>(e.skills||[]).includes(k));
 const nm=k=>k==='anim'?p.root:SK[k].name;
 const panel=id=>{
  const c=CR[id],r=R[id],x=CA[id],f=fit(id),req=c.requires,tr=r.training,need=cost(tr.level),how=Object.fromEntries(r.bring.map(b=>[b.skill,b.how]));
  const creds=shown().filter(e=>e.type!=='self'&&(e.skills||[]).some(k=>req.includes(k)));
  const weak=req.filter(k=>has(k)&&SC[k]<.8),steps=[];
  x.miss.forEach(k=>{const b=SK[k].parents.filter(q=>q==='anim'||has(q)).map(nm);steps.push(`Build <b>${SK[k].name}</b>${b.length?`. It grows from ${b.join(' and ')}, which you already have`:''}.`)});
  weak.forEach(k=>steps.push(`Strengthen <b>${SK[k].name}</b>: ${src(k).every(e=>!e.verified)?'it rests on unverified evidence, so add a certificate, badge or reference.':'add a second independent source.'}`));
  if(need&&!creds.some(e=>e.verified&&e.type==='certificate'))steps.push(`Qualification: ${tr.level.toLowerCase()}. ${tr.note}${creds.some(e=>e.verified&&e.type==='transcript')?' Your existing education may count toward this, so check with the provider.':''}`);
  steps.push(`Proof to build: ${r.proof}.`);
  if(x.miss.length)steps.push(c.first_step);
  const use=req.filter(has),tag=t=>use.filter(k=>M.skill_ai[k]===t).map(k=>SK[k].name).join(', ');
  return `<section class="panel p-green"><h2>Your route to ${c.name}</h2>
 <p><span class="pill ${x.unl?'ok':'warn'}">${x.unl?'All required skills held':`${x.n} of ${x.tot} required skills held`}</span><span class="pill">${x.ready}% evidence match</span></p>${bar(x.ready,'Evidence match')}
 <h3>What you already have</h3>${req.map(k=>{const[l,cl]=stt(k),s=src(k);return `<div class="ev"><b>${SK[k].name}</b> <span class="pill ${cl}">${l}</span><br><span class="note">${how[k]||SK[k].description}</span>${s.length?`<ul class="t">${s.map(e=>`<li>${esc(e.title)} <span class="note">(${TY[e.type]}, ${e.verified?'verified':'unverified'})</span></li>`).join('')}</ul>`:has(k)?'<br><span class="note">Evidence not shown in this view.</span>':''}</div>`}).join('')}
 <h3>Education and credentials that count</h3>${creds.length?creds.map(e=>`<div class="ev">${esc(e.title)}<br><span class="note">Covers ${e.skills.filter(k=>req.includes(k)).map(k=>SK[k].name).join(', ')}${e.progress!=null?` · ${Math.round(e.progress*100)}% complete`:''}</span></div>`).join(''):'<p class="note">Nothing on file maps to this role yet.</p>'}
 <p class="note">Usually expected: ${tr.level}. ${tr.note}</p>
 <h3>What you still need</h3><ol class="t">${steps.map(t=>`<li>${t}</li>`).join('')}</ol>
 ${seeCtx?`<h3>Supports for your situation</h3><p><span class="pill ${f.adj.length?'warn':'ok'}">${f.label}</span></p><ul class="t">${f.adj.map(t=>`<li>${t}</li>`).join('')}</ul>${f.f>1.2?`<p class="note">At about ${f.hrs} hours a week, expect it to take about ${f.f.toFixed(1)}× longer than at full-time pace.</p>`:''}`:''}
 <h3>AI and your skills</h3>${use.length?`<p>${tag('h')?`<span class="pill ok">Human-led</span> ${tag('h')}<br>`:''}${tag('a')?`<span class="pill">AI-augmented</span> ${tag('a')}<br>`:''}${tag('x')?`<span class="pill hi">Most exposed</span> ${tag('x')}`:''}</p>`:'<p class="note">No required skills held yet.</p>'}${aiBlock(id)}</section>`};
 const draw=()=>{$('#app').innerHTML=`<section class="panel" style="border-color:#c8c8ff"><h2>Pathfinder</h2><p class="note">Pick up to two roles to compare. Skills, education and gaps below are calculated from the evidence on file. AI notes are editorial judgements (see data/role_meta.json).</p><h3>${p.labels[0]}</h3><div class="cards" style="margin:.6rem 0 1.5rem">${ALL.filter(x=>adj.includes(x.c.id)).map(card).join('')}</div><h3>${p.labels[1]}</h3><div class="cards" style="margin-top:.6rem">${ALL.filter(x=>!adj.includes(x.c.id)).map(card).join('')}</div></section><div class="g2" style="margin-top:1.25rem">${picks.map(panel).join('')}</div>`;
  $$('.card').forEach(b=>b.onclick=()=>{const i=picks.indexOf(b.dataset.id);i>=0?picks.splice(i,1):(picks.push(b.dataset.id),picks.length>2&&picks.shift());draw()})};draw()}
bindCtx();
}
