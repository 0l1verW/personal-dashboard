"use strict";
/* =====================================================================
   WAS ESSEN WIR? – Essenswünsche und ein gemeinsamer Kochtermin pro Woche
   Speicher: localStorage[KEY] = {wuensche, stimmen, termine, zusagen, set}. Sammlungen {id:{…,upd}} führt der Pi pro Eintrag
   zusammen (Sync „liste“). Eindeutigkeit steckt in den Kennungen:
     termine  „w-<Montag>“          → genau ein Termin pro Woche
     stimmen  „<Wunsch>_<Person>“   → ein Herz pro Person und Wunsch
     zusagen  „<Montag>_<Person>“   → eine Antwort pro Person und Woche
   Ob ein Wunsch offen, geplant oder erfüllt ist, wird aus den Terminen gerechnet und nicht gespeichert.
   Eine Woche ohne gespeicherten Termin zeigt Standardtag und Vorschlag; gespeichert wird erst bei einer Änderung.
   ===================================================================== */
const KEY='kochen_v1', APP='kochen', THEME='launcher_theme';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const kurz=(s,n)=>String(s||'').replace(/\s+/g,' ').trim().slice(0,n);

/* ---------- Datum: gerechnet wird mit JJJJ-MM-TT, Wochen heißen nach ihrem Montag ---------- */
const TAGE=['Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag','Sonntag'], MON=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const heute=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'});
const plus=(d,n)=>new Date(Date.parse(d+'T00:00Z')+n*864e5).toISOString().slice(0,10);
const wtag=d=>(new Date(d+'T00:00Z').getUTCDay()+6)%7;
const montag=d=>plus(d,-wtag(d));
const tm=d=>+d.slice(8)+'. '+MON[+d.slice(5,7)-1];

/* ---------- Personen (vom Pi) ---------- */
const DEFP=[{id:'alex',name:'Alex',farbe:'#5B4BE0',owner:true},{id:'sam',name:'Sam',farbe:'#E0673A'},{id:'kim',name:'Kim',farbe:'#2C7BD6'},{id:'robin',name:'Robin',farbe:'#16A85A'}];
const ROLE=window.__PI_ROLE||null;
let PL=DEFP, me=null;
try{ const c=JSON.parse(localStorage.getItem('pd_personen')||'null'); if(c&&c.length) PL=c; me=localStorage.getItem('pd_person'); }catch(e){}
if(ROLE) me=ROLE.pid||null;
const pName=id=>(PL.find(p=>p.id===id)||{}).name||'Niemand';
const av=id=>{ const p=PL.find(x=>x.id===id)||{name:'?'}; return `<span class="av" style="background:${esc(p.farbe||'#7D8597')}" aria-hidden="true">${esc(p.name.charAt(0).toUpperCase())}</span>`; };
const canEdit=()=>!!me&&(!ROLE||(ROLE.tools||{})[APP]==='edit');

/* ---------- Zustand ---------- */
let D, W=montag(heute()), sheet=null;
const COLL=['wuensche','stimmen','termine','zusagen'];
function normalize(x){ x=x&&typeof x==='object'&&!Array.isArray(x)?x:{};
  COLL.forEach(c=>{ if(!x[c]||typeof x[c]!=='object'||Array.isArray(x[c])) x[c]={}; });
  const s=x.set&&typeof x.set==='object'?x.set:{upd:0};
  if(!(s.tag>=0&&s.tag<=6)) s.tag=6;
  if(!/^\d\d:\d\d$/.test(s.zeit||'')) s.zeit='18:00';
  x.set=s; x.savedAt=+x.savedAt||0; return x; }
const live=c=>Object.values(D[c]).filter(x=>x&&!x.del);
function put(c,it){ it.upd=Math.max(Date.now(),((D[c][it.id]||{}).upd||0)+1); D[c][it.id]=it; }
const rm=(c,id)=>put(c,{id,del:true});
let sumT;
function save(){ if(!canEdit()) return; D.savedAt=Date.now(); try{ localStorage.setItem(KEY,JSON.stringify(D)); }catch(e){ toast('Speichern nicht möglich'); }
  clearTimeout(sumT); sumT=setTimeout(pushSum,1200); render(); }
