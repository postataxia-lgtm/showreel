const DATA_URL = "./data/content.json";

const state = {
  data: null,
  language: "tr",
  category: "all",
  activeProject: null,
  activeMode: null
};

const elements = {
  brandMark: document.querySelector("#brand-mark"),
  brand: document.querySelector("#brand-name"),
  filters: document.querySelector("#filters"),
  grid: document.querySelector("#project-grid"),
  dialog: document.querySelector("#lightbox"),
  dialogMedia: document.querySelector("#lightbox-media"),
  dialogClose: document.querySelector("#lightbox-close"),
  previous: document.querySelector("#project-prev"),
  next: document.querySelector("#project-next"),
  details: document.querySelector("#project-details"),
  copyEmail: document.querySelector("#copy-email"),
  copyFeedback: document.querySelector("#copy-feedback")
};

let copyFeedbackTimer;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function localized(value) {
  if (value && typeof value === "object") return value[state.language] || value.en || "";
  return value || "";
}

function setText(selector, value) {
  const element = document.querySelector(selector);
  if (element) element.textContent = value;
}

function renderInterface() {
  const { ui, profile } = state.data;
  const copy = ui[state.language];
  document.documentElement.lang = state.language;
  document.title = `${profile.name} — ${copy.navWork}`;
  document.querySelector("#meta-description").content = copy.pageDescription;

  const textMap = {
    "#nav-home": copy.navHome,
    "#nav-showreel": copy.navShowreel,
    "#nav-work": copy.navWork,
    "#nav-about": copy.navAbout,
    "#nav-contact": copy.navContact,
    "#hero-eyebrow": copy.heroEyebrow,
    "#hero-title": copy.heroTitle,
    "#hero-description": copy.heroDescription,
    "#hero-watch-label": copy.heroWatch,
    "#hero-browse-label": copy.heroBrowse,
    "#hero-visual-label": copy.heroVisualLabel,
    "#work-eyebrow": copy.workEyebrow,
    "#work-title": copy.workTitle,
    "#about-label": copy.aboutLabel,
    "#about-title": copy.aboutTitle,
    "#about-text": localized(profile.about),
    "#about-link-label": copy.aboutLink,
    "#contact-label": copy.contactLabel,
    "#contact-title": copy.contactTitle,
    "#footer-note": copy.footer,
    "#back-to-top-label": copy.backToTop,
    "#copy-email-label": copy.copyEmail
  };
  for (const [selector, value] of Object.entries(textMap)) setText(selector, value);

  elements.brandMark.textContent = profile.initials;
  elements.brand.textContent = profile.name;
  const heroImage = document.querySelector("#hero-image");
  heroImage.src = state.data.showreel.cover;
  heroImage.alt = localized(state.data.showreel.title);
  document.querySelector(".wordmark").setAttribute("aria-label", copy.homeLabel);
  document.querySelector(".main-nav").setAttribute("aria-label", copy.mainNavLabel);
  elements.filters.setAttribute("aria-label", copy.filtersLabel);
  document.querySelector(".language-switch").setAttribute("aria-label", copy.languageLabel);
  document.querySelectorAll(".language-button").forEach((button) => {
    const active = button.dataset.language === state.language;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });

  const email = document.querySelector("#contact-email");
  email.href = `mailto:${profile.email}`;
  email.textContent = profile.email;
  document.querySelector("#social-links").innerHTML = profile.socials.map((social) =>
    `<a href="${escapeHtml(social.url)}" target="_blank" rel="noreferrer">${escapeHtml(social.label)} <span aria-hidden="true">↗</span></a>`
  ).join("");
  elements.copyEmail.setAttribute("aria-label", copy.copyEmail);
  elements.dialogClose.setAttribute("aria-label", copy.close);
  elements.previous.setAttribute("aria-label", copy.previousProject);
  elements.next.setAttribute("aria-label", copy.nextProject);
  document.querySelector("#hero-visual").setAttribute("aria-label", copy.heroVisualLabel);
  renderFilters(copy);
  renderProjects();
  if (state.activeMode) renderModalContent();
}

