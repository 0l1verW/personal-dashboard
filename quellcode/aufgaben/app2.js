/* ---------- Bausteine ---------- */
const IC={rep:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></svg>',
  cl:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3 8-8"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/></svg>',
  msg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
  clock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  lock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>'};
/* Eine Zeile. o.date: Datum anzeigen (in Gruppen ohne Tagesbezug), o.status: Status-Pille */
function row(t,o){ o=o||{}; const done=t.status==='erledigt'||t.status==='abgelehnt', ov=isOver(t), m=[], l=list(t.liste), cm=logOf(t.id).filter(g=>!g.sys).length, ck=t.check||[];
  if(t.status==='neu') m.push(`<span class="pill neu">${t.fuer===me?'Anfrage':'wartet auf '+esc(pName(t.fuer))}</span>`);
  else if(t.status==='arbeit') m.push('<span class="pill arbeit">in Arbeit</span>');
  else if(t.status==='abgelehnt') m.push(`<span class="pill abgelehnt">abgelehnt</span>${t.grund?`<span>„${esc(t.grund)}“</span>`:''}`);
  if(done&&t.erledigtVon) m.push(`<span>${av(t.erledigtVon,'s')} ${esc(pName(t.erledigtVon))} · ${esc(fTs(t.erledigtAm))}</span>`);
  if(!done&&t.due&&o.date) m.push(`<span class="${ov?'bad':t.due===today()?'warn':''}">${t.art==='am'?'am ':''}${esc(fDue(t.due,t.zeit))}</span>`);
  else if(!done&&t.zeit) m.push(`<span class="${ov?'bad':''}">${IC.clock}${esc(t.zeit)}</span>`);
  if(pr(t)&&!done) m.push(`<span class="pr${pr(t)}">${'!'.repeat(pr(t))} ${PRIO[pr(t)].toLowerCase()}</span>`);
  if(t.fuer&&(o.adm||t.fuer!==me)&&t.status!=='neu') m.push(`<span>${av(t.fuer,'s')} ${esc(pName(t.fuer))}</span>`);
  if(t.von&&(o.adm?t.von!==t.fuer:t.von!==me&&t.fuer===me)) m.push(`<span>von ${esc(pName(t.von))}</span>`);
  if(isPriv(t)) m.push(`<span class="lk" title="Ältere private Aufgabe – nur du siehst sie">${IC.lock}privat</span>`);
  if(l) m.push(`<span><i class="dot" style="background:${esc(l.farbe)}"></i>${esc(l.name)}</span>`);
  if(t.wdh) m.push(`<span title="${esc(wdhText(t.wdh))}">${IC.rep}${esc(wdhText(t.wdh))}</span>`);
  if(ck.length) m.push(`<span>${IC.cl}${ck.filter(c=>c.ok).length}/${ck.length}</span>`);
  if(cm) m.push(`<span>${IC.msg}${cm}</span>`);
  const tk=canTick(t)||(done&&canEdit()&&t.status==='erledigt');
  return `<div class="task${done?' done':''}${!done&&pr(t)?' p'+pr(t):''}">
    <button class="ck" data-done="${t.id}" aria-pressed="${t.status==='erledigt'}" aria-label="${t.status==='erledigt'?'Wieder öffnen':'Erledigt'}: ${esc(t.titel)}"${tk?'':' disabled'}><i>${CHK}</i></button>
    <button class="tb" data-open="${t.id}"><span class="tt">${esc(t.titel)}${isNewFor(t)?'<span class="nw">neu</span>':''}</span>${m.length?`<span class="tm">${m.join('')}</span>`:''}</button></div>`; }
function sec(title,L,o){ o=o||{}; if(!L.length) return '';
  const max=o.max&&!o.all?o.max:L.length;
  return `<section class="sec${o.cls?' '+o.cls:''}"${o.id?` id="${o.id}"`:''}><h2>${title}${o.small?`<small>${o.small}</small>`:''}<span class="n">${L.length}</span></h2><div class="tasks">${L.slice(0,max).map(t=>row(t,o)).join('')}${L.length>max?`<button class="more" data-more="${o.more}">${L.length-max} weitere anzeigen</button>`:''}</div></section>`; }
function qaBox(ph){ if(!canEdit()) return ''; return `<div class="qa"><svg class="plus" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
  <input id="qa" placeholder="${esc(ph)}" value="${esc(qa)}" autocomplete="off" enterkeyhint="done" aria-label="Neue Aufgabe – Kürzel wie morgen, fr, 14 Uhr, !, #liste, @person">
  <button class="btn pri sm" data-new="1" aria-label="Hinzufügen"><span class="lg">Hinzufügen</span><span class="sh">+</span></button></div><div class="pv" id="pv">${qaPreview()}</div>`; }
function qaPreview(){ if(!qa.trim()) return `<span class="pc hint">Kürzel: morgen · fr · 12.11. · 14 Uhr · jeden Mo · ! / !! / !!! wichtig · #liste · @person</span>`; return chips(parse(qa)); }
function wenBar(){ const n=tasks().filter(t=>given(t)&&(open(t)||t.status==='neu'||t.status==='abgelehnt')).length;
  return `<div class="chips" role="group" aria-label="Welche Aufgaben">${[['me','Für mich'],['von','Vergeben'+(n?' · '+n:'')]].map(([k,l])=>`<button class="chip" data-wen="${k}" aria-pressed="${wen===k}">${l}</button>`).join('')}</div>`; }
/* Neuigkeiten: eine Zeile je Aufgabe, antippen öffnet sie und gilt als gelesen */
function newsBox(N){ if(!N.length) return ''; const X=N.map(t=>({t,g:lastNews(t)})).filter(x=>x.g).sort((a,b)=>b.g.ts-a.g.ts), max=newsAll?X.length:3; if(!X.length) return '';
  return `<section class="sec"><h2>Neuigkeiten<span class="n">${X.length}</span><button class="btn sm gel" data-gelesen="1">Alle gelesen</button></h2><div class="tasks">${X.slice(0,max).map(({t,g})=>{ const k=/^hat (angenommen|erledigt)/.test(g.t)&&g.sys?'gut':/^hat abgelehnt/.test(g.t)&&g.sys?'schlecht':'';
    return `<button class="upd ${k}" data-open="${t.id}">${av(g.wer)}<span><b>${esc(newsTxt(g))}</b><small>${esc(t.titel)} · ${esc(fTs(g.ts))}</small></span></button>`; }).join('')}${X.length>max?`<button class="more" data-news="1">${X.length-max} weitere anzeigen</button>`:''}</div></section>`; }

/* ---------- Ansichten ---------- */
function render(){
  if(!D) return; if(view==='admin'&&!isAdmin()) view='anstehend'; $('navAdm').hidden=!isAdmin();
  document.querySelectorAll('.nav button').forEach(b=>b.dataset.v===view?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  const d=new Date(); $('sub').textContent=WD[d.getDay()]+', '+d.getDate()+'. '+MON[d.getMonth()]+(ROLE&&ROLE.ro?' · nur ansehen':'');
  const p=person(me); $('whoBtn').innerHTML=p?`${av(me)}<span class="nm">${esc(p.name)}</span>`:'<span class="nm">Wer bist du?</span>';
  const nb=wishesForMe().length+newsForMe().length, b=$('inBadge'); b.hidden=!nb; b.textContent=nb;
  $('main').classList.toggle('wide',view==='anstehend'&&wen==='me');
  ({anstehend:vAnstehend,listen:vListen,erledigt:vErledigt,admin:vAdmin}[view]||vAnstehend)($('main'));
  stamp(); }

function vAnstehend(el){ const td=today(), W=wishesForMe(), N=newsForMe();
  const L=tasks().filter(t=>open(t)&&mine(t)).sort(sortT), V=wen==='von';
  let h=qaBox(V?'Aufgabe vergeben …':innerWidth<560||innerWidth>=1024?'Neue Aufgabe …':'Neue Aufgabe … z. B. Müll rausbringen morgen #haushalt');
  if(W.length) h+=`<section class="sec"><h2>Anfragen an dich<span class="n">${W.length}</span></h2>${W.sort((a,b)=>a.erst-b.erst).map(wishCard).join('')}</section>`;
  h+=newsBox(N)+`<div class="bar">${wenBar()}</div>`;
  if(V){ el.innerHTML=h+vergeben(); return; }
  // 7-Tage-Leiste
  const cnt={}, over=L.filter(t=>t.due&&t.due<td); L.forEach(t=>{ if(t.due) cnt[t.due]=(cnt[t.due]||0)+1; });
  h+=`<div class="week" role="group" aria-label="Die nächsten 7 Tage">${[0,1,2,3,4,5,6].map(i=>{ const k=kAdd(td,i), n=cnt[k]||0;
    return `<button class="wd${i===0?' td':''}${wd(k)%6===0?' we':''}" data-day="${k}" aria-label="${esc(fDay(k))}: ${n} offen"><span>${i===0?'Heute':WK[wd(k)]}</span><b>${kDate(k).getDate()}</b><span class="n${n?'':' z'}">${n||'·'}</span></button>`; }).join('')}</div>`;
  if(over.length) h+=`<div class="over">${over.length} überfällig</div>`;
  // Zeitleiste (am PC rechte Spalte)
  const side=h; h='';
  const g=(f)=>L.filter(f);
  h+=sec('Überfällig',g(t=>t.due&&t.due<td),{cls:'bad',date:1,id:'d-over'});
  h+=sec('Heute',g(t=>t.due===td),{cls:'today',id:'d-'+td,small:fDay(td).split(',')[1]});
  h+=sec('Morgen',g(t=>t.due===kAdd(td,1)),{id:'d-'+kAdd(td,1),small:WD[wd(kAdd(td,1))]});
  for(let i=2;i<7;i++){ const k=kAdd(td,i); h+=sec(WD[wd(k)],g(t=>t.due===k),{id:'d-'+k,small:kDate(k).getDate()+'. '+MON[kDate(k).getMonth()]}); }
  h+=sec('Nächste Woche',g(t=>t.due&&t.due>=kAdd(td,7)&&t.due<=kAdd(td,13)),{date:1});
  h+=sec('Später',g(t=>t.due&&t.due>kAdd(td,13)),{date:1,max:8,all:laterAll,more:'later'});
  h+=sec('Ohne Datum',g(t=>!t.due),{});
  if(!L.length) h+=`<div class="card" style="margin-top:14px"><div class="empty">Für dich ist nichts offen.${canEdit()?' Oben eine neue Aufgabe eintragen.':''}</div></div>`;
  el.innerHTML=`<div class="cols"><div class="side">${side}</div><div class="flow">${h}</div></div>`; }
/* Von mir vergeben: was wartet, was abgelehnt wurde, was läuft */
function vergeben(){ const G=tasks().filter(given), f=s=>G.filter(t=>t.status===s).sort(sortT);
  return (sec('Wartet auf Antwort',f('neu'),{date:1})+sec('Abgelehnt',f('abgelehnt'),{date:1})+sec('Angenommen',G.filter(open).sort(sortT),{date:1})
    +sec('Erledigt',f('erledigt').sort((a,b)=>(b.erledigtAm||0)-(a.erledigtAm||0)),{max:5,all:laterAll,more:'later'}))
    ||'<div class="card" style="margin-top:14px"><div class="empty">Du hast gerade nichts vergeben. Trag oben eine Aufgabe ein und wähle, für wen sie ist.</div></div>'; }
/* Admin-Ansicht: alle Aufgaben, je Person filterbar */
function vAdmin(el){ const td=today(), T=tasks(), cnt=p=>T.filter(t=>(open(t)||t.status==='neu')&&(p==='alle'||t.fuer===p)).length, L=T.filter(t=>adm==='alle'||t.fuer===adm), O=L.filter(open).sort(sortT), o={date:1,adm:1};
  el.innerHTML=`<div class="bar"><div class="chips" role="group" aria-label="Wessen Aufgaben">${[['alle','Alle'],...PL.map(p=>[p.id,av(p.id)+esc(p.name)])].map(([k,l])=>`<button class="chip" data-adm="${esc(k)}" aria-pressed="${adm===k}">${l} <span class="cn">${cnt(k)}</span></button>`).join('')}</div></div>
    ${sec('Wartet auf Antwort',L.filter(t=>t.status==='neu').sort(sortT),o)}${sec('Überfällig',O.filter(t=>t.due&&t.due<td),{...o,cls:'bad'})}${sec('Heute',O.filter(t=>t.due===td),{...o,cls:'today'})}${sec('Demnächst',O.filter(t=>t.due>td),o)}${sec('Ohne Datum',O.filter(t=>!t.due),o)}
    ${sec('Abgelehnt',L.filter(t=>t.status==='abgelehnt').sort((a,b)=>b.upd-a.upd),{...o,max:5,all:laterAll,more:'later'})}${sec('Erledigt',L.filter(t=>t.status==='erledigt').sort((a,b)=>(b.erledigtAm||0)-(a.erledigtAm||0)),{...o,max:5,all:laterAll,more:'later'})}
    ${L.length?'':'<div class="card" style="margin-top:14px"><div class="empty">Hier gibt es keine Aufgaben.</div></div>'}`; }
function wishCard(t){ const ck=t.check||[];
  return `<div class="wish"><div class="wh">${av(t.von)}<div style="min-width:0;flex:1"><div class="wt">${esc(t.titel)}</div><div class="ws">von ${esc(pName(t.von))} · ${esc(fTs(t.erst))}${t.due?' · '+(t.art==='am'?'am ':'bis ')+esc(fDue(t.due,t.zeit)):''}${pr(t)?' · '+PRIO[pr(t)].toLowerCase():''}${ck.length?' · '+ck.length+' Punkte':''}</div></div></div>
    ${t.notiz?`<div class="wn">${esc(t.notiz)}</div>`:''}
    ${canEdit()?`<div class="wa"><button class="btn pri" data-acc="${t.id}">Annehmen</button><input class="in" type="date" id="wd_${t.id}" value="${t.due||''}" aria-label="Frist für ${esc(t.titel)}">
      <span style="flex:1"></span><button class="btn" data-open="${t.id}" data-ask="1">Rückfrage</button><button class="btn dng" data-rej="${t.id}">Ablehnen</button></div>`:''}</div>`; }

function vListen(el){ const V=tasks().filter(mine);
  if(curList){ const l=curList==='-'?{id:'-',name:'Ohne Liste',farbe:'#7D8597'}:list(curList); if(!l){ curList=null; return vListen(el); }
    const X=V.filter(t=>curList==='-'?!list(t.liste):t.liste===l.id), O=X.filter(t=>open(t)||t.status==='neu').sort(sortT), E=X.filter(t=>t.status==='erledigt').sort((a,b)=>(b.erledigtAm||0)-(a.erledigtAm||0));
    el.innerHTML=`<div class="lhead"><button class="btn sm" data-list="">← Listen</button><i class="dot" style="width:12px;height:12px;background:${esc(l.farbe)}"></i><h2>${esc(l.name)}</h2></div>
      <div style="margin-top:12px">${qaBox('Neu in „'+l.name+'“ …')}</div>
      ${sec('Offen',O,{date:1})||'<div class="card" style="margin-top:14px"><div class="empty">Nichts offen in dieser Liste.</div></div>'}
      ${sec('Erledigt',E,{max:5,all:laterAll,more:'later',status:1})}`; return; }
  const card=(id,name,farbe,X)=>{ const O=X.filter(open).sort(sortT), nx=O.find(t=>t.due);
    return `<button class="lc" data-list="${esc(id)}" style="--lc:${esc(farbe)}"><b>${esc(name)}</b><span class="c">${O.length} offen${nx?' · nächste '+esc(fDue(nx.due)):''}</span></button>`; };
  const none=V.filter(t=>!list(t.liste));
  el.innerHTML=`<div class="lists">${lists().map(l=>card(l.id,l.name,l.farbe,V.filter(t=>t.liste===l.id))).join('')}
    ${none.length?card('-','Ohne Liste','#7D8597',none):''}${canEdit()?'<button class="lc" data-ladd2="1" style="--lc:var(--border-strong);align-items:center;justify-content:center"><b>+ Neue Liste</b></button>':''}</div>`; }

function vErledigt(el){ const T=tasks().filter(t=>(t.status==='erledigt'||t.status==='abgelehnt')&&(mine(t)||t.erledigtVon===me)).sort((a,b)=>(b.erledigtAm||b.upd)-(a.erledigtAm||a.upd));
  const by={}; T.slice(0,doneN).forEach(t=>{ const k=iso(new Date(t.erledigtAm||t.upd)); (by[k]=by[k]||[]).push(t); });
  el.innerHTML=`
    ${Object.keys(by).map(k=>sec(k===today()?'Heute':k===kAdd(today(),-1)?'Gestern':fDay(k),by[k],{status:1})).join('')||'<div class="card" style="margin-top:14px"><div class="empty">Noch nichts erledigt.</div></div>'}
    ${T.length>doneN?`<button class="btn" data-more-done="1" style="margin-top:12px">Ältere anzeigen</button>`:''}`; }
