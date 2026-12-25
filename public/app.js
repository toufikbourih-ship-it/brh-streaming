
/* =====================================================
   BRH — APPLICATION PRINCIPALE
   Catalogue, recherche, fiches, favoris, Watchlist,
   saisons, épisodes, historique et lecteur vidéo.
===================================================== */

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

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
let lastProgressSave = 0;

const STORAGE = {
  favorites: "brh_favorites",
  watchlist: "brh_watchlist",
  history: "brh_history"
};

/* =====================================================
   STOCKAGE LOCAL
===================================================== */

function readStorage(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function saveStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error("Erreur de sauvegarde BRH :", error);
  }
}

let favorites = readStorage(STORAGE.favorites);
let watchlist = readStorage(STORAGE.watchlist);
let history = readStorage(STORAGE.history);

/* =====================================================
   OUTILS
===================================================== */

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function safeMediaUrl(value) {
  if (!value) return "";

  try {
    const url = new URL(value, location.origin);

    if (
      url.protocol !== "https:" &&
      url.protocol !== "http:"
    ) return "";

    return url.href;
  } catch {
    return "";
  }
}

function normalize(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, "");
}

function label(type) {
  return ({
    film: "Film",
    serie: "Série",
    anime: "Animé"
  })[type] || "Contenu";
}

function itemId(item) {
  return String(item.id ?? item.slug ?? item.title ?? "");
}

function findItem(id) {
  return items.find(item => itemId(item) === String(id));
}

