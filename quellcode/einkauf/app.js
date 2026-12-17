"use strict";
/* =====================================================================
   EINKAUFSLISTE – eine gemeinsame Liste für die Familie
   Eintippen („2 Milch, Brot (Vollkorn), 500 g Hack“) → landet im passenden Laden-Bereich.
   Im Laden der Reihe nach abhaken; Gekauftes rutscht nach unten („Im Wagen“) und lässt sich aufräumen.
   Was oft gekauft wird, steht als Vorschlag bereit. An jedem Eintrag: wer ihn eingetragen bzw. gekauft hat.
   Abholtermine (z. B. REWE-Abholservice) stehen über der Liste und gehen als Kalender-Abo nach /einkauf.ics.
   Speicher: localStorage[KEY] = {items, arts, abh, set}. Sammlungen {id:{…,upd}} führt der Pi pro Eintrag zusammen
   (Sync „liste“). Läuft auch ohne Pi (lokal, Artefakt).
   ===================================================================== */
const KEY='einkauf_v1', APP='einkauf', THEME='launcher_theme';   // Hell/Dunkel: gemeinsamer Schlüssel mit Dashboard und Tools
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const norm=s=>String(s||'').toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,' ').trim();
const CHK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>';
const H=36e5, D_GEKAUFT=24*H, D_WEG=7*24*H;   // Gekauftes: 24 Std. „Im Wagen“ sichtbar, nach 7 Tagen räumt die App selbst auf

/* ---------- Laden-Bereiche und Zuordnung ---------- */
const BER=[['obst','Obst & Gemüse'],['brot','Brot & Backwaren'],['kuehl','Kühlregal'],['fleisch','Fleisch & Fisch'],['tk','Tiefkühl'],['vorrat','Vorrat & Konserven'],
  ['frueh','Frühstück & Süßes'],['getr','Getränke'],['drog','Drogerie & Haushalt'],['sonst','Sonstiges']];
const BL=Object.fromEntries(BER);
/* Stichwörter (normalisiert). „=wort“ zählt nur als ganzes Wort. Gewinnt das Stichwort, das am weitesten hinten endet –
   bei deutschen Zusammensetzungen bestimmt der letzte Teil: Apfel|saft → Getränke, Tomaten|mark → Vorrat. */
const KW={obst:'apfel aepfel banane birne orange mandarine clementine zitrone limette traube erdbeer heidelbeer himbeer beeren kiwi mango ananas melone avocado tomate gurke paprika salat karotte moehre zwiebel knoblauch kartoffel brokkoli blumenkohl zucchini aubergine spinat pilz champignon lauch porree kohl ingwer petersilie basilikum schnittlauch kraeuter obst gemuese rucola radieschen sellerie kuerbis fenchel spargel',
  brot:'brot broetchen toast baguette croissant laugen brezel semmel kuchen wrap tortilla zwieback',
  kuehl:'milch joghurt jogurt quark skyr kaese butter sahne schmand frischkaese mozzarella feta parmesan gouda =ei eier margarine wurst schinken salami aufschnitt hummus tofu pudding kefir buttermilch wuerstchen fleischwurst',
  fleisch:'haehnchen huhn pute rind rinder schwein hack hackfleisch steak schnitzel fleisch fisch lachs garnelen forelle bratwurst gulasch',
  tk:'tiefkuehl =tk pizza =eis eiscreme pommes fischstaebchen kroketten',
  vorrat:'nudeln spaghetti penne pasta reis mehl zucker salz oel essig dose konserve bohnen linsen kichererbsen tomatenmark bruehe gewuerz pfeffer paprikapulver senf ketchup mayo mayonnaise sosse sauce couscous bulgur backpulver hefe thunfisch mais oliven kokosmilch',
  frueh:'muesli haferflocken cornflakes marmelade konfituere honig nutella schokolade kekse chips gummibaerchen suessigkeiten kaffee =tee kakao nuesse mandeln riegel erdnussbutter cracker knaeckebrot',
  getr:'wasser sprudel mineralwasser saft cola limo limonade bier wein sekt schorle getraenk eistee mate sirup radler',
  drog:'klopapier toilettenpapier kuechenrolle taschentuecher spuelmittel spueli waschmittel weichspueler zahnpasta zahnbuerste shampoo duschgel seife deo muellbeutel muelltueten schwamm tabs reiniger windeln creme rasierer alufolie frischhaltefolie backpapier batterie batterien kerzen pflaster'};
const KWL=[]; Object.entries(KW).forEach(([b,s])=>s.split(' ').forEach(w=>{ const whole=w[0]==='='; KWL.push({b,w:whole?w.slice(1):w,whole}); }));
/* Mehrwort-Stichwörter */
['passierte tomaten','gehackte tomaten','creme fraiche'].forEach(w=>KWL.push({b:w==='creme fraiche'?'kuehl':'vorrat',w,whole:false}));
function guessBer(name){ const a=D&&D.arts[artId(name)]; if(a&&!a.del&&BL[a.ber]) return a.ber;
  const n=' '+norm(name)+' '; let best=null;
  KWL.forEach(k=>{ let i, end;
    if(k.whole){ i=n.lastIndexOf(' '+k.w+' '); if(i<0) return; end=i+1+k.w.length; }
    else { i=n.lastIndexOf(k.w); if(i<0) return; end=i+k.w.length; }
    if(!best||end>best.end||(end===best.end&&k.w.length>best.len)) best={end,len:k.w.length,b:k.b}; });
  return best?best.b:'sonst'; }

/* ---------- Personen (vom Pi) ---------- */
const DEFP=[{id:'alex',name:'Alex',farbe:'#5B4BE0',owner:true},{id:'sam',name:'Sam',farbe:'#E0673A'},{id:'kim',name:'Kim',farbe:'#2C7BD6'},{id:'robin',name:'Robin',farbe:'#16A85A'}];
const ROLE=window.__PI_ROLE||null;
let PL=DEFP.slice(), me=null;
try{ const c=JSON.parse(localStorage.getItem('pd_personen')||'null'); if(c&&c.length) PL=c; me=localStorage.getItem('pd_person')||null; }catch(e){}
if(ROLE) me=ROLE.pid||null;
const person=id=>PL.find(p=>p.id===id)||(id?{id,name:id,farbe:'#7D8597'}:null);
const pName=id=>{ const p=person(id); return p?p.name:'–'; };
const av=(id,cls)=>{ const p=person(id); return p?`<span class="av${cls?' '+cls:''}" style="background:${esc(p.farbe||'#7D8597')}" title="${esc(p.name)}" aria-hidden="true">${esc((p.name||'?').charAt(0).toUpperCase())}</span>`:''; };
const canEdit=()=>!ROLE||(ROLE.tools&&ROLE.tools[APP]==='edit');
function loadPersons(){ if(location.protocol==='file:'||!window.__PI_SYNC) return;
  fetch('/api/personen').then(r=>r.ok?r.json():null).then(x=>{ if(x&&x.list&&x.list.length){ PL=x.list; try{ localStorage.setItem('pd_personen',JSON.stringify(PL)); }catch(_){} render(); } }).catch(()=>{}); }

/* ---------- Zustand ---------- */
let D, sheet=null, qa='', lastAdd=[];
const DEFSET=()=>({upd:0,order:BER.map(b=>b[0])});
function normalize(x){ x=x&&typeof x==='object'&&!Array.isArray(x)?x:{};
  ['items','arts','abh'].forEach(c=>{ if(!x[c]||typeof x[c]!=='object'||Array.isArray(x[c])) x[c]={}; });
  const d=DEFSET(); x.set=x.set&&typeof x.set==='object'?x.set:d;
  if(!Array.isArray(x.set.order)) x.set.order=d.order;
  x.set.order=x.set.order.filter(k=>BL[k]); BER.forEach(([k])=>{ if(!x.set.order.includes(k)) x.set.order.push(k); });   // neue Bereiche hinten anfügen
  if(x.set.upd==null) x.set.upd=0;
  Object.values(x.items).forEach(it=>{ if(it&&!it.del){ if(!BL[it.ber]) it.ber='sonst'; if(it.status!=='gekauft') it.status='offen'; } });
  x.app=APP; x.v=1; x.savedAt=+x.savedAt||0; return x; }
