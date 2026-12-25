
/* =====================================================
   BRH — APPLICATION PRINCIPALE
   Recherche, catalogue, fiches, favoris, historique,
   saisons, épisodes et lecteur vidéo.
===================================================== */

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const catalogEl = $("#catalog");
const searchEl = $("#search");
const filters = $$(".filter");
const dialog = $("#player-dialog");
const player = $("#player");

let items = [];
let activeFilter = "all";
let activeGenre = "all";
let currentItem = null;
let currentEpisode = null;

const STORAGE = {
  favorites: "brh_favorites",
  watchlist: "brh_watchlist",
  history: "brh_history"
};

function readStorage(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || [];
  } catch {
    return [];
  }
}

function saveStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

let favorites = readStorage(STORAGE.favorites);
let watchlist = readStorage(STORAGE.watchlist);
let history = readStorage(STORAGE.history);

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function label(type) {
  return ({
    film: "Film",
    serie: "Série",
    anime: "Animé"
  })[type] || "Contenu";
}

function itemId(item) {
  return String(item.id ?? item.slug ?? item.title);
}

function findItem(id) {
  return items.find(item => itemId(item) === String(id));
}

/* =====================================================
   AFFICHAGE DU CATALOGUE
===================================================== */

function render() {
  if (!catalogEl) return;

  const q = searchEl?.value.trim().toLocaleLowerCase("fr") || "";

  const shown = items.filter(item => {
    const searchable = [
      item.title,
      item.description,
      ...(item.genres || [])
    ].join(" ").toLocaleLowerCase("fr");

    const matchesSearch = searchable.includes(q);
    const matchesType =
      activeFilter === "all" || item.type === activeFilter;

    const genres = item.genres || [];
    const matchesGenre =
      activeGenre === "all" ||
      genres.some(genre =>
        genre.toLocaleLowerCase("fr") === activeGenre.toLocaleLowerCase("fr")
      );

    return matchesSearch && matchesType && matchesGenre;
  });

  catalogEl.innerHTML = "";

  if (!shown.length) {
    catalogEl.innerHTML =
      '<div class="empty-state">Aucun contenu ne correspond à ta recherche.</div>';
    return;
  }

  shown.forEach(item => {
    const card = document.createElement("article");
    card.className = "movie-card";
    card.tabIndex = 0;

    const poster = item.thumbnail
      ? `<img src="${escapeHTML(item.thumbnail)}" alt="">`
      : "BRH";

    card.innerHTML = `
      <div class="poster">${poster}</div>
      <div class="card-info">
        <p class="card-title">${escapeHTML(item.title)}</p>
        <span class="card-type">${label(item.type)} · VF</span>
      </div>
    `;

    card.addEventListener("click", () => openDetail(item));
    card.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openDetail(item);
      }
    });

    catalogEl.appendChild(card);
  });
}

/* =====================================================
   CHARGEMENT DU CATALOGUE
===================================================== */

async function loadCatalog() {
  if (!catalogEl) return;

  try {
    const response = await fetch("/api/catalog", {
      credentials: "same-origin"
    });

    if (response.status === 401) {
      location.replace("/");
      return;
    }

    if (!response.ok) {
      throw new Error("Catalogue indisponible");
    }

    items = await response.json();

    render();
    renderHistory();
    renderFeatured();
  } catch (error) {
    console.error(error);
    catalogEl.innerHTML =
      '<div class="empty-state">Impossible de charger le catalogue pour le moment.</div>';
  }
}

/* =====================================================
   PAGE DÉTAILLÉE D'UN PROGRAMME
===================================================== */