function formatTime(seconds) {
  const value = Math.floor(Number(seconds) || 0);
  const minutes = Math.floor(value / 60);
  const remainingSeconds = value % 60;

  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

/* =====================================================
   AFFICHAGE DU CATALOGUE
===================================================== */

function render() {
  if (!catalogEl) return;

  const q = normalize(searchEl?.value || "");

  const shown = items.filter(item => {
    const searchable = normalize([
      item.title,
      item.description,
      ...(Array.isArray(item.genres) ? item.genres : [])
    ].join(" "));

    const matchesSearch = searchable.includes(q);

    const matchesType =
      activeFilter === "all" ||
      item.type === activeFilter;

    const genres = Array.isArray(item.genres)
      ? item.genres
      : [];

    const matchesGenre =
      activeGenre === "all" ||
      genres.some(genre => normalize(genre) === activeGenre);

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

    const poster = safeMediaUrl(item.thumbnail);

    card.innerHTML = `
      <div class="poster">
        ${
          poster
            ? `<img src="${escapeHTML(poster)}" alt="${escapeHTML(item.title)}">`
            : "BRH"
        }
      </div>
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

    const data = await response.json();

    if (!Array.isArray(data)) {
      throw new Error("Format du catalogue incorrect");
    }

    items = data;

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
   GESTION DE LA PAGE D'ACCUEIL
===================================================== */

const homeSections = [
  "#home",
  "#history",
  "#catalogue",
  "#genres",
  "#account",
  ".bottom-nav"
];

function showHomeSections(visible) {
  homeSections.forEach(selector => {
    const element = $(selector);

    if (element) {
      element.hidden = !visible;
    }
  });
}

/* =====================================================
   FICHE DÉTAILLÉE D'UN PROGRAMME
===================================================== */

function openDetail(item) {
  if (!item) return;

  const detailPage = $("#detail-page");

  if (!detailPage) {
    console.error("La fiche détaillée est absente de index.html.");
    return;
  }

  currentItem = item;
  currentEpisode = null;

  const banner = $("#detail-banner-image");
  const poster = $("#detail-poster");
  const type = $("#detail-type");
  const title = $("#detail-title");
  const meta = $("#detail-meta");
  const description = $("#detail-description");
  const genres = $("#detail-genres");

  /* Grande bannière horizontale */
  if (banner) {
    const bannerUrl = safeMediaUrl(item.banner || item.thumbnail);

    banner.src = bannerUrl;
    banner.alt = `Bannière de ${item.title || "BRH"}`;
    banner.hidden = !bannerUrl;
  }

  /* Affiche verticale */
  if (poster) {
    const posterUrl = safeMediaUrl(item.thumbnail);

    poster.src = posterUrl;
    poster.alt = `Affiche de ${item.title || "BRH"}`;
    poster.hidden = !posterUrl;
  }

  if (type) {
    type.textContent = label(item.type);
  }

  if (title) {
    title.textContent = item.title || "";
  }

  if (meta) {
    meta.textContent = [
      item.year,
      item.duration,
      item.seasons?.length
        ? `${item.seasons.length} saisons`
        : ""
    ].filter(Boolean).join(" · ");
  }

  if (description) {
    description.textContent =
      item.description || "Aucun synopsis disponible pour le moment.";
  }

  /* Genres */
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

  showHomeSections(false);
  detailPage.hidden = false;

  closeProfileMenu();

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

function closeDetail() {
  const detailPage = $("#detail-page");

  if (detailPage) {
    detailPage.hidden = true;
  }

  showHomeSections(true);

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

$("#detail-back")?.addEventListener("click", closeDetail);

/* =====================================================
   FAVORIS ET WATCHLIST
===================================================== */

function toggleSaved(type, item) {
  const id = itemId(item);

  let list = type === "favorites"
    ? favorites
    : watchlist;

  if (list.includes(id)) {
    list = list.filter(savedId => savedId !== id);
  } else {
    list.push(id);
  }

  if (type === "favorites") {
    favorites = list;
    saveStorage(STORAGE.favorites, favorites);
  } else {
    watchlist = list;
    saveStorage(STORAGE.watchlist, watchlist);
  }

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
      : "♡ Ajouter aux favoris";

    favoriteButton.setAttribute(
      "aria-pressed",
      String(active)
    );
  }

  if (watchlistButton) {
    const active = watchlist.includes(id);

    watchlistButton.textContent = active
      ? "✓ Dans ma Watchlist"
      : "+ Ajouter à ma Watchlist";

    watchlistButton.setAttribute(
      "aria-pressed",
      String(active)
    );
  }
}

$("#detail-favorite")?.addEventListener("click", () => {
  if (currentItem) {
    toggleSaved("favorites", currentItem);
  }
});

$("#detail-watchlist")?.addEventListener("click", () => {
  if (currentItem) {
    toggleSaved("watchlist", currentItem);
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

  const seasons = Array.isArray(item.seasons)
    ? item.seasons
    : [];

  if (item.type === "film" || !seasons.length) {
    section.hidden = true;
    return;
  }

  section.hidden = false;
  select.innerHTML = "";

  seasons.forEach((season, index) => {
    const option = document.createElement("option");

    option.value = index;
    option.textContent =
      season.name || `Saison ${season.number ?? index + 1}`;

    select.appendChild(option);
  });

  function showEpisodes(index) {
    const season = seasons[index];

    episodeList.innerHTML = "";

    const episodes = Array.isArray(season?.episodes)
      ? season.episodes
      : [];

    if (!episodes.length) {
      episodeList.innerHTML =
        '<p class="empty-state">Les épisodes ne sont pas encore disponibles.</p>';
      return;
    }

    episodes.forEach((episode, episodeIndex) => {
      const episodeNumber = episode.number ?? episodeIndex + 1;

      const button = document.createElement("button");
      button.className = "episode-card";
      button.type = "button";

      const number = document.createElement("span");
      number.className = "episode-number";
      number.textContent = `Épisode ${episodeNumber}`;

      const name = document.createElement("strong");
      name.textContent =
        episode.title || `Épisode ${episodeNumber}`;

      const description = document.createElement("span");
      description.textContent = episode.description || "";

      const playLabel = document.createElement("span");
      playLabel.className = "episode-play";
      playLabel.textContent = "▶ Regarder";

      button.append(
        number,
        name,
        description,
        playLabel
      );

      button.addEventListener("click", () => {
        currentEpisode = {
          ...episode,
          seasonNumber: season.number ?? index + 1,
          episodeNumber
        };

        play({
          ...item,
          videoUrl: episode.videoUrl || episode.url,
          title: `${item.title} — ${episode.title || `Épisode ${episodeNumber}`}`,
          description: episode.description || item.description,
          episodeTitle: episode.title || `Épisode ${episodeNumber}`,
          seasonNumber: season.number ?? index + 1,
          episodeNumber
        });
      });

      episodeList.appendChild(button);
    });
  }

  select.onchange = () => {
    showEpisodes(Number(select.value));
  };

  select.value = "0";
  showEpisodes(0);
}

/* =====================================================
   LECTEUR VIDÉO BRH
===================================================== */

function play(item, resumeTime = 0) {
  if (!dialog || !player) return;

  currentItem = item;

  const playerTitle = $("#player-title");
  const playerNote = $("#player-note");

  if (playerTitle) {
    playerTitle.textContent = item.title || "Lecture";
  }

  player.pause();
  player.removeAttribute("src");
  player.load();

  lastProgressSave = 0;

  const videoUrl = safeMediaUrl(item.videoUrl);

  if (videoUrl) {
    player.src = videoUrl;

    if (playerNote) {
      playerNote.textContent =
        item.description || "Bonne séance sur BRH.";
    }

    player.addEventListener("loadedmetadata", function restorePosition() {
      player.removeEventListener(
        "loadedmetadata",
        restorePosition
      );

      if (resumeTime > 0 && resumeTime < player.duration) {
        player.currentTime = resumeTime;
      }
    });

    player.load();

  } else {
    if (playerNote) {
      playerNote.textContent =
        "Cette fiche est une démonstration : aucune vidéo n'est encore associée.";
    }
  }

  if (!dialog.open) {
    dialog.showModal();
  }
}

$("#close-player")?.addEventListener("click", () => {
  saveProgress();
  player?.pause();
  dialog?.close();
});

dialog?.addEventListener("click", event => {
  if (event.target === dialog) {
    saveProgress();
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
    videoUrl: currentItem.videoUrl || "",
    episodeTitle: currentItem.episodeTitle || "",
    seasonNumber: currentItem.seasonNumber || null,
    episodeNumber: currentItem.episodeNumber || null,
    currentTime: player.currentTime,
    duration: player.duration,
    updatedAt: Date.now()
  };

  history = history.filter(oldEntry => oldEntry.id !== id);
  history.unshift(entry);
  history = history.slice(0, 30);

  saveStorage(STORAGE.history, history);
  renderHistory();
}

player?.addEventListener("timeupdate", () => {
  const now = Date.now();

  if (now - lastProgressSave >= 10000) {
    lastProgressSave = now;
    saveProgress();
  }
});

player?.addEventListener("pause", saveProgress);
player?.addEventListener("ended", () => {
  saveProgress();
});

function renderHistory() {
  const list = $("#history-list");
  if (!list) return;

  list.innerHTML = "";

  if (!history.length) {
    list.innerHTML =
      '<p class="empty-state">Votre historique apparaîtra ici.</p>';
    return;
  }

  history.forEach(entry => {
    const item = findItem(entry.id);
    if (!item) return;

    const button = document.createElement("button");
    button.className = "history-card";
    button.type = "button";

    const percentage = entry.duration
      ? Math.min(
          100,
          Math.round(entry.currentTime / entry.duration * 100)
        )
      : 0;

    const title = document.createElement("strong");
    title.textContent = entry.title;

    const progress = document.createElement("span");
    progress.className = "history-progress";

    const bar = document.createElement("span");
    bar.style.width = `${percentage}%`;
    progress.appendChild(bar);

    const resume = document.createElement("small");
    resume.textContent =
      `Reprendre à ${formatTime(entry.currentTime)}`;

    button.append(title, progress, resume);

    button.addEventListener("click", () => {
      if (entry.videoUrl) {
        play({
          ...item,
          videoUrl: entry.videoUrl,
          title: entry.title,
          episodeTitle: entry.episodeTitle,
          seasonNumber: entry.seasonNumber,
          episodeNumber: entry.episodeNumber
        }, entry.currentTime);
      } else {
        openDetail(item);
      }
    });

    list.appendChild(button);
  });
}

/* =====================================================
   BANNIÈRE D'ACCUEIL — ONE PIECE
===================================================== */

function renderFeatured() {
  const featuredButton = $("#featured-play");
  const featured = items.find(item =>
    item.featured === true ||
    normalize(item.title).includes("onepiece")
  );

  if (!featured || !featuredButton) return;

  featuredButton.onclick = () => {
    openDetail(featured);
  };
}

/* =====================================================
   RECHERCHE
===================================================== */

searchEl?.addEventListener("input", render);

/* =====================================================
   FILTRES PAR CATÉGORIE
===================================================== */

filters.forEach(button => {
  button.addEventListener("click", () => {
    filters.forEach(filter => {
      filter.classList.toggle("active", filter === button);
    });

    activeFilter = button.dataset.filter || "all";
    render();
  });
});

/* =====================================================
   FILTRES PAR GENRE
===================================================== */

$$("[data-genre]").forEach(button => {
  button.addEventListener("click", () => {
    activeGenre = normalize(button.dataset.genre || "all");

    closeDetail();

    render();

    $("#catalogue")?.scrollIntoView({
      behavior: "smooth"
    });
  });
});

/* =====================================================
   NAVIGATION MOBILE
===================================================== */

$$("[data-nav-filter]").forEach(button => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.navFilter;
    activeGenre = "all";

    closeDetail();

    filters.forEach(filter => {
      filter.classList.toggle(
        "active",
        filter.dataset.filter === activeFilter
      );
    });

    render();

    $("#catalogue")?.scrollIntoView({
      behavior: "smooth"
    });
  });
});

/* =====================================================
   MENU PROFIL
===================================================== */

const profileButton = $("#profile-button");
const profileMenu = $("#profile-menu");

function closeProfileMenu() {
  if (!profileMenu || !profileButton) return;

  profileMenu.hidden = true;
  profileButton.setAttribute("aria-expanded", "false");
}

profileButton?.addEventListener("click", event => {
  event.stopPropagation();

  if (!profileMenu) return;

  const isOpening = profileMenu.hidden;

  profileMenu.hidden = !isOpening;
  profileButton.setAttribute(
    "aria-expanded",
    String(isOpening)
  );
});

profileMenu?.addEventListener("click", event => {
  event.stopPropagation();
});

document.addEventListener("click", () => {
  closeProfileMenu();
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeProfileMenu();
  }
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
  } catch (error) {
    console.error("Erreur de déconnexion :", error);
  }

  location.replace("/");
}

$("#logout")?.addEventListener("click", logout);
$("#profile-logout")?.addEventListener("click", logout);

/* =====================================================
   DÉMARRAGE DE BRH
===================================================== */

loadCatalog();