function load(){ let x=null; try{ x=JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){} D=normalize(x); }
let sumT=null;
function save(){ if(!canEdit()) return; D.savedAt=Date.now(); try{ localStorage.setItem(KEY,JSON.stringify(D)); }catch(e){ toast('Speichern im Browser nicht möglich'); }
  clearTimeout(sumT); sumT=setTimeout(()=>{ pushSum(); pushIcs(); },1200); stamp(); }
const live=c=>Object.values(D[c]).filter(x=>x&&!x.del);
function put(c,it){ it.upd=Date.now(); D[c][it.id]=it; return it; }
function rm(c,id){ if(D[c][id]) D[c][id]={id,upd:Date.now(),del:true}; }
const artId=name=>'a-'+norm(name).replace(/ /g,'-').slice(0,60);
const offen=()=>live('items').filter(i=>i.status==='offen');
const imWagen=()=>live('items').filter(i=>i.status==='gekauft'&&Date.now()-(+i.gekauftAm||0)<D_GEKAUFT).sort((a,b)=>b.gekauftAm-a.gekauftAm);
const gekaufte=()=>live('items').filter(i=>i.status==='gekauft');
const ord=k=>{ const i=D.set.order.indexOf(k); return i<0?99:i; };

/* ---------- Schnelleingabe ----------
   Mehrere Artikel mit Komma, Semikolon oder Zeilenumbruch. Menge vorn oder hinten („2 Milch“, „Milch 2x“, „500 g Hack“),
   Notiz in Klammern oder nach „ – “ („Brot (Vollkorn)“, „Käse – der würzige“). */
const UNIT='x|×|stk|stück|stueck|g|gr|kg|ml|l|liter|pck|packung|packungen|pk|dose|dosen|fl|flasche|flaschen|bund|becher|glas|gläser|netz|beutel|tüte|tüten|kiste|kisten|rolle|rollen|tafel|tafeln|scheiben|kopf';
const RE_VORN=new RegExp(`^(\\d+(?:[.,]\\d+)?)\\s*(${UNIT})?\\.?\\s+(.+)$`,'i'), RE_HINTEN=new RegExp(`^(.+?)\\s+(\\d+(?:[.,]\\d+)?)\\s*(${UNIT})?\\.?$`,'i');
const mengeTxt=(n,u)=>{ n=String(n).replace('.',','); if(!u) return n; return /^(x|×)$/i.test(u)?n+'×':n+' '+u; };
function parseOne(s){ s=s.replace(/\s+/g,' ').trim(); if(!s) return null; let notiz='', menge='';
  s=s.replace(/\(([^)]*)\)/g,(m,x)=>{ notiz=(notiz?notiz+', ':'')+x.trim(); return ' '; }).replace(/\s+/g,' ').trim();
  const d=/^(.+?)\s+[–—-]\s+(.+)$/.exec(s); if(d){ s=d[1].trim(); notiz=(notiz?notiz+', ':'')+d[2].trim(); }
  let m=RE_VORN.exec(s); if(m){ menge=mengeTxt(m[1],m[2]); s=m[3]; }
  else if((m=RE_HINTEN.exec(s))){ menge=mengeTxt(m[2],m[3]); s=m[1]; }
  s=s.trim(); if(!s) return null;
  return {name:s.charAt(0).toUpperCase()+s.slice(1),menge,notiz}; }
const parseAll=raw=>String(raw||'').split(/[,;\n]+/).map(parseOne).filter(Boolean);
function qaPreview(){ const L=parseAll(qa);
  if(!L.length) return '<span class="pc hint">z. B. 2 Milch, Brot (Vollkorn), 500 g Hack – mehrere mit Komma</span>';
  return L.map(r=>`<span class="pc">${esc(r.name)}${r.menge?' · '+esc(r.menge):''} <i>→ ${esc(BL[guessBer(r.name)])}</i></span>`).join(''); }

/* ---------- Ändern ---------- */
/* Pro Artikel gemerkt (D.arts): Bereich, Marke, „andere Marke ok“ und Notiz vom letzten Mal. Aus dem Blatt kommt alles ausdrücklich (r.blatt),
   bei Schnelleingabe und „Oft gekauft“ wird Fehlendes aus dem Gemerkten ergänzt. */
const artOf=name=>{ const a=D.arts[artId(name)]; return a&&!a.del?a:null; };
function merke(it){ const aid=artId(it.name), a=artOf(it.name)||{id:aid,n:0,last:0};
  put('arts',{...a,name:it.name,ber:it.ber,marke:it.marke||'',mok:!!it.mok,notiz:it.notiz||''}); }
function addItems(L){ if(!canEdit()||!L.length) return; const added=[], dup=[];
  L.forEach(r=>{ const ex=offen().find(i=>norm(i.name)===norm(r.name));
    if(ex){ const ch=r.blatt?['menge','notiz','marke','mok','dr','ber'].some(k=>r[k]!==undefined&&String(r[k]||'')!==String(ex[k]||'')):(r.menge||r.notiz);
      if(ch){ if(r.blatt){ ['menge','notiz','marke'].forEach(k=>ex[k]=r[k]||''); ex.mok=!!r.mok; ex.dr=!!r.dr; if(BL[r.ber]) ex.ber=r.ber; merke(ex); }
        else { if(r.menge) ex.menge=r.menge; if(r.notiz) ex.notiz=r.notiz; }
        put('items',ex); added.push(ex.id); } else dup.push(ex); return; }   // steht schon drauf
    const a=artOf(r.name)||{}, ber=r.ber&&BL[r.ber]?r.ber:guessBer(r.name);
    const it={id:uid('i'),name:r.name,menge:r.menge||'',notiz:r.blatt?r.notiz||'':r.notiz||a.notiz||'',marke:r.blatt?r.marke||'':a.marke||'',mok:r.blatt?!!r.mok:!!a.mok,dr:!!r.dr,ber,von:me||'',erst:Date.now(),status:'offen'};
    put('items',it); if(r.blatt) merke(it); else put('arts',{...a,id:artId(r.name),n:+a.n||0,last:+a.last||0,name:r.name,ber}); added.push(it.id); });
  save(); lastAdd=added.concat(dup.map(i=>i.id)); render();
  if(dup.length&&!added.length) toast(dup.length===1?`„${dup[0].name}“ steht schon drauf`:`${dup.length} Artikel stehen schon drauf`);
  else toast(added.length===1?`„${D.items[added[0]].name}“ eingetragen`:`${added.length} Artikel eingetragen`,()=>{ added.forEach(id=>{ if(D.items[id]&&D.items[id].erst>Date.now()-6e4) rm('items',id); }); save(); render(); }); }
function tick(id){ const it=D.items[id]; if(!it||it.del||!canEdit()) return; const was=JSON.parse(JSON.stringify(it));
  if(it.status==='gekauft'){ it.status='offen'; it.gekauftVon=null; it.gekauftAm=null; delete it.bestellt; put('items',it); artCount(it,-1); save(); render(); return; }
  it.status='gekauft'; it.gekauftVon=me||''; it.gekauftAm=Date.now(); put('items',it); artCount(it,1); save(); render();
  toast(`${it.name} im Wagen`,()=>{ D.items[id]=was; put('items',D.items[id]); artCount(was,-1); save(); render(); }); }
function artCount(it,d){ const aid=artId(it.name), a=D.arts[aid]&&!D.arts[aid].del?D.arts[aid]:{id:aid,name:it.name,ber:it.ber,n:0};
  put('arts',{...a,n:Math.max(0,(+a.n||0)+d),last:d>0?Date.now():a.last||0}); }
/* ---------- CSV-Export für eine Online-Bestellung (z. B. REWE über einen KI-Assistenten, Skill „rewe-bestellung“) ----------
   Eine Zeile je offenem Artikel in Laden-Reihenfolge. Spalten:
   nr · artikel · anzahl (Packungen/Stück, mind. 1) · gesamtmenge + einheit (nur bei g/kg/ml/l: gewünschte Menge insgesamt)
   · menge_original (wie eingetippt) · notiz (Wünsche, die beim Produkt gelten: Bio, laktosefrei, Marke …)
   · suchbegriff (marke + artikel + notiz, für die Shop-Suche) · bereich · eingetragen_von
   · marke (gewünschte Marke, leer = egal) · andere_marke_ok (ja/nein, nur bei Marke). Komma-getrennt, UTF-8, Felder bei Bedarf in "…". */
