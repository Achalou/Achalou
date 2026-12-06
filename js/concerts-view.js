
(function(){
  const allData = Array.isArray(window.ACHALOU_CONCERTS) ? window.ACHALOU_CONCERTS : [];
  const now = new Date();

  // Modification 1 — Étape 2 : seuls les concerts publiés sont visibles.
  // Un brouillon programmé devient automatiquement visible à la date prévue.
  // Les éléments placés dans la corbeille restent invisibles pendant leur conservation de 30 jours.
  const parisParts=new Intl.DateTimeFormat('fr-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now);
  const parisValues=Object.fromEntries(parisParts.map(p=>[p.type,p.value]));
  const parisNow=`${parisValues.year}-${parisValues.month}-${parisValues.day}T${parisValues.hour}:${parisValues.minute}`;

  const data = allData.filter(c=>{
    if(!c || c.supprimeLe) return false;
    if(c.statut !== 'brouillon') return true; // compatibilité avec les anciens concerts
    if(!c.publicationProgrammee) return false;
    return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(c.publicationProgrammee) && c.publicationProgrammee <= parisNow;
  });

  function parseTime(value){
    const m=String(value || '').trim().match(/^(\d{1,2})(?::|h)?(\d{2})?$/i);
    if(!m) return null;
    const h=Number(m[1]), min=Number(m[2] || 0);
    if(h<0 || h>23 || min<0 || min>59) return null;
    return {h,min};
  }

  function concertTimes(c){
    const effectiveDate=(String(c.etat||'normal')==='reporte' && c.nouvelleDate) ? c.nouvelleDate : c.date;
    const effectiveTime=(String(c.etat||'normal')==='reporte' && c.nouvelleHeure) ? c.nouvelleHeure : c.heure;
    const base=new Date(effectiveDate+'T12:00:00');
    if(isNaN(base)) return null;
    const t=parseTime(effectiveTime);
    let start, end;
    if(t){
      start=new Date(base.getFullYear(),base.getMonth(),base.getDate(),t.h,t.min,0,0);
      end=new Date(start.getTime()+3*60*60*1000);
    }else{
      start=new Date(base.getFullYear(),base.getMonth(),base.getDate(),0,0,0,0);
      end=new Date(base.getFullYear(),base.getMonth(),base.getDate(),23,59,59,999);
    }
    return {start,end};
  }

  const valid=data
    .filter(c=>c && /^\d{4}-\d{2}-\d{2}$/.test(c.date || '') && c.lieu)
    .map(c=>{
      const times=concertTimes(c);
      return times ? {...c,...times} : null;
    })
    .filter(Boolean)
    .sort((a,b)=>a.start-b.start);

  // Un concert reste « actuel » jusqu'à 3 h après son heure de début.
  // Sans heure indiquée, il reste actuel jusqu'à la fin de la journée.
  const upcoming=valid.filter(c=>c.end>=now);
  const past=valid.filter(c=>c.end<now).sort((a,b)=>b.start-a.start);
  const next=upcoming[0];

  const formatDateValue=value=>new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'long',year:'numeric'}).format(new Date(value+'T12:00:00'));
  const fmtDate=c=>formatDateValue((String(c.etat||'normal')==='reporte' && c.nouvelleDate) ? c.nouvelleDate : c.date);
  const fmtTime=c=>{
    const value=(String(c.etat||'normal')==='reporte' && c.nouvelleHeure) ? c.nouvelleHeure : c.heure;
    return value ? String(value).replace(':','h') : '';
  };
  const fmtPlace=c=>{
    if(String(c.etat||'normal')!=='reporte' || !(c.nouveauLieu||c.nouvelleVille)) return c.lieu;
    const original=String(c.lieu||'');
    const parts=original.split(' · ');
    const oldLieu=parts[0]||'';
    const oldVille=parts.slice(1).join(' · ');
    const lieu=String(c.nouveauLieu||oldLieu).trim();
    const ville=String(c.nouvelleVille||oldVille).trim();
    return ville ? lieu+' · '+ville : lieu;
  };
  const initialInfo=c=>{
    if(String(c.etat||'normal')!=='reporte') return '';
    const bits=[];
    if(c.nouvelleDate && c.nouvelleDate!==c.date) bits.push(formatDateValue(c.date));
    if(c.nouvelleHeure && c.nouvelleHeure!==c.heure && c.heure) bits.push(String(c.heure).replace(':','h'));
    if(c.nouveauLieu || c.nouvelleVille){
      const original=String(c.lieu||'');
      const parts=original.split(' · ');
      const oldLieu=parts[0]||'';
      const oldVille=parts.slice(1).join(' · ');
      const placeBits=[];
      if(c.nouveauLieu && c.nouveauLieu!==oldLieu && oldLieu) placeBits.push(oldLieu);
      if(c.nouvelleVille && c.nouvelleVille!==oldVille && oldVille) placeBits.push(oldVille);
      if(placeBits.length) bits.push(placeBits.join(' · '));
    }
    return bits.join(' · ');
  };

  const isFull=c=>Boolean(c&&c.complet)||String(c&&c.etat||'')==='complet';

  function stateInfo(c){
    const e=String(c.etat||'normal');
    if(e==='annule') return {label:'Annulé',cls:'annule',stamp:'CONCERT ANNULÉ'};
    if(e==='reporte') return {label:'Reporté',cls:'reporte',stamp:'CONCERT REPORTÉ'};
    if(e==='complet') return {label:'Complet',cls:'complet',stamp:'COMPLET'};
    return null;
  }

  function concertCard(c,label){
    const time=fmtTime(c), st=stateInfo(c);
    const state=st && !st.stamp ? '<div class="concert-state '+st.cls+'">'+esc(st.label)+'</div>' : '';
    const stamp=st && st.stamp ? '<div class="concert-stamp '+st.cls+'"><span class="stamp-center">'+esc(st.label)+'</span></div>' : '';
    const fullStamp=isFull(c) && String(c.etat||'')!=='complet' ? '<div class="concert-stamp complet concert-stamp-second"><span class="stamp-center">COMPLET</span></div>' : '';
    const initial=initialInfo(c);
    const reportChange=initial ? '<p class="concert-change">Initialement : <del>'+esc(initial)+'</del></p>' : '';
    const legacyTime=!initial && c.heureAvant ? '<p class="concert-change">Heure modifiée : <del>'+esc(String(c.heureAvant).replace(':','h'))+'</del> → '+esc(time||'à préciser')+'</p>' : '';
    const legacyPlace=!initial && c.lieuAvant ? '<p class="concert-change">Lieu modifié : <del>'+esc(c.lieuAvant)+'</del> → '+esc(fmtPlace(c))+'</p>' : '';
    const reason=(String(c.etat||'normal')!=='normal' && c.raisonEtat) ? '<p class="concert-reason">'+esc(c.raisonEtat)+'</p>' : '';
    const rawUrl=String(c.url||'').trim();
    let concertLink='';
    if(rawUrl){try{const u=new URL(rawUrl);if(u.protocol==='http:'||u.protocol==='https:') concertLink='<p><a href="'+esc(u.href)+'" target="_blank" rel="noopener noreferrer">En savoir plus ↗</a></p>';}catch{}}
    return '<article class="card">'+stamp+fullStamp+'<div class="date">'+esc(label)+'</div>'+state+'<h3>'+esc(fmtPlace(c))+'</h3><p>'+esc(fmtDate(c))+(time ? ' · '+esc(time) : '')+'</p>'+reportChange+legacyTime+legacyPlace+reason+(c.info ? '<p>'+esc(c.info)+'</p>' : '')+concertLink+'</article>';
  }

  const gazette={date:'2025-11-19',lieu:'Gazette Café · Montpellier',heure:'',info:''};
  const hasGazette=past.some(c=>c.date===gazette.date && String(c.lieu).toLowerCase().includes('gazette'));
  const archives=hasGazette ? past : [...past,gazette].map(c=>{const times=concertTimes(c);return times?{...c,...times}:c}).sort((a,b)=>String(b.date).localeCompare(String(a.date)));

  const mainNext=document.getElementById('concertMainNext');
  if(mainNext){
    mainNext.innerHTML=next
      ? '<div class="cards">'+concertCard(next,'Prochaine date')+'</div>'
      : '<div class="cards"><article class="card"><div class="date">Prochaine date</div><h3>Bientôt ici</h3><p>Les nouvelles dates seront publiées ici dès leur confirmation.</p></article></div>';
  }
  let calendar=null;
  function dateKeyLocal(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
  function effectiveDate(c){return (String(c.etat||'normal')==='reporte'&&c.nouvelleDate)?c.nouvelleDate:c.date}
  function renderCalendar(){
    calendar=document.getElementById('concertCalendar'); if(!calendar)return;
    const base=new Date(now.getFullYear(),now.getMonth(),1), days=['L','M','M','J','V','S','D'];
    const counts=new Map(); upcoming.forEach(c=>{const k=effectiveDate(c);counts.set(k,(counts.get(k)||0)+1)});
    let html='<h3 class="concert-calendar-title">Les 3 prochains mois</h3><div class="concert-months">';
    for(let m=0;m<3;m++){
      const first=new Date(base.getFullYear(),base.getMonth()+m,1), y=first.getFullYear(),mo=first.getMonth(),last=new Date(y,mo+1,0).getDate(),offset=(first.getDay()+6)%7;
      html+='<div class="concert-month"><h3>'+esc(new Intl.DateTimeFormat('fr-FR',{month:'short',year:'numeric'}).format(first))+'</h3><div class="mini-cal">'+days.map(x=>'<span class="dow">'+x+'</span>').join('')+'<span></span>'.repeat(offset);
      for(let d=1;d<=last;d++){const key=dateKeyLocal(new Date(y,mo,d)),n=counts.get(key)||0;html+='<span class="day '+(n?'has-concert ':'')+(n>1?'multi':'')+'" '+(n?'data-concert-date="'+key+'" data-count="'+n+'" title="'+n+' concert'+(n>1?'s':'')+'"':'')+'>'+d+'</span>'}
      html+='</div></div>';
    }
    calendar.innerHTML=html+'</div><p class="concert-calendar-note">● date avec concert</p>';
  }
  function compactLine(c){
    const d=effectiveDate(c), dt=new Date(d+'T12:00:00'), short=new Intl.DateTimeFormat('fr-FR',{day:'2-digit',month:'short'}).format(dt), st=stateInfo(c),time=fmtTime(c),rawUrl=String(c.url||'').trim();
    let link='';if(rawUrl){try{const u=new URL(rawUrl);if(u.protocol==='http:'||u.protocol==='https:')link='<p><a href="'+esc(u.href)+'" target="_blank" rel="noopener noreferrer">En savoir plus ↗</a></p>'}catch{}}
    return '<details class="concert-line" data-concert-date="'+esc(d)+'"><summary><span class="concert-line-date">'+esc(short)+'</span><span class="concert-line-time">'+esc(time||'')+'</span><span class="concert-line-place">'+esc(fmtPlace(c))+'</span><span class="concert-line-state">'+esc(st?st.label:(isFull(c)?'Complet':''))+'</span></summary><div class="concert-line-detail">'+(c.info?'<p>'+esc(c.info)+'</p>':'')+(c.raisonEtat?'<p>'+esc(c.raisonEtat)+'</p>':'')+link+'</div></details>';
  }
  const lib=document.getElementById('concertLibraryContent');
  if(lib){
    let html='<details class="calendar-fold"><summary><span>Calendrier des 3 prochains mois<span class="calendar-fold-sub">Voir les dates de concerts</span></span></summary><div id="concertCalendar" class="concert-calendar"></div></details>';
    html+='<div class="concert-list-title"><span>À venir</span><span>'+upcoming.length+'</span></div><div class="concert-list">'+(upcoming.length?upcoming.map(compactLine).join(''):'<p>De nouvelles dates seront annoncées bientôt.</p>')+'</div>';
    const years=new Map();archives.forEach(c=>{const y=String(effectiveDate(c)||'').slice(0,4)||'Sans date';if(!years.has(y))years.set(y,[]);years.get(y).push(c)});
    html+='<div class="concert-list-title"><span>Concerts passés</span><span>'+archives.length+'</span></div>';
    [...years.entries()].sort((a,b)=>String(b[0]).localeCompare(String(a[0]))).forEach(([y,list])=>{html+='<details class="concert-year"><summary><span>'+esc(y)+'</span><span>'+list.length+' concert'+(list.length>1?'s':'')+'</span></summary><div class="concert-list">'+list.map(compactLine).join('')+'</div></details>'});
    lib.innerHTML=html;
    renderCalendar();
  }
  const openConcerts=document.getElementById('concertLibraryOpen'),modalConcerts=document.getElementById('concertLibraryModal'),closeConcerts=document.getElementById('concertLibraryClose');
  function setConcertModal(open,date){if(!modalConcerts)return;modalConcerts.hidden=!open;document.body.classList.toggle('concert-modal-open',open);if(open&&date){const row=modalConcerts.querySelector('[data-concert-date="'+CSS.escape(date)+'"]');if(row){row.open=true;setTimeout(()=>row.scrollIntoView({block:'center'}),0)}}}
  openConcerts?.addEventListener('click',()=>setConcertModal(true)); closeConcerts?.addEventListener('click',()=>setConcertModal(false));
  modalConcerts?.addEventListener('click',e=>{if(e.target===modalConcerts)setConcertModal(false)});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modalConcerts?.hidden)setConcertModal(false)});
  lib?.addEventListener('click',e=>{const day=e.target.closest('#concertCalendar [data-concert-date]');if(day){const fold=day.closest('.calendar-fold');if(fold)fold.open=false;setConcertModal(true,day.dataset.concertDate)}});

  const panel=document.getElementById('heroPanel');
  const poster=document.getElementById('concertPoster');
  if(next && panel && poster){
    const date=fmtDate(next);
    panel.classList.add('has-concert');
    poster.hidden=false;
    const prettyTime=fmtTime(next);
    const heroState=stateInfo(next);
    const isPostponed=String(next.etat||'')==='reporte';
    const heroStamp=!isPostponed && heroState && heroState.stamp
      ? '<div class="concert-stamp '+heroState.cls+'"><span class="stamp-center">'+esc(heroState.label)+'</span></div>'
      : '';
    const heroFullStamp=isFull(next)
      ? '<div class="concert-stamp complet concert-stamp-second"><span class="stamp-center">COMPLET</span></div>'
      : '';
    const heroStatus=heroState && !heroState.stamp ? '<div class="poster-state">'+esc(heroState.label)+'</div>' : '';

    const oldDate=formatDateValue(next.date);
    const oldTime=next.heure ? String(next.heure).replace(':','h') : '';
    const oldPlace=String(next.lieu||'');
    const oldReportStamp='<div class="concert-stamp reporte"><span class="stamp-center">Reporté</span></div>';
    const oldFullStamp=isFull(next)
      ? '<div class="concert-stamp complet concert-stamp-second"><span class="stamp-center">COMPLET</span></div>'
      : '';
    const oldPoster=isPostponed
      ? '<div class="report-old-poster concert-state-panel">'+
          '<img class="poster-bg" src="acha-lou-sans-concert.png" alt="" aria-hidden="true">'+
          '<div class="poster-copy">'+oldReportStamp+oldFullStamp+
            '<div class="poster-date">'+esc(oldDate)+'</div>'+
            '<div class="poster-time">'+esc(oldTime)+'</div>'+
            '<div class="poster-place">'+esc(oldPlace)+'</div>'+
          '</div><div class="report-cross" aria-hidden="true"></div>'+
        '</div><div class="report-transition">'+
          '<div class="report-arrow" aria-hidden="true"></div>'+
          (next.raisonEtat ? '<p class="concert-reason report-transition-reason">'+esc(next.raisonEtat)+'</p>' : '')+
        '</div>'
      : '';
    panel.classList.toggle('is-postponed',isPostponed);
    poster.innerHTML=oldPoster+
      (isPostponed ? '<div class="report-new-poster concert-state-panel">' : '')+
      '<img class="poster-bg" src="acha-lou-sans-concert.png" alt="" aria-hidden="true">'+
      '<div class="poster-copy">'+heroStamp+heroFullStamp+
        '<div class="poster-date">'+esc(date)+'</div>'+
        '<div class="poster-time">'+(prettyTime ? esc(prettyTime) : '')+'</div>'+
        '<div class="poster-place">'+esc(fmtPlace(next))+'</div>'+heroStatus+
      '</div>'+
      (isPostponed ? '</div>' : '');
    requestAnimationFrame(fitHeroConcert);
  }

  function fitHeroConcert(){
    const panel=document.getElementById('heroPanel');
    const poster=document.getElementById('concertPoster');
    if(!panel || !poster || poster.hidden) return;

    const statePanels=[...poster.querySelectorAll('.concert-state-panel')];
    const activePanel=statePanels.length ? statePanels[statePanels.length-1] : poster;
    const bg=activePanel.querySelector('.poster-bg');
    const copy=activePanel.querySelector('.poster-copy');
    const dateEl=activePanel.querySelector('.poster-date');
    const timeEl=activePanel.querySelector('.poster-time');
    const placeEl=activePanel.querySelector('.poster-place');
    if(!bg || !copy || !dateEl || !timeEl || !placeEl) return;

    const originalDate=(dateEl.dataset.fullDate || dateEl.textContent || '').trim();
    const originalPlace=(placeEl.dataset.fullPlace || placeEl.textContent || '').trim();
    dateEl.dataset.fullDate=originalDate;
    placeEl.dataset.fullPlace=originalPlace;

    const abbreviateDate=(txt)=>{
      const months={
        janvier:'jan', février:'fév', fevrier:'fév', mars:'mar', avril:'avr',
        mai:'mai', juin:'jun', juillet:'jul', août:'aoû', aout:'aoû',
        septembre:'sep', octobre:'oct', novembre:'nov', décembre:'déc', decembre:'déc'
      };
      return txt.replace(
        /\b(janvier|février|fevrier|mars|avril|mai|juin|juillet|août|aout|septembre|octobre|novembre|décembre|decembre)\b/i,
        m=>months[m.toLowerCase()] || m.slice(0,3)
      );
    };

    const naturalPlaceSplit=(txt)=>{
      const parts=txt.split(/\s*[·•|]\s*/);
      if(parts.length>=2){
        return [parts[0].trim(),parts.slice(1).join(' · ').trim()];
      }
      return null;
    };

    const setPlaceLines=(lines)=>{
      placeEl.replaceChildren();
      lines.forEach(line=>{
        const span=document.createElement('span');
        span.className='poster-place-line';
        span.textContent=line;
        placeEl.appendChild(span);
      });
    };

    const balancedPlaceSplits=(txt)=>{
      const words=txt.replace(/\s*[·•|]\s*/g,' ').trim().split(/\s+/).filter(Boolean);
      const candidates=[];
      for(let i=1;i<words.length;i++){
        candidates.push([words.slice(0,i).join(' '),words.slice(i).join(' ')]);
      }
      return candidates;
    };

    const placeSplitCandidates=(txt,isPortrait=false)=>{
      const candidates=[];
      const natural=naturalPlaceSplit(txt);
      if(natural && !isPortrait) candidates.push(natural);
      candidates.push(...balancedPlaceSplits(txt));
      if(natural && isPortrait) candidates.push(natural);
      return candidates;
    };

    const run=()=>{
      poster.style.height='auto';
      poster.style.aspectRatio='auto';

      const isPortraitMobile=window.matchMedia('(max-width:760px) and (orientation:portrait)').matches;
      const isLandscapeMobile=window.matchMedia('(max-height:760px) and (orientation:landscape)').matches;
      const viewportW=Math.min(
        window.innerWidth || 9999,
        document.documentElement.clientWidth || 9999
      );
      // En portrait mobile, on réserve 16 px de respiration de chaque côté.
      // Le panneau entier est donc toujours contenu dans la largeur visible.
      const parentW=panel.parentElement ? panel.parentElement.clientWidth : viewportW;

      const screenMax=isPortraitMobile
        ? Math.max(240,Math.min(parentW,viewportW-36))
        : Math.max(280,Math.min(600,parentW));
      const maxW=screenMax;
      const minW=isPortraitMobile ? maxW : Math.min(420,maxW);

      dateEl.textContent=originalDate;
      placeEl.textContent=originalPlace;
      dateEl.style.whiteSpace='nowrap';
      timeEl.style.whiteSpace='nowrap';
      placeEl.style.whiteSpace='normal';

      const ideal=isPortraitMobile
        ? {date:17,time:14,place:11}
        : isLandscapeMobile
          ? {date:23,time:18,place:14}
          : {date:25,time:20,place:15};
      const minimum=isPortraitMobile
        ? {date:13,time:11,place:9}
        : isLandscapeMobile
          ? {date:16,time:13,place:10}
          : {date:17,time:15,place:11};

      const setSizes=(d,t,l)=>{
        dateEl.style.fontSize=d+'px';
        timeEl.style.fontSize=t+'px';
        placeEl.style.fontSize=l+'px';
      };

      const placeLines=()=>{
        const lh=parseFloat(getComputedStyle(placeEl).lineHeight)||16;
        return Math.ceil((placeEl.getBoundingClientRect().height-.5)/lh);
      };

      const placeLineWidths=()=>{
        const explicit=[...placeEl.querySelectorAll('.poster-place-line')];
        if(explicit.length){
          return explicit.map(line=>line.getBoundingClientRect().width);
        }
        return [placeEl.scrollWidth];
      };

      const placeMaxLineWidth=()=>Math.max(0,...placeLineWidths());

      const safePlaceWidth=()=>{
        const cs=getComputedStyle(copy);
        return Math.max(0,copy.clientWidth-(parseFloat(cs.paddingLeft)||0)-(parseFloat(cs.paddingRight)||0));
      };

      const firstPlaceLineFits=()=>{
        const widths=placeLineWidths();
        return (widths[0]||0)<=safePlaceWidth();
      };

      const bestPlaceSplit=(txt)=>{
        let best=null;
        let bestScore=Infinity;
        for(const candidate of placeSplitCandidates(txt,isPortraitMobile)){
          setPlaceLines(candidate);
          void poster.offsetHeight;
          const widths=placeLineWidths();
          const safeW=safePlaceWidth();
          const overflow=widths.reduce((sum,w)=>sum+Math.max(0,w-safeW),0);
          const maxLine=Math.max(0,...widths);
          const balance=Math.abs((widths[0]||0)-(widths[1]||0));
          const linesPenalty=placeLines()>2 ? 100000 : 0;
          const score=linesPenalty+overflow*1000+maxLine+balance*.18;
          if(score<bestScore){
            bestScore=score;
            best=candidate;
          }
        }
        return best;
      };

      const fits=()=>{

        const cs=getComputedStyle(copy);
        const gap=parseFloat(cs.rowGap)||parseFloat(cs.gap)||0;
        const innerH=Math.max(0,copy.clientHeight);
        const els=[dateEl,timeEl,placeEl].filter(el=>el && el.textContent.trim());
        const usedH=els.reduce((sum,el)=>sum+el.getBoundingClientRect().height,0) +
                    Math.max(0,els.length-1)*gap;
        const dateW=dateEl.scrollWidth;
        const timeW=timeEl.scrollWidth;
        const placeW=placeMaxLineWidth();
        const copyStyle=getComputedStyle(copy);
      const horizontalLimit=Math.max(0,copy.clientWidth-(parseFloat(copyStyle.paddingLeft)||0)-(parseFloat(copyStyle.paddingRight)||0));
        return dateW<=horizontalLimit+0.5 &&
               timeW<=horizontalLimit+0.5 &&
               placeW<=horizontalLimit+0.5 &&
               placeLines()<=2 &&
               usedH<=innerH+0.5;
      };

      const setPanelWidth=(width)=>{
        panel.style.width=width+'px';
        panel.style.maxWidth='100%';
        poster.style.width='100%';
        void poster.offsetHeight;
      };

      const chooseWidth=()=>{
        let chosen=maxW;
        for(let w=minW;w<=maxW;w+=5){
          setPanelWidth(w);
          if(fits()){chosen=w;break;}
        }
        setPanelWidth(chosen);
        return fits();
      };

      setSizes(ideal.date,ideal.time,ideal.place);

      // 1. On agrandit d'abord le panneau avec les textes complets.
      let ok=chooseWidth();

      // 2. Date : règle stricte ordinateur + mobile.
      // À la largeur maximale réellement disponible, la date complète doit
      // respecter la zone utile (donc les marges de sécurité). Sinon on
      // abrège immédiatement le mois à 3 lettres.
      setPanelWidth(maxW);
      const fullDateFits=dateEl.scrollWidth<=dateEl.clientWidth+1;

      if(!fullDateFits || !ok){
        const shortDate=abbreviateDate(originalDate);
        if(shortDate!==originalDate){
          dateEl.textContent=shortDate;
          ok=chooseWidth();
        }
      }

      // 3. Lieu long : priorité à la séparation naturelle lieu / ville.
      // Si elle ne suffit pas, on choisit automatiquement la coupure entre
      // mots qui donne les deux lignes les plus équilibrées et les plus courtes.
      if(!ok || placeEl.scrollWidth>placeEl.clientWidth*.88){
        const natural=naturalPlaceSplit(originalPlace);
        let naturalOk=false;
        if(natural && !isPortraitMobile){
          setPlaceLines(natural);
          naturalOk=chooseWidth();
          // Sur ordinateur, on conserve la coupure naturelle seulement si
          // les deux lignes respectent réellement les marges.
          naturalOk=naturalOk && firstPlaceLineFits() && placeMaxLineWidth()<=safePlaceWidth();
        }

        if(!naturalOk){
          let best=null;
          let bestScore=Infinity;
          for(const candidate of balancedPlaceSplits(originalPlace)){
            setPlaceLines(candidate);
            setPanelWidth(maxW);
            const widths=placeLineWidths();
            const safeW=safePlaceWidth();
            const overflow=widths.reduce((sum,w)=>sum+Math.max(0,w-safeW),0);
            const maxLine=Math.max(0,...widths);
            const balance=Math.abs((widths[0]||0)-(widths[1]||0));
            // Un dépassement d'une seule ligne est très fortement pénalisé.
            // À dépassement égal, on préfère les deux lignes les plus équilibrées.
            const score=overflow*10000+maxLine+balance*.35;
            if(score<bestScore){bestScore=score;best=candidate;}
          }
          if(best){
            setPlaceLines(best);
            ok=chooseWidth();
          }else{
            setPlaceLines([originalPlace]);
            ok=chooseWidth();
          }
        }else{
          ok=true;
        }
      }

      const recheckAfterPlaceSplit=()=>{
        setPanelWidth(maxW);

        if(fits()) return true;

        const best=bestPlaceSplit(originalPlace);
        if(best){
          setPlaceLines(best);
          void poster.offsetHeight;
        }
        return fits();
      };

      recheckAfterPlaceSplit();

      // 4. Filet de sécurité systématique : toutes les marges restent prioritaires.
      // Après la meilleure coupure du lieu + ville, on contrôle TOUJOURS la
      // zone réellement disponible dans .poster-copy (donc après ses marges).
      // Si date, heure ou lieu + ville débordent, on réduit progressivement
      // l'ensemble des textes jusqu'à ce que tout tienne.
      const emergencyMinimum=isPortraitMobile
        ? {date:9,time:8,place:7}
        : {date:12,time:10,place:8};

      if(isPortraitMobile){
        setPanelWidth(maxW);

        let d=parseFloat(getComputedStyle(dateEl).fontSize)||ideal.date;
        let t=parseFloat(getComputedStyle(timeEl).fontSize)||ideal.time;
        let l=parseFloat(getComputedStyle(placeEl).fontSize)||ideal.place;

        for(let step=0;step<100 && !fits();step++){
          const placeTooWide=placeMaxLineWidth()>copy.clientWidth+0.5;
          if(placeTooWide && l>6){
            l=Math.max(6,l-0.1);
            placeEl.style.fontSize=l+'px';
          }else{
            d=Math.max(7,d-0.1);
            t=Math.max(7,t-0.1);
            l=Math.max(6,l-0.1);
            setSizes(d,t,l);
          }
          void copy.offsetHeight;
        }
      }

      const fitSiblingPanel=(host)=>{
        const c=host.querySelector('.poster-copy');
        const d=host.querySelector('.poster-date');
        const t=host.querySelector('.poster-time');
        const l=host.querySelector('.poster-place');
        if(!c||!d||!t||!l) return;

        d.style.fontSize=ideal.date+'px';
        t.style.fontSize=ideal.time+'px';
        l.style.fontSize=ideal.place+'px';

        const siblingPlace=(l.dataset.fullPlace || l.textContent || '').trim();
        l.dataset.fullPlace=siblingPlace;
        const siblingWords=siblingPlace.replace(/\s*[·•|]\s*/g,' ').split(/\s+/).filter(Boolean);
        const setSiblingLines=(lines)=>{
          l.replaceChildren();
          lines.forEach(line=>{
            const span=document.createElement('span');
            span.className='poster-place-line';
            span.textContent=line;
            l.appendChild(span);
          });
        };
        if(siblingWords.length>1){
          let best=null,bestScore=Infinity;
          for(let cut=1;cut<siblingWords.length;cut++){
            const candidate=[siblingWords.slice(0,cut).join(' '),siblingWords.slice(cut).join(' ')];
            setSiblingLines(candidate);
            const widths=[...l.querySelectorAll('.poster-place-line')].map(x=>x.getBoundingClientRect().width);
            const overflow=widths.reduce((sum,w)=>sum+Math.max(0,w-c.clientWidth),0);
            const balance=Math.abs((widths[0]||0)-(widths[1]||0));
            const score=overflow*10000+Math.max(...widths)+balance*.35;
            if(score<bestScore){bestScore=score;best=candidate;}
          }
          if(best) setSiblingLines(best);
        }

        const lineWidths=()=>{
          const cs=getComputedStyle(l);
          const canvas=document.createElement('canvas');
          const ctx=canvas.getContext('2d');
          ctx.font=cs.font;
          return (l.innerText||l.textContent||'').split(/\n+/)
            .filter(Boolean).map(x=>ctx.measureText(x.trim()).width);
        };
        const siblingFits=()=>{
          const gap=parseFloat(getComputedStyle(c).gap)||0;
          const els=[d,t,l].filter(x=>x.textContent.trim());
          const usedH=els.reduce((sum,x)=>sum+x.getBoundingClientRect().height,0)+
                      Math.max(0,els.length-1)*gap;
          const maxLine=Math.max(0,...lineWidths());
          const cs=getComputedStyle(c);
          const innerW=Math.max(0,c.clientWidth-(parseFloat(cs.paddingLeft)||0)-(parseFloat(cs.paddingRight)||0));
          return d.scrollWidth<=innerW+.5 &&
                 t.scrollWidth<=innerW+.5 &&
                 maxLine<=innerW+.5 &&
                 usedH<=c.clientHeight+.5;
        };

        let ds=ideal.date,ts=ideal.time,ls=ideal.place;
        for(let step=0;step<180 && !siblingFits();step++){
          ds=Math.max(minimum.date,ds-.1);
          ts=Math.max(minimum.time,ts-.1);
          ls=Math.max(minimum.place,ls-.1);
          d.style.fontSize=ds+'px';
          t.style.fontSize=ts+'px';
          l.style.fontSize=ls+'px';
          void c.offsetHeight;
          if(ds<=minimum.date && ts<=minimum.time && ls<=minimum.place) break;
        }
      };

      if(statePanels.length>1){
        statePanels.slice(0,-1).forEach(fitSiblingPanel);
      }

      if(isLandscapeMobile){
        setPanelWidth(maxW);
        setSizes(ideal.date,ideal.time,ideal.place);
        void copy.offsetHeight;

        let d=ideal.date;
        let t=ideal.time;
        let l=ideal.place;
        for(let step=0;step<160 && !fits();step++){
          d=Math.max(minimum.date,d-0.1);
          t=Math.max(minimum.time,t-0.1);
          l=Math.max(minimum.place,l-0.1);
          setSizes(d,t,l);
          void copy.offsetHeight;
          if(d<=minimum.date && t<=minimum.time && l<=minimum.place) break;
        }
      }

      if(!fits()){
        let d=parseFloat(getComputedStyle(dateEl).fontSize)||ideal.date;
        let t=parseFloat(getComputedStyle(timeEl).fontSize)||ideal.time;
        let l=parseFloat(getComputedStyle(placeEl).fontSize)||ideal.place;

        // Réduction douce et proportionnelle. On remesure le DOM à chaque pas :
        // largeur utile, hauteur utile et les 2 lignes maximum du lieu + ville.
        for(let step=0;step<120 && !fits();step++){
          d=Math.max(emergencyMinimum.date,d-0.25);
          t=Math.max(emergencyMinimum.time,t-0.25);
          l=Math.max(emergencyMinimum.place,l-0.25);
          setSizes(d,t,l);
          void copy.offsetHeight;

          if(d<=emergencyMinimum.date &&
             t<=emergencyMinimum.time &&
             l<=emergencyMinimum.place) break;
        }

        // Dernier filet de sécurité pour un contenu exceptionnellement long :
        // les marges ne sont jamais réduites. Seul le texte continue à diminuer.
        for(let step=0;step<80 && !fits();step++){
          d=Math.max(7,d-0.2);
          t=Math.max(7,t-0.2);
          l=Math.max(6,l-0.2);
          setSizes(d,t,l);
          void copy.offsetHeight;
          if(d<=7 && t<=7 && l<=6) break;
        }
      }
    };

    if(bg.complete && bg.naturalWidth) run();
    else bg.addEventListener('load',run,{once:true});
  }

  fitHeroConcert();
  let fitTimer;
  addEventListener('resize',()=>{
    clearTimeout(fitTimer);
    fitTimer=setTimeout(fitHeroConcert,100);
  });

  function esc(s){
    const d=document.createElement('div');
    d.textContent=String(s || '');
    return d.innerHTML.replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }
})();
