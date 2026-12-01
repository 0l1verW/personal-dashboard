/* Geburtstage – plant WhatsApp-Geburtstagsgrüße für ein Jahr und erzeugt die Liste für einen iPhone-Kurzbefehl.
   Speicher: localStorage[KEY] = {v, savedAt, cc, defTime, defTpl, tpls[], people[]}. Sync „ganz“: der neueste Stand gewinnt.
   Person: {id, name, phone, bd:'TT.MM.' | 'TT.MM.JJJJ', hour:0–23, tpl:<Vorlagen-ID>|'custom', custom, on}
   Export-Zeile (Vertrag mit dem Kurzbefehl): Datum;Uhrzeit;Name;Telefon;Nachricht;Link
     Datum TT.MM.JJJJ des nächsten Geburtstags, Uhrzeit HH:00 – der Kurzbefehl sucht Zeilen, die mit „dd.MM.yyyy;HH“ beginnen,
     und öffnet das letzte Feld (whatsapp://send?phone=…&text=…). Nachricht ohne ; und Zeilenumbruch, nur zum Lesen. */
'use strict';
const KEY='geburtstage_v1', APP='geburtstage', THEME='launcher_theme';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const pad=n=>String(n).padStart(2,'0');
const MON=['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];
const ROLE=window.__PI_ROLE||null;
const canEdit=()=>!ROLE||(ROLE.tools&&ROLE.tools[APP]==='edit');

/* ---------- Zustand ---------- */
let D, tab='personen', lastTA=null;
const DEFTPL=()=>[
  {id:'t1',name:'Herzlich',text:'Alles Liebe zum Geburtstag, {vorname}! 🎉 Ich wünsche dir ein wunderbares neues Lebensjahr.'},
  {id:'t2',name:'Kurz',text:'Happy Birthday, {vorname}! 🥳'},
  {id:'t3',name:'Familie',text:'Hallo {vorname}, herzlichen Glückwunsch zum {alter}. Geburtstag! Wir feiern bald nach. ❤️'},
  {id:'t4',name:'Kollegen',text:'Hallo {vorname}, alles Gute zum Geburtstag und einen entspannten Tag!'}];
function normalize(x){ x=x&&typeof x==='object'&&!Array.isArray(x)?x:{};
  if(!Array.isArray(x.tpls)||!x.tpls.length) x.tpls=DEFTPL();
  x.tpls=x.tpls.filter(t=>t&&t.id).map(t=>({id:String(t.id),name:String(t.name||''),text:String(t.text||'')}));
  if(!x.tpls.length) x.tpls=DEFTPL();
  if(!Array.isArray(x.people)) x.people=[];
  x.people=x.people.filter(p=>p&&p.id).map(p=>({id:String(p.id),name:String(p.name||''),phone:String(p.phone||''),bd:String(p.bd||''),
    hour:Math.min(23,Math.max(0,parseInt(p.hour,10)||0)),tpl:String(p.tpl||'t1'),custom:String(p.custom||''),on:p.on!==false}));
  x.cc=String(x.cc||'49').replace(/\D/g,'')||'49';
  x.defTime=x.defTime==null?9:Math.min(23,Math.max(0,parseInt(x.defTime,10)||0));
  if(!x.tpls.some(t=>t.id===x.defTpl)) x.defTpl=x.tpls[0].id;
  x.app=APP; x.v=1; x.savedAt=+x.savedAt||0; return x; }
function load(){ let x=null; try{ x=JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){} D=normalize(x); }
let sumT=0;
function save(){ if(!canEdit()) return; D.savedAt=Date.now(); try{ localStorage.setItem(KEY,JSON.stringify(D)); }catch(e){ toast('Speichern im Browser nicht möglich'); }
  stamp(); clearTimeout(sumT); sumT=setTimeout(pushSum,800); }

/* ---------- Datum, Alter, Nummer ---------- */
const CY=()=>new Date().getFullYear();
function parseBd(str){ const s=String(str||'').trim(); let m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/), d, mo, y=null;
  if(m){ y=+m[1]; mo=+m[2]; d=+m[3]; }
  else { m=s.match(/^(\d{1,2})[.,\/-](\d{1,2})[.,\/-]?(\d{4}|\d{2})?$/); if(!m) return null; d=+m[1]; mo=+m[2];
    if(m[3]){ y=+m[3]; if(y<100) y+=y>CY()%100?1900:2000; } }
  if(mo<1||mo>12||d<1||d>[31,29,31,30,31,30,31,31,30,31,30,31][mo-1]) return null;
  if(y&&(y<1900||y>CY())) y=null; return {d,m:mo,y}; }