const MASS={g:'g',gr:'g',kg:'kg',ml:'ml',l:'l',liter:'l'};
function mengeTeile(m){ m=String(m||'').trim(); if(!m) return {anzahl:1,wert:'',einheit:''};
  const x=/^(\d+(?:[.,]\d+)?)\s*(?:(x|×)|([a-zäöüß.]+))?$/i.exec(m); if(!x) return {anzahl:1,wert:'',einheit:''};
  const n=parseFloat(x[1].replace(',','.')), u=(x[3]||'').toLowerCase().replace(/\.$/,'');
  if(MASS[u]) return {anzahl:1,wert:String(n).replace('.',','),einheit:MASS[u]};
  return {anzahl:Math.max(1,Math.round(n)),wert:'',einheit:''}; }
const csvF=v=>{ v=String(v??''); return /[",\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v; };
const ladenSort=L=>L.sort((a,b)=>ord(a.ber)-ord(b.ber)||(a.erst||0)-(b.erst||0));
function csvExport(liste){ const O=ladenSort((liste||offen()).slice());
  const L=[['nr','artikel','anzahl','gesamtmenge','einheit','menge_original','notiz','suchbegriff','bereich','eingetragen_von','marke','andere_marke_ok']];
  O.forEach((i,k)=>{ const m=mengeTeile(i.menge); L.push([k+1,i.name,m.anzahl,m.wert,m.einheit,i.menge||'',i.notiz||'',[i.marke,i.name,i.notiz].filter(Boolean).join(' '),BL[i.ber],pName(i.von),i.marke||'',i.marke?(i.mok?'ja':'nein'):'']); });
  return L.map(r=>r.map(csvF).join(',')).join('\n')+'\n'; }
const csvName=()=>{ const d=new Date(); return 'einkauf-rewe-'+d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')+'.csv'; };
/* Auswahl im Export-Blatt: beim Öffnen sind alle offenen Artikel gewählt. Abgewählte (z. B. im Shop-Warenkorb wieder entfernt)
   kommen nicht in die CSV und werden beim Abhaken ausgelassen. Was erst nach dem Öffnen eingetragen wird, bleibt außen vor. */
const SELM=()=>!!sheet&&(sheet.m==='exp'||sheet.m==='mehr');   // Blätter mit Auswahlliste: Export und „Mehrere abhaken“
const expAlle=()=>SELM()?ladenSort(offen().filter(i=>sheet.ids.includes(i.id))):ladenSort(offen());
const expWahl=()=>SELM()?expAlle().filter(i=>sheet.sel.has(i.id)):expAlle();
const expCsv=()=>csvExport(expWahl());
function openExp(m){ const O=offen(); openSheet({m:m||'exp',ids:O.map(i=>i.id),sel:new Set(O.map(i=>i.id))}); }
function expBtnTxt(n,t,w){ w=w||'bestellt'; return !n?'Nichts ausgewählt':n===t?(t===1?`Als ${w} abhaken`:`Alle ${t} als ${w} abhaken`):`${n} von ${t} als ${w} abhaken`; }
function expUpdate(){ const A=expAlle(), W=expWahl(), ta=$('csvTa'), b=document.querySelector('[data-bestellt],[data-gekauft]'), z=$('expN'), all=document.querySelector('[data-selall]');
  if(ta) ta.value=expCsv();
  if(z) z.textContent=`${W.length} von ${A.length}`;
  if(b){ b.textContent=expBtnTxt(W.length,A.length,sheet&&sheet.m==='mehr'?'gekauft':'bestellt'); b.disabled=!W.length; }
  if(all) all.textContent=W.length===A.length?'Keine':'Alle';
  ['csvdl','csvcp'].forEach(k=>{ const x=document.querySelector(`[data-${k}]`); if(x) x.disabled=!W.length; }); }
function csvDownload(){ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([expCsv()],{type:'text/csv;charset=utf-8'})); a.download=csvName();
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),2000); toast('CSV gespeichert'); }
/* Kopieren: auf dem Pi (http) gibt es die Zwischenablage-Schnittstelle nicht – dann über das markierte Textfeld */
function csvCopy(){ const t=expCsv(), ta=$('csvTa');
  const alt=()=>{ if(!ta) return toast('Kopieren nicht möglich'); ta.focus(); ta.select(); ta.setSelectionRange(0,t.length); let ok=false; try{ ok=document.execCommand('copy'); }catch(_){} toast(ok?'CSV kopiert':'Text ist markiert – jetzt kopieren'); };
  if(navigator.clipboard&&window.isSecureContext) navigator.clipboard.writeText(t).then(()=>toast('CSV kopiert')).catch(alt); else alt(); }
/* Nach der Bestellung: die ausgewählten Artikel als bestellt abhaken (mit Rückgängig) */
function alleBestellt(liste,nurGekauft){ const O=(liste||offen()).filter(i=>i&&!i.del&&i.status==='offen'); if(!O.length) return; const was=O.map(i=>JSON.parse(JSON.stringify(i))), now=Date.now();
  O.forEach(i=>{ i.status='gekauft'; i.gekauftVon=me||''; i.gekauftAm=now; if(nurGekauft) delete i.bestellt; else i.bestellt=1; put('items',i); artCount(i,1); }); save(); closeSheet();
  toast(`${O.length} Artikel als ${nurGekauft?'gekauft':'bestellt'} abgehakt`,()=>{ was.forEach(w=>{ D.items[w.id]=w; put('items',D.items[w.id]); artCount(w,-1); }); save(); render(); }); }
function aufraeumen(){ const G=gekaufte(); G.forEach(i=>rm('items',i.id)); save(); render(); toast(G.length===1?'1 gekaufter Artikel entfernt':`${G.length} gekaufte Artikel entfernt`); }
/* Oft gekauft: zuerst, was am häufigsten gekauft wurde; ohne Verlauf ein paar übliche Artikel */
const START=['Milch','Brot','Eier','Butter','Bananen','Äpfel','Käse','Joghurt','Nudeln','Klopapier'];
function oft(){ const on=new Set(offen().map(i=>norm(i.name)));
  const A=live('arts').filter(a=>(+a.n||0)>0&&!on.has(norm(a.name))).sort((a,b)=>(b.n-a.n)||(b.last-a.last)).slice(0,14).map(a=>a.name);
  return A.length>=4?A:A.concat(START.filter(n=>!on.has(norm(n))&&!A.some(x=>norm(x)===norm(n)))).slice(0,12); }

/* ---------- Abholtermine + Kalender-Abo ----------
   D.abh {id:{id,datum:'JJJJ-MM-TT',von:'HH:MM',bis:'HH:MM',ort (Adresse),pin,nr (Bestellnummer),zahlung,notiz,wer,upd}}
   – von/bis dürfen fehlen (dann ganztägig), alle Textfelder sind optional. Die Abholinfos von REWE lassen sich einfügen (abhParse).
   Auf dem Pi schreibt die Liste daraus /einkauf.ics (PUT /api/ics_einkauf, alle mit Schreibrecht auf die Einkaufsliste) – im Handy-Kalender abonnierbar. */
const ABH_ZURUECK=60;   // so viele Tage alte Termine bleiben im Kalender stehen
const ABH_ERINN=['-PT1H','-PT15M'];   // Erinnerungen vor Beginn (ganztägig: um 9 Uhr)
const p2=n=>String(n).padStart(2,'0');
const isoTag=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const abhTs=(a,t)=>new Date(a.datum+'T'+(t||'00:00')).getTime();
const abhEnde=a=>a.bis?abhTs(a,a.bis):a.von?abhTs(a,a.von)+H:abhTs(a)+24*H;
const abhAlle=()=>live('abh').filter(a=>/^\d{4}-\d{2}-\d{2}$/.test(a.datum||'')).sort((a,b)=>abhTs(a,a.von)-abhTs(b,b.von));
const abhKommend=()=>abhAlle().filter(a=>abhEnde(a)>Date.now());
const WT=['So','Mo','Di','Mi','Do','Fr','Sa'];
function abhTag(a){ const d=new Date(a.datum+'T00:00'), h=isoTag(new Date()), m=isoTag(new Date(Date.now()+864e5));
  return a.datum===h?'Heute':a.datum===m?'Morgen':WT[d.getDay()]+' '+d.getDate()+'.'+(d.getMonth()+1)+'.'; }
