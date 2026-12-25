const catalogEl=document.querySelector("#catalog");
const searchEl=document.querySelector("#search");
const filters=[...document.querySelectorAll(".filter")];
const dialog=document.querySelector("#player-dialog");
const player=document.querySelector("#player");
let items=[];
let activeFilter="all";

function escapeHTML(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function label(type){return ({film:"Film",serie:"Série",anime:"Anime"})[type]||"Contenu";}
function render(){
  const q=searchEl.value.trim().toLocaleLowerCase("fr");
  const shown=items.filter(x=>(activeFilter==="all"||x.type===activeFilter)&&(`${x.title} ${x.description||""}`).toLocaleLowerCase("fr").includes(q));
  catalogEl.innerHTML="";
  if(!shown.length){catalogEl.innerHTML='<div class="empty-state">Aucun contenu ne correspond à ta recherche.</div>';return;}
  for(const item of shown){
    const card=document.createElement("article");card.className="movie-card";card.tabIndex=0;
    const poster=item.thumbnail?`<img src="${escapeHTML(item.thumbnail)}" alt="">`:escapeHTML("BRH");
    card.innerHTML=`<div class="poster">${poster}</div><div class="card-info"><p class="card-title">${escapeHTML(item.title)}</p><span class="card-type">${label(item.type)} · VF</span></div>`;
    card.addEventListener("click",()=>play(item));
    card.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();play(item);}});
    catalogEl.appendChild(card);
  }
}
async function loadCatalog(){
  try{
    const response=await fetch("/api/catalog",{credentials:"same-origin"});
    if(response.status===401){location.replace("/");return;}
    if(!response.ok)throw new Error("Catalogue indisponible");
    items=await response.json();render();
  }catch(e){catalogEl.innerHTML='<div class="empty-state">Impossible de charger le catalogue pour le moment.</div>';}
}
function play(item){
  document.querySelector("#player-title").textContent=item.title;
  player.pause();player.removeAttribute("src");player.load();
  if(item.videoUrl){player.src=item.videoUrl;player.load();}
  else{document.querySelector("#player-note").textContent="Cette fiche est une démonstration : aucune vidéo n’est encore associée.";}
  if(item.videoUrl)document.querySelector("#player-note").textContent=item.description||"Bonne séance sur BRH.";
  dialog.showModal();
}
filters.forEach(btn=>btn.addEventListener("click",()=>{filters.forEach(x=>x.classList.toggle("active",x===btn));activeFilter=btn.dataset.filter;render();}));
searchEl.addEventListener("input",render);
document.querySelector("#close-player").addEventListener("click",()=>{player.pause();dialog.close();});
dialog.addEventListener("click",e=>{if(e.target===dialog){player.pause();dialog.close();}});
document.querySelector("#logout").addEventListener("click",async()=>{
  await fetch("/api/logout",{method:"POST",credentials:"same-origin"});
  location.replace("/");
});
loadCatalog();