const bdStr=(d,m,y)=>pad(d)+'.'+pad(m)+'.'+(y||'');
const today=()=>{ const t=new Date(); t.setHours(0,0,0,0); return t; };
const leap=y=>new Date(y,1,29).getMonth()===1;
const mk=(y,b)=>new Date(y,b.m-1,b.m===2&&b.d===29&&!leap(y)?28:b.d);
function nextOcc(b){ const t=today(); let dt=mk(t.getFullYear(),b); if(dt<t) dt=mk(t.getFullYear()+1,b); return dt; }
const days=dt=>Math.round((dt-today())/864e5);
const rel=n=>n===0?'heute':n===1?'morgen':'in '+n+' Tagen';
const dm=dt=>pad(dt.getDate())+'.'+pad(dt.getMonth()+1)+'.';
const tplOf=id=>D.tpls.find(t=>t.id===id);
const textOf=p=>p.tpl==='custom'?p.custom:(tplOf(p.tpl)||tplOf(D.defTpl)||D.tpls[0]).text;
function fill(txt,p,occ){ const b=parseBd(p.bd), age=b&&b.y&&occ?occ.getFullYear()-b.y:'', n=p.name.trim();
  return String(txt||'').replace(/\{name\}/g,n).replace(/\{vorname\}/g,n.split(/\s+/)[0]||'').replace(/\{alter\}/g,age); }
function phoneDigits(raw){ const s=String(raw||'').replace(/[^\d+]/g,''); if(!s.replace(/\D/g,'')) return '';
  if(s.startsWith('+')) return s.replace(/\D/g,''); if(s.startsWith('00')) return s.slice(2).replace(/\D/g,'');
  if(s.startsWith('0')) return D.cc+s.slice(1); return s.replace(/\D/g,''); }
const initials=n=>n.trim().split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toUpperCase()||'?';
function upcoming(){ return D.people.filter(p=>p.on).map(p=>{ const b=parseBd(p.bd); return {p,b,occ:b?nextOcc(b):null}; })
  .filter(x=>x.b).sort((a,b)=>a.occ-b.occ||a.p.hour-b.p.hour||a.p.name.localeCompare(b.p.name,'de')); }
const hourOpts=sel=>Array.from({length:24},(_,h)=>'<option value="'+h+'"'+(+sel===h?' selected':'')+'>'+pad(h)+':00</option>').join('');

/* ---------- Kopf und Jahresband ---------- */
function head(){ const it=upcoming(), f=it[0];
  $('sub').textContent=f?'Nächster: '+f.p.name+' · '+dm(f.occ)+' · '+rel(days(f.occ)):(D.people.length?'Keine aktiven Geburtstage':'Noch niemand eingetragen');
  const t=today(); let h='';
  for(let i=0;i<12;i++){ const md=new Date(t.getFullYear(),t.getMonth()+i,1);
    const ms=it.filter(x=>x.occ.getMonth()===md.getMonth()&&x.occ.getFullYear()===md.getFullYear()), show=ms.slice(0,ms.length>5?4:5);
    h+='<div class="mo'+(i===0?' now':'')+'"><div class="dots">'
      +(show.length?show.map((x,j)=>'<div class="dot" style="animation-delay:'+((i*3+j)*25)+'ms" title="'+esc(x.p.name+' · '+dm(x.occ))+'">'+esc(initials(x.p.name))+'</div>').join(''):'<div class="tick"></div>')
      +(ms.length>5?'<div class="dot more">+'+(ms.length-4)+'</div>':'')+'</div><span class="l">'+MON[md.getMonth()]+'</span><span class="s">'+MON[md.getMonth()][0]+'</span></div>'; }
  $('year').innerHTML=h; }