const abhZeit=a=>a.von?(a.von+(a.bis?'–'+a.bis:'')+' Uhr'):'';
const orte=()=>[...new Set(live('abh').sort((a,b)=>b.upd-a.upd).map(a=>a.ort).filter(Boolean))];
const zahlungen=()=>[...new Set(live('abh').sort((a,b)=>b.upd-a.upd).map(a=>a.zahlung).filter(Boolean))];
function abhCard(){ const K=abhKommend(), ed=canEdit();
  if(!K.length&&!ed) return '';
  const zeile=a=>`<button class="ab" data-abh="${esc(a.id)}"${ed?'':' disabled'}><span class="ad"><b>${esc(abhTag(a))}</b>${a.von?`<span>${esc(a.von)}</span>`:''}</span>
    <span class="tx"><span class="nm">Abholung${a.pin?`<span class="pin">PIN ${esc(a.pin)}</span>`:''}</span><span class="mt">${[abhZeit(a),a.nr?'Nr. '+a.nr:'',a.ort,a.zahlung,a.notiz].filter(Boolean).map(x=>`<span>${esc(x)}</span>`).join('')}${a.wer&&a.wer!==me?`<span>${av(a.wer,'s')}von ${esc(pName(a.wer))}</span>`:''}</span></span></button>`;
  return `<section class="abhs"><div class="ah"><span class="lt">Abholung</span>${ed?'<button class="btn sm" data-abhneu="1">+ Termin</button>':''}<button class="btn sm" data-abo="1" title="Abholtermine im Handy-Kalender abonnieren">Kalender-Abo</button></div>
    ${K.length?`<div class="list">${K.map(zeile).join('')}</div>`:''}</section>`; }
function abhSpeichern(){ const v=id=>{ const e=$(id); return e?e.value.trim():''; }, f={datum:v('aD'),von:v('aV'),bis:v('aB'),ort:v('aO'),pin:v('aP'),nr:v('aR'),zahlung:v('aZ'),notiz:v('aN')};
  if(!/^\d{4}-\d{2}-\d{2}$/.test(f.datum)){ toast('Bitte ein Datum wählen'); return; }
  if(f.von&&f.bis&&f.bis<=f.von){ toast('„Bis“ muss nach „Von“ liegen'); return; }
  if(!f.von) f.bis='';
  const alt=sheet.id&&D.abh[sheet.id]&&!D.abh[sheet.id].del?D.abh[sheet.id]:null;
  put('abh',{...(alt||{id:uid('ab'),wer:me||''}),...f}); save(); closeSheet(); toast(alt?'Abholtermin gespeichert':'Abholtermin eingetragen'); }
/* Abholinfos aus der REWE-Bestätigung (eingefügter Text): PIN, Bestellnummer, Abholtermin „02.12.2026, 20:00 - 21:30 Uhr“, Adresse, Zahlungsart */
const ABH_LAB='PIN|Bestellnummer|Abholtermin|Lieferzeitraum|Adresse|Abholadresse|Zahlungsart';
function abhFeld(t,lab){ const m=new RegExp('(?:^|\\s)(?:'+lab+')\\s*:\\s*([\\s\\S]*?)(?=\\s(?:'+ABH_LAB+')\\s*:|$)','i').exec(t); return m?m[1].replace(/\s+/g,' ').trim():''; }
function abhParse(t){ t=' '+String(t||'').replace(/\u00a0/g,' ')+' '; const r={};
  const pin=/^\d{3,8}/.exec(abhFeld(t,'PIN')); if(pin) r.pin=pin[0];
  const nr=/^[A-Z0-9][A-Z0-9-]{3,}/i.exec(abhFeld(t,'Bestellnummer')); if(nr) r.nr=nr[0].toUpperCase();
  const z=/(\d{1,2})\.(\d{1,2})\.(\d{4})(?:[^\d]{0,8}?(\d{1,2}[:.]\d{2})(?:\s*(?:Uhr)?\s*(?:-|–|bis)\s*(\d{1,2}[:.]\d{2}))?)?/.exec(abhFeld(t,'Abholtermin|Lieferzeitraum')||t);
  const hm=x=>x?x.replace('.',':').padStart(5,'0'):'';
  if(z){ r.datum=z[3]+'-'+p2(z[2])+'-'+p2(z[1]); r.von=hm(z[4]); r.bis=z[4]?hm(z[5]):''; }
  const ad=abhFeld(t,'Adresse|Abholadresse'); if(ad) r.ort=ad;
  const za=abhFeld(t,'Zahlungsart'); if(za) r.zahlung=za.split(/ {2,}/)[0];
  return r; }
const ABH_IDS={datum:'aD',von:'aV',bis:'aB',ort:'aO',pin:'aP',nr:'aR',zahlung:'aZ'};
function abhEinfuegen(t){ const r=abhParse(t), k=Object.keys(r); if(!k.length) return toast('Keine Abholinfos erkannt');
  k.forEach(x=>{ const e=$(ABH_IDS[x]); if(e) e.value=r[x]; }); toast(k.length+' Felder übernommen – prüfen und speichern'); }
const icsEsc=s=>String(s||'').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
const icsZ=ts=>new Date(ts).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
function icsFold(l){ if(l.length<=74) return l; const out=[]; let s=l; out.push(s.slice(0,74)); s=s.slice(74); while(s.length){ out.push(' '+s.slice(0,73)); s=s.slice(73); } return out.join('\r\n'); }
function icsText(){ const stamp=icsZ(Date.now()), ab=Date.now()-ABH_ZURUECK*864e5;
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Personal Dashboard//Einkaufsliste//DE','CALSCALE:GREGORIAN','METHOD:PUBLISH',
    'X-WR-CALNAME:Einkauf – Abholung','X-WR-TIMEZONE:Europe/Berlin','REFRESH-INTERVAL;VALUE=DURATION:PT1H','X-PUBLISHED-TTL:PT1H'];
  abhAlle().filter(a=>abhEnde(a)>ab).forEach(a=>{ const d=a.datum.replace(/-/g,''), nd=isoTag(new Date(abhTs(a)+36*H)).replace(/-/g,'');
    L.push('BEGIN:VEVENT','UID:'+a.id+'@einkauf','DTSTAMP:'+stamp,
      ...(a.von?['DTSTART:'+icsZ(abhTs(a,a.von)),'DTEND:'+icsZ(abhEnde(a))]:['DTSTART;VALUE=DATE:'+d,'DTEND;VALUE=DATE:'+nd]),
      'SUMMARY:'+icsEsc('Einkauf abholen'+(a.ort?' – '+a.ort:'')));
    if(a.ort) L.push('LOCATION:'+icsEsc(a.ort));
    const desc=[a.pin?'PIN: '+a.pin:'',a.nr?'Bestellnummer: '+a.nr:'',a.zahlung?'Zahlungsart: '+a.zahlung:'',a.notiz,a.wer?'eingetragen von '+pName(a.wer):''].filter(Boolean).join('\n'); if(desc) L.push('DESCRIPTION:'+icsEsc(desc));
    const al=icsEsc('Einkauf abholen'+(a.pin?' – PIN '+a.pin:''));
    (a.von?ABH_ERINN:['PT9H']).forEach(tr=>L.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+al,'TRIGGER:'+tr,'END:VALARM')); L.push('END:VEVENT'); });
  L.push('END:VCALENDAR'); return L.map(icsFold).join('\r\n')+'\r\n'; }
let lastIcs='', icsT=null;
const icsDarf=()=>!!window.__PI_SYNC&&canEdit();
function pushIcs(){ if(!icsDarf()||!D) return; const body=icsText(), sig=body.replace(/DTSTAMP:\w+/g,''); if(sig===lastIcs) return; lastIcs=sig;
  fetch('/api/ics_einkauf',{method:'PUT',headers:{'Content-Type':'text/calendar'},body}).then(r=>{ if(!r.ok) lastIcs=''; }).catch(()=>{ lastIcs=''; }); }
