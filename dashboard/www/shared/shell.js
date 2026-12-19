/* Gemeinsame Schicht für alle Tools auf dem Pi (wird vom Server in den <head> jeder Tool-Seite eingefügt).
   - html[data-app] setzen (für shell.css)
   - Home-Knopf zum Dashboard in Tools, die keinen haben
   - Tool-Leiste (links, am Handy unten) auf Startseite und in allen Tools
   - Zusatzwerte für die Kacheln der Startseite (Feld „ex“ in der Kurzinfo)
   - Hell/Dunkel: ein Wechsel in einem Tool gilt für alle Tools und das Dashboard
   Die Tool-Dateien bleiben unverändert. Fehlt etwas Erwartetes, passiert nichts. */
(function(){
  var MAP={semesterplaner:'planer',notencockpit:'noten',aufgaben:'aufgaben',ernaehrung:'essen',haushaltsbuch:'haushalt',training:'training'};
  var file=(location.pathname.split('/').pop()||'').replace(/\.html?$/i,'').toLowerCase();
  var start=location.pathname==='/'||file==='index';
  var app=start?'start':MAP[file]||file.replace(/[^a-z0-9]/g,'')||'tool';
  var root=document.documentElement; root.setAttribute('data-app',app);
  var KEYS=['launcher_theme','sp_theme','cockpit_theme','aufg_theme','essen_theme','haushalt_theme','training_theme'];

  /* Ohne eigene Wahl ist das Dashboard dunkel; „wie das Gerät“ (Einstellungen im Cockpit) merkt sich launcher_theme = system */
  try{ var th0=localStorage.getItem('launcher_theme'); if(th0==='dark'||th0==='light') root.setAttribute('data-theme',th0); else if(th0!=='system') root.setAttribute('data-theme','dark'); }catch(e){}
  var still=location.hash==='#hintergrund'||window.top!==window.self;   // unsichtbar geladen (Kurzinfo, Abhaken): ohne Leiste
  if(!still) root.setAttribute('data-nav','');

  function ready(fn){ if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',fn); else fn(); }
  var HOME='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-8 9 8M5 10v10h14V10"/></svg>';

  ready(function(){
    if(!still) try{ leiste(); }catch(e){}
    if(!start) try{
      var hdr=document.querySelector('header');
      if(hdr&&!document.getElementById('homeBtn')&&!hdr.querySelector('.pdhome')){
        var a=document.createElement('a'); a.href='/'; a.className='ibtn pdhome'; a.title='Zum Dashboard'; a.setAttribute('aria-label','Zum Dashboard'); a.innerHTML=HOME;
        /* direkt hinter den Titel: am Handy steht er so in der Titelzeile, die Knopfleiste darunter behält ihren Platz */
        var brand=hdr.querySelector('.brand');
        if(brand&&brand.parentNode===hdr) hdr.insertBefore(a,brand.nextSibling); else hdr.appendChild(a);
      }
    }catch(e){}
    /* Theme: nach einem Klick auf den Theme-Knopf (oder die Auswahl in den Einstellungen) den Stand für alle Tools merken */
    document.addEventListener('click',function(e){
      var t=e.target&&e.target.closest&&e.target.closest('#themeBtn,[data-theme-set]'); if(!t) return;
      setTimeout(function(){ try{
        var th=root.getAttribute('data-theme');
        if(t.getAttribute('data-theme-set')==='system'||!th) { KEYS.forEach(function(k){ localStorage.removeItem(k); }); localStorage.setItem('launcher_theme','system'); }
        else if(th==='dark'||th==='light') KEYS.forEach(function(k){ localStorage.setItem(k,th); });
      }catch(_){} },0);
    });
  });

  /* ---------- Tool-Leiste ---------- */
  var I={heute:HOME,
    planer:'<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>',aufgaben:'<path d="M9 11l3 3 8-8M20 12v7H4V5h10"/>',noten:'<path d="M4 20V10M10 20V4M16 20v-8M21 20H3"/>',
    essen:'<path d="M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 3c-2 2-3 5-3 8h3v10"/>',einkauf:'<path d="M5 9h14l-1.6 10.2a2 2 0 0 1-2 1.8H8.6a2 2 0 0 1-2-1.8zM8.5 9a3.5 3.5 0 0 1 7 0"/>',
    haushalt:'<path d="M3 6h18v13H3zM3 10h18M7 15h4"/>',training:'<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',mehr:'<path d="M4 6h16M4 12h16M4 18h16"/>',tool:'<path d="M5 5h6v6H5zM13 5h6v6h-6zM5 13h6v6H5zM13 13h6v6h-6z"/>'};
  function ic(k){ var p=I[k]||I.tool; return p.indexOf('<svg')===0?p:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'; }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  var STD=[['planer','Semesterplaner.html','Planer'],['aufgaben','Aufgaben.html','Aufgaben'],['noten','Notencockpit.html','Noten'],['essen','Ernaehrung.html','Essen'],['einkauf','Einkauf.html','Einkauf'],['haushalt','Haushaltsbuch.html','Geld'],['training','Training.html','Training']];
  var BAR=['aufgaben','essen','planer','einkauf','haushalt','training','noten'];   // Handy: die ersten drei, die man nutzen darf
  function tools(){ var L=null;
    if(start&&typeof APPS!=='undefined') L=APPS.map(function(a){ return {id:a.id,datei:a.datei,kurz:a.kurz||a.titel,titel:a.titel,zu:a.eingeklappt?1:undefined}; });
    if(L){ try{ localStorage.setItem('pd_apps',JSON.stringify(L)); }catch(e){} }
    else { try{ L=JSON.parse(localStorage.getItem('pd_apps')||'null'); }catch(e){} if(!Array.isArray(L)||!L.length) L=STD.map(function(x){ return {id:x[0],datei:x[1],kurz:x[2],titel:x[2]}; });
      var R=(window.__PI_ROLE||{}).tools; if(R) L=L.filter(function(a){ return !(a.id in R)||R[a.id]!=='none'; }); }
    var o=STD.map(function(x){ return x[0]; }), p=function(a){ var i=o.indexOf(a.id); return i<0?99:i; };
    return L.slice().sort(function(a,b){ return p(a)-p(b); }); }
  function leiste(){ if(document.querySelector('.pdnav')) return; var T=tools(), me=app;
    T.forEach(function(a){ if(String(a.datei).replace(/\.html?$/i,'').toLowerCase()===file) me=a.id; });
    var bar=BAR.filter(function(id){ return T.some(function(a){ return a.id===id; }); }).slice(0,3); if(T.length<=4) bar=T.map(function(a){ return a.id; });
    var mehr=T.filter(function(a){ return bar.indexOf(a.id)<0; });
    var link=function(a,cls){ return '<a class="'+cls+'" href="/'+encodeURI(a.datei)+'"'+(a.id===me?' aria-current="page"':'')+'>'+ic(a.id)+esc(a.kurz)+'</a>'; };
    var n=document.createElement('nav'); n.className='pdnav'; n.setAttribute('aria-label','Tools');
    n.innerHTML='<a href="/"'+(start?' aria-current="page"':'')+'>'+ic('heute')+'Heute</a>'
      +T.filter(function(a){ return !a.zu||a.id===me; }).map(function(a){ return link(a,'pc'); }).join('')
      +bar.map(function(id){ return link(T.filter(function(a){ return a.id===id; })[0],'mob'); }).join('')
      +(mehr.length?'<button type="button" class="mob" aria-haspopup="dialog"'+(mehr.some(function(a){ return a.id===me; })?' aria-current="page"':'')+'>'+ic('mehr')+'Mehr</button>':'');
    document.body.appendChild(n);
    var b=n.querySelector('button'); if(b) b.onclick=function(){ blatt(mehr,me,b); }; }
  function blatt(L,me,von){ var o=document.createElement('div'); o.className='pdmore'; o.setAttribute('role','dialog'); o.setAttribute('aria-modal','true'); o.setAttribute('aria-label','Weitere Tools');
    o.innerHTML='<div><div class="h"><b>Mehr</b><button type="button" aria-label="Schließen">×</button></div>'+L.map(function(a){ return '<a href="/'+encodeURI(a.datei)+'"'+(a.id===me?' aria-current="page"':'')+'><i>'+ic(a.id)+'</i>'+esc(a.titel||a.kurz)+'</a>'; }).join('')+'</div>';
    var key=function(e){ if(e.key==='Escape') zu(); }, zu=function(){ o.remove(); document.removeEventListener('keydown',key); von.focus(); };
    o.addEventListener('click',function(e){ if(e.target===o||e.target.closest('button')) zu(); }); document.addEventListener('keydown',key);
    document.body.appendChild(o); o.querySelector('button').focus(); }

  /* ---------- Zusatzwerte für die Kacheln der Startseite ----------
     Jedes Tool schickt seine Kurzinfo selbst an /api/sum_<id>. Hier kommt nur ein Feld „ex“ dazu (Verläufe, Stundenplan, Lernzeit …),
     gerechnet mit den Funktionen des Tools. Fehlt eine Funktion, fehlt „ex“ – die Kachel zeigt dann die einfache Fassung. */
  if(start||!window.__PI_SYNC||typeof window.fetch!=='function') return;
  function tag(d){ return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
  var r1=function(x){ return Math.round(x*10)/10; };
  var EX={
    haushalt:function(s){ var t=today(), m=ym(t), o=monat(m), n=daysIn(m), da=+t.slice(8), K=o.eink-o.res, w=[], v=K, d;
      var aus=function(D0){ return o.T.filter(function(x){ return x.art!=='ein'&&+x.datum.slice(8)===D0; }).reduce(function(a,x){ return a+ +x.betrag; },0); };
      for(d=1;d<=da;d++){ v-=aus(d); w.push(Math.round(v)); }
      o.T.forEach(function(x){ if(x.art!=='ein'&&+x.datum.slice(8)>da) v-=+x.betrag; });   // schon gebucht, aber erst später im Monat
      var p=[w[w.length-1]], q=v; for(d=da+1;d<=n;d++){ o.offen.forEach(function(x){ if(x.f.art!=='ein'&&+x.datum.slice(8)===d) q-=+x.f.betrag; }); p.push(Math.round(q)); }
      p[p.length-1]=Math.round(o.frei);
      var F=o.offen.concat(fixDue(mAdd(m,1))).filter(function(x){ return x.f.art!=='ein'&&x.datum>=t&&kDiff(x.datum,t)<=14; });
      s.termine=(s.termine||[]).concat(F.map(function(x){ return {t:x.f.name+' wird abgebucht',datum:x.datum,due:new Date(x.datum+'T00:00').getTime(),sub:(+x.f.betrag).toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2})+' €'}; }));
      return {plan:o.eink>0,frei:Math.round(o.frei),uebrig:Math.round(o.frei+o.offenAus),verplant:Math.round(o.offenAus),proTag:o.proTag,verlauf:w,vorschau:p,tage:n,monat:+m.slice(5)}; },
    training:function(){ var ws=weekStart(today()), W=[0,0,0,0,0,0,0], T=trainings(), n={}, ab=kAdd(today(),-70), best=null;
      T.forEach(function(t){ if(t.ende&&t.datum>=ws){ var i=kDiff(t.datum,ws); if(i>=0&&i<7) W[i]+=Math.round((t.ende-t.start)/6e4); }
        if(t.datum>=ab){ var da={}; t.saetze.forEach(function(x){ if(!x.auf&&x.kg>0&&x.wdh>0&&!da[x.uebung]){ da[x.uebung]=1; n[x.uebung]=(n[x.uebung]||0)+1; } }); } });
      Object.keys(n).sort(function(a,b){ return n[b]-n[a]; }).some(function(u){ if(n[u]<2) return true; var V=verlaufU(u).filter(function(x){ return x.e1>0; }).slice(-10); if(V.length<2) return false;
        best={name:uName(u),werte:V.map(function(x){ return r1(x.e1); }),von:V[0].t.datum,bis:V[V.length-1].t.datum}; return true; });
      var nv=T.some(function(t){ return !t.ende; })?null:naechste();
      return {woche:W,n:wocheN(),ziel:+D.set.wochenziel||0,next:nv?{name:nv.name,hash:'#start='+nv.id}:null,laeuft:T.some(function(t){ return !t.ende; }),uebung:best}; },
    essen:function(){ var T=trend(), ab=kAdd(today(),-28), L=T.filter(function(x){ return x.datum>=ab; }); if(L.length<2) L=T.slice(-8); var ph=D.set.phase||{}, l=T[T.length-1], st=Math.max(1,Math.ceil(L.length/14));
      return {gewicht:l?{kg:l.kg,trend:l.t,werte:L.filter(function(x,i){ return (L.length-1-i)%st===0; }).map(function(x){ return x.t; }),von:L[0].datum,phase:ph.art,tempo:+ph.tempo||0}:null}; },
    noten:function(){ var l=0; modules.forEach(function(m){ var i=info(m); if(i.runCr>0) l+=i.runCr; }); return {laufend:Math.round(l)}; },
    planer:function(){ var now=new Date(), H=[], i, d0=sod(now);
      for(i=0;i<8;i++){ var d=addDays(d0,i); if(typeof breakOf==='function'&&breakOf(d)) continue;
        slotsOn(d).forEach(function(x){ var a=dt(iso(d),x.a), b=x.b?dt(iso(d),x.b):null; if(a) H.push({t:x.c.short+', '+x.t,von:a.getTime(),bis:b?b.getTime():a.getTime()+9e5*6,farbe:x.c.color,raum:x.r||'',frei:x.opt?1:undefined}); }); }
      var w0=monday(now), K=CS().map(function(c){ return {k:c.short,farbe:c.color,min:Math.round(timeIn(c,w0.getTime())/6e4)}; }).filter(function(x){ return x.min>0; }).sort(function(a,b){ return b.min-a.min; });
      var he=CS().reduce(function(a,c){ return a+timeIn(c,d0.getTime()); },0), tc=D.timer&&typeof timerCourse==='function'?timerCourse():null;
      return {stunden:H,lern:{kurse:K,min:K.reduce(function(a,x){ return a+x.min; },0),heute:Math.round(he/6e4),laeuft:tc?tc.short:null}}; }
  };
  function plus(s){ if(!s||s.v!==1||s.ex) return s; var x={}; try{ if(EX[app]) x=EX[app](s)||{}; }catch(e){ x={fehler:String(e&&e.message||e).slice(0,120)}; } x.tag=tag(new Date()); s.ex=x; return s; }
  function ein(x){ var q=document.getElementById('qa'); if(!q) return; q.value=x; q.dispatchEvent(new Event('input',{bubbles:true})); q=document.getElementById('qa'); q.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true})); }
  var f0=window.fetch, letzte=null;
  window.fetch=function(u,o){
    try{ if(typeof u==='string'&&u.indexOf('/api/sum_'+app)===0&&o&&o.method==='PUT'&&typeof o.body==='string'){ var s=JSON.parse(o.body); if(s&&s.v===1){ plus(s); letzte=s; o=Object.assign({},o,{body:JSON.stringify(s)}); } } }catch(e){}
    return f0.call(window,u,o); };
  window.addEventListener('load',function(){
    var d0=window.__dashSum;
    window.__dashSum=function(){ if(typeof d0==='function') return plus(d0()); if(!letzte) try{ pushSum(); }catch(e){} return letzte; };
    if(window.__planerSum) window.__planerSum=window.__dashSum;
    /* Schnelleingabe der Startseite (Aufgabe, Einkauf): Text ins eigene Eingabefeld des Tools und Enter – weiter wie in der App */
    if(!still){ var neu=null; try{ neu=JSON.parse(sessionStorage.getItem('pd_neu')||'null'); if(neu) sessionStorage.removeItem('pd_neu'); }catch(e){}
      if(neu&&neu.app===app&&neu.text) setTimeout(function(){ ein(String(neu.text)); },250); } });
})();