/* ---------- Personen ---------- */
const whenHtml=occ=>occ?'<b>'+dm(occ)+'</b><small>'+rel(days(occ))+'</small>':'<b>?</b><small>Datum fehlt</small>';
function pvHtml(p){ const b=parseBd(p.bd); if(!b) return '<p class="warn">Geburtstag als TT.MM. oder TT.MM.JJJJ eintragen.</p>';
  const raw=textOf(p), txt=fill(raw,p,nextOcc(b)); let w='';
  if(!phoneDigits(p.phone)) w+='<p class="warn">Ohne Nummer wird kein Gruß geplant.</p>';
  if(/\{alter\}/.test(raw)&&!b.y) w+='<p class="warn">{alter} braucht das Geburtsjahr.</p>';
  return '<div class="bub">'+(txt.trim()?esc(txt):'<i>Leere Nachricht</i>')+'</div>'+w; }
function card(p){ const b=parseBd(p.bd), ro=canEdit()?'':' disabled';
  const opts=D.tpls.map(t=>'<option value="'+esc(t.id)+'"'+(p.tpl===t.id?' selected':'')+'>'+esc(t.name||'Ohne Namen')+'</option>').join('')+'<option value="custom"'+(p.tpl==='custom'?' selected':'')+'>Eigene Nachricht …</option>';
  return '<article class="pc'+(p.on?'':' off')+'" data-id="'+esc(p.id)+'"><div class="when">'+whenHtml(b?nextOcc(b):null)+'</div><div class="fs">'
    +'<div class="r1"><label class="f">Name<input class="in" data-k="name" value="'+esc(p.name)+'" autocomplete="off"'+ro+'></label>'
    +'<label class="f">WhatsApp-Nummer<input class="in" data-k="phone" type="tel" value="'+esc(p.phone)+'" placeholder="+49 170 …"'+ro+'></label></div>'
    +'<div class="r2"><label class="f">Geburtstag<input class="in" data-k="bd" inputmode="decimal" value="'+esc(p.bd)+'" placeholder="TT.MM.JJJJ"'+ro+'></label>'
    +'<label class="f">Uhrzeit<select class="in" data-k="hour"'+ro+'>'+hourOpts(p.hour)+'</select></label>'
    +'<label class="f w">Nachricht<select class="in" data-k="tpl"'+ro+'>'+opts+'</select></label></div>'
    +(p.tpl==='custom'?'<label class="f">Eigener Text<textarea class="in" data-k="custom" rows="3"'+ro+'>'+esc(p.custom)+'</textarea></label>':'')
    +'<div class="pvw">'+pvHtml(p)+'</div>'
    +'<div class="act edit"><label class="sw"><input type="checkbox" data-k="on"'+(p.on?' checked':'')+'> Gruß planen</label><button class="lnk" data-del>Entfernen</button></div>'
    +'</div></article>'; }
function people(){ const q=$('q').value.trim().toLowerCase();
  const L=D.people.filter(p=>!q||p.name.toLowerCase().includes(q)||p.phone.includes(q)).map(p=>{ const b=parseBd(p.bd); return {p,o:b?nextOcc(b):null}; })
    .sort((a,b)=>(a.o?1:0)-(b.o?1:0)||(a.o&&b.o?a.o-b.o:0)||a.p.hour-b.p.hour);
  $('plist').innerHTML=L.length?L.map(x=>card(x.p)).join(''):'<p class="empty">'+(q?'Niemand gefunden.':'Noch niemand eingetragen. Importiere deine Kontakte oder lege jemanden mit „+ Person“ an.')+'</p>'; }

/* ---------- Nachrichten ---------- */
function tpls(){ const ro=canEdit()?'':' disabled';
  $('tlist').innerHTML=D.tpls.map(t=>{ const n=D.people.filter(p=>p.tpl===t.id).length;
    return '<article class="tc" data-id="'+esc(t.id)+'"><label class="f">Name<input class="in" data-k="name" value="'+esc(t.name)+'"'+ro+'></label>'
      +'<label class="f">Text<textarea class="in" data-k="text" rows="3"'+ro+'>'+esc(t.text)+'</textarea></label>'
      +'<div class="act"><label class="sw"><input type="radio" name="def" data-k="def"'+(D.defTpl===t.id?' checked':'')+ro+'> Standard für neue Personen</label>'
      +'<span class="note">'+n+(n===1?' Person':' Personen')+'</span><button class="lnk edit" data-del>Löschen</button></div></article>'; }).join(''); }