const aboUrl=()=>location.origin+'/einkauf.ics', aboWebcal=()=>'webcal://'+location.host+'/einkauf.ics';
function aboCopy(){ const t=aboUrl(), el=$('aboIn');
  const alt=()=>{ if(!el) return toast('Kopieren nicht möglich'); el.focus(); el.select(); let ok=false; try{ ok=document.execCommand('copy'); }catch(_){} toast(ok?'Adresse kopiert':'Adresse ist markiert – jetzt kopieren'); };
  if(navigator.clipboard&&window.isSecureContext) navigator.clipboard.writeText(t).then(()=>toast('Adresse kopiert')).catch(alt); else alt(); }

/* ---------- Ansicht ---------- */
const fT=ts=>{ const d=new Date(ts), t=new Date(); const heute=d.toDateString()===t.toDateString(), gestern=new Date(t-864e5).toDateString()===d.toDateString();
  return (heute?'heute':gestern?'gestern':d.getDate()+'.'+(d.getMonth()+1)+'.')+' '+d.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}); };
function row(it){ const done=it.status==='gekauft', ed=canEdit(), m=[];
  if(it.dr&&!done) m.push('<span class="dr">dringend</span>');
  if(it.marke) m.push(`<span class="mk">${esc(it.marke)}${it.mok?' <i>o. ä.</i>':''}</span>`);
  if(it.notiz) m.push(`<span class="no">${esc(it.notiz)}</span>`);
  if(done) m.push(`<span>${av(it.gekauftVon,'s')}${it.bestellt?'bestellt':'gekauft'} von ${esc(it.gekauftVon===me?'dir':pName(it.gekauftVon))}</span>`);
  else if(it.von&&it.von!==me) m.push(`<span>${av(it.von,'s')}von ${esc(pName(it.von))}</span>`);
  return `<div class="it${done?' done':''}${lastAdd.includes(it.id)?' flash':''}">
    <button class="ck" data-tick="${it.id}" aria-pressed="${done}" aria-label="${done?'Zurück auf die Liste':'Gekauft'}: ${esc(it.name)}"${ed?'':' disabled'}><i>${CHK}</i></button>
    <button class="ib" data-edit="${it.id}"${ed?'':' disabled'}><span class="nm">${esc(it.name)}${it.menge?`<span class="mg">${esc(it.menge)}</span>`:''}</span>${m.length?`<span class="mt">${m.join('')}</span>`:''}</button></div>`; }
function render(){ if(!D) return; const O=offen(), W=imWagen(), G=gekaufte(), ed=canEdit();
  const nD=O.filter(i=>i.dr).length;
  $('sub').textContent=O.length?`${O.length} Artikel offen`+(nD?` · ${nD} dringend`:'')+(W.length?` · ${W.length} im Wagen`:''):(W.length?`${W.length} im Wagen`:'alles erledigt')+(ROLE&&ROLE.ro?' · nur ansehen':'');
  $('meAv').innerHTML=me?av(me):'';
  let h='';
  if(ed) h+=`<div class="qwrap"><div class="qa"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
    <input id="qa" value="${esc(qa)}" placeholder="Was fehlt? z. B. 2 Milch, Brot" autocomplete="off" autocapitalize="sentences" enterkeyhint="done" aria-label="Artikel eintragen – mehrere mit Komma, Menge vorn oder hinten, Notiz in Klammern">
    <button class="btn pri sm" data-add="1">Eintragen</button></div><div class="pv" id="pv">${qaPreview()}</div></div>`;
  const F=ed?oft():[];
  if(F.length) h+=`<div class="oft"><div class="lt">Oft gekauft</div><div class="chips" role="group" aria-label="Oft gekauft – antippen zum Eintragen">${F.map(n=>`<button class="chip" data-oft="${esc(n)}"><b>+</b> ${esc(n)}</button>`).join('')}</div></div>`;
  h+=abhCard();
  const by={}; O.forEach(i=>(by[i.ber]=by[i.ber]||[]).push(i));
  Object.keys(by).sort((a,b)=>ord(a)-ord(b)).forEach(b=>{ const L=by[b].sort((x,y)=>(!!y.dr-!!x.dr)||(x.erst||0)-(y.erst||0));
    h+=`<section class="sec"><h2>${esc(BL[b])}<span class="n">${L.length}</span></h2><div class="list">${L.map(row).join('')}</div></section>`; });
  if(!O.length) h+=`<div class="card" style="margin-top:16px"><div class="empty">${W.length?'Alles im Wagen.':'Die Liste ist leer.'}${ed?' Oben eintippen, was fehlt – mehrere Artikel mit Komma.':''}</div></div>`;
  if(W.length) h+=`<section class="sec wagen"><h2>Im Wagen<span class="n">${W.length}</span></h2><div class="list">${W.map(row).join('')}</div></section>`;
  if((G.length||O.length)&&ed) h+=`<div class="row2">${O.length>1?'<button class="btn sm" data-mehr="1">Mehrere abhaken</button>':''}${O.length?'<button class="btn sm" data-exp="1">Export für Online-Bestellung</button>':''}${G.length?`<button class="btn sm" data-clear="1">Gekaufte entfernen (${G.length})</button>`:''}</div>`;
  const a=document.activeElement, keep=a&&a.id==='qa', pos=keep?a.selectionStart:0;
  $('main').innerHTML=h; lastAdd=[];
  if(keep){ const q=$('qa'); if(q){ q.focus(); try{ q.setSelectionRange(pos,pos); }catch(_){} } }
  stamp(); }