/* Änderung mit „Rückgängig“: merkt sich den Eintrag davor */
function mitUndo(text,c,id,tun){ const alt=D[c][id]?JSON.parse(JSON.stringify(D[c][id])):null; tun(); save();
  toast(text,()=>{ if(alt) put(c,alt); else rm(c,id); save(); }); }

/* ---------- Termine und Zuständigkeit ---------- */
const gespeichert=w=>{ const t=D.termine['w-'+w]; return t&&!t.del?t:null; };
/* Vorschlag: wer am längsten nicht dran war; wer noch nie dran war, zuerst, in der Reihenfolge der Personenliste.
   Ausgefallene Termine zählen nicht. Für spätere Wochen zählen die Vorschläge der Wochen dazwischen mit. */
function dran(w){ const L={}, T=live('termine').filter(t=>t.woche<w&&t.status!=='ausgefallen'&&t.koch).sort((a,b)=>a.woche<b.woche?-1:1), h=montag(heute());
  T.filter(t=>t.woche<h).forEach(t=>{ L[t.koch]=t.woche; });
  for(let v=h;v<w;v=plus(v,7)){ const g=gespeichert(v); if(g&&g.status==='ausgefallen') continue; L[g?g.koch:naechste(L)]=v; }
  return L; }
function naechste(L){ let b=null; PL.forEach(p=>{ if(!b||(L[p.id]||'')<(L[b]||'')) b=p.id; }); return b; }
function termin(w){ return gespeichert(w)||{id:'w-'+w,woche:w,datum:plus(w,D.set.tag),zeit:D.set.zeit,koch:naechste(dran(w)),wunsch:'',gericht:'',status:'geplant',neu:1}; }
function setTermin(w,f){ const t={...termin(w),...f}; delete t.neu; put('termine',t); }
const wunschVon=t=>{ const x=t.wunsch&&D.wuensche[t.wunsch]; return x&&!x.del?x:null; };
const gericht=t=>(wunschVon(t)||t).gericht||'';

/* ---------- Wünsche ---------- */
function offen(){ const weg=new Set(live('termine').filter(t=>t.status!=='ausgefallen'&&t.wunsch).map(t=>t.wunsch));
  return live('wuensche').filter(x=>!weg.has(x.id)).sort((a,b)=>herzen(b.id).length-herzen(a.id).length||a.erst-b.erst); }
