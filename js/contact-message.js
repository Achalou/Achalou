
(()=>{
  const button=document.getElementById("contactMessageOpen");
  const box=document.getElementById("visitorMessageBox");
  const form=document.getElementById("publicMessageForm");
  if(!button||!box) return;

  const openLabel="Envoyer un message";
  const closeLabel="Fermer";

  button.addEventListener("click",()=>{
    const willOpen=box.hidden;
    if(willOpen){
      const organizerForm=document.getElementById("organizerForm");
      const contactProgrammer=document.getElementById("contactProgrammer");
      const organizerOpen=document.getElementById("organizerOpen");
      if(organizerForm) organizerForm.hidden=true;
      if(contactProgrammer) contactProgrammer.textContent="Programmer A’Cha Lou ?";
      if(organizerOpen) organizerOpen.textContent="Programmer A’Cha Lou ?";
    }
    box.hidden=!box.hidden;
    button.textContent=box.hidden ? openLabel : closeLabel;

    if(!box.hidden){
      document.getElementById("contact")?.scrollIntoView({behavior:"smooth",block:"start"});
      if(window.matchMedia("(min-width: 761px)").matches){
        form?.querySelector('input[name="prenom"]')?.focus();
      }
    }
  });
})();