/* ---------- Blätter ---------- */
function openSheet(s){ sheet=s; drawSheet(); $('ov').classList.add('show'); }
function closeSheet(){ sheet=null; $('ov').classList.remove('show'); render(); }
function drawSheet(){ const s=sheet, d=$('dlg'); if(!s) return;
  if(s.m==='edit'){ const neu=!s.id, it=neu?s.neu:D.items[s.id]; if(!it||it.del) return closeSheet();
    const f=s.f||(s.f={name:it.name,menge:it.menge||'',notiz:it.notiz||'',marke:it.marke||'',mok:!!it.mok,dr:!!it.dr,ber:it.ber});
    d.innerHTML=`<div class="dh"><h3 id="dlgT">${neu?'Neuer Artikel':esc(it.name)}</h3><button class="x" data-close="1" aria-label="Schließen">×</button></div>
    <div class="db">
      ${s.dup?'<p class="note">Steht schon auf der Liste – hier ergänzen.</p>':''}
      <div class="fs"><label class="lt" for="eN">Artikel</label><input class="in" id="eN" value="${esc(f.name)}" autocomplete="off"></div>
      <div class="two mm"><div class="fs"><label class="lt" for="eM">Menge</label><div class="step"><button class="x" data-step="-1" aria-label="Menge verringern">−</button><input class="in" id="eM" value="${esc(f.menge)}" placeholder="1×" autocomplete="off"><button class="x" data-step="1" aria-label="Menge erhöhen">+</button></div></div>
        <div class="fs"><label class="lt" for="eB">Marke</label><input class="in" id="eB" value="${esc(f.marke)}" placeholder="egal" autocomplete="off" list="markeL"><datalist id="markeL">${marken().map(m=>`<option value="${esc(m)}">`).join('')}</datalist></div></div>
      <label class="sw"${f.marke?'':' hidden'} id="eOkL"><input type="checkbox" id="eOk"${f.mok?' checked':''}> Ähnliche andere Marke ist auch ok</label>
      <div class="fs"><label class="lt" for="eT">Notiz</label><input class="in" id="eT" value="${esc(f.notiz)}" placeholder="z. B. laktosefrei, Bio, 3,5 %" autocomplete="off"></div>
      <label class="sw"><input type="checkbox" id="eD"${f.dr?' checked':''}> Dringend – wird ganz oben angezeigt</label>
      <div class="fs"><span class="lt">Bereich im Laden</span><div class="fl">${D.set.order.map(k=>`<button class="opt" data-ber="${k}" aria-pressed="${f.ber===k}">${esc(BL[k])}</button>`).join('')}</div></div>
      ${s.mem?`<p class="note">${esc(s.mem)} vom letzten Mal übernommen – einfach ändern oder leeren.</p>`:''}
      ${neu?`<p class="note">Marke, Notiz und Bereich werden für „${esc(f.name)}“ gemerkt und beim nächsten Mal vorgeschlagen.</p>`
        :`<p class="note">Eingetragen von ${esc(it.von===me?'dir':pName(it.von))} · ${esc(fT(it.erst||it.upd))}${it.status==='gekauft'?`<br>Gekauft von ${esc(it.gekauftVon===me?'dir':pName(it.gekauftVon))} · ${esc(fT(it.gekauftAm))}`:''}<br>Marke, Notiz und Bereich gelten künftig auch, wenn „${esc(it.name)}“ wieder eingetragen wird.</p>`}
    </div>
    <div class="df">${neu?'':'<button class="btn dng" data-del="1">Löschen</button>'}<span class="sp"></span>${!neu&&it.status==='gekauft'?'<button class="btn" data-back="1">Wieder auf die Liste</button>':''}<button class="btn pri" data-save="1">${neu?'Eintragen':'Speichern'}</button></div>`;
    if((neu||s.dup)&&!s.drawn) setTimeout(()=>{ const m=$('eM'); if(m&&innerWidth>640&&!m.value) m.focus(); },60); s.drawn=1; return; }
  if(s.m==='exp'){ const A=expAlle(), W=expWahl(), t=expCsv(), leer=!W.length?' disabled':'';
    d.innerHTML=`<div class="dh"><h3 id="dlgT">Export für Online-Bestellung</h3><button class="x" data-close="1" aria-label="Schließen">×</button></div>
    <div class="db"><p class="note">Die ausgewählten Artikel als CSV – in Laden-Reihenfolge, mit Anzahl, Menge und Notiz. Datei oder Text an Claude geben und sagen: <b>„Bestell das bei REWE“</b>. Der Assistent legt alles in den Warenkorb, fragt bei ähnlichen Artikeln im Angebot nach und schickt die Bestellung nicht selbst ab.</p>
      <div class="fs"><div class="lrow"><span class="lt" id="expL">Artikel · <span id="expN">${W.length} von ${A.length}</span></span><button class="btn sm" data-selall="1">${W.length===A.length?'Keine':'Alle'}</button></div>
        ${A.length?`<div class="sl" role="group" aria-labelledby="expL">${A.map(i=>`<label><input type="checkbox" data-sel="${esc(i.id)}"${s.sel.has(i.id)?' checked':''}><span class="tx">${esc(i.name)}${i.menge?`<span class="mg">${esc(i.menge)}</span>`:''}${i.marke?`<span class="no">${esc(i.marke)}</span>`:''}${i.notiz?`<span class="no">${esc(i.notiz)}</span>`:''}</span></label>`).join('')}</div>`:'<p class="note">Keine offenen Artikel mehr.</p>'}</div>
      <div class="fl"><button class="btn pri" data-csvdl="1"${leer}>CSV herunterladen</button><button class="btn" data-csvcp="1"${leer}>CSV kopieren</button></div>
      <div class="fs"><label class="lt" for="csvTa">Inhalt</label><textarea class="in csv" id="csvTa" readonly rows="7" spellcheck="false">${esc(t)}</textarea></div>
      <p class="note">Nach der Bestellung: Häkchen bei allem entfernen, was nicht bestellt wurde (z. B. aus dem Warenkorb genommen), dann abhaken. Die abgehakten Artikel landen unter „Im Wagen“ und zählen für „Oft gekauft“, der Rest bleibt auf der Liste.</p></div>
    <div class="df"><span class="sp"></span><button class="btn" data-bestellt="1"${leer}>${expBtnTxt(W.length,A.length)}</button></div>`; return; }
  if(s.m==='mehr'){ const A=expAlle(), W=expWahl(), leer=!W.length?' disabled':'';
    d.innerHTML=`<div class="dh"><h3 id="dlgT">Mehrere abhaken</h3><button class="x" data-close="1" aria-label="Schließen">×</button></div>
    <div class="db"><p class="note">Alles, was im Wagen liegt, auf einmal abhaken. Häkchen bei dem entfernen, was du nicht bekommen hast – das bleibt auf der Liste.</p>
      <div class="fs"><div class="lrow"><span class="lt" id="expL">Gekauft · <span id="expN">${W.length} von ${A.length}</span></span><button class="btn sm" data-selall="1">${W.length===A.length?'Keine':'Alle'}</button></div>
        ${A.length?`<div class="sl" role="group" aria-labelledby="expL">${A.map(i=>`<label><input type="checkbox" data-sel="${esc(i.id)}"${s.sel.has(i.id)?' checked':''}><span class="tx">${esc(i.name)}${i.menge?`<span class="mg">${esc(i.menge)}</span>`:''}<span class="no">${esc(BL[i.ber])}${i.marke?' · '+esc(i.marke):''}${i.notiz?' · '+esc(i.notiz):''}</span></span></label>`).join('')}</div>`:'<p class="note">Keine offenen Artikel mehr.</p>'}</div></div>
    <div class="df"><span class="sp"></span><button class="btn pri" data-gekauft="1"${leer}>${expBtnTxt(W.length,A.length,'gekauft')}</button></div>`; return; }
  if(s.m==='abh'){ const a=s.id?D.abh[s.id]:null; if(s.id&&(!a||a.del)) return closeSheet();
    const f={datum:isoTag(new Date(Date.now()+864e5)),von:'',bis:'',ort:orte()[0]||'',pin:'',nr:'',zahlung:zahlungen()[0]||'',notiz:'',...(a||{})};
    d.innerHTML=`<div class="dh"><h3 id="dlgT">${a?'Abholtermin':'Neuer Abholtermin'}</h3><button class="x" data-close="1" aria-label="Schließen">×</button></div>
    <div class="db">
      ${a&&(a.pin||a.nr)?`<div class="zeig"><span class="lt">Beim Abholen zeigen</span>${a.pin?`<div><small>PIN</small><b>${esc(a.pin)}</b></div>`:''}${a.nr?`<div><small>Bestellnummer</small><b>${esc(a.nr)}</b></div>`:''}</div>`:''}
      <div class="fs"><label class="lt" for="aX">Abholinfos einfügen</label><textarea class="in" id="aX" rows="2" placeholder="Text aus der REWE-Bestätigung hier einfügen – PIN, Bestellnummer, Termin, Adresse und Zahlungsart werden übernommen"></textarea></div>
      <div class="fs"><label class="lt" for="aD">Datum</label><input class="in" type="date" id="aD" value="${esc(f.datum)}"></div>
      <div class="two tt"><div class="fs"><label class="lt" for="aV">Von</label><input class="in" type="time" id="aV" value="${esc(f.von)}"></div>
        <div class="fs"><label class="lt" for="aB">Bis</label><input class="in" type="time" id="aB" value="${esc(f.bis)}"></div></div>
      <div class="fs"><label class="lt" for="aO">Adresse</label><input class="in" id="aO" value="${esc(f.ort)}" placeholder="z. B. REWE, Hauptstraße 1, 12345 Musterstadt" autocomplete="off" list="ortL"><datalist id="ortL">${orte().map(o=>`<option value="${esc(o)}">`).join('')}</datalist></div>
      <div class="two tt"><div class="fs"><label class="lt" for="aP">PIN</label><input class="in mono" id="aP" value="${esc(f.pin)}" inputmode="numeric" autocomplete="off"></div>
        <div class="fs"><label class="lt" for="aR">Bestellnummer</label><input class="in mono" id="aR" value="${esc(f.nr)}" autocomplete="off" autocapitalize="characters"></div></div>
      <div class="fs"><label class="lt" for="aZ">Zahlungsart</label><input class="in" id="aZ" value="${esc(f.zahlung)}" placeholder="z. B. Kreditkarte" autocomplete="off" list="zahlL"><datalist id="zahlL">${[...new Set(zahlungen().concat(['Kreditkarte','PayPal','Lastschrift','Bar/Karte im Markt']))].map(o=>`<option value="${esc(o)}">`).join('')}</datalist></div>
      <div class="fs"><label class="lt" for="aN">Notiz</label><input class="in" id="aN" value="${esc(f.notiz)}" placeholder="z. B. wer abholt" autocomplete="off"></div>
      <p class="note">Ohne Uhrzeit steht der Termin ganztägig im Kalender. Erinnerungen: 1 Stunde und 15 Minuten vorher (ganztägig: um 9 Uhr).${a&&a.wer?`<br>Eingetragen von ${esc(a.wer===me?'dir':pName(a.wer))}.`:''}</p>
    </div>
    <div class="df">${a?'<button class="btn dng" data-abhdel="1">Löschen</button>':''}<span class="sp"></span><button class="btn" data-abo="1">Kalender-Abo</button><button class="btn pri" data-abhsave="1">${a?'Speichern':'Eintragen'}</button></div>`; return; }
  if(s.m==='abo'){ const pi=!!window.__PI_SYNC;
    d.innerHTML=`<div class="dh"><h3 id="dlgT">Kalender-Abo</h3><button class="x" data-close="1" aria-label="Schließen">×</button></div>
    <div class="db">${pi?`<p class="note">Alle Abholtermine als abonnierbarer Kalender – Änderungen erscheinen von selbst (der Kalender fragt etwa stündlich nach). Funktioniert, solange das Gerät im Heimnetz ist.</p>
      <div class="fl"><a class="btn pri" href="${esc(aboWebcal())}">Im Kalender abonnieren</a><button class="btn" data-abocp="1">Adresse kopieren</button></div>
      <div class="fs"><label class="lt" for="aboIn">Adresse</label><input class="in mono" id="aboIn" value="${esc(aboUrl())}" readonly></div>
      <p class="note"><b>iPhone/iPad:</b> „Im Kalender abonnieren“ antippen – oder Einstellungen › Kalender › Accounts › Account hinzufügen › Andere › Kalenderabo hinzufügen und die Adresse einfügen.<br>Damit die Erinnerungen (1 Std. und 15 Min. vorher) sicher kommen: beim Abo „Hinweise entfernen“ ausschalten und unter Einstellungen › Mitteilungen › Kalender „Dringliche Mitteilungen“ einschalten – dann auch im Fokus-Modus.<br><b>Android/Google:</b> Google Kalender im Browser › Weitere Kalender › Per URL. <b>Outlook:</b> Kalender hinzufügen › Aus dem Internet abonnieren.</p>
      ${icsDarf()?'':'<p class="note">Der Kalender wird aktualisiert, sobald jemand, der die Einkaufsliste bearbeiten darf, sie öffnet.</p>'}`
      :'<p class="note">Das Kalender-Abo gibt es nur, wenn die Einkaufsliste auf dem Pi läuft.</p>'}</div>`; return; }
  if(s.m==='set'){ const O=D.set.order;
    d.innerHTML=`<div class="dh"><h3 id="dlgT">Reihenfolge im Laden</h3><button class="x" data-close="1" aria-label="Schließen">×</button></div>
    <div class="db"><p class="note">So, wie du durch deinen Laden gehst – die Liste ist in dieser Reihenfolge sortiert. Gilt für die ganze Familie.</p>
      <div class="ord">${O.map((k,i)=>`<div class="or"><span class="nr">${i+1}</span><span class="tx">${esc(BL[k])}</span><button class="x" data-up="${i}" aria-label="${esc(BL[k])} nach oben"${i?'':' disabled'}>↑</button><button class="x" data-dn="${i}" aria-label="${esc(BL[k])} nach unten"${i<O.length-1?'':' disabled'}>↓</button></div>`).join('')}</div>
      <div><button class="btn sm" data-ordreset="1">Standard-Reihenfolge</button></div>
      <p class="note">Abgehakte Artikel bleiben 24 Stunden unter „Im Wagen“ und lassen sich dort zurückholen. Nach 7 Tagen räumt die Liste sie selbst weg. Was oft gekauft wird, erscheint oben als Vorschlag.</p></div>`; return; }
}
function readF(){ const f=sheet.f, v=id=>{ const e=$(id); return e?e.value.trim():''; };
  f.name=v('eN'); f.menge=v('eM'); f.notiz=v('eT'); f.marke=v('eB'); f.mok=!!($('eOk')&&$('eOk').checked); f.dr=!!($('eD')&&$('eD').checked); return f; }
