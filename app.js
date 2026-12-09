const $=(s,r=document)=>r.querySelector(s), D=window.LM;
const esc=t=>String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const AVATAR='<svg class="avatar" viewBox="0 0 200 200" role="img" aria-label="Profile portrait"><circle cx="100" cy="100" r="62" fill="#c5dcff"/><circle cx="100" cy="100" r="88" fill="none" stroke="#c5dcff" stroke-width="4" stroke-dasharray="60 20 8 14" /><path d="M100 60c-18 0-26 14-26 30 0 8 2 14-2 22-4 8-14 10-24 18 12 20 34 28 52 28s40-8 52-28c-10-8-20-10-24-18-4-8-2-14-2-22 0-16-8-30-26-30z" fill="#1f1f1f"/></svg>';
const page=document.body.dataset.page;
const NAV=[["dashboard.html","Snapshot","dashboard"],["skills.html","Skill tree & credentials","skills"],["paths.html","Paths","paths"]];
function nav(){return `<nav class="top" aria-label="Main"><div>${NAV.map(n=>`<a href="${n[0]}" ${n[2]===page?'aria-current="page"':''}>${n[1]}</a>`).join("")}</div><div><a href="index.html" id="logout">Log out</a></div></nav>`}
if(page==="login"){
  const f=$("#login-form");
  f.addEventListener("submit",e=>{e.preventDefault();
    if(!f.user.value.trim()||!f.pass.value){$("#msg").textContent="Enter a username and password to continue.";return}
    sessionStorage.setItem("lm-user",f.user.value.trim());
    location.href=window.LIFE_MAPPER_CONFIG.LOGIN_REDIRECT;});
}else{
  // Prototype gate only: this is NOT real security.
  if(!sessionStorage.getItem("lm-user")){location.replace("index.html")}
  $("#nav").innerHTML=nav();
  $("#logout").addEventListener("click",()=>sessionStorage.removeItem("lm-user"));
}
const bar=(p,l)=>`<div class="bar" role="progressbar" aria-label="${esc(l)}" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><b style="width:${p}%"></b></div>`;
if(page==="dashboard"){
  const p=D.profile;
  $("#portrait").innerHTML=AVATAR+`<p><span class="small">Name</span><br>${esc(p.name)}</p><p><span class="small">Details</span><br>${esc(p.details)}</p><div class="fl">${Object.entries(p.fluency).map(([k,v])=>`<div>${k} fluency<div class="dots" aria-label="${v} of 5">${[1,2,3,4,5].map(i=>`<i class="${i<=v?'on':''}"></i>`).join("")}</div></div>`).join("")}</div>`;
  $("#opps").innerHTML=D.opportunities.map(([n,v])=>`<div class="row"><span>${n}</span>${bar(v,n)}<span>${v}%</span></div>`).join("")+`<p class="small">% to full, from data extracted from the skill tree.</p>`;
  $("#edu").innerHTML=D.education.map(([n,v])=>`<div class="edu">${n}${bar(v,n)}</div>`).join("")+`<p class="small">[ Ability to add evidence ]</p>`;
  $("#build").innerHTML=["D&D","Journaling","Numeracy","Inventory management","Ratios","Algebra","Record keeping","Budgeting","Communications"].map(s=>`<span class="chip ${/num|ratio|alg|record|budg/i.test(s)?'g':''}">${s}</span>`).join("");
}
if(page==="skills"){
  $("#portrait").innerHTML=AVATAR;
  $("#tree").innerHTML=`<div class="branch"><h3 style="color:var(--purple)">Creative</h3>${D.tree.creative.map((s,i)=>`<span class="chip ${i<2?'r':''}">${s}</span>`).join("")}</div><div class="branch"><h3 style="color:var(--green)">Numeric</h3>${D.tree.numeric.map(s=>`<span class="chip g">${s}</span>`).join("")}</div><div class="branch"><h3>Careers unlocked</h3>${D.careers.map(([n,u])=>`<span class="chip ${u?(n==='Accountant'?'g':''):'off'}">${n}</span>`).join("")}</div><p class="small">[ Ability to add verified evidence ]</p>`;
  const lvl=(n,c)=>`<div class="bar" style="margin-bottom:.8rem" aria-label="${n}">${bar(c,n)}</div>`;
  $("#cred").innerHTML=`<h3>First</h3>${bar(100,"First")}<br><h3>Second</h3>${bar(100,"Second")}<br>`+D.education.slice().reverse().map(([n,v])=>`<div class="edu">${n}${bar(v,n)}</div>`).join("")+`<div class="hex">${D.badges.map(b=>`<div class="badge"><span>${b} badge</span></div>`).join("")}${Array(5).fill('<div class="badge empty"><span>.</span></div>').join("")}</div>`;
}
if(page==="paths"){
  const card=(c,cls)=>`<button class="card ${cls}" data-n="${esc(c[0])}"><strong>${c[0]}</strong>${c[2]?'<span class="un">Unlocked</span>':'Needs: '+c[1]}</button>`;
  $("#creative").innerHTML=D.paths.creative.map(c=>card(c,"")).join("");
  $("#outside").innerHTML=D.paths.outside.map(c=>card(c,"out")).join("");
  const show=n=>{document.querySelectorAll(".card").forEach(b=>b.classList.toggle("sel",b.dataset.n===n));
    const d=D.detail[n];$("#detail").innerHTML=d?`<h2>${n}</h2><div class="grid two" style="grid-template-columns:1fr 1fr"><div><h3>What you bring</h3>${d.bring.map(b=>`<p><b>${b[0]}</b><br>${b[1]}</p>`).join("")}<h3>The path</h3><ul>${d.path.map(x=>`<li>${x}</li>`).join("")}</ul></div><div><h3>Proof</h3><ul>${d.proof.map(x=>`<li>${x}</li>`).join("")}</ul><h3>Training</h3><ul>${d.training.map(x=>`<li>${x}</li>`).join("")}</ul><h3>Watch out</h3><ul>${d.watch.map(x=>`<li>${x}</li>`).join("")}</ul></div></div>`:`<h2>${esc(n)}</h2><p class="small">Detail for this path hasn't been written yet. Add it to <code>js/data.js</code> under <code>detail</code>.</p>`};
  document.addEventListener("click",e=>{const b=e.target.closest(".card");if(b)show(b.dataset.n)});
  show("Creative writer");
}
