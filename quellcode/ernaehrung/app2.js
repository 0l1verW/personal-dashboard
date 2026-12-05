/* ---------- Ansichten ---------- */
function render(){
  document.querySelectorAll('.nav button').forEach(b=>b.dataset.v===view?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  $('sub').textContent=fDay(today()).s;
  ({heute:vHeute,verlauf:vVerlauf,lebensmittel:vFoods,ziele:vZiele}[view]||vHeute)($('main'));
  stamp(); }
function vHeute(el){
  const E=entriesOn(day), t=sumN(E), g=G(), isT=day===today(), fd=fDay(day), bk=burnSum(day), bud=budget(day), over=t.kcal-bud;
  const sf=sfaOf(E), smax=sfaMax(), nd=needOn(day), plan=phDelta(D.set.phase.art,D.set.phase.tempo), bil=nd&&E.length?Math.round(t.kcal-nd):null, pg=prognose(), BO=burnOn(day), tagB=BO.some(b=>b.tag);
  const ML=mealsOf(E), PM=ML.filter(m=>sumN(m.L).p>=20).length;
  const wko=wochenkonto(day), wp=isT&&E.length?wasPasst(day):null, bc=D.mass['m'+day], bd=bauchDelta(28);
  const wml=waterSum(day), wk=D.weight['w'+day], T=trend(), tr=T.length?T[T.length-1]:null, tr7=trendAt(T,kAdd(today(),-7));
  let fast='';
  if(D.set.fasten.on){ const all=live('log').map(e=>kDate(e.datum).getTime()+(hm2min(e.zeit)||0)*6e4).filter(x=>x<=Date.now()).sort((a,b)=>b-a), lastT=all[0];
    const first=E.length?E[0].zeit:null, win=24-(+D.set.fasten.h||16), endW=first?String(Math.floor((hm2min(first)+win*60)/60)%24).padStart(2,'0')+':'+String((hm2min(first)+win*60)%60).padStart(2,'0'):null;
    const since=lastT?(Date.now()-lastT)/6e4:null, goal=(+D.set.fasten.h||16)*60;
    fast=`<div class="mini"><div class="h"><span>Fasten ${D.set.fasten.h}:${win}</span></div>${isT&&since!=null?`<b class="v">${fDur(since)}</b><div class="fbar"><i style="width:${Math.min(100,since/goal*100)}%"></i></div><span class="cap">seit der letzten Mahlzeit${since>=goal?' · Ziel erreicht':''}</span>`:''}${first?`<span class="cap">Essensfenster ${esc(first)}–${endW}</span>`:''}</div>`; }
  else { const M=ML.filter(m=>!m.fl).length;   // jede Mahlzeit in der Zeitleiste zählt einzeln, reine Getränke zählen nicht
    fast=`<div class="mini"><div class="h"><span>Mahlzeiten</span></div><b class="v">${M}</b><span class="cap">${E.length?`${E.length} ${E.length===1?'Eintrag':'Einträge'} · ${M===1?'um '+esc(E[0].zeit):esc(E[0].zeit)+' bis '+esc(E[E.length-1].zeit)}`:'noch nichts eingetragen'}</span>${E.length?`<span class="cap">${PM} von 3 eiweißreichen Mahlzeiten (ab 20 g)</span>`:''}</div>`; }
  const sug=suggestions(day);
  el.innerHTML=`<div class="dayhead"><button class="ibtn" data-day="-1" aria-label="Vorheriger Tag">‹</button><div class="dt">${fd.t}<small>${fd.s||'&nbsp;'}</small></div>
      ${isT?'':'<button class="btn sm" data-day="0">Heute</button>'}<button class="ibtn" data-day="1" aria-label="Nächster Tag">›</button><button class="btn pri" data-add="">+ Eintragen</button></div>
    <div class="grid">
      <div class="card s5"><div class="sum"><div class="ring">${ringSVG(t.kcal,bud)}<div class="rl"><b>${fmt(t.kcal)}</b><span>von ${fmt(bud)} kcal</span><span>${over>0?`${fmt(over)} darüber`:`${fmt(-over)} übrig`}</span>${bud!==g.kcal?`<span class="sp">inkl. ${fmt(bud-g.kcal)} Sport</span>`:''}</div></div>
        <div class="macros">${mbar('p',t.p,g.p)}${mbar('kh',t.kh,g.kh)}${mbar('f',t.f,g.f)}${sf.ft>0?sbar(sf,smax):''}${mbar('bal',t.bal,g.bal)}
          ${E.length?`<div class="xl"><span>Zucker <b>${fmt(t.zucker)} g</b></span><span>Salz <b>${fmt(t.salz,1)} g</b></span>${bil!=null?`<span>Bilanz${isT?' bisher':''} <b>${sgn(bil)} kcal</b> bei ${fmt(nd)} Bedarf${plan?' · Plan '+sgn(plan):''}</span>`:''}</div>`:''}
          ${wko&&wko.n&&Math.abs(wko.s)>=50?`<div class="wk${wko.s<0?' neg':''}"><b>Wochenkonto ${wko.s>0?fmt(wko.s)+' kcal gut':fmt(-wko.s)+' kcal im Minus'}</b><span>aus ${wko.n} ${wko.n===1?'Tag':'Tagen'} dieser Woche${isT?` · gleichmäßig verteilt wären es heute ${fmt(wko.heute)} kcal`:''}</span></div>`:''}</div></div></div>
      <div class="card s7"><div class="tiles">
        <div class="mini"><div class="h"><span>Wasser</span><span class="mono">${fmt(wml/1000,2)} / ${fmt(g.wasser/1000,1)} l</span></div><div class="wbar"><i style="width:${Math.min(100,wml/(g.wasser||1)*100)}%"></i></div>
          <div class="acts">${trinkKn().map(v=>`<button class="btn sm" data-water="${v}" aria-label="${fMl(v)} trinken">+ ${v>=1000?fMl(v):v}</button>`).join('')}<span class="wcus"><input class="in mono" id="wIn" inputmode="numeric" placeholder="ml" aria-label="Eigene Menge in ml"><button class="btn sm" data-water="x" aria-label="Eigene Menge hinzufügen">+</button></span>${waterOn(day).length?'<button class="btn sm" data-water="-1" aria-label="Letztes Wasser entfernen">−</button>':''}</div>${drinkMl(day)?`<span class="cap">davon ${fmt(drinkMl(day))} ml aus Getränken</span>`:''}</div>
        ${fast}
        <div class="mini w2"><div class="h"><span>Sport · verbrannt</span><span class="mono">${bk?fmt(bk)+' kcal':''}</span></div>
          <div class="acts" style="align-items:center"><input class="in mono" id="bIn" inputmode="numeric" placeholder="kcal" style="width:84px" aria-label="Verbrannte Kalorien"><input class="in" id="bNm" placeholder="z. B. Laufen" style="width:140px" aria-label="Aktivität (optional)"><button class="btn sm" data-burn="1">+ hinzufügen</button></div>
          ${BO.length?`<div class="chips">${BO.map(b=>`<span class="bchip${tagB&&!b.tag?' off':''}">${b.tag?'Garmin · ganzer Tag':esc(b.name||'Sport')} <b>${fmt(b.kcal)}</b><button class="x" data-burnrm="${b.id}" aria-label="${esc(b.name||'Sport')} entfernen">×</button></span>`).join('')}</div>`:''}
          <span class="cap">${tagB?'Tageswert aus Garmin / Apple Health (alle aktiven Kalorien). Einzelne Einträge zählen an diesem Tag nicht zusätzlich.':'Aus Garmin Connect die <b>aktiven</b> Kalorien eintragen (nicht „Gesamt“ – der Grundumsatz steckt schon im Ziel). Automatisch geht es über „Ziele → Sport“.'}${+D.set.sport?(+D.set.sport<1?' Zählt zur Hälfte zum Tagesziel.':' Wird zum Tagesziel addiert.'):' Wird nicht aufs Ziel angerechnet.'}</span></div>
        <div class="mini"><div class="h"><span>Gewicht ${isT?'heute':'am '+kDate(day).getDate()+'.'}</span>${tr?`<span class="mono">Trend ${fmt(tr.t,1)}</span>`:''}</div>
          <div class="acts" style="align-items:center"><input class="in mono" style="width:96px" inputmode="decimal" id="kgIn" placeholder="kg" value="${wk&&!wk.del?String(wk.kg).replace('.',','):''}" aria-label="Gewicht in kg"><span class="cap">kg</span><input class="in mono" style="width:84px" inputmode="decimal" id="bcIn" placeholder="cm" value="${bc&&!bc.del?String(bc.bauch).replace('.',','):''}" aria-label="Bauchumfang in cm"><span class="cap">cm Bauch</span></div>
          <span class="cap">${tr&&tr7!=null?`${tr.t-tr7>=0?'+':''}${fmt(tr.t-tr7,1)} kg in 7 Tagen (Trend)`:'morgens nüchtern wiegen'}${bd?` · Bauch ${sgn(bd.cm,1)} cm in ${bd.tage} Tagen`:''}</span></div>
        <div class="mini"><div class="h"><span>Ziel</span></div><b class="v" style="font-size:16px">${{aufbau:'Aufbau',halten:'Halten',ab:'Abnehmen'}[D.set.phase.art]}</b><span class="cap">${D.set.phase.art==='halten'?'Gewicht halten':`${fmt(D.set.phase.tempo,2)} kg pro Woche`}${pg&&!pg.done?` · ${fmt(D.set.phase.zielKg,1)} kg etwa am ${kDate(pg.datum).toLocaleDateString('de-DE',{day:'numeric',month:'short'})}`:pg?' · Zielgewicht erreicht':''}</span><button class="btn sm" data-v="ziele" style="align-self:flex-start">ändern</button></div>
      </div></div>
      ${sug.length?`<div class="card s12"><h2>${isT?'Um diese Zeit isst du oft':'Oft gegessen'}</h2><div class="sugg" style="margin-top:10px">${sug.map(s=>{ const f=food(s.ref), n=scale(f.je100,s.g); return `<button class="sg" data-sugg="${esc(s.ref)}|${s.g}"><b>+ ${esc(f.name)}</b><span>${fmt(s.g)} ${unitOf(f)} · ${fmt(n.kcal)} kcal</span></button>`; }).join('')}</div></div>`:''}
      ${wp&&wp.L.length?`<div class="card s12"><h2>Was passt noch?<span class="cap">noch ${fmt(wp.R)} kcal · ${wp.P>=10?fmt(wp.P)+' g Eiweiß offen':'Eiweiß erreicht'}</span></h2><div class="sugg" style="margin-top:10px">${wp.L.map(s=>`<button class="sg" data-sugg="${esc(s.ref)}|${s.g}"><b>+ ${esc(s.name)}</b><span>${fmt(s.g)} ${s.fl?'ml':'g'} · ${fmt(s.n.kcal)} kcal · ${fmt(s.n.p)} g Eiweiß</span></button>`).join('')}</div><p class="cap" style="margin-top:8px">Aus dem, was du öfter isst – vorn steht, was ${wp.P>=10?'das fehlende Eiweiß am besten deckt':'die restlichen Kalorien am besten trifft'}, ohne die Grenze für gesättigte Fettsäuren zu reißen.</p></div>`:''}
      <div class="card s12"><h2>Zeitleiste<span class="cap">${E.length} ${E.length===1?'Eintrag':'Einträge'}</span></h2><div class="tl" style="margin-top:12px">${timeline(E,isT)}</div></div>
      ${D.set.mikro&&E.length?microCard([day],'Mikronährstoffe',isT?'heute bisher':fd.s,woche(day),'in der Woche bis zu diesem Tag'):''}
    </div>`;
}
/* Zeitleiste: je Stunde ein Block, darin jede Mahlzeit als eigene Zeile. Mahlzeiten aus mehreren Teilen (oder mit Namen)
   sind zugeklappt – Kopf mit Name und addierten Nährwerten, aufgeklappt Summen, Teile und Aktionen. Aufgeklappt merkt sich nur dieses Fenster. */
const openMeal=new Set();
const entHTML=(e,sub)=>`<button class="ent${sub?' sub':''}" data-ent="${e.id}"><span class="n">${esc(e.name)}</span><span class="k">${fmt(e.n.kcal)} kcal</span><span class="m">${sub?'':`<i>${esc(e.zeit)}</i>`}<i>${e.g>0?fmt(e.g)+' '+unitOf(e):e.quelle==='foto'?'Foto-Schätzung':'Schnell-Eintrag'}</i>${nLine(e.n)}</span></button>`;
function mealHTML(m){ if(m.L.length===1&&!m.named) return entHTML(m.L[0]);
  const id=day+'|'+m.key, op=openMeal.has(id), n=sumN(m.L), sf=sfaOf(m.L), g=m.L.reduce((t,e)=>t+(e.fl?0:+e.g||0),0), ml=m.L.reduce((t,e)=>t+(e.fl?+e.g||0:0),0), mg=[g>0?fmt(g)+' g':'',ml>0?fmt(ml)+' ml':''].filter(Boolean).join(' + '), alk=m.L.reduce((t,e)=>t+(+((e.n||{}).alk)||0),0);
  const zs=[...new Set(m.L.map(e=>e.zeit))], zt=zs.length>1?esc(zs[0])+'–'+esc(zs[zs.length-1]):esc(m.zeit);
  const box=(l,v,u,d,sub)=>`<div class="mnv${sub?' sub':''}"><span>${l}</span><b>${v==null?'–':typeof v==='string'?v:fmt(v,d)+(u?' '+u:'')}</b></div>`;
  return `<div class="meal${op?' open':''}"><button class="mh" data-meal="${esc(m.key)}" aria-expanded="${op}"><span class="n">${esc(m.name)}</span><span class="k">${fmt(n.kcal)} kcal</span>${CHEV}
      <span class="m"><i>${zt}</i><i>${m.L.length} ${m.L.length===1?'Teil':'Teile'}${mg?' · '+mg:''}</i>${mLine(n,sf)}</span></button>
    ${op?`<div class="mbody"><div class="mnut">${box('Eiweiß',n.p,'g',1)}${box('Kohlenhydrate',n.kh,'g',1)}${box('Zucker',n.zucker,'g',1,1)}${box('Ballaststoffe',n.bal,'g',1)}
        ${box('Fett',n.f,'g',1)}${box('gesättigt',sf.ft>0&&sf.cov<.5?null:sf.v,'g',1,1)}${box('Salz',n.salz,'g',2)}${alk>0?box('Alkohol',alk,'g',1):box('Menge',mg||null)}</div>
      ${sf.ft>0&&sf.cov<.8?`<div class="mbc">Gesättigte Fettsäuren sind nur für ${Math.round(sf.cov*100)} % des Fetts bekannt.</div>`:''}
      <div class="mparts">${m.L.map(e=>entHTML(e,1)).join('')}</div>
      <div class="mact"><label class="lbl">Name der Mahlzeit<input class="in" data-mname="${esc(m.key)}" value="${esc(m.L.map(e=>e.mn).find(Boolean)||'')}" placeholder="${esc(m.name)}" maxlength="60"></label><label class="lbl mz">Datum<input class="in mono" type="date" data-mdatum="${esc(m.key)}" value="${day}" aria-label="Datum der ganzen Mahlzeit"></label><label class="lbl mz">Uhrzeit<input class="in mono" type="time" data-mzeit="${esc(m.key)}" value="${esc([...zs].sort()[0]||m.zeit||'12:00')}" aria-label="Uhrzeit der ganzen Mahlzeit"></label>
        <button class="btn sm" data-madd="${esc(m.key)}">+ Teil hinzufügen</button><button class="btn sm" data-mrec="${esc(m.key)}">Als Rezept speichern</button><button class="btn sm dng" data-mdel="${esc(m.key)}">Löschen</button></div></div>`:''}</div>`; }
function timeline(E,isT){ const by={}; E.forEach(e=>{ const h=(e.zeit||'12:00').slice(0,2); (by[h]=by[h]||[]).push(e); });
  const nowH=String(new Date().getHours()).padStart(2,'0'); const hs=Object.keys(by); if(isT&&!by[nowH]) hs.push(nowH); hs.sort();
  let h=hs.map(H=>{ const L=by[H]||[], n=sumN(L), now=isT&&H===nowH, M=mealsOf(L);
    if(!L.length) return `<div class="hr now"><span class="hl">${H}:00</span><div class="addrow"><button class="btn" data-add="${now?nowHM():H+':00'}">+ jetzt eintragen</button></div></div>`;
    return `<div class="hr${now?' now':''}"><span class="hl">${H}:00</span><div class="blk"><div class="bh"><span class="sp">${M.length>1?M.length+' Mahlzeiten':L.length+' '+(L.length===1?'Eintrag':'Einträge')} · <b>${fmt(n.kcal)} kcal</b></span>
      <button class="x" data-add="${now?nowHM():esc(L[L.length-1].zeit)}" aria-label="Neue Mahlzeit um ${H} Uhr" title="Neue Mahlzeit">+</button><button class="x" data-blk="${H}" aria-label="Aktionen für ${H} Uhr" aria-expanded="${openBlk===H}">⋯</button></div>
      ${M.map(mealHTML).join('')}
      ${openBlk===H?`<div class="blkmenu"><div class="bmv"><label class="lbl">Uhrzeit<input class="in" type="time" id="bT" value="${esc(L[0].zeit)}"></label><label class="lbl">Tag<input class="in" type="date" id="bD" value="${day}"></label><button class="btn sm pri" data-bmove="${H}">Übernehmen</button><span class="cap">${L.length===1?'für diesen Eintrag':'für alle '+L.length+' Einträge'}</span></div>${day!==today()?`<button class="btn sm" data-bcopy="${H}|${today()}">Nach heute kopieren</button>`:''}<button class="btn sm" data-bcopy="${H}|${kAdd(day,1)}">Nach morgen kopieren</button><button class="btn sm" data-brec="${H}">Als Rezept speichern</button><button class="btn sm dng" data-bdel="${H}">Alle löschen</button></div>`:''}</div></div>`; }).join('');
  if(!E.length){ const y=entriesOn(kAdd(day,-1)); h+=`<div class="empty">${isT?'Noch nichts eingetragen.':'An diesem Tag ist nichts eingetragen.'}${y.length?` <button class="btn sm" data-dcopy="${kAdd(day,-1)}">Wie am Vortag (${y.length} Einträge)</button>`:''}</div>`; }
  else if(day!==today()) h+=`<div><button class="btn sm" data-dcopy="${day}|${today()}">Ganzen Tag nach heute kopieren</button></div>`;
  return h; }

function vVerlauf(el){
  const end=today(), ks=[]; for(let i=rng-1;i>=0;i--) ks.push(kAdd(end,-i));
  const S=ks.map(k=>({k,n:sumN(entriesOn(k)),c:entriesOn(k).length})), L=S.filter(x=>x.c&&x.k!==end), g=G();
  const avg=k=>L.length?L.reduce((t,x)=>t+x.n[k],0)/L.length:null;
  const W=760,H=200,pl=40,pr=10,pt=12,pb=26, mx=Math.max(g.kcal*1.25,...S.map(x=>x.n.kcal))||1, bw=(W-pl-pr)/ks.length, y=v=>pt+(1-v/mx)*(H-pt-pb);
  let svg=[0,.5,1].map(f=>{ const v=Math.round(mx*f/100)*100; return `<line x1="${pl}" x2="${W-pr}" y1="${y(v)}" y2="${y(v)}" stroke="var(--border)"/><text x="${pl-6}" y="${y(v)+4}" text-anchor="end" font-size="11" fill="var(--faint)" font-family="var(--mono)">${fmt(v)}</text>`; }).join('');
  S.forEach((x,i)=>{ const bx=pl+i*bw+bw*.15, h=H-pb-y(x.n.kcal); svg+=`<rect x="${bx}" y="${y(x.n.kcal)}" width="${bw*.7}" height="${Math.max(0,h)}" rx="${Math.min(5,bw*.2)}" fill="${x.k===end?'var(--accent-2)':'var(--accent)'}" opacity="${x.c?1:.25}"><title>${kDate(x.k).toLocaleDateString('de-DE')}: ${fmt(x.n.kcal)} kcal</title></rect>`;
    if(rng<=14||i%Math.ceil(rng/10)===0) svg+=`<text x="${bx+bw*.35}" y="${H-8}" text-anchor="middle" font-size="11" fill="var(--faint)" font-family="var(--mono)">${rng<=7?'SMDMDFS'[kDate(x.k).getDay()]:kDate(x.k).getDate()+'.'}</text>`; });
  svg+=`<line x1="${pl}" x2="${W-pr}" y1="${y(g.kcal)}" y2="${y(g.kcal)}" stroke="var(--ink)" stroke-dasharray="5 4" opacity=".5"/><text x="${W-pr}" y="${y(g.kcal)-5}" text-anchor="end" font-size="11" fill="var(--muted)">Ziel ${fmt(g.kcal)}</text>`;
  // Gewicht
  const T=trend(), from=kAdd(end,-Math.max(rng,30)+1), TW=T.filter(x=>x.datum>=from);
  let wsvg=''; const W2=520,H2=230;
  if(TW.length>=2){ const W=W2,H=H2, vals=TW.flatMap(x=>[x.kg,x.t]), lo=Math.floor(Math.min(...vals)-.5), hi=Math.ceil(Math.max(...vals)+.5), span=Math.max(1,kDiff(end,from)), X=k=>pl+kDiff(k,from)/span*(W-pl-pr), Y=v=>pt+(1-(v-lo)/(hi-lo))*(H-pt-pb);
    wsvg=[lo,(lo+hi)/2,hi].map(v=>`<line x1="${pl}" x2="${W-pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--border)"/><text x="${pl-6}" y="${Y(v)+4}" text-anchor="end" font-size="11" fill="var(--faint)" font-family="var(--mono)">${fmt(v,1)}</text>`).join('')
      +TW.map(x=>`<circle cx="${X(x.datum)}" cy="${Y(x.kg)}" r="3.5" fill="var(--muted)" opacity=".55"><title>${kDate(x.datum).toLocaleDateString('de-DE')}: ${fmt(x.kg,1)} kg</title></circle>`).join('')
      +`<path d="${TW.map((x,i)=>(i?'L':'M')+X(x.datum).toFixed(1)+' '+Y(x.t).toFixed(1)).join(' ')}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round"/>`
      +`<text x="${pl}" y="${H-8}" font-size="11" fill="var(--faint)" font-family="var(--mono)">${kDate(from).getDate()}.${kDate(from).getMonth()+1}.</text><text x="${W-pr}" y="${H-8}" text-anchor="end" font-size="11" fill="var(--faint)" font-family="var(--mono)">heute</text>`; }
  const bdV=bauchDelta(28), T4=trendAt(T,kAdd(end,-28)), dkg=T4!=null&&T.length?T[T.length-1].t-T4:null;
  const td=tdee(), rec=recommend(), ci=D.set.checkin, due=!ci||kDiff(today(),ci.datum)>=7, bl=bilanz(7), plan=phDelta(D.set.phase.art,D.set.phase.tempo);
  const SF=L.length?sfaOf(L.flatMap(x=>entriesOn(x.k))):null, sfd=SF&&SF.cov>=.5?SF.v/L.length:null, sfp=sfd!=null&&avg('kcal')?sfd*9/avg('kcal')*100:null;
  el.innerHTML=`<div class="chips" style="margin-bottom:14px">${[7,30,90].map(n=>`<button class="chip${rng===n?' on':''}" data-rng="${n}">${n} Tage</button>`).join('')}</div>
   <div class="grid">
    <div class="card s12"><h2>Kalorien<span class="cap">Strich = Ziel · heute hell</span></h2><svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Kalorien pro Tag">${svg}</svg>
      <div class="kpis k6" style="margin-top:10px"><div class="kpi"><b>${fmt(avg('kcal'))}</b><span>Ø kcal pro Tag</span></div><div class="kpi"><b>${fmt(avg('p'))} g</b><span>Ø Eiweiß</span></div><div class="kpi"><b>${fmt(avg('kh'))} g</b><span>Ø Kohlenhydrate</span></div><div class="kpi"><b>${fmt(avg('f'))} g</b><span>Ø Fett</span></div><div class="kpi${sfp>10?' bad':''}"><b>${sfd!=null?fmt(sfd,1)+' g':'–'}</b><span>Ø gesättigt${sfp!=null?` · ${fmt(sfp)} % der kcal`:''}</span></div><div class="kpi"><b>${fmt(avg('bal'))} g</b><span>Ø Ballaststoffe</span></div></div>
      <p class="cap" style="margin-top:8px">Durchschnitt über ${L.length} erfasste Tage (ohne heute). Einzelne Tage über oder unter dem Ziel sind normal – der Schnitt zählt.</p></div>
    <div class="card s7"><h2>Gewicht<span class="cap">Punkte: Messung · Linie: Trend</span></h2>${wsvg?`<svg class="chart" viewBox="0 0 ${W2} ${H2}" role="img" aria-label="Gewichtsverlauf">${wsvg}</svg>`:'<div class="empty">Noch zu wenige Messungen. Trag dein Gewicht unter „Tag“ ein – am besten morgens.</div>'}
      ${bdV?`<p class="cap" style="margin-top:8px">Bauchumfang <b style="color:var(--ink)">${fmt(bdV.last.bauch,1)} cm</b> · ${sgn(bdV.cm,1)} cm in ${bdV.tage} Tagen.${dkg!=null&&Math.abs(dkg)<0.4&&bdV.cm<=-1?' Die Waage steht, der Bauch wird schmaler – das spricht für weniger Fett bei gleichem Gewicht.':''}</p>`:'<p class="cap" style="margin-top:8px">Tipp: einmal pro Woche den Bauchumfang auf Nabelhöhe messen (unter „Tag“). Er zeigt Fortschritt auch dann, wenn die Waage steht.</p>'}</div>
    <div class="card s5 stack"><h2>Bedarf & Bilanz</h2>
      ${td.v?`<div><div class="cap">Dein Tagesbedarf · ${td.src==='Formel'?'Startwert aus dem Profil':td.src}</div><div style="font-family:var(--mono);font-size:28px;font-weight:700">${fmt(td.v)} kcal</div>
        <div class="cap">${td.sport?`${fmt(td.base)} ohne Sport + Ø ${fmt(td.sport)} Sport. `:''}${td.roh?`Aus ${td.logged} vollständig erfassten Tagen (Ø ${fmt(td.avg)} kcal) und ${sgn(td.wk,2)} kg pro Woche auf der Waage.`:''}</div>
        ${td.roh&&td.c<.99?`<div class="conf" role="img" aria-label="Sicherheit ${Math.round(td.c*100)} %"><i style="width:${Math.round(td.c*100)}%"></i></div><div class="cap">Zu ${Math.round(td.c*100)} % gemessen, der Rest ist noch Formel – nach 3 Wochen mit Einträgen und Gewicht zählt nur noch die Messung.</div>`:''}</div>`:''}
      ${td.need?`<div class="note">${esc(td.need)} Bisher: ${td.logged} ${td.logged===1?'Tag':'Tage'}${td.part?` (dazu ${td.part} unvollständige)`:''}, ${td.nW} Messungen.${td.v?'':' Für einen Startwert brauche ich dein Profil unter „Ziele“ und ein Gewicht.'}</div>`:''}
      ${bl?`<div class="bl"><div class="cap">Bilanz der letzten 7 Tage · ${bl.n} vollständig erfasst</div><div class="big2">${sgn(bl.d)} kcal pro Tag</div>
        <div class="cap">${plan?`Plan ${sgn(plan)}. `:''}Das entspricht rechnerisch ${sgn(bl.d*7/7700,2)} kg pro Woche${bl.kg!=null?` – die Waage zeigt im Trend ${sgn(bl.kg,1)} kg`:''}.</div></div>`:''}
      ${rec?`<div class="ci"><div class="cap">${due?'<b>Wöchentlicher Check-in</b> · ':''}Vorschlag für „${{aufbau:'Aufbau',halten:'Halten',ab:'Abnehmen'}[D.set.phase.art]}“ (Basis: ${rec.src})</div><div class="big">${fmt(rec.kcal)} kcal</div>
        <div class="cap">Eiweiß ${rec.p} g · Kohlenhydrate ${rec.kh} g · Fett ${rec.f} g${SPF()?' · an Tagen ohne Sport, Sport kommt obendrauf':''}</div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" data-apply="1">Übernehmen</button><button class="btn" data-keep="1">Ziele behalten</button></div>
        ${ci?`<div class="cap">Letzter Check-in: ${kDate(ci.datum).toLocaleDateString('de-DE')} (${esc(ci.was)})</div>`:''}</div>`:''}
      <p class="cap">Der Bedarf ist eine Schätzung aus deinen eigenen Daten. Tage mit sehr wenig Einträgen gelten als unvollständig und zählen nicht mit.</p></div>
    ${L.length?microCard(L.map(x=>x.k),'Mikronährstoffe',`Ø pro Tag · ${L.length} erfasste ${L.length===1?'Tag':'Tage'}`,null,rng===7?'in dieser Woche':'in diesem Zeitraum'):''}
   </div>`;
}
function vFoods(el){
  const own=live('foods').sort((a,b)=>a.name.localeCompare(b.name,'de')), rec=live('recipes').sort((a,b)=>a.name.localeCompare(b.name,'de'));
  const L=foodTab==='eigen'?own.map(f=>`<div class="li"><div><div class="n">${esc(f.name)}${f.marke?` <span class="cap">· ${esc(f.marke)}</span>`:''}</div><div class="s">${fmt(f.je100.kcal)} kcal · P ${fmt(f.je100.p,1)} · KH ${fmt(f.je100.kh,1)} · F ${fmt(f.je100.f,1)} je 100 g${f.ean?' · EAN '+esc(f.ean):''}</div></div><button class="btn sm" data-fedit="${f.id}">Bearbeiten</button><button class="x" data-fdel="${f.id}" aria-label="${esc(f.name)} löschen">×</button></div>`)
    :foodTab==='rezepte'?rec.map(r=>{ const f=recipeFood(r), pg=f.portionen[0].g, n=scale(f.je100,pg); return `<div class="li"><div><div class="n">${esc(r.name)}</div><div class="s">${(r.zutaten||[]).length} Zutaten · ${r.portionen||1} Portionen à ${fmt(pg)} g · ${fmt(n.kcal)} kcal je Portion</div></div><button class="btn sm" data-redit="${r.id}">Bearbeiten</button><button class="x" data-rdel="${r.id}" aria-label="${esc(r.name)} löschen">×</button></div>`; })
    :foodTab==='bls'?[]
    :STD.map(f=>`<div class="li"><div><div class="n">${esc(f.name)}</div><div class="s">${fmt(f.je100.kcal)} kcal · P ${fmt(f.je100.p,1)} · KH ${fmt(f.je100.kh,1)} · F ${fmt(f.je100.f,1)} je 100 g</div></div><button class="btn sm" data-finfo="${f.id}">Nährwerte</button><button class="btn sm" data-fcopy="${f.id}">Anpassen</button></div>`);
  el.innerHTML=`<div class="dayhead"><div class="chips">${[['eigen',`Eigene (${own.length})`],['rezepte',`Rezepte (${rec.length})`],['std',`Grundliste (${STD.length})`],...(BLS?[['bls',`BLS (${BLS.length.toLocaleString('de-DE')})`]]:[])].map(([k,l])=>`<button class="chip${foodTab===k?' on':''}" data-ftab="${k}">${l}</button>`).join('')}</div>
    <span style="margin-left:auto"></span><button class="btn pri" data-fnew="1">+ Lebensmittel</button></div>
    <div class="card">${foodTab==='bls'?`<div class="srch" style="margin-bottom:10px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg><input class="in" id="fq" type="search" placeholder="Im BLS suchen, z. B. linse gekocht" value="${esc(fq)}" autocomplete="off" aria-label="Im BLS suchen"></div><p class="cap" style="margin-bottom:10px">Bis zu 100 Treffer – mehrere Wörter grenzen ein („reis gekocht“). Quelle: ${BLS_SRC}</p>`:''}${foodTab==='std'?`<p class="cap" style="margin-bottom:10px">Gerundete Standardwerte mit üblichen Portionen.${BLS?' Vitamine und Mineralstoffe kommen aus dem passenden BLS-Eintrag.':''} „Anpassen“ legt eine eigene Kopie an, z. B. mit den Werten deiner Packung.</p>`:''}
    ${foodTab==='rezepte'&&!rec.length?'<div class="empty">Noch keine Rezepte. Leg beim Eintragen mehrere Zutaten auf den Teller und tippe „Als Rezept speichern“ – oder in der Zeitleiste bei einer Mahlzeit ⋯ → „Als Rezept speichern“.</div>':''}
    ${foodTab==='eigen'&&!own.length?'<div class="empty">Noch keine eigenen Lebensmittel. Für Markenprodukte: Werte von der Packung abtippen, mit Barcode-Nummer – beim nächsten Mal findest du sie per Nummer sofort.</div>':''}
    ${foodTab==='bls'?`<div id="flist">${blsList()}</div>`:L.length?`<div class="lst">${L.join('')}</div>`:''}</div>`;
}
function blsList(){ const R=search(fq,'bls',100);
  return R.length?`<div class="lst">${R.map(f=>`<button class="li lib" data-finfo="${f.id}"><div><div class="n">${esc(f.name)}</div><div class="s">${fmt(f.je100.kcal)} kcal · P ${fmt(f.je100.p,1)} · KH ${fmt(f.je100.kh,1)} · F ${fmt(f.je100.f,1)} je 100 g</div></div><span class="cap">Nährwerte ›</span></button>`).join('')}</div>`:'<div class="empty">Nichts gefunden.</div>'; }
function vZiele(el){ const s=D.set, p=s.profil, g=s.ziele, rec=recommend(), td=tdee(), kg=lastKg(), ph=s.phase, pd=phDelta(ph.art,ph.tempo), pg=prognose(), mk=s.makro||{}, st=stilK(), ab=ph.art==='ab';
  const sel=(k,v,opts)=>`<select class="in" data-prof="${k}" style="width:auto;display:inline-block">${opts.map(([a,b])=>`<option value="${a}"${String(v)===String(a)?' selected':''}>${b}</option>`).join('')}</select>`;
  const dz=v=>String(v).replace('.',','), PHN={aufbau:'Aufbau',halten:'Halten',ab:'Abnehmen'}, mk4=g.p*4+g.kh*4+g.f*9;
  const tps=kg?(ab?[0.25,0.5,0.75,1]:[0.1,0.25,0.5]).map(pc=>{ const v=Math.max(0.05,Math.round(kg*pc/5)/20); return `<button class="chip${Math.abs(v-ph.tempo)<.02?' on':''}" data-tp="${v}">${dz(pc)} % · ${fmt(v,2)} kg</button>`; }).join(''):'';
  el.innerHTML=`<div class="grid">
    <div class="card s12 stack"><h2>Phase</h2><div class="opts">${[['aufbau','Aufbau','Muskeln aufbauen, leichter Überschuss'],['halten','Halten','Gewicht stabil halten'],['ab','Abnehmen','Fett verlieren, Defizit']].map(([k,t,d])=>`<button class="opt${ph.art===k?' on':''}" data-phase="${k}" aria-pressed="${ph.art===k}"><b>${t}</b><span>${d}</span></button>`).join('')}</div>
      ${ph.art!=='halten'?`<div class="sent">Tempo: <input class="in" data-tempo="1" inputmode="decimal" value="${dz(ph.tempo)}" aria-label="Tempo in kg pro Woche"> kg pro Woche</div>
        ${tps?`<div class="chips">${tps}<span class="cap" style="align-self:center">vom Körpergewicht pro Woche</span></div>`:''}
        <div class="cap">${ab?'Gängig sind 0,5–1 % pro Woche. Je schlanker du schon bist, desto langsamer – das schont die Muskeln.':'Für den Aufbau reichen 0,1–0,25 % pro Woche, mehr wird vor allem Fett.'}</div>
        <div class="sent">Zielgewicht: <input class="in" data-zielkg="1" inputmode="decimal" value="${ph.zielKg?dz(ph.zielKg):''}" placeholder="–" aria-label="Zielgewicht in kg"> kg <span class="cap">${pg?(pg.done?'– erreicht.':`– bei diesem Tempo etwa am ${kDate(pg.datum).toLocaleDateString('de-DE')} (${fmt(pg.w)} Wochen)`):'(optional, für die Prognose)'}</span></div>`:''}
      <div class="note">${pd?`${pd<0?'Defizit':'Überschuss'} <b>${fmt(Math.abs(pd))} kcal pro Tag</b>${td.v?` – das sind ${Math.round(Math.abs(pd)/td.v*100)} % deines Bedarfs (${fmt(td.v)} kcal)`:''}. `:'Kein Zu- oder Abschlag. '}Phase oder Tempo ändern verschiebt das Kalorienziel sofort; Eiweiß und Fett bleiben, die Kohlenhydrate gleichen aus. Aktuell: <b>${fmt(g.kcal)} kcal</b>${SPF()?' an Tagen ohne Sport':''}.</div>
      ${rec&&rec.warn.length?`<div class="note warn">${rec.warn.map(esc).join(' ')}</div>`:''}
      <div class="cap">Seit ${kDate(ph.ab).toLocaleDateString('de-DE')}. Ein Wechsel kommt erst in den Verlauf, wenn die Phase mindestens 24 Stunden lief – kurz hin- und herschalten ändert das Datum nicht.</div></div>
    <div class="card s12 stack"><h2>Makroverteilung<span class="cap">für den Vorschlag</span></h2>
      <div class="opts o4">${Object.entries(STIL).map(([k,v])=>`<button class="opt${st===k?' on':''}" data-stil="${k}" aria-pressed="${st===k}"><b>${v.t}</b><span>${v.d}</span></button>`).join('')}</div>
      <div class="sent">Eiweiß: <input class="in" data-pkg="1" inputmode="decimal" value="${mk.pkg?dz(mk.pkg):''}" placeholder="${dz(pStd())}" aria-label="Eiweiß in Gramm je Kilogramm Körpergewicht"> g je kg Körpergewicht <span class="cap">(leer = ${dz(pStd())} für „${PHN[ph.art]}“)</span></div>
      ${rec?`<div class="ci"><div class="cap">Vorschlag · Bedarf ${rec.src==='Formel'?'aus dem Profil':rec.src}: ${fmt(rec.base)} kcal${td.sport?' ohne Sport':''}${rec.delta?` ${sgn(rec.delta)} für „${PHN[ph.art]}“`:''}</div><div class="big">${fmt(rec.kcal)} kcal</div>
        <div class="cap">Eiweiß <b>${rec.p} g</b> (${dz(rec.pk)} g/kg) · Fett <b>${rec.f} g</b> (${rec.fpc} %) · Kohlenhydrate <b>${rec.kh} g</b> · davon gesättigt höchstens ${rec.sfa} g · Ballaststoffe mindestens ${rec.bal} g</div>
        <button class="btn pri" data-apply="1" style="align-self:flex-start">Als Tagesziele übernehmen</button></div>`
        :'<div class="note">Für einen Vorschlag brauche ich dein Profil (unten) und mindestens ein Gewicht unter „Tag“.</div>'}
      <p class="src">Eiweiß: 1,2–1,6 g/kg reichen allgemein, 1,6–2,2 g/kg mit Krafttraining, im Defizit bei Trainierten auch mehr – am besten auf mindestens drei eiweißreiche Mahlzeiten verteilt. Wie sich der Rest auf Kohlenhydrate und Fett verteilt, ist bei gleichen Kalorien und gleichem Eiweiß vor allem Geschmackssache (ISSN-Positionspapiere 2017/2026). Fett rund 30 % der Energie, gesättigte Fettsäuren höchstens 10 %, Ballaststoffe mindestens 30 g am Tag (DGE). Fett fällt im Vorschlag nie unter 0,6 g je kg.</p></div>
    <div class="card s6 stack"><h2>Tagesziele</h2>
      <div class="form">${[['kcal','Kalorien','kcal'],['p','Eiweiß','g'],['kh','Kohlenhydrate','g'],['f','Fett','g'],['sfa','davon gesättigt, höchstens','g'],['bal','Ballaststoffe','g'],['wasser','Wasser','ml']].map(([k,l,u])=>`<label class="lbl w2">${l} (${u})<input class="in mono" inputmode="numeric" data-goal="${k}" value="${k==='sfa'?(+g.sfa>0?g.sfa:''):g[k]??''}"${k==='sfa'?` placeholder="${sfaMax()} (10 % der kcal)"`:''}></label>`).join('')}</div>
      <div class="lbl">Trink-Knöpfe unter „Tag“ (ml)</div>
      <div class="chips tkn">${trinkKn().map((v,i)=>`<span class="bchip">${fMl(v)}<button class="x" data-tkrm="${v}" aria-label="Knopf ${fMl(v)} entfernen">×</button></span>`).join('')}</div>
      <div class="acts" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">${trinkKn().length<TRINK_MAX?`<input class="in mono" id="tkIn" inputmode="numeric" placeholder="ml" style="width:84px" aria-label="Neuer Trink-Knopf in ml"><button class="btn sm" data-tkadd="1">+ Knopf</button>`:`<span class="cap">Höchstens ${TRINK_MAX} Knöpfe.</span>`}<button class="btn sm" data-tkstd="1">Standard</button></div>
      <div class="cap" style="margin-top:-6px">Standard: 250 ml, 500 ml, 750 ml, 1 l. Eigene Mengen gehen unter „Tag“ weiter über das ml-Feld.</div>
      <div class="cap">Aus den Makros ergeben sich ${fmt(mk4)} kcal${Math.abs(mk4-g.kcal)>g.kcal*0.05?` – das weicht vom Kalorienziel (${fmt(g.kcal)}) ab`:''}.${SPF()?' Das Kalorienziel gilt für Tage ohne Sport; verbrannte Kalorien kommen obendrauf.':''}</div></div>
    <div class="card s6 stack"><h2>Profil<span class="cap">für den Startwert</span></h2>
      <div class="sent">Ich bin ${sel('sex',p.sex,[['','–'],['m','männlich'],['w','weiblich']])}, <input class="in" data-prof="alter" inputmode="numeric" value="${p.alter??''}" aria-label="Alter"> Jahre alt, <input class="in" data-prof="cm" inputmode="numeric" value="${p.cm??''}" aria-label="Größe in cm"> cm groß und im Alltag – ohne Sport – ${sel('akt',p.akt,[[1.2,'kaum aktiv'],[1.375,'leicht aktiv'],[1.55,'mäßig aktiv'],[1.725,'sehr aktiv'],[1.9,'extrem aktiv']])}.</div>
      <div class="cap">${mifflin()?`Grundumsatz ${fmt(bmr())} kcal (Mifflin-St Jeor) ${uhrTag()?'+ 10 % – die Bewegung kommt als Tageswert von der Uhr dazu':'× Alltag'} = <b>${fmt(mifflin())} kcal</b> als Startwert. Nach rund drei Wochen ersetzt ihn der gemessene Bedarf aus deinen Einträgen.`:'Für den Startwert brauche ich Profil und mindestens ein Gewicht (unter „Tag“).'}</div>
      <h2 style="margin-top:6px">Sport</h2>
      <div class="sent">Verbrannte Kalorien (z. B. von Garmin) ${sel('sport',s.sport,[[1,'voll'],[0.75,'zu drei Vierteln'],[0.5,'zur Hälfte'],[0,'nicht']])} aufs Tagesziel anrechnen.</div>
      <div class="cap">Der gemessene Bedarf zieht den angerechneten Sport vorher ab – Sport zählt also nicht doppelt, und eine Uhr, die zu viel anzeigt, gleicht sich nach ein paar Wochen von selbst aus. Bis dahin ist „zur Hälfte“ die vorsichtige Wahl.</div>
      ${window.__PI_SYNC?'<button class="btn sm" data-health="1" style="align-self:flex-start">Garmin / Apple Health automatisch übernehmen …</button>':''}
      <h2 style="margin-top:6px">Fasten</h2>
      <label class="sent" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><input type="checkbox" data-fast="on" ${s.fasten.on?'checked':''} style="width:20px;height:20px;accent-color:var(--accent)"> Intervallfasten mit <input class="in" data-fast="h" inputmode="numeric" value="${s.fasten.h}" aria-label="Fastenstunden"> Stunden Pause</label>
      <div class="cap">Zeigt unter „Tag“, wie lange die letzte Mahlzeit her ist und wann dein Essensfenster endet.</div>
      <h2 style="margin-top:6px">Mikronährstoffe</h2>
      <label class="sent" style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-mikro="1" ${s.mikro?'checked':''} style="width:20px;height:20px;accent-color:var(--accent)"> Mikronährstoff-Karte auch unter „Tag“ zeigen</label>
      <div class="cap">Unter „Verlauf“ steht sie immer. Ballaststoffe, Zucker, Salz und gesättigte Fette sind immer zu sehen; Vitamine und Mineralstoffe sind eingeklappt und erscheinen erst, wenn in der Woche für mindestens 70 % der Kalorien Werte vorliegen (BLS 4.0, Referenz nach Geschlecht aus dem Profil).</div></div>
  </div>`;
}


