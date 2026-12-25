
<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#080610">
  <meta name="description" content="BRH — Votre cinéma privé. Films, séries et animés.">
  <title>BRH — Votre cinéma privé</title>
  <link rel="stylesheet" href="/style.css">
</head>

<body>

  <!-- EN-TÊTE -->
  <header class="topbar">

    <a class="brand" href="/" aria-label="Accueil BRH">
      <img src="/logo-brh.png" alt="BRH" class="brand-logo">
    </a>

    <div class="header-search">
      <label class="sr-only" for="search">Rechercher un contenu</label>
      <span aria-hidden="true">⌕</span>
      <input
        id="search"
        class="search"
        type="search"
        placeholder="Films, séries, animés..."
        autocomplete="off"
      >
    </div>

    <div class="top-actions">
      <button id="brh-ai" class="ai-button" type="button">
        ✦ <span>BRH AI</span>
      </button>

      <button id="profile-button" class="profile-button" type="button"
        aria-label="Ouvrir mon profil">
        <span class="profile-avatar">T</span>
      </button>

      <div id="profile-menu" class="profile-menu" hidden>
        <a href="#historique">Historique</a>
        <a href="#mon-compte">Mon compte</a>
        <a href="#parametres">Paramètres</a>
        <button id="logout" type="button">Déconnexion</button>
      </div>
    </div>

  </header>

  <main>

    <!-- ACCUEIL / BANNIÈRE -->
    <section class="hero" aria-label="À la une">

      <div class="hero-background">
        <img
          src="/one-piece-banner.jpg"
          alt="One Piece"
          class="hero-image"
        >
      </div>

      <div class="hero-overlay"></div>

      <div class="hero-copy">
        <p class="eyebrow">À LA UNE SUR BRH</p>

        <h1>ONE PIECE</h1>

        <div class="hero-metadata">
          <span>Anime</span>
          <span>•</span>
          <span>Aventure</span>
          <span>•</span>
          <span>Action</span>
        </div>

        <p class="hero-text">
          Embarquez avec Monkey D. Luffy et son équipage
          dans une aventure extraordinaire à la recherche
          du légendaire One Piece.
        </p>

        <div class="hero-actions">
          <a href="#catalogue" class="button button-primary">
            Découvrir le catalogue →
          </a>
        </div>
      </div>

      <div class="hero-indicators" aria-hidden="true">
        <span class="active"></span>
        <span></span>
        <span></span>
        <span></span>
      </div>

    </section>

    <!-- REPRISE DE LECTURE -->
    <section id="historique" class="content-section">
      <div class="section-heading">
        <div>
          <p class="eyebrow">À REPRENDRE</p>
          <h2>Reprenez votre visionnage</h2>
        </div>
      </div>

      <div id="history-list" class="horizontal-list">
        <p class="empty-state">
          Ton historique de visionnage apparaîtra ici.
        </p>
      </div>
    </section>

    <!-- CATALOGUE -->
    <section id="catalogue" class="content-section catalogue">

      <div class="section-heading">
        <div>
          <p class="eyebrow">TON UNIVERS</p>
          <h2>Explorer BRH</h2>
        </div>
      </div>

      <nav class="category-nav" aria-label="Rubriques du catalogue">
        <a href="#catalogue" class="category-link active">Tout</a>
        <a href="#films" class="category-link">Films</a>
        <a href="#series" class="category-link">Séries</a>
        <a href="#animes" class="category-link">Animés</a>
        <a href="#recent" class="category-link">Nouveautés</a>
        <a href="#genres" class="category-link">Genres</a>
      </nav>

      <!-- FILTRES EXISTANTS CONSERVÉS POUR APP.JS -->
      <div class="filters" role="group" aria-label="Filtrer le catalogue">
        <button class="filter active" data-filter="all" type="button">Tout</button>
        <button class="filter" data-filter="film" type="button">Films</button>
        <button class="filter" data-filter="serie" type="button">Séries</button>
        <button class="filter" data-filter="anime" type="button">Animés</button>
      </div>

      <div id="films" class="catalogue-subsection">
        <h3>Films et découvertes</h3>
      </div>

      <div id="series" class="catalogue-subsection">
        <h3>Séries</h3>
      </div>

      <div id="animes" class="catalogue-subsection">
        <h3>Animés</h3>
      </div>

      <div id="recent" class="catalogue-subsection">
        <h3>Récemment ajoutés</h3>
      </div>

      <!-- APP.JS AFFICHE ACTUELLEMENT LES CONTENUS ICI -->
      <div id="catalog" class="grid">
        <div class="empty-state">Chargement du catalogue...</div>
      </div>

    </section>

    <!-- GENRES -->
    <section id="genres" class="content-section">
      <div class="section-heading">
        <div>
          <p class="eyebrow">SELON TES ENVIES</p>
          <h2>Explorer par genre</h2>
        </div>
      </div>

      <div class="genre-grid">
        <button class="genre-card" type="button" data-genre="Action">Action</button>
        <button class="genre-card" type="button" data-genre="Aventure">Aventure</button>
        <button class="genre-card" type="button" data-genre="Amitié">Amitié</button>
        <button class="genre-card" type="button" data-genre="Amour">Amour</button>
        <button class="genre-card" type="button" data-genre="Comédie">Comédie</button>
        <button class="genre-card" type="button" data-genre="Drame">Drame</button>
        <button class="genre-card" type="button" data-genre="Fantastique">Fantastique</button>
        <button class="genre-card" type="button" data-genre="Horreur">Horreur</button>
        <button class="genre-card" type="button" data-genre="Science-fiction">Science-fiction</button>
        <button class="genre-card" type="button" data-genre="Romance">Romance</button>
        <button class="genre-card" type="button" data-genre="Thriller">Thriller</button>
        <button class="genre-card" type="button" data-genre="Sport">Sport</button>
      </div>
    </section>

    <!-- PROFIL -->
    <section id="mon-compte" class="content-section profile-section">
      <p class="eyebrow">ESPACE PERSONNEL</p>
      <h2>Mon compte</h2>
      <p>Retrouve tes contenus et tes préférences BRH.</p>

      <div id="parametres" class="profile-links">
        <a href="#historique">◷ Historique de visionnage</a>
        <a href="#catalogue">⚙ Paramètres</a>
        <button id="profile-logout" type="button">Déconnexion</button>
      </div>
    </section>

  </main>

  <!-- NAVIGATION MOBILE -->
  <nav class="bottom-nav" aria-label="Navigation principale">
    <a href="#" class="bottom-nav-item active">
      <span>⌂</span>
      <small>Accueil</small>
    </a>

    <a href="#films" class="bottom-nav-item">
      <span>▣</span>
      <small>Films</small>
    </a>

    <a href="#series" class="bottom-nav-item">
      <span>▤</span>
      <small>Séries</small>
    </a>

    <a href="#animes" class="bottom-nav-item">
      <span>▶</span>
      <small>Animés</small>
    </a>

    <a href="#mon-compte" class="bottom-nav-item">
      <span>♙</span>
      <small>Profil</small>
    </a>
  </nav>

  <!-- LECTEUR VIDÉO EXISTANT -->
  <dialog id="player-dialog" class="player-dialog">
    <div class="dialog-head">
      <div>
        <p class="eyebrow">LECTEUR BRH</p>
        <h2 id="player-title">Lecture</h2>
      </div>

      <button id="close-player" class="close" type="button"
        aria-label="Fermer">×</button>
    </div>

    <video id="player" controls playsinline preload="metadata"></video>

    <p id="player-note" class="player-note">
      La lecture dépend de la disponibilité et des droits de la source vidéo.
    </p>
  </dialog>

  <footer>
    BRH · Ton cinéma privé · Tous droits des contenus réservés à leurs ayants droit.
  </footer>

  <script src="/app.js"></script>

</body>
</html>

