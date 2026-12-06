
(function(){
  const navLinks=[...document.querySelectorAll('.links a[href^="#"]')];
  const sections=navLinks.map(a=>document.querySelector(a.getAttribute('href'))).filter(Boolean);

  navLinks.forEach(a=>{
    a.addEventListener('click',()=>{
      const target=document.querySelector(a.getAttribute('href'));
      if(!target) return;
      target.classList.remove('nav-focus');
      void target.offsetWidth;
      target.classList.add('nav-focus');
      setTimeout(()=>target.classList.remove('nav-focus'),950);
    });
  });

  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{
      const visible=entries.filter(e=>e.isIntersecting)
        .sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];
      if(!visible) return;
      navLinks.forEach(a=>a.classList.toggle(
        'active',
        a.getAttribute('href')==='#'+visible.target.id
      ));
    },{rootMargin:'-28% 0px -55% 0px',threshold:[0,.1,.25,.5]});
    sections.forEach(s=>observer.observe(s));
  }
})();
