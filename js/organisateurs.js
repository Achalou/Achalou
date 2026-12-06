
(()=>{
  const open=document.getElementById("organizerOpen");
  const form=document.getElementById("organizerForm");
  const status=document.getElementById("organizerStatus");
  if(!open||!form||!status) return;

  function positionHeroFormOnMobile(){
    if(window.matchMedia("(max-width: 760px) and (orientation: portrait)").matches){
      const invite=document.getElementById("organizerInvite");
      if(invite){
        const left=invite.getBoundingClientRect().left;
        form.style.setProperty("--hero-form-mobile-left",(10-left)+"px");
      }
    }else{
      form.style.removeProperty("--hero-form-mobile-left");
    }
  }

  open.addEventListener("click",()=>{
    const willOpen=form.hidden;
    if(willOpen){
      const messageBox=document.getElementById("visitorMessageBox");
      const messageButton=document.getElementById("contactMessageOpen");
      if(messageBox) messageBox.hidden=true;
      if(messageButton) messageButton.textContent="Envoyer un message";
    }
    form.hidden=!form.hidden;
    open.textContent=form.hidden ? "Programmer A’Cha Lou ?" : "Fermer";
    if(!form.hidden){
      positionHeroFormOnMobile();
      form.querySelector('input[name="nom"]')?.focus();
    }
  });

  window.addEventListener("resize",()=>{
    if(!form.hidden && form.parentNode===document.getElementById("organizerInvite")){
      positionHeroFormOnMobile();
    }
  });

  form.addEventListener("submit",async e=>{
    e.preventDefault();
    const button=form.querySelector('button[type="submit"]');
    const fd=new FormData(form);
    const nom=String(fd.get("nom")||"").trim();
    const telephone=String(fd.get("telephone")||"").trim();
    const email=String(fd.get("email")||"").trim();
    const lieu=String(fd.get("lieu")||"").trim();
    const message=String(fd.get("message")||"").trim();
    status.className="message-status";
    if(!telephone && !email){
      status.className="message-status err";
      status.textContent="Indiquez au moins un téléphone ou une adresse e-mail.";
      return;
    }
    const file=fd.get("piece_jointe");
    if(file instanceof File && file.size>10*1024*1024){status.className="message-status err";status.textContent="La pièce jointe dépasse 10 Mo.";return;}
    status.textContent="Envoi…";
    button.disabled=true;
    try{
      const res=await fetch("https://achalou-admin.achalou24.workers.dev/organisateur-public",{
        method:"POST",
        body:fd
      });
      const data=await res.json().catch(()=>({}));
      if(!res.ok||!data.ok) throw new Error(data.error||"Envoi impossible.");
      form.reset();
      status.className="message-status ok";
      status.textContent="Merci, votre demande de programmation a bien été envoyée.";
    }catch(err){
      status.className="message-status err";
      status.textContent="La demande n’a pas pu être envoyée. Réessayez dans un instant.";
    }finally{button.disabled=false;}
  });
})();
