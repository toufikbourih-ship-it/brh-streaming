const COOKIE_NAME = "brh_session";
const SESSION_SECONDS = 60 * 60 * 24 * 7;

function base64url(bytes) {
  let binary = "";
  for (const byte of new Uint8Array(bytes)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function sign(value, secret) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), {name:"HMAC",hash:"SHA-256"}, false, ["sign"]);
  return base64url(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)));
}
async function validSession(request, secret) {
  const cookie = request.headers.get("Cookie") || "";
  const match = cookie.split(";").map(x=>x.trim()).find(x=>x.startsWith(COOKIE_NAME+"="));
  if (!match) return false;
  const token = decodeURIComponent(match.slice(COOKIE_NAME.length+1));
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [expires, signature] = parts;
  if (!/^\d+$/.test(expires) || Number(expires) < Math.floor(Date.now()/1000)) return false;
  return signature === await sign(expires, secret);
}
function loginPage(){
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#050a12"><title>Connexion · BRH</title><style>
  *{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:radial-gradient(ellipse at 50% 0%,#12345a,#050a12 60%);color:#f2f7ff;font-family:system-ui,-apple-system,sans-serif;padding:20px}.panel{width:min(420px,100%);padding:38px;border:1px solid #ffffff19;border-radius:16px;background:#0b1524eF;box-shadow:0 25px 90px #0008}.logo{font-size:38px;font-weight:950;letter-spacing:5px;text-align:center}.sub{text-align:center;color:#8da5bf;font-size:10px;letter-spacing:2px;margin:4px 0 30px}.eyebrow{color:#5bc8ff;font-size:10px;letter-spacing:2px;font-weight:800;text-align:center}.panel h1{text-align:center;font-size:24px;margin:9px 0}.desc{text-align:center;color:#9aabc0;font-size:13px;line-height:1.6;margin-bottom:25px}input{width:100%;padding:14px;border:1px solid #ffffff22;border-radius:7px;background:#050d18;color:white;font-size:15px;outline:none}input:focus{border-color:#168bff}button{width:100%;margin-top:13px;padding:14px;border:0;border-radius:7px;background:linear-gradient(100deg,#168bff,#38b7ff);color:#001326;font-weight:800;font-size:14px;cursor:pointer}#message{min-height:20px;text-align:center;color:#ff9b9b;font-size:12px;margin:12px 0 0}footer{text-align:center;color:#657b94;font-size:10px;margin-top:24px}</style></head><body><main class="panel"><div class="logo">BRH</div><div class="sub">FILMS · SÉRIES · ANIMES</div><p class="eyebrow">ESPACE PRIVÉ</p><h1>Bienvenue</h1><p class="desc">Entre ton token d’accès pour rejoindre ton espace BRH.</p><form id="form"><input id="token" type="password" placeholder="Token d’accès" autocomplete="current-password" required><button>Accéder à BRH →</button><p id="message" role="status"></p></form><footer>BRH · Accès réservé aux personnes autorisées</footer></main><script>
  const form=document.querySelector("#form"),input=document.querySelector("#token"),msg=document.querySelector("#message");
  form.addEventListener("submit",async e=>{e.preventDefault();msg.textContent="Vérification…";try{const r=await fetch("/api/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token:input.value})});if(r.ok){location.replace("/");}else{msg.textContent="Token invalide. Vérifie ton code et réessaie.";input.select();}}catch(e){msg.textContent="Connexion impossible. Réessaie dans un instant.";}})
  </script></body></html>`;
}
function json(data,status=200,headers={}) {
  return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",...headers}});
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/login" && request.method === "POST") {
      let body;
      try { body = await request.json(); } catch { return json({error:"invalid_json"},400); }
      if (!env.BRH_TOKEN || !env.SESSION_SECRET) return json({error:"server_not_configured"},503);
      if (typeof body.token !== "string" || body.token !== env.BRH_TOKEN) return json({error:"invalid_token"},401);
      const expires = Math.floor(Date.now()/1000) + SESSION_SECONDS;
      const signature = await sign(String(expires),env.SESSION_SECRET);
      return json({ok:true},200,{"Set-Cookie":`${COOKIE_NAME}=${expires}.${signature}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_SECONDS}`});
    }
    if (url.pathname === "/api/logout" && request.method === "POST") {
      return json({ok:true},200,{"Set-Cookie":`${COOKIE_NAME}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`});
    }
    if (url.pathname === "/") {
      if (!(await validSession(request,env.SESSION_SECRET || ""))) {
        return new Response(loginPage(),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"}});
      }
    }
    if (url.pathname.startsWith("/api/")) {
      if (!(await validSession(request,env.SESSION_SECRET || ""))) return json({error:"unauthorized"},401);
      if (url.pathname === "/api/catalog" && request.method === "GET") {
        return json(env.CATALOG ? JSON.parse(env.CATALOG) : [
          {id:"film-1",title:"Film de démonstration",type:"film",description:"Ajoute une vidéo autorisée dans la configuration du catalogue.",thumbnail:"",videoUrl:""},
          {id:"serie-1",title:"Série de démonstration",type:"serie",description:"Une fiche exemple pour les séries.",thumbnail:"",videoUrl:""},
          {id:"anime-1",title:"Anime de démonstration",type:"anime",description:"Une fiche exemple pour les animes.",thumbnail:"",videoUrl:""}
        ]);
      }
      return json({error:"not_found"},404);
    }
    if (url.pathname !== "/" && !(await validSession(request,env.SESSION_SECRET || ""))) {
      return new Response("Accès refusé",{status:401,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
    }
    return env.ASSETS.fetch(request);
  }
};