function getVisibleProjects() {
  return state.data.projects.filter((project) => !project.unlisted && (state.category === "all" || project.category === state.category));
}

function renderFilters(copy) {
  const categories = [{ id: "all", label: copy.all }, ...state.data.categories.map((id) => ({ id, label: copy[id] }))];
  elements.filters.innerHTML = categories.map(({ id, label }) => `
    <button class="filter-button${state.category === id ? " is-active" : ""}" type="button" data-category="${escapeHtml(id)}" aria-pressed="${state.category === id}">
      ${escapeHtml(label)}
    </button>
  `).join("");
}

function renderProjects() {
  const copy = state.data.ui[state.language];
  const projects = getVisibleProjects();
  setText("#project-count", `${projects.length.toString().padStart(2, "0")} ${copy.projectCountSuffix}`);
  if (!projects.length) {
    elements.grid.innerHTML = `<p class="empty-state">${escapeHtml(copy.emptyProjects)}</p>`;
    return;
  }

  elements.grid.innerHTML = projects.map((project) => {
    const title = localized(project.title);
    const role = localized(project.role);
    const award = localized(project.award);
    return `
      <button class="project-card" type="button" data-project="${escapeHtml(project.id)}" aria-label="${escapeHtml(`${copy.openProject}: ${title}`)}">
        <span class="project-image-wrap">
          <img class="project-image" src="${escapeHtml(project.cover)}" alt="${escapeHtml(title)}" loading="lazy">
          <span class="project-overlay">
            <span class="project-meta"><span class="project-title">${escapeHtml(title)}</span><span class="project-role">${escapeHtml(role)}</span></span>
            ${award ? `<span class="award-badge">${escapeHtml(award)}</span>` : ""}
          </span>
          <span class="project-year mono">${escapeHtml(project.year)}</span>
        </span>
      </button>
    `;
  }).join("");
}

function getActiveItem() {
  return state.activeMode === "showreel" ? state.data.showreel : state.activeProject;
}

function renderModalContent() {
  const copy = state.data.ui[state.language];
  const item = getActiveItem();
  if (!item) return;
  const isShowreel = state.activeMode === "showreel";
  const title = localized(item.title);
  setText("#lightbox-category", isShowreel ? copy.showreelLabel : `${copy[item.category]} · ${item.year}`);
  setText("#lightbox-title", title);
  setText("#lightbox-description", localized(item.description));
  elements.previous.hidden = isShowreel;
  elements.next.hidden = isShowreel;
  elements.details.hidden = isShowreel;

  if (!isShowreel) {
    const rows = [
      [copy.roleLabel, localized(item.role)],
      [copy.channelLabel, localized(item.channel)],
      [copy.purposeLabel, localized(item.purpose)],
      [copy.valueLabel, localized(item.value)],
      [copy.yearLabel, item.year],
      [copy.softwareLabel, (item.software || []).join(", ")]
    ];
    if (item.award) rows.push([copy.awardLabel, localized(item.award)]);
    elements.details.innerHTML = rows.map(([label, value]) => `
      <div class="detail-row"><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value || "")}</dd></div>
    `).join("");
  } else {
    elements.details.replaceChildren();
  }

  renderMediaFacade(item);
}

function renderMediaFacade(item) {
  const copy = state.data.ui[state.language];
  const title = localized(item.title);
  elements.dialogMedia.innerHTML = `
    <div class="media-frame">
      <button class="media-facade" type="button" data-load-media aria-label="${escapeHtml(`${copy.playVideo}: ${title}`)}">
        <img src="${escapeHtml(item.cover)}" alt="${escapeHtml(title)}">
        <span class="facade-play" aria-hidden="true">▶</span>
        <span class="facade-label">${escapeHtml(copy.playVideo)}</span>
      </button>
    </div>
  `;
  setMediaFrameSize(item.aspect);
}