function openDetail(item) {
  currentItem = item;

  const detailPage = $("#detail-page");

  if (!detailPage) {
    // Si la fiche n'est pas encore présente dans index.html,
    // on utilise le lecteur existant plutôt que de bloquer.
    play(item);
    return;
  }

  const banner = $("#detail-banner-image");
  const poster = $("#detail-poster");
  const type = $("#detail-type");
  const title = $("#detail-title");
  const meta = $("#detail-meta");
  const description = $("#detail-description");
  const genres = $("#detail-genres");

  if (banner) {
    banner.style.backgroundImage = item.banner
      ? `url("${item.banner}")`
      : item.thumbnail
        ? `url("${item.thumbnail}")`
        : "none";
  }

  if (poster) {
    poster.innerHTML = item.thumbnail
      ? `<img src="${escapeHTML(item.thumbnail)}" alt="">`
      : "BRH";
  }

  if (type) type.textContent = label(item.type);
  if (title) title.textContent = item.title || "";
  if (meta) {
    meta.textContent = [
      item.year,
      item.duration,
      item.seasons ? `${item.seasons.length} saisons` : ""
    ].filter(Boolean).join(" · ");
  }

  if (description) {
    description.textContent =
      item.description || "Aucun synopsis disponible pour le moment.";
  }

  if (genres) {
    genres.innerHTML = "";
    (item.genres || []).forEach(genre => {
      const tag = document.createElement("span");
      tag.className = "genre-tag";
      tag.textContent = genre;
      genres.appendChild(tag);
    });
  }

  updateDetailButtons();
  renderSeasons(item);

  // Masquer la page d'accueil et afficher la fiche
  const homeSections = [
    $(".hero"),
    $("#history"),
    $("#historique"),
    $("#catalogue"),
    $(".bottom-nav")
  ];

  homeSections.forEach(section => {
    if (section) section.hidden = true;
  });

  detailPage.hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function closeDetail() {
  const detailPage = $("#detail-page");
  if (detailPage) detailPage.hidden = true;

  [
    $(".hero"),
    $("#history"),
    $("#historique"),
    $("#catalogue"),
    $(".bottom-nav")
  ].forEach(section => {
    if (section) section.hidden = false;
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}

$("#detail-back")?.addEventListener("click", closeDetail);

/* =====================================================
   FAVORIS ET WATCHLIST
===================================================== */

function toggleSaved(listName, storageKey, item) {
  const id = itemId(item);
  let list = listName === "favorites" ? favorites : watchlist;

  if (list.includes(id)) {
    list = list.filter(savedId => savedId !== id);
  } else {
    list.push(id);
  }

  if (listName === "favorites") {
    favorites = list;
  } else {
    watchlist = list;
  }

  saveStorage(storageKey, list);
  updateDetailButtons();
}

function updateDetailButtons() {
  if (!currentItem) return;

  const id = itemId(currentItem);
  const favoriteButton = $("#detail-favorite");
  const watchlistButton = $("#detail-watchlist");

  if (favoriteButton) {
    const active = favorites.includes(id);
    favoriteButton.textContent = active
      ? "♥ Dans mes favoris"
      : "♡ Ajouter en favoris";
    favoriteButton.setAttribute("aria-pressed", String(active));
  }

  if (watchlistButton) {
    const active = watchlist.includes(id);
    watchlistButton.textContent = active
      ? "✓ Dans ma Watchlist"
      : "+ Ajouter à la Watchlist";
    watchlistButton.setAttribute("aria-pressed", String(active));
  }
}

$("#detail-favorite")?.addEventListener("click", () => {
  if (currentItem) {
    toggleSaved("favorites", STORAGE.favorites, currentItem);
  }
});

$("#detail-watchlist")?.addEventListener("click", () => {
  if (currentItem) {
    toggleSaved("watchlist", STORAGE.watchlist, currentItem);
  }
});

/* =====================================================
   SAISONS ET ÉPISODES
===================================================== */

function renderSeasons(item) {
  const section = $("#detail-seasons-section");
  const select = $("#detail-season");
  const episodeList = $("#detail-episodes");

  if (!section || !select || !episodeList) return;

  const seasons = item.seasons || [];

  if (item.type === "film" || !seasons.length) {
    section.hidden = true;
    return;
  }

  section.hidden = false;
  select.innerHTML = "";

  seasons.forEach((season, index) => {
    const option = document.createElement("option");
    option.value = index;
    option.textContent = season.name || `Saison ${season.number ?? index + 1}`;
    select.appendChild(option);
  });

  function showEpisodes(index) {
    const season = seasons[index];
    episodeList.innerHTML = "";

    (season?.episodes || []).forEach((episode, episodeIndex) => {
      const button = document.createElement("button");
      button.className = "episode-card";
      button.type = "button";

      const episodeNumber = episode.number ?? episodeIndex + 1;

      button.innerHTML = `
        <span class="episode-number">Épisode ${episodeNumber}</span>
        <strong>${escapeHTML(episode.title || `Épisode ${episodeNumber}`)}</strong>
        <span>${escapeHTML(episode.description || "")}</span>
        <span class="episode-play">▶ Regarder</span>
      `;

      button.addEventListener("click", () => {
        currentEpisode = episode;
        play({
          ...item,
          title: `${item.title} — ${episode.title || `Épisode ${episodeNumber}`}`,
          videoUrl: episode.videoUrl || episode.url,
          description: episode.description || item.description
        });
      });

      episodeList.appendChild(button);
    });

    if (!season?.episodes?.length) {
      episodeList.innerHTML =
        '<p class="empty-state">Les épisodes ne sont pas encore disponibles.</p>';
    }
  }

  select.onchange = () => showEpisodes(Number(select.value));
  showEpisodes(0);
}

/* =====================================================
   LECTEUR BRH
===================================================== */

function play(item) {
  if (!dialog || !player) return;

  const playerTitle = $("#player-title");
  const playerNote = $("#player-note");

  if (playerTitle) playerTitle.textContent = item.title || "Lecture";

  player.pause();
  player.removeAttribute("src");
  player.load();

  if (item.videoUrl) {
    player.src = item.videoUrl;
    player.load();

    if (playerNote) {
      playerNote.textContent =
        item.description || "Bonne séance sur BRH.";
    }
  } else {
    if (playerNote) {
      playerNote.textContent =
        "Cette fiche est une démonstration : aucune vidéo n'est encore associée.";
    }
  }

  currentItem = item;
  currentEpisode = item;

  dialog.showModal();
}

$("#close-player")?.addEventListener("click", () => {
  player?.pause();
  dialog?.close();
});

dialog?.addEventListener("click", event => {
  if (event.target === dialog) {
    player?.pause();
    dialog.close();
  }
});

/* =====================================================
   HISTORIQUE ET REPRISE DE LECTURE
===================================================== */

function saveProgress() {
  if (!currentItem || !player || !player.duration) return;

  const id = itemId(currentItem);
  const entry = {
    id,
    title: currentItem.title,
    thumbnail: currentItem.thumbnail || "",
    currentTime: player.currentTime,
    duration: player.duration,
    updatedAt: Date.now()
  };

  history = history.filter(item => item.id !== id);
  history.unshift(entry);
  history = history.slice(0, 30);

  saveStorage(STORAGE.history, history);
  renderHistory();
}

player?.addEventListener("timeupdate", () => {
  // Sauvegarde périodique de la progression
  if (Math.floor(player.currentTime) % 10 === 0) {
    saveProgress();
  }
});

function renderHistory() {
  const list = $("#history-list");
  if (!list) return;

  list.innerHTML = "";

  if (!history.length) {
    list.innerHTML =
      '<p class="empty-state">Tes programmes visionnés apparaîtront ici.</p>';
    return;
  }

  history.forEach(entry => {
    const item = findItem(entry.id);
    if (!item) return;

    const button = document.createElement("button");
    button.className = "history-card";
    button.type = "button";

    const percentage = entry.duration
      ? Math.min(100, Math.round(entry.currentTime / entry.duration * 100))
      : 0;

    button.innerHTML = `
      <strong>${escapeHTML(entry.title)}</strong>
      <span class="history-progress">
        <span style="width:${percentage}%"></span>
      </span>
      <small>Reprendre à ${formatTime(entry.currentTime)}</small>
    `;

    button.addEventListener("click", () => {
      openDetail(item);
    });

    list.appendChild(button);
  });
}

function formatTime(seconds) {
  const value = Math.floor(seconds || 0);
  const minutes = Math.floor(value / 60);
  const remainingSeconds = value % 60;
  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

/* =====================================================
   BANNIÈRE D'ACCUEIL
===================================================== */

function renderFeatured() {
  const featuredButton = $("#featured-open") || $("#featured-play");
  const featuredTitle = $("#featured-title");
  const featuredImage = $("#featured-banner");

  const featured = items.find(item =>
    item.featured === true ||
    item.title?.toLocaleLowerCase("fr").includes("one piece")
  );

  if (!featured) return;

  if (featuredTitle) featuredTitle.textContent = featured.title;

  if (featuredImage && featured.banner) {
    featuredImage.style.backgroundImage = `url("${featured.banner}")`;
  }

  if (featuredButton) {
    featuredButton.onclick = () => openDetail(featured);
  }
}

/* =====================================================
   RECHERCHE ET FILTRES
===================================================== */

filters.forEach(button => {
  button.addEventListener("click", () => {
    filters.forEach(filter =>
      filter.classList.toggle("active", filter === button)
    );

    activeFilter = button.dataset.filter || "all";
    render();
  });
});

searchEl?.addEventListener("input", render);

$$("[data-genre]").forEach(button => {
  button.addEventListener("click", () => {
    activeGenre = button.dataset.genre || "all";
    render();
  });
});

/* =====================================================
   NAVIGATION MOBILE
===================================================== */

$$("[data-nav-filter]").forEach(button => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.navFilter;
    closeDetail();

    filters.forEach(filter => {
      filter.classList.toggle(
        "active",
        filter.dataset.filter === activeFilter
      );
    });

    render();
    $("#catalogue")?.scrollIntoView({ behavior: "smooth" });
  });
});

/* =====================================================
   BRH AI — BOUTON PROVISOIRE
===================================================== */

$("#brh-ai")?.addEventListener("click", () => {
  alert("BRH AI arrive prochainement.");
});

/* =====================================================
   DÉCONNEXION
===================================================== */

async function logout() {
  try {
    await fetch("/api/logout", {
      method: "POST",
      credentials: "same-origin"
    });
  } finally {
    location.replace("/");
  }
}

$("#logout")?.addEventListener("click", logout);
$("#profile-logout")?.addEventListener("click", logout);

/* =====================================================
   DÉMARRAGE
===================================================== */

loadCatalog();