const marken=()=>[...new Set(live('arts').map(a=>a.marke).concat(live('items').map(i=>i.marke)).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'de'));
/* −/+ an der Menge: „2×“ → „3×“, „500 g“ → „600 g“, „1,5 l“ → „2 l“; leer zählt als 1× */
function stepMenge(m,d){ m=String(m||'').trim(); const x=/^(\d+(?:[.,]\d+)?)\s*(.*)$/.exec(m); let n=x?parseFloat(x[1].replace(',','.')):m?null:1, u=x?x[2].trim():'×';
  if(n==null) return m;   // freier Text: nicht anfassen
  const st=/^(g|gr|ml)$/i.test(u)?(n+d*100>=100||d>0&&n>=100?100:50):/^(kg|l|liter)$/i.test(u)?0.5:1;
  n=Math.round((n+d*st)*100)/100; if(n<=0) return '';
  const t=String(n).replace('.',','); return !u||/^(x|×)$/i.test(u)?t+'×':t+' '+u; }
function saveEdit(){ const f=readF(), n=f.name; if(!n){ toast('Bitte einen Namen eingeben'); return; }
  const nm=n.charAt(0).toUpperCase()+n.slice(1);
  if(!sheet.id){ sheet=null; $('ov').classList.remove('show'); qa='';
    addItems([{name:nm,menge:f.menge,notiz:f.notiz,marke:f.marke,mok:f.marke?f.mok:false,dr:f.dr,ber:f.ber,blatt:1}]); return; }
  const it=D.items[sheet.id]; if(!it) return;
  it.name=nm; it.menge=f.menge; it.notiz=f.notiz; it.marke=f.marke; it.mok=f.marke?f.mok:false; it.dr=f.dr; it.ber=f.ber; put('items',it);
  merke(it);   // Bereich, Marke und Notiz merken
  save(); closeSheet(); toast('Gespeichert'); }