const herzen=id=>live('stimmen').filter(s=>s.w===id&&PL.some(p=>p.id===s.p));
const hz=n=>n+(n===1?' Herz':' Herzen');
/* Links nur mit http/https, alles andere bleibt Text */
const notiz=s=>String(s||'').split(/(https?:\/\/[^\s<>"']+)/i).map((x,i)=>{ if(i%2) try{ const u=new URL(x); return `<a href="${esc(u.href)}" target="_blank" rel="noopener noreferrer">${esc(u.hostname.replace(/^www\./,''))}</a>`; }catch(e){} return esc(x); }).join('');

/* ---------- Anzeige ---------- */
const STIFT='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 20l1-5L16 4l4 4L9 19z"/></svg>';
const HERZ='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C5 15.5 3 12 3 8.7A4.7 4.7 0 0 1 12 6.7 4.7 4.7 0 0 1 21 8.7c0 3.3-2 6.8-9 11.8z"/></svg>';
const wochenName=()=>{ const n=Math.round((Date.parse(W)-Date.parse(montag(heute())))/6048e5); return n===0?'Diese Woche':n===1?'Nächste Woche':n===-1?'Letzte Woche':n>0?`In ${n} Wochen`:`Vor ${-n} Wochen`; };
function render(){ if(!D) return;
  $('wer').hidden=!!me; $('main').hidden=!me;
  if(!me){ $('wer').innerHTML='<h2>Wer bist du?</h2>'+PL.map(p=>`<button class="wahl" data-ich="${esc(p.id)}">${av(p.id)}<span>${esc(p.name)}</span></button>`).join(''); return; }
  $('neu').hidden=!canEdit(); renderWoche(); renderListe(); }
function renderWoche(){ const ed=canEdit(), t=termin(W), so=plus(W,6), g=gericht(t), wu=wunschVon(t), ich=t.koch===me;
  const war=t.neu&&W<montag(heute()), aus=t.status==='ausgefallen', fertig=t.status==='gekocht';
  let h=`<div class="wn"><button class="ibtn" data-w="-7" aria-label="Woche zurück">‹</button><div><h2>${wochenName()}</h2><div class="mt">${W.slice(0,7)===so.slice(0,7)?+W.slice(8)+'.':tm(W)} bis ${tm(so)}</div></div><button class="ibtn" data-w="7" aria-label="Woche vor"${W>=plus(montag(heute()),364)?' disabled':''}>›</button></div><div class="card">`;
  if(war) h+='<p class="empty">In dieser Woche war kein Termin eingetragen.</p>';
  else if(aus) h+=`<p class="wann">${TAGE[wtag(t.datum)]}, ${tm(t.datum)}</p><p class="ger leer">Fällt diese Woche aus</p>${ed?'<div class="akt"><button class="btn" data-statt>Findet doch statt</button></div>':''}`;
  else {
    h+=`<p class="wann">${TAGE[wtag(t.datum)]}, ${tm(t.datum)} · ${esc(t.zeit)} Uhr</p>`
      +(g?`<p class="ger">${esc(g)}</p>`:`<p class="ger leer">${ich?'Du suchst':esc(pName(t.koch))+' sucht'} noch ein Gericht aus</p>`)
      +(wu&&wu.notiz?`<p class="no">${notiz(wu.notiz)}</p>`:'')+(wu?`<p class="mt">Gewünscht von ${wu.von===me?'dir':esc(pName(wu.von))}</p>`:'')
      +`<div class="koch">${av(t.koch)}<span>${ich?'Du '+(fertig?'hast gekocht':'kochst'):esc(pName(t.koch))+(fertig?' hat gekocht':' kocht')}</span>${ed&&!fertig?'<button class="lk" data-koch>Tauschen</button>':''}</div>`;
    if(ed) h+='<div class="akt">'+(fertig?'<button class="btn" data-offen>Doch nicht gekocht</button>'
      :(!g?'<button class="btn pri" data-gericht>Gericht aussuchen</button>':t.datum<=heute()?'<button class="btn pri" data-gekocht>Ist gekocht</button>':'')+(g?'<button class="btn" data-gericht>Gericht ändern</button>':'')+'<button class="btn" data-termin>Termin ändern</button>')+'</div>';
    const Z=a=>PL.filter(p=>((D.zusagen[W+'_'+p.id]||{}).del?undefined:(D.zusagen[W+'_'+p.id]||{}).antwort)===a), n=L=>L.map(p=>p.id===me?'du':esc(p.name)).join(', ')||'–', mein=Z('ja').some(p=>p.id===me)?'ja':Z('nein').some(p=>p.id===me)?'nein':'';
    h+=`<div class="zus">${ed&&!fertig?`<div class="akt"><button class="btn" data-zu="ja" aria-pressed="${mein==='ja'}">Bin dabei</button><button class="btn" data-zu="nein" aria-pressed="${mein==='nein'}">Nicht dabei</button></div>`:''}
      <dl><dt>Dabei</dt><dd>${n(Z('ja'))}</dd><dt>Nicht dabei</dt><dd>${n(Z('nein'))}</dd><dt>Noch offen</dt><dd>${n(Z(undefined))}</dd></dl></div>`; }
  $('woche').innerHTML=h+'</div>'; }
function renderListe(){ const L=offen(), ed=canEdit();
  $('liste').innerHTML=L.length?'<ul class="card">'+L.map(x=>{ const H=herzen(x.id), mein=H.some(s=>s.p===me);
    return `<li class="wi"><div><b>${esc(x.gericht)}</b>${x.notiz?`<div class="no">${notiz(x.notiz)}</div>`:''}<div class="mt">von ${x.von===me?'dir':esc(pName(x.von))}</div></div>`
      +(ed&&x.von===me?`<button class="mb" data-edit="${esc(x.id)}" aria-label="${esc(x.gericht)} ändern">${STIFT}</button>`:'')
      +`<button class="hz" data-herz="${esc(x.id)}" aria-pressed="${mein}" aria-label="Herz für ${esc(x.gericht)}, bisher ${H.length}"${ed?'':' disabled'}>${HERZ}${H.length||''}</button></li>`; }).join('')+'</ul>'
    :'<p class="card empty">Noch keine Wünsche. Worauf hast du Lust?</p>'; }

/* ---------- Blätter ---------- */
let vorher=null;
function blatt(s){ if(!sheet) vorher=document.activeElement; sheet=s; const t=termin(W); let T='', h='';
  if(s.m==='gericht'){ T='Was gibt es?'; const L=offen(), cur=gericht(t);
    h=`<form data-form="frei" class="zl"><input class="in" id="fG" maxlength="80" placeholder="Eigenes Gericht" aria-label="Eigenes Gericht"><button class="btn pri">Nehmen</button></form>
      <label>${L.length?'Oder aus den Wünschen':'Gerade sind keine Wünsche offen.'}</label>`
      +L.map(x=>`<button class="wahl" data-nimm="${esc(x.id)}"><span>${esc(x.gericht)}<small>von ${esc(pName(x.von))}</small></span>${herzen(x.id).length?`<small>${hz(herzen(x.id).length)}</small>`:''}</button>`).join('')
      +(cur?'<button class="wahl" data-nimm=""><span>Noch offen lassen</span></button>':''); }
  if(s.m==='koch'){ T='Wer kocht?'; const L=dran(W), v=naechste(L);
    h=PL.map(p=>`<button class="wahl" data-kocht="${esc(p.id)}" aria-pressed="${p.id===t.koch}">${av(p.id)}<span>${esc(p.name)}<small>${p.id===v?'Vorschlag · ':''}${L[p.id]?'zuletzt Woche ab '+tm(L[p.id]):'war noch nie dran'}</small></span></button>`).join(''); }
  if(s.m==='termin'){ T='Termin ändern'; s.d=s.d||t.datum;
    h=`<form data-form="termin"><label>Tag</label><div class="tage">${TAGE.map((n,i)=>{ const d=plus(W,i); return `<button type="button" class="btn" data-tag="${d}" aria-pressed="${d===s.d}" aria-label="${n}, ${tm(d)}">${n.slice(0,2)}<small>${+d.slice(8)}.</small></button>`; }).join('')}</div>
      <label for="tZ">Uhrzeit</label><input class="in" type="time" id="tZ" value="${esc(t.zeit)}" required>
      <label class="ck"><input type="checkbox" id="tS">Ab jetzt immer an diesem Tag</label>
      <div class="akt"><button class="btn pri">Speichern</button><button type="button" class="btn dng" data-aus>Fällt diese Woche aus</button></div></form>`; }
  if(s.m==='wunsch'){ T='Wunsch ändern'; const x=D.wuensche[s.id];
    h=`<form data-form="wunsch"><label for="wG">Gericht</label><input class="in" id="wG" maxlength="80" value="${esc(x.gericht)}" required><label for="wN">Notiz oder Rezeptlink</label><input class="in" id="wN" maxlength="300" value="${esc(x.notiz)}">
      <div class="akt"><button class="btn pri">Speichern</button><button type="button" class="btn dng" data-del>Löschen</button></div></form>`; }
  $('dlg').innerHTML=`<div class="dh"><h3 id="dlgT">${T}</h3><button class="x" data-zu-blatt aria-label="Schließen">×</button></div>`+h; $('ov').classList.add('show'); $('dlg').querySelector('.x').focus(); }
function zu(){ sheet=null; $('ov').classList.remove('show'); if(vorher&&vorher.isConnected) vorher.focus(); vorher=null; }
let toastT;
function toast(m,undo){ const t=$('toast'); t.innerHTML=esc(m)+(undo?'<button>Rückgängig</button>':''); t.classList.add('show'); clearTimeout(toastT);
  if(undo) t.querySelector('button').onclick=()=>{ undo(); t.classList.remove('show'); };
  toastT=setTimeout(()=>t.classList.remove('show'),undo?6000:2600); }

/* ---------- Bedienung ---------- */
document.addEventListener('click',e=>{ if(e.target.id==='ov') return zu();
  const b=e.target.closest('button'); if(!b) return; const d=b.dataset;
  if('zuBlatt' in d) return zu();
  if(d.ich){ document.cookie='pd_person='+encodeURIComponent(d.ich)+';path=/;max-age=315360000;SameSite=Lax'; try{ localStorage.setItem('pd_person',d.ich); }catch(_){} location.reload(); return; }
  if(d.w){ W=plus(W,+d.w); return render(); }
  if(b.id==='nM'){ $('nN').hidden=false; b.hidden=true; $('nN').focus(); return; }
  if(!canEdit()) return;
  if(d.herz){ const id=d.herz+'_'+me, s=D.stimmen[id]; if(s&&!s.del) rm('stimmen',id); else put('stimmen',{id,w:d.herz,p:me}); save();
    const n=[...document.querySelectorAll('[data-herz]')].find(x=>x.dataset.herz===d.herz); if(n) n.focus({preventScroll:true}); return; }
  if(d.zu){ const id=W+'_'+me, z=D.zusagen[id]; if(z&&!z.del&&z.antwort===d.zu) rm('zusagen',id); else put('zusagen',{id,woche:W,p:me,antwort:d.zu}); return save(); }
  if('gericht' in d) return blatt({m:'gericht'});
  if('koch' in d) return blatt({m:'koch'});
  if('termin' in d) return blatt({m:'termin'});
  if(d.edit) return blatt({m:'wunsch',id:d.edit});
  if('nimm' in d){ const x=D.wuensche[d.nimm]; zu(); return nimm(x&&!x.del?x.id:'',x&&!x.del?x.gericht:''); }
  if(d.kocht){ setTermin(W,{koch:d.kocht}); zu(); return save(); }
  if(d.tag){ sheet.d=d.tag; document.querySelectorAll('[data-tag]').forEach(x=>x.setAttribute('aria-pressed',x===b)); return; }
  if('aus' in d){ zu(); return mitUndo('Fällt diese Woche aus','termine','w-'+W,()=>setTermin(W,{status:'ausgefallen',wunsch:'',gericht:''})); }
  if('statt' in d){ setTermin(W,{status:'geplant'}); return save(); }
  if('gekocht' in d) return mitUndo('Guten Appetit!','termine','w-'+W,()=>setTermin(W,{status:'gekocht'}));
  if('offen' in d){ setTermin(W,{status:'geplant'}); return save(); }
  if('del' in d){ const id=sheet.id; zu(); return mitUndo('Wunsch gelöscht','wuensche',id,()=>rm('wuensche',id)); } });
function nimm(id,g){ setTermin(W,{wunsch:id,gericht:g}); save(); }
document.addEventListener('submit',e=>{ e.preventDefault(); if(!canEdit()) return; const f=e.target.dataset.form;
  if(e.target.id==='neu'){ const g=kurz($('nG').value,80); if(!g) return $('nG').focus();
    if(offen().some(x=>x.gericht.toLowerCase()===g.toLowerCase())) return toast('Das wünscht sich schon jemand. Gib dem Wunsch ein Herz.');
    put('wuensche',{id:'g'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),gericht:g,notiz:kurz($('nN').value,300),von:me,erst:Date.now()});
    e.target.reset(); $('nN').hidden=true; $('nM').hidden=false; $('nG').blur(); save(); return toast('Wunsch eingetragen'); }
  if(f==='frei'){ const g=kurz($('fG').value,80); if(!g) return $('fG').focus(); zu(); return nimm('',g); }
  if(f==='termin'){ const z=$('tZ').value; if(!/^\d\d:\d\d/.test(z)) return; const imm=$('tS').checked; setTermin(W,{datum:sheet.d,zeit:z.slice(0,5)});
    if(imm) D.set={tag:wtag(sheet.d),zeit:z.slice(0,5),upd:Date.now()}; zu(); return save(); }
  if(f==='wunsch'){ const x=D.wuensche[sheet.id], g=kurz($('wG').value,80); if(!g) return $('wG').focus(); if(x&&!x.del&&x.von===me){ put('wuensche',{...x,gericht:g,notiz:kurz($('wN').value,300)}); } zu(); return save(); } });
document.addEventListener('keydown',e=>{ if(!sheet) return; if(e.key==='Escape') return zu();
  if(e.key==='Tab'){ const F=[...$('dlg').querySelectorAll('button,input')], a=F[0], z=F[F.length-1];
    if(e.shiftKey&&document.activeElement===a){ e.preventDefault(); z.focus(); } else if(!e.shiftKey&&document.activeElement===z){ e.preventDefault(); a.focus(); } } });

/* ---------- Kachel auf der Startseite und Eintrag im Kalender ---------- */
function sumObj(){ const w=montag(heute()), t=termin(w), g=gericht(t), aus=t.status==='ausgefallen', wann=TAGE[wtag(t.datum)].slice(0,2)+' '+t.zeit;
  const K=[t,termin(plus(w,7))].filter(x=>x.status==='geplant').map(x=>({t:'Familienessen'+(gericht(x)?': '+gericht(x):''),datum:x.datum,due:new Date(x.datum+'T'+x.zeit).getTime(),sub:pName(x.koch)+' kocht'}));
  return {v:1,savedAt:Date.now(),bis:new Date(plus(w,7)+'T00:00').getTime(),termine:K,
    zeilen:[{t:aus?'Fällt diese Woche aus':g||'Noch kein Gericht',sub:aus?'':t.status==='gekocht'?'gekocht':wann+' · '+pName(t.koch)}].concat(offen().slice(0,2).map(x=>({t:x.gericht,sub:'Wunsch'+(herzen(x.id).length?' · '+hz(herzen(x.id).length):'')})))}; }
window.__dashSum=()=>{ try{ return D?sumObj():null; }catch(e){ return null; } };
function pushSum(){ if(!window.__PI_SYNC||!canEdit()) return; fetch('/api/sum_'+APP,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(sumObj())}).catch(()=>{}); }

(function init(){
  let x=null; try{ const th=localStorage.getItem(THEME); if(th==='dark'||th==='light') document.documentElement.setAttribute('data-theme',th); x=JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){}
  if(!me&&!ROLE) me=PL[0].id;   // ohne Pi (Datei direkt geöffnet)
  D=normalize(x); render(); sumT=setTimeout(pushSum,1500);
  if(window.__PI_SYNC){ $('homeBtn').hidden=false;
    fetch('/api/personen').then(r=>r.ok?r.json():null).then(p=>{ if(p&&p.list&&p.list.length){ PL=p.list; try{ localStorage.setItem('pd_personen',JSON.stringify(PL)); }catch(_){} render(); } }).catch(()=>{}); }
  $('themeBtn').onclick=()=>{ const th=document.documentElement.getAttribute('data-theme')==='dark'?'light':'dark'; document.documentElement.setAttribute('data-theme',th); try{ localStorage.setItem(THEME,th); }catch(e){} };
  if(location.hash==='#neu'){ history.replaceState(null,'',location.pathname); setTimeout(()=>$('nG').focus(),100); }
  /* Änderungen anderer Geräte (sync.js meldet sie als storage-Ereignis). Offene Blätter bleiben stehen. */
  window.addEventListener('storage',e=>{ if(e.key!==KEY||!e.newValue) return; try{ D=normalize(JSON.parse(e.newValue)); }catch(_){ return; } render(); clearTimeout(sumT); sumT=setTimeout(pushSum,1200); });
  let tag=heute(); document.addEventListener('visibilitychange',()=>{ if(document.visibilityState!=='visible'||tag===heute()) return; if(W===montag(tag)) W=montag(heute()); tag=heute(); render(); });
})();
