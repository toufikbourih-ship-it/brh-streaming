# BRH — Prototype streaming privé

Cette première version est un prototype web responsive avec :
- une page de connexion par token ;
- une session signée côté serveur (cookie HttpOnly) ;
- une interface catalogue Films / Séries / Animes ;
- une recherche et des filtres ;
- un lecteur vidéo HTML5.

## Prérequis
- Un compte Cloudflare gratuit
- Node.js installé sur l'ordinateur
- Wrangler (outil de déploiement Cloudflare)

## Déploiement gratuit sur Cloudflare Workers

1. Décompresse ce dossier sur ton ordinateur.
2. Ouvre un terminal dans le dossier `brh-prototype`.
3. Installe Wrangler : `npm install -g wrangler`
4. Connecte-toi : `wrangler login`
5. Définis le token secret (choisis un NOUVEAU token, ne réutilise pas celui exposé dans l'ancien code) :
   `wrangler secret put BRH_TOKEN`
6. Définis la clé de signature des sessions avec une longue valeur aléatoire :
   `wrangler secret put SESSION_SECRET`
7. Déploie :
   `wrangler deploy`

Cloudflare affichera une URL publique du type `https://brh-streaming.<ton-compte>.workers.dev`.
Le site demandera le token avant d'afficher l'application.

## Modifier le catalogue

Le catalogue de démonstration est dans `worker.js`, dans la valeur de repli de `/api/catalog`.
Pour chaque contenu, tu peux renseigner :
- `id` : identifiant unique
- `title` : titre affiché
- `type` : `film`, `serie` ou `anime`
- `description` : description
- `thumbnail` : URL d'une affiche autorisée
- `videoUrl` : URL directe d'une vidéo que tu as le droit de diffuser

Pour personnaliser le catalogue sans modifier le code, tu pourras ensuite définir le secret `CATALOG` au format JSON avec `wrangler secret put CATALOG`. Attention : un secret Cloudflare est prévu pour des valeurs sensibles ; pour un catalogue évolutif, une base de données sera plus adaptée.

## Sécurité et limites à connaître

- Le token n'est pas envoyé au navigateur ni stocké dans le localStorage.
- Le serveur crée une session signée dans un cookie HttpOnly.
- Cette protection contrôle l'accès au site et à l'API du catalogue.
- Les URL vidéo externes restent accessibles directement si leur hébergeur les rend publiques. Pour protéger aussi les fichiers vidéo, il faudra un stockage et une diffusion avec URL signées ou un proxy autorisé.
- N'ajoute que des contenus dont tu détiens les droits ou que tu es autorisé à diffuser.
- Le plan gratuit a des limites de ressources, de trafic et de stockage. Vérifie les conditions Cloudflare avant un usage important.

## Tester en local

`npm install -g wrangler`
`wrangler secret put BRH_TOKEN`
`wrangler secret put SESSION_SECRET`
`wrangler dev`

Puis ouvre l'adresse locale affichée par Wrangler.
