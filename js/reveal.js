
(function(){
  const sections=document.querySelectorAll('.reveal');
  if('IntersectionObserver' in window){
    const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('seen');io.unobserve(e.target)}}),{threshold:.12});
    sections.forEach(s=>io.observe(s));
  }else{sections.forEach(s=>s.classList.add('seen'))}
  const top=document.getElementById('topBtn');
  const toggle=()=>top.classList.toggle('show',window.scrollY>500);
  addEventListener('scroll',toggle,{passive:true});toggle();
  const share=document.getElementById('shareBtn');
  if(!navigator.share){share.style.display='none'}else{
    share.addEventListener('click',()=>navigator.share({title:"A’Cha Lou",text:"A’Cha Lou — Duo de musique trad",url:location.href}).catch(()=>{}));
  }
})();
