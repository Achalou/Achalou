
(()=>{
  document.querySelectorAll('input[type="file"][name="piece_jointe"]').forEach(input=>{
    const name=document.querySelector('[data-file-name-for="'+input.id+'"]');
    if(!name) return;
    const update=()=>{
      const file=input.files&&input.files[0];
      name.textContent=file?file.name:"Aucun fichier sélectionné";
    };
    input.addEventListener("change",update);
    input.form?.addEventListener("reset",()=>setTimeout(update,0));
  });
})();
