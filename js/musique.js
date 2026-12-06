
(function(){
  const host=document.getElementById('musicGallery');
  if(!host) return;
  const esc=value=>{const d=document.createElement('div');d.textContent=String(value||'');return d.innerHTML.replace(/"/g,'&quot;').replace(/'/g,'&#39;')};
  fetch('musique/musique.json?v='+Date.now(),{cache:'no-store'})
    .then(r=>{if(!r.ok) throw new Error('Musique indisponible');return r.json()})
    .then(tracks=>{
      if(!Array.isArray(tracks)||!tracks.length){
        host.innerHTML='<div class="placeholder"><strong>Les premiers extraits arriveront ici.</strong></div>';
        return;
      }
      host.innerHTML=tracks.map(t=>{
        const file=String(t.fichier||'');
        if(!/^[A-Za-z0-9._-]+\.(?:mp3|m4a|wav|ogg)$/i.test(file)) return '';
        const title=String(t.titre||'').trim();
        const artist=String(t.artiste||'').trim();
        return '<article class="music-item"><div class="music-item-title">'+esc(title||'Sans titre')+'</div>'+
          (artist?'<div class="music-item-artist">'+esc(artist)+'</div>':'')+
          '<audio controls preload="metadata" src="musique/'+encodeURIComponent(file)+'"></audio></article>';
      }).join('');
      if(!host.innerHTML.trim()) throw new Error('Aucun morceau valide');
    })
    .catch(()=>{
      host.innerHTML='<div class="placeholder"><strong>Les premiers extraits arriveront ici.</strong></div>';
    });
})();
