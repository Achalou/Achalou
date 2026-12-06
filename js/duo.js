
(function(){
  const open=document.getElementById('duoOpen');
  const modal=document.getElementById('duoDialog');
  const portraits=document.getElementById('duoPortraits');
  const bio=document.getElementById('duoBio');
  const bioName=document.getElementById('duoBioName');
  const bioText=document.getElementById('duoBioText');
  const back=document.getElementById('duoBack');
  if(!open||!modal) return;
  const bios={
    guillaume:{name:'Guillaume Rigaud',text:`Guillaume Rigaud est un faiseur de sons quasi fauché. Il arrive dans le milieu musical dès ses 1 an et demi quand il entend un camion reculer près de son berceau. Dès lors, il médite pendant trente ans pour trouver un moyen de rivaliser avec les klaxons de voitures. Commençant par le clavecin et la musique baroque, il s'essaie à la planche à laver puis il s'inscrit au conservatoire de la rue et sympathise lâchement avec les flics que lui envoient les gentrifiés quand il joue de l'accordéon dans le centre ville de Montpellier - dès que la nuit tombe jusqu'à 2h du matin tous les jeudis soirs sur le kiosque de l'esplanade -`},
    simon:{name:'Simon Doué',text:`De formation préhistorique, Simon Doué a cogné sur un piano au conservatoire de Montpellier de 1986 à 1992. Plus tard, en 2004, il apprend la guitare sommaire avec la formation Guitare Plus à Juvignac. Grand amateur de Georges Brassens, il a également travaillé la musique des Musclés et ses arrangements. C’est avec la dégustation des alcools traditionnels de France (Occitanie, Bretagne) et d’ailleurs (Irlande, Brésil, Balkans), que Simon s’est découvert une passion pour le violon indiou. Il a ainsi titubé de groupe en groupe en musique traditionnelle avec «Bal à Zimuts» à l'accordéon, en forró avec «Forrozuca», et saisissant le peu d'amour propre qu'il lui restait, il renoue avec la chanson française dans le groupe «Runnn». Il échoue inévitablement avec son violon dans A'cha Lou.`}
  };
  let lastFocus=null;
  function showPortraits(){bio.hidden=true;portraits.hidden=false;document.getElementById('duoDialogTitle').textContent='Le duo'}
  function closeModal(){modal.hidden=true;document.body.classList.remove('duo-modal-open');showPortraits();if(lastFocus)lastFocus.focus()}
  open.addEventListener('click',()=>{lastFocus=document.activeElement;modal.hidden=false;document.body.classList.add('duo-modal-open');showPortraits();modal.querySelector('.duo-close').focus()});
  modal.querySelectorAll('[data-duo-close]').forEach(el=>el.addEventListener('click',closeModal));
  modal.querySelectorAll('[data-duo-person]').forEach(el=>el.addEventListener('click',()=>{const item=bios[el.dataset.duoPerson];if(!item)return;portraits.hidden=true;bio.hidden=false;bioName.textContent=item.name;bioText.textContent=item.text;document.getElementById('duoDialogTitle').textContent=item.name;back.focus()}));
  back.addEventListener('click',()=>{showPortraits();modal.querySelector('[data-duo-person]').focus()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.hidden)closeModal()});
})();