function setMediaFrameSize(aspect) {
  const portrait = aspect === "9:16";
  const ratio = portrait ? 9 / 16 : 16 / 9;
  const width = Math.min(window.innerWidth - 40, portrait ? 430 : 1120, window.innerHeight * 0.7 * ratio);
  elements.dialogMedia.style.setProperty("--frame-ratio", portrait ? "9 / 16" : "16 / 9");
  elements.dialogMedia.style.setProperty("--frame-width", `${Math.max(180, width)}px`);
}

function loadMedia() {
  const item = getActiveItem();
  if (!item || !elements.dialogMedia.querySelector("[data-load-media]")) return;
  const title = escapeHtml(localized(item.title));
  const player = item.type === "youtube"
    ? `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(item.youtubeId)}?autoplay=1&rel=0" title="${title}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`
    : item.type === "vimeo"
      ? `<iframe src="https://player.vimeo.com/video/${encodeURIComponent(item.vimeoId)}?autoplay=1" title="${title}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`
      : `<video src="${escapeHtml(item.media)}" controls autoplay playsinline></video>`;
  elements.dialogMedia.innerHTML = `<div class="media-frame">${player}</div>`;
  setMediaFrameSize(item.aspect);
}

function stopMedia() {
  const iframe = elements.dialogMedia.querySelector("iframe");
  if (iframe) iframe.src = "about:blank";
  const video = elements.dialogMedia.querySelector("video");
  if (video) {
    video.pause();
    video.removeAttribute("src");
    video.load();
  }
  elements.dialogMedia.replaceChildren();
}

