
(()=>{
  const contactButton=document.getElementById("contactProgrammer");
  const heroButton=document.getElementById("organizerOpen");
  const form=document.getElementById("organizerForm");
  const heroHome=document.getElementById("organizerInvite");
  const contactSection=document.getElementById("contact");
  const contactWrap=contactSection?.querySelector(".wrap");
  const socials=contactSection?.querySelector(".socials");
  if(!contactButton||!heroButton||!form||!heroHome||!contactWrap||!socials) return;

  const openLabel="Programmer A’Cha Lou ?";
  const closeLabel="Fermer";

  function formIsInContact(){
    return form.parentNode===contactWrap;
  }

  contactButton.addEventListener("click",()=>{
    if(!(formIsInContact() && !form.hidden)){
      const messageBox=document.getElementById("visitorMessageBox");
      const messageButton=document.getElementById("contactMessageOpen");
      if(messageBox) messageBox.hidden=true;
      if(messageButton) messageButton.textContent="Envoyer un message";
    }
    if(formIsInContact() && !form.hidden){
      form.hidden=true;
      contactButton.textContent=openLabel;
      return;
    }

    socials.insertAdjacentElement("afterend",form);
    form.hidden=false;
    contactButton.textContent=closeLabel;
    heroButton.textContent=openLabel;

    const first=form.querySelector('input[name="nom"]');
    if(first && window.matchMedia("(min-width: 761px)").matches) first.focus();

    contactSection.scrollIntoView({behavior:"smooth",block:"start"});
  });

  heroButton.addEventListener("click",()=>{
    if(formIsInContact()){
      heroButton.insertAdjacentElement("afterend",form);
      form.hidden=false;
      contactButton.textContent=openLabel;
      heroButton.textContent=closeLabel;
      form.scrollIntoView({behavior:"smooth",block:"nearest"});
    }
  });
})();