/* ---------- Export ---------- */
const flat=s=>String(s).replace(/[;\r\n]+/g,' ').replace(/\s+/g,' ').trim();
function rows(){ return upcoming().filter(x=>phoneDigits(x.p.phone)).map(x=>{ const msg=fill(textOf(x.p),x.p,x.occ), ph=phoneDigits(x.p.phone);
  return dm(x.occ)+x.occ.getFullYear()+';'+pad(x.p.hour)+':00;'+flat(x.p.name)+';+'+ph+';'+flat(msg)+';whatsapp://send?phone='+ph+'&text='+encodeURIComponent(msg); }); }
const csvText=()=>['Datum;Uhrzeit;Name;Telefon;Nachricht;Link'].concat(rows()).join('\n')+'\n';
function exp(){ const R=rows(), it=upcoming(), end=new Date(today()); end.setFullYear(end.getFullYear()+1); end.setDate(end.getDate()-1);
  $('exTitle').textContent=R.length+(R.length===1?' Gruß':' Grüße')+' bis '+dm(end)+end.getFullYear();
  const miss=it.filter(x=>!phoneDigits(x.p.phone)).map(x=>x.p.name||'Ohne Namen');
  $('exWarn').innerHTML=miss.length?'<p class="warn" style="margin-bottom:8px">Ohne Nummer, daher nicht in der Liste: '+miss.map(esc).join(', ')+'</p>':'';
  const hs=[...new Set(R.map(r=>r.split(';')[1]))].sort();
  $('hours').innerHTML=hs.length?hs.map(h=>'<span>'+h+' Uhr</span>').join(''):'<span>keine</span>';
  $('csv').value=csvText(); $('copyCsv').disabled=$('dlCsv').disabled=!R.length;
  $('cc').value=D.cc; $('defTime').innerHTML=hourOpts(D.defTime); $('cc').disabled=$('defTime').disabled=!canEdit(); }

/* ---------- Zeichnen ---------- */
function render(){ head(); document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===tab)));
  ['personen','nachrichten','export'].forEach(k=>{ $('t-'+k).hidden=k!==tab; });
  if(tab==='personen') people(); else if(tab==='nachrichten') tpls(); else exp(); stamp(); }