function updateUrl({ push = false, hash = window.location.hash } = {}) {
  const url = new URL(window.location.href);
  if (state.category === "all") url.searchParams.delete("cat");
  else url.searchParams.set("cat", state.category);
  if (state.language === state.data.defaultLanguage) url.searchParams.delete("lang");
  else url.searchParams.set("lang", state.language);
  url.hash = hash ? hash.replace(/^#/, "") : "";
  const method = push ? "pushState" : "replaceState";
  window.history[method](null, "", `${url.pathname}${url.search}${url.hash}`);
}

function openModal(item, mode, { push = false } = {}) {
  state.activeProject = mode === "project" ? item : null;
  state.activeMode = mode;
  renderModalContent();
  if (!elements.dialog.open) elements.dialog.showModal();
  if (push) updateUrl({ push: true, hash: mode === "showreel" ? "#showreel" : `#${item.id}` });
}

function closeLightbox({ updateRoute = true } = {}) {
  if (updateRoute) updateUrl({ hash: "" });
  if (elements.dialog.open) elements.dialog.close();
  stopMedia();
  state.activeProject = null;
  state.activeMode = null;
}

function navigateProject(direction) {
  const projects = getVisibleProjects();
  if (state.activeProject && !projects.some(({ id }) => id === state.activeProject.id)) projects.unshift(state.activeProject);
  if (projects.length < 2) return;
  const index = projects.findIndex(({ id }) => id === state.activeProject.id);
  const project = projects[(index + direction + projects.length) % projects.length];
  openModal(project, "project");
  updateUrl({ hash: `#${project.id}` });
}

function syncRouteFromLocation() {
  if (!state.data) return;
  const url = new URL(window.location.href);
  const requestedLanguage = url.searchParams.get("lang");
  const requestedCategory = url.searchParams.get("cat");
  const language = requestedLanguage && Object.hasOwn(state.data.ui, requestedLanguage) ? requestedLanguage : state.data.defaultLanguage;
  const category = requestedCategory === "all" || state.data.categories.includes(requestedCategory) ? requestedCategory || "all" : "all";
  const changed = language !== state.language || category !== state.category;
  state.language = language;
  state.category = category;
  if (changed) renderInterface();

  let hash = url.hash.slice(1);
  try { hash = decodeURIComponent(hash); } catch { /* Keep malformed hashes inert. */ }
  if (hash === "showreel") {
    if (state.activeMode !== "showreel") openModal(state.data.showreel, "showreel");
    return;
  }
  const project = state.data.projects.find(({ id }) => id === hash);
  if (project) {
    if (state.activeProject?.id !== project.id) openModal(project, "project");
    return;
  }
  if (elements.dialog.open) closeLightbox({ updateRoute: false });
}

async function copyEmail() {
  const copy = state.data.ui[state.language];
  try {
    await navigator.clipboard.writeText(state.data.profile.email);
    setText("#copy-email-label", copy.copied);
    setText("#copy-feedback", copy.copied);
  } catch {
    setText("#copy-feedback", copy.copyError);
  }
  clearTimeout(copyFeedbackTimer);
  copyFeedbackTimer = setTimeout(() => {
    setText("#copy-email-label", state.data.ui[state.language].copyEmail);
    setText("#copy-feedback", "");
  }, 2400);
}

document.addEventListener("click", (event) => {
  const languageButton = event.target.closest("[data-language]");
  if (languageButton) {
    state.language = languageButton.dataset.language;
    renderInterface();
    updateUrl();
    return;
  }

  const filterButton = event.target.closest("[data-category]");
  if (filterButton) {
    state.category = filterButton.dataset.category;
    renderFilters(state.data.ui[state.language]);
    renderProjects();
    updateUrl();
    return;
  }

  if (event.target.closest("[data-open-showreel]")) {
    event.preventDefault();
    openModal(state.data.showreel, "showreel", { push: true });
    return;
  }

  const projectButton = event.target.closest("[data-project]");
  if (projectButton) {
    const project = state.data.projects.find(({ id }) => id === projectButton.dataset.project);
    if (project) openModal(project, "project", { push: true });
  }
});

elements.copyEmail.addEventListener("click", copyEmail);
elements.dialogMedia.addEventListener("click", (event) => {
  if (event.target.closest("[data-load-media]")) loadMedia();
});
elements.dialogClose.addEventListener("click", () => closeLightbox());
elements.previous.addEventListener("click", () => navigateProject(-1));
elements.next.addEventListener("click", () => navigateProject(1));
elements.dialog.addEventListener("click", (event) => {
  if (event.target === elements.dialog) closeLightbox();
});
elements.dialog.addEventListener("close", () => {
  stopMedia();
  state.activeProject = null;
  state.activeMode = null;
  const hash = window.location.hash.slice(1);
  if (hash === "showreel" || state.data.projects.some(({ id }) => id === hash)) updateUrl({ hash: "" });
});
window.addEventListener("resize", () => {
  const item = state.activeMode ? getActiveItem() : null;
  if (item) setMediaFrameSize(item.aspect);
});
window.addEventListener("hashchange", syncRouteFromLocation);
window.addEventListener("popstate", syncRouteFromLocation);
document.addEventListener("keydown", (event) => {
  if (!elements.dialog.open || state.activeMode !== "project") return;
  if (event.key === "ArrowLeft") navigateProject(-1);
  if (event.key === "ArrowRight") navigateProject(1);
});

async function initialize() {
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) throw new Error(`Content request failed: ${response.status}`);
    state.data = await response.json();
    const url = new URL(window.location.href);
    const requestedLanguage = url.searchParams.get("lang");
    const requestedCategory = url.searchParams.get("cat");
    state.language = requestedLanguage && Object.hasOwn(state.data.ui, requestedLanguage) ? requestedLanguage : state.data.defaultLanguage || "tr";
    state.category = requestedCategory === "all" || state.data.categories.includes(requestedCategory) ? requestedCategory || "all" : "all";
    renderInterface();
    syncRouteFromLocation();
  } catch (error) {
    console.error("Portfolio content could not be loaded.", error);
    elements.grid.replaceChildren();
  }
}

initialize();