/* ---------- Ereignisse ---------- */
document.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b||b.disabled) return; const ds=b.dataset;
  if(ds.add){ const L=parseAll(qa); if(!L.length){ toast('Bitte eintippen, was fehlt'); const q=$('qa'); if(q) q.focus(); return; }
    if(L.length===1){ const r=L[0], ex=offen().find(i=>norm(i.name)===norm(r.name)); if(document.activeElement) document.activeElement.blur();   // ein Artikel: gleich die Details zeigen
      if(ex){ qa=''; const f={name:ex.name,menge:r.menge||ex.menge||'',notiz:r.notiz||ex.notiz||'',marke:ex.marke||'',mok:!!ex.mok,dr:!!ex.dr,ber:ex.ber}; return openSheet({m:'edit',id:ex.id,dup:1,f}); }
      const a=artOf(r.name)||{}, mem=[!r.notiz&&a.notiz?'Notiz':'',a.marke?'Marke':''].filter(Boolean);
      return openSheet({m:'edit',id:null,mem:mem.join(' und '),neu:{name:r.name,menge:r.menge||'',notiz:r.notiz||a.notiz||'',marke:a.marke||'',mok:!!a.mok,ber:guessBer(r.name),von:me||''}}); }
    qa=''; addItems(L); const q=$('qa'); if(q&&innerWidth>640) q.focus(); return; }
  if(ds.oft) return addItems([{name:ds.oft,menge:'',notiz:''}]);
  if(ds.tick) return tick(ds.tick);
  if(ds.edit) return openSheet({m:'edit',id:ds.edit});
  if(ds.clear) return aufraeumen();
  if(ds.exp) return openExp();
  if(ds.mehr) return openExp('mehr');
  if(ds.gekauft){ const W=expWahl(); if(!W.length) return toast('Nichts ausgewählt'); return alleBestellt(W,true); }
  if(ds.csvdl) return csvDownload();
  if(ds.csvcp) return csvCopy();
  if(ds.bestellt){ const W=expWahl(), A=expAlle(); if(!W.length) return toast('Nichts ausgewählt');
    if(!confirm(W.length===A.length?(W.length===1?`„${W[0].name}“ als bestellt abhaken?`:`Alle ${W.length} Artikel als bestellt abhaken?`)
      :`${W.length} von ${A.length} Artikeln als bestellt abhaken? Die ${A.length-W.length} abgewählten bleiben auf der Liste.`)) return;
    return alleBestellt(W); }
  if(ds.selall&&SELM()){ const A=expAlle(), alle=A.every(i=>sheet.sel.has(i.id));
    sheet.sel=new Set(alle?[]:A.map(i=>i.id)); document.querySelectorAll('[data-sel]').forEach(c=>{ c.checked=sheet.sel.has(c.dataset.sel); }); return expUpdate(); }
  if(ds.abhneu) return openSheet({m:'abh',id:null});
  if(ds.abh) return openSheet({m:'abh',id:ds.abh});
  if(ds.abo) return openSheet({m:'abo'});
  if(ds.abocp) return aboCopy();
  if(ds.close) return closeSheet();
  if(!sheet) return;
  if(sheet.m==='abh'){
    if(ds.abhsave) return abhSpeichern();
    if(ds.abhdel&&sheet.id){ const a=D.abh[sheet.id], was=JSON.parse(JSON.stringify(a)); rm('abh',sheet.id); save(); closeSheet();
      return toast('Abholtermin gelöscht',()=>{ D.abh[was.id]=was; put('abh',D.abh[was.id]); save(); render(); }); }
  }
  if(sheet.m==='edit'){
    if(ds.ber){ readF().ber=ds.ber; document.querySelectorAll('[data-ber]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.ber===ds.ber)); return; }
    if(ds.step){ const m=$('eM'); m.value=stepMenge(m.value,+ds.step); return; }
    if(ds.save) return saveEdit();
    if(ds.del&&sheet.id){ const it=D.items[sheet.id]; rm('items',sheet.id); save(); closeSheet(); return toast(`„${it.name}“ gelöscht`); }
    if(ds.back){ const id=sheet.id; closeSheet(); return tick(id); }
  }
  if(sheet.m==='set'){ const O=D.set.order;
    if(ds.up!=null||ds.dn!=null){ const i=+(ds.up!=null?ds.up:ds.dn), j=ds.up!=null?i-1:i+1; if(j<0||j>=O.length) return; [O[i],O[j]]=[O[j],O[i]]; D.set.upd=Date.now(); save(); drawSheet();
      const f=document.querySelector(`[data-${ds.up!=null?'up':'dn'}="${j}"]`); if(f&&!f.disabled) f.focus(); return; }
    if(ds.ordreset){ D.set.order=BER.map(x=>x[0]); D.set.upd=Date.now(); save(); drawSheet(); return toast('Standard-Reihenfolge'); }
  }
});
document.addEventListener('input',e=>{ if(e.target.id==='aX'){ const v=e.target.value; if(/PIN|Bestellnummer|Abholtermin|\d{1,2}\.\d{1,2}\.\d{4}/i.test(v)) abhEinfuegen(v); return; }
  if(e.target.id==='eB'){ const l=$('eOkL'); if(l) l.hidden=!e.target.value.trim(); return; }
  if(e.target.id==='qa'){ qa=e.target.value; const p=$('pv'); if(p) p.innerHTML=qaPreview(); } });
document.addEventListener('change',e=>{ const c=e.target; if(!c.dataset||c.dataset.sel==null||!SELM()) return;
  if(c.checked) sheet.sel.add(c.dataset.sel); else sheet.sel.delete(c.dataset.sel); expUpdate(); });
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&sheet) return closeSheet();
  if(e.key==='Enter'&&e.target.id==='qa'){ e.preventDefault(); const b=document.querySelector('[data-add]'); if(b) b.click(); }
  if(e.key==='Enter'&&sheet&&sheet.m==='edit'&&/^e[NMTB]$/.test(e.target.id)){ e.preventDefault(); saveEdit(); }
  if(e.key==='Enter'&&sheet&&sheet.m==='abh'&&/^a[ONPRZ]$/.test(e.target.id)){ e.preventDefault(); abhSpeichern(); }
});
$('ov').addEventListener('click',e=>{ if(e.target.id==='ov') closeSheet(); });

/* ---------- Dashboard-Kachel ---------- */
function sumObj(){ const O=offen().sort((a,b)=>(!!b.dr-!!a.dr)||ord(a.ber)-ord(b.ber)||(a.erst||0)-(b.erst||0));
  return {v:1,savedAt:Date.now(),zahl:{wert:O.length,label:O.length===1?'Artikel auf der Liste':'Artikel auf der Liste'},
    zeilen:O.slice(0,6).map(i=>({t:i.name+(i.menge?' · '+i.menge:''),ton:i.dr?'bad':undefined,sub:[i.dr?'dringend':'',BL[i.ber],i.marke,i.notiz,i.von&&i.von!==me?'von '+pName(i.von):''].filter(Boolean).join(' · ')})),
    termine:abhKommend().slice(0,6).map(a=>({t:'Einkauf abholen'+(a.ort?' · '+a.ort:''),due:abhTs(a,a.von||(a.bis?'':'23:59')),datum:a.datum,st:'Abholung'})),
    leer:'Die Einkaufsliste ist leer'}; }
window.__dashSum=()=>{ try{ return D?sumObj():null; }catch(e){ return null; } };
function pushSum(){ if(!window.__PI_SYNC||!D) return; fetch('/api/sum_einkauf',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(sumObj())}).catch(()=>{}); }

/* ---------- Kleinkram ---------- */
function stamp(){ const el=$('saved'); if(el) el.textContent=D.savedAt?'gespeichert '+new Date(D.savedAt).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})+(window.__PI_SYNC?' · für alle auf dem Pi':' · nur auf diesem Gerät'):''; }
let toastT; function toast(m,undo){ const t=$('toast'); t.innerHTML=esc(m)+(undo?'<button id="undoBtn">Rückgängig</button>':''); t.classList.add('show'); clearTimeout(toastT);
  if(undo) $('undoBtn').onclick=()=>{ undo(); t.classList.remove('show'); };
  toastT=setTimeout(()=>t.classList.remove('show'),undo?5000:2600); }
function setTheme(th){ document.documentElement.setAttribute('data-theme',th); try{ localStorage.setItem(THEME,th); }catch(e){} }
function cleanup(){ if(!canEdit()) return; const alt=gekaufte().filter(i=>Date.now()-(+i.gekauftAm||0)>D_WEG); if(!alt.length) return; alt.forEach(i=>rm('items',i.id)); save(); }

(function init(){
  try{ const th=localStorage.getItem(THEME); if(th) document.documentElement.setAttribute('data-theme',th); }catch(e){}
  if(!me&&!ROLE) me=(PL.find(p=>p.owner)||PL[0]).id;
  load(); cleanup(); render(); loadPersons(); setTimeout(()=>{ pushSum(); pushIcs(); },1500);
  if(window.__PI_SYNC) $('homeBtn').hidden=false;
  $('themeBtn').onclick=()=>{ const dark=document.documentElement.getAttribute('data-theme')==='dark'||(!document.documentElement.getAttribute('data-theme')&&matchMedia('(prefers-color-scheme: dark)').matches); setTheme(dark?'light':'dark'); };
  $('setBtn').onclick=()=>openSheet({m:'set'});
  if(location.hash==='#neu'){ history.replaceState(null,'',location.pathname); setTimeout(()=>{ const q=$('qa'); if(q) q.focus(); },100); }
  /* Änderungen anderer Geräte (sync.js meldet sie als storage-Ereignis): neu zeichnen, außer es ist gerade ein Blatt offen */
  window.addEventListener('storage',e=>{ if(e.key!==KEY||!e.newValue) return; let x=null; try{ x=JSON.parse(e.newValue); }catch(_){} if(!x) return; D=normalize(x);
    clearTimeout(icsT); icsT=setTimeout(pushIcs,1200);   // Kalender auch nach Änderungen anderer Geräte auf den neuen Stand bringen
    if(!sheet) render(); else if(sheet.m==='set') drawSheet();
    else if(SELM()){ const L=document.querySelectorAll('[data-sel]'), A=expAlle();   // Liste nur neu zeichnen, wenn sich Artikel geändert haben
      if(L.length!==A.length||A.some((i,k)=>L[k].dataset.sel!==i.id)){ const db=document.querySelector('.db'), y=db?db.scrollTop:0; drawSheet(); const n=document.querySelector('.db'); if(n) n.scrollTop=y; } else expUpdate(); } });
  document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible'&&!sheet) render(); });
})();
