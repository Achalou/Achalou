
(()=>{
  const form=document.getElementById("publicMessageForm");
  const status=document.getElementById("publicMessageStatus");
  if(!form||!status) return;
  form.addEventListener("submit",async e=>{
    e.preventDefault();
    const button=form.querySelector('button[type="submit"]');
    const fd=new FormData(form);
    const file=fd.get("piece_jointe");
    if(file instanceof File && file.size>10*1024*1024){status.className="message-status err";status.textContent="La pièce jointe dépasse 10 Mo.";return;}
    status.className="message-status";
    status.textContent="Envoi…";
    button.disabled=true;
    try{
      const res=await fetch("https://achalou-admin.achalou24.workers.dev/message-public",{
        method:"POST",
        body:fd
      });
      const data=await res.json().catch(()=>({}));
      if(!res.ok||!data.ok) throw new Error(data.error||"Envoi impossible.");
      form.reset();
      status.className="message-status ok";
      status.textContent="Merci, votre message a bien été envoyé.";
    }catch(err){
      status.className="message-status err";
      status.textContent="Le message n’a pas pu être envoyé. Réessayez dans un instant.";
    }finally{button.disabled=false;}
  });
})();