function stamp(){ const el=$('saved'); if(el) el.textContent=D.savedAt?'gespeichert '+new Date(D.savedAt).toLocaleString('de-DE',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'})+(window.__PI_SYNC?' · auf dem Pi':' · nur auf diesem Gerät'):''; }
let toastT; function toast(m,undo){ const t=$('toast'); t.innerHTML=esc(m)+(undo?'<button id="undoBtn">Rückgängig</button>':''); t.classList.add('show'); clearTimeout(toastT);
  if(undo) $('undoBtn').onclick=()=>{ undo(); t.classList.remove('show'); };
  toastT=setTimeout(()=>t.classList.remove('show'),undo?5000:2600); }
function setTheme(th){ document.documentElement.setAttribute('data-theme',th); try{ localStorage.setItem(THEME,th); }catch(e){} }

/* ---------- Import (vCard, iCalendar, Liste) ---------- */
const unfold=t=>t.replace(/\r?\n[ \t]/g,'');
function parseVcf(t){ const out=[];
  for(const blk of unfold(t).split(/BEGIN:VCARD/i).slice(1)){ let fn='',n='',tel='',cell='',bd='';
    for(const ln of blk.split(/\r?\n/)){ const m=ln.match(/^(?:[\w-]+\.)?(FN|N|TEL|BDAY)[;:]/i), ci=ln.indexOf(':'); if(!m||ci<0) continue;
      const k=m[1].toUpperCase(), par=ln.slice(0,ci), val=ln.slice(ci+1).replace(/\\([,;])/g,'$1').trim();
      if(k==='FN') fn=val; else if(k==='N'){ const x=val.split(';'); n=[x[1],x[0]].filter(Boolean).join(' '); }
      else if(k==='TEL'){ if(!tel) tel=val; if(!cell&&/cell|mobile|iphone/i.test(par)) cell=val; }
      else { const d=val.match(/^(?:(\d{4})|--)-?(\d{2})-?(\d{2})/); if(d){ const b=parseBd(+d[3]+'.'+(+d[2])+'.'+(d[1]&&d[1]!=='1604'?d[1]:'')); if(b) bd=bdStr(b.d,b.m,b.y); } } }   // Apple: Jahr 1604 = ohne Jahr
    out.push({name:fn||n,phone:cell||tel,bd}); }
  return out; }
function parseIcs(t){ const out=[];
  for(const blk of unfold(t).split(/BEGIN:VEVENT/i).slice(1)){ const s=(blk.match(/^SUMMARY[^:\r\n]*:(.*)$/mi)||[])[1]||'', d=blk.match(/^DTSTART[^:\r\n]*:(\d{4})(\d{2})(\d{2})/mi); if(!d) continue;
    const name=s.replace(/\\([,;])/g,'$1').replace(/^\s*(geburtstag( von)?|birthday( of)?)[:\s-]*/i,'').replace(/(['’]s)?\s*(geburtstag|birthday)\s*$/i,'').trim(), y=+d[1];
    out.push({name,phone:'',bd:bdStr(+d[3],+d[2],y>1900&&y<CY()-1&&y!==1604?y:null)}); }
  return out; }
function parseList(t){ const out=[];
  for(const ln of t.split(/\r?\n/)){ const f=ln.split(/[;\t,]/).map(s=>s.trim()).filter(Boolean); if(!f.length) continue; let bd='',phone='',name='';
    for(const x of f){ const b=!bd&&parseBd(x); if(b){ bd=bdStr(b.d,b.m,b.y); continue; }
      if(!phone&&/^\+?[\d\s()\/-]{6,}$/.test(x)&&x.replace(/\D/g,'').length>=6){ phone=x; continue; }
      if(!name&&!/^\d{1,2}:\d{2}$/.test(x)) name=x; }
    if(bd&&name) out.push({name,phone,bd}); }
  return out; }
const parseAny=t=>/BEGIN:VCARD/i.test(t)?parseVcf(t):/BEGIN:VEVENT/i.test(t)?parseIcs(t):parseList(t);
function merge(items){ if(!canEdit()) return; let add=0,upd=0,skip=0;
  for(const it of items){ if(!it.bd||!it.name){ skip++; continue; }
    const ex=D.people.find(p=>p.name.trim().toLowerCase()===it.name.trim().toLowerCase());
    if(ex){ if(!ex.phone&&it.phone) ex.phone=it.phone; if(!parseBd(ex.bd)) ex.bd=it.bd; upd++; }
    else { D.people.push({id:uid(),name:it.name,phone:it.phone||'',bd:it.bd,hour:D.defTime,tpl:D.defTpl,custom:'',on:true}); add++; } }
  save(); render(); $('imsg').textContent=add+' neu, '+upd+' schon vorhanden'+(skip?', '+skip+' ohne Geburtstag übersprungen':'')+'.'; }

/* ---------- Kopieren / Herunterladen ---------- */
function copy(text,ta,out){ const ok=()=>{ out.textContent='Kopiert.'; setTimeout(()=>out.textContent='',3000); };
  const fb=()=>{ ta.focus(); ta.select(); let r=false; try{ r=document.execCommand('copy'); }catch(e){} if(r) ok(); else out.textContent='Text ist markiert – bitte selbst kopieren.'; };
  if(navigator.clipboard&&window.isSecureContext) navigator.clipboard.writeText(text).then(ok,fb); else fb(); }   // Pi ohne HTTPS: über das markierte Feld
function download(){ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([csvText()],{type:'text/plain;charset=utf-8'}));
  a.download='geburtstage.txt'; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },1000); }

/* ---------- Dashboard-Kachel ---------- */
function sumObj(){ const it=upcoming(), t=today(), mid=new Date(t); mid.setDate(mid.getDate()+1);
  return {v:1,savedAt:Date.now(),bis:mid.getTime(),
    zeilen:it.slice(0,4).map(x=>({t:x.p.name+(x.b.y?' ('+(x.occ.getFullYear()-x.b.y)+')':''),sub:rel(days(x.occ))+' · '+dm(x.occ),ton:days(x.occ)===0?'warn':''})),
    termine:it.filter(x=>days(x.occ)<=45).map(x=>{ const d=new Date(x.occ); d.setHours(23,59,0,0); return {t:'Geburtstag '+x.p.name,due:d.getTime()}; }),
    leer:D.people.length?'Keine aktiven Geburtstage':'Noch niemand eingetragen'}; }
window.__dashSum=()=>{ try{ return D?sumObj():null; }catch(e){ return null; } };
function pushSum(){ if(!window.__PI_SYNC||!D||!canEdit()) return; fetch('/api/sum_'+APP,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(sumObj())}).catch(()=>{}); }

/* ---------- Ereignisse ---------- */
const pOf=e=>{ const a=e.target.closest('.pc'); return a&&D.people.find(p=>p.id===a.dataset.id); };
const tOf=e=>{ const a=e.target.closest('.tc'); return a&&D.tpls.find(t=>t.id===a.dataset.id); };
function addPerson(){ if(!canEdit()) return; const p={id:uid(),name:'',phone:'',bd:'',hour:D.defTime,tpl:D.defTpl,custom:'',on:true};
  D.people.unshift(p); tab='personen'; $('q').value=''; save(); render(); const el=document.querySelector('.pc[data-id="'+p.id+'"] input'); if(el) el.focus(); }
function bind(){
  document.querySelector('.tabs').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; tab=b.dataset.tab; render(); });
  const pl=$('plist');
  pl.addEventListener('input',e=>{ const p=pOf(e), k=e.target.dataset.k; if(!p||!['name','phone','bd','custom'].includes(k)) return;
    p[k]=e.target.value; save(); const a=e.target.closest('.pc'); a.querySelector('.pvw').innerHTML=pvHtml(p);
    if(k==='bd'){ const b=parseBd(p.bd); a.querySelector('.when').innerHTML=whenHtml(b?nextOcc(b):null); } head(); });
  pl.addEventListener('change',e=>{ const p=pOf(e), k=e.target.dataset.k; if(!p) return;
    if(k==='hour') p.hour=+e.target.value; else if(k==='tpl') p.tpl=e.target.value; else if(k==='on') p.on=e.target.checked;
    else if(k==='bd'){ const b=parseBd(p.bd); if(b) p.bd=bdStr(b.d,b.m,b.y); } else return;
    save(); render(); });
  pl.addEventListener('click',e=>{ if(!e.target.closest('[data-del]')) return; const p=pOf(e), i=D.people.indexOf(p); if(i<0) return;
    D.people.splice(i,1); save(); render(); toast((p.name||'Person')+' entfernt',()=>{ D.people.splice(i,0,p); save(); render(); }); });
  $('add').onclick=addPerson;
  $('q').addEventListener('input',people);
  $('file').addEventListener('change',async e=>{ let items=[]; for(const f of e.target.files){ try{ items=items.concat(parseAny(await f.text())); }catch(_){} }
    e.target.value=''; if(!items.length){ $('imsg').textContent='In der Datei wurden keine Geburtstage gefunden.'; return; } merge(items); });
  $('pasteGo').onclick=()=>{ const items=parseAny($('paste').value); if(!items.length){ $('imsg').textContent='Keine Zeile mit Name und Datum erkannt.'; return; } $('paste').value=''; merge(items); };
  const tl=$('tlist');
  tl.addEventListener('input',e=>{ const t=tOf(e), k=e.target.dataset.k; if(t&&(k==='name'||k==='text')){ t[k]=e.target.value; save(); } });
  tl.addEventListener('change',e=>{ const t=tOf(e); if(t&&e.target.dataset.k==='def'){ D.defTpl=t.id; save(); } });
  tl.addEventListener('click',e=>{ if(!e.target.closest('[data-del]')) return; const t=tOf(e); if(!t) return;
    if(D.tpls.length<2) return toast('Mindestens eine Standardnachricht muss bleiben');
    const i=D.tpls.indexOf(t), oldDef=D.defTpl, users=D.people.filter(p=>p.tpl===t.id).map(p=>p.id);
    D.tpls.splice(i,1); if(D.defTpl===t.id) D.defTpl=D.tpls[0].id; D.people.forEach(p=>{ if(p.tpl===t.id) p.tpl=D.defTpl; });
    save(); render(); toast('„'+(t.name||'Nachricht')+'“ gelöscht'+(users.length?', '+users.length+' Personen bekommen jetzt „'+(tplOf(D.defTpl).name)+'“':''),()=>{
      D.tpls.splice(i,0,t); D.defTpl=oldDef; D.people.forEach(p=>{ if(users.includes(p.id)) p.tpl=t.id; }); save(); render(); }); });
  $('addTpl').onclick=()=>{ if(!canEdit()) return; const t={id:'t'+uid(),name:'Neue Nachricht',text:'Alles Gute zum Geburtstag, {vorname}!'}; D.tpls.push(t); save(); render();
    const ta=document.querySelector('.tc[data-id="'+t.id+'"] textarea'); if(ta){ ta.focus(); ta.select(); } };
  document.addEventListener('focusin',e=>{ if(e.target.matches('textarea[data-k]')) lastTA=e.target; });
  document.querySelector('.chips').addEventListener('click',e=>{ const c=e.target.closest('[data-ph]'); if(!c) return;
    const ta=lastTA&&document.body.contains(lastTA)?lastTA:document.querySelector('#tlist textarea'); if(!ta||ta.disabled) return;
    const s=ta.selectionStart==null?ta.value.length:ta.selectionStart, en=ta.selectionEnd==null?s:ta.selectionEnd;
    ta.value=ta.value.slice(0,s)+c.dataset.ph+ta.value.slice(en); ta.focus(); ta.selectionStart=ta.selectionEnd=s+c.dataset.ph.length;
    ta.dispatchEvent(new Event('input',{bubbles:true})); });
  $('copyCsv').onclick=()=>copy($('csv').value,$('csv'),$('cmsg'));
  $('dlCsv').onclick=download;
  $('cc').addEventListener('change',e=>{ D.cc=e.target.value.replace(/\D/g,'')||'49'; save(); exp(); });
  $('defTime').addEventListener('change',e=>{ D.defTime=+e.target.value; save(); });
  $('themeBtn').onclick=()=>{ const r=document.documentElement, dark=r.getAttribute('data-theme')==='dark'||(!r.getAttribute('data-theme')&&matchMedia('(prefers-color-scheme: dark)').matches); setTheme(dark?'light':'dark'); };
}

(function init(){
  try{ const th=localStorage.getItem(THEME); if(th) document.documentElement.setAttribute('data-theme',th); }catch(e){}
  if(!canEdit()) document.body.classList.add('ro');
  load(); bind(); render(); setTimeout(pushSum,1500); setTimeout(()=>$('year').classList.remove('intro'),1200);   // Punkte nur beim Öffnen einblenden
  if(window.__PI_SYNC) $('homeBtn').hidden=false;
  if(location.hash==='#neu'){ history.replaceState(null,'',location.pathname); setTimeout(addPerson,100); }
  /* Stand eines anderen Geräts (sync.js meldet ihn als storage-Ereignis): neu zeichnen, außer es wird gerade getippt */
  window.addEventListener('storage',e=>{ if(e.key!==KEY||!e.newValue) return; let x=null; try{ x=JSON.parse(e.newValue); }catch(_){} if(!x) return; D=normalize(x);
    const a=document.activeElement; if(a&&a.matches&&a.matches('input:not([type=checkbox]):not([type=radio]):not([type=file]),textarea')) head(); else render(); });
  document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible'){ const a=document.activeElement; if(!(a&&a.matches&&a.matches('input,textarea,select'))) render(); } });
})();
