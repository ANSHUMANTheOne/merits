"use strict";

const { films, clubs, certificates } = window.archiveData;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
const filmById = new Map(films.map((film) => [film.id, film]));
const youtube = [
  {
    id: "hydro",
    code: "2sfIF-2xBtI",
    title: "Hydrophobiac",
    category: "Stella Science Fair",
    poster: "media/hydro.webp",
  },
  {
    id: "trilight",
    code: "XLGiyEU6bh4",
    title: "Project Trilight",
    category: "School project",
    poster: "media/trilight.webp",
  },
  {
    id: "adnoc",
    code: "27J_RU5Y-T8",
    title: "ADNOC Project",
    category: "School project",
    poster: "media/adnoc.webp",
  },
  {
    id: "ai",
    code: "TKAvEwLYsNk",
    title: "AI Awareness",
    category: "School project",
    poster: "media/ai.webp",
  },
  {
    id: "masterchef",
    code: "wY64d-5eSg0",
    title: "MasterChef Competition",
    category: "Competition",
    poster: "media/masterchef.webp",
  },
].map((film) => ({
  ...film,
  src: "https://www.youtube.com/watch?v=" + film.code,
}));

const pick = (selector) => document.querySelector(selector);

function create(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function image(src, alt = "", lazy = true) {
  const item = create("img");
  item.loading = lazy ? "lazy" : "eager";
  item.src = src;
  item.alt = alt;
  return item;
}

function control(text, click) {
  const button = create("button", "", text);
  button.type = "button";
  button.addEventListener("click", click);
  return button;
}

function addDialogDismiss(dialog, closeButton) {
  closeButton.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (
      event.clientX < box.left ||
      event.clientX > box.right ||
      event.clientY < box.top ||
      event.clientY > box.bottom
    )
      dialog.close();
  });
}

const menu = pick("#menu-panel");
addDialogDismiss(menu, pick("#menu-close"));
pick("#menu-toggle").addEventListener("click", () => menu.showModal());
menu
  .querySelectorAll("a")
  .forEach((link) => link.addEventListener("click", () => menu.close()));

const viewer = pick("#viewer");
const content = pick("#viewer-content");
const original = pick("#original");
let activeAwards = [];
let activeAwardIndex = -1;
let openAwardMedia;

function setViewer(title, href, media) {
  pick("#viewer-title").textContent = title;
  original.href = href;
  content.replaceChildren(media);
  if (!viewer.open) viewer.showModal();
}

function showFilm(film) {
  if (!film) return;
  if (!film.code) {
    const match = /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/))([\w-]{11})/.exec(film.src || '');
    if (match) film = { ...film, code: match[1] };
  }
  const panel = create("div");
  if (film.code) {
    const frame = create("iframe", "viewer-media youtube-player");
    frame.title = film.title;
    frame.src = "https://www.youtube-nocookie.com/embed/" + film.code;
    frame.allow = "encrypted-media; picture-in-picture; fullscreen";
    frame.allowFullscreen = true;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    panel.append(frame);
  } else {
    const video = create("video", "viewer-media");
    video.controls = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.poster = film.poster;
    video.src = film.src;
    video.addEventListener(
      "error",
      () => {
        panel.append(
          create(
            "p",
            "",
            "The player couldn’t load this film. Try opening the original below.",
          ),
        );
      },
      { once: true },
    );
    panel.append(video);
  }
  setViewer(film.title, film.src, panel);
}

addDialogDismiss(viewer, pick("#close-viewer"));
viewer.addEventListener("close", () => {
  content.replaceChildren();
  activeAwardIndex = -1;
});
viewer.addEventListener("keydown", (event) => {
  if (activeAwardIndex < 0 || !["ArrowLeft", "ArrowRight"].includes(event.key))
    return;
  if (event.target.closest(".viewer-image-stage.zoomed")) return;
  event.preventDefault();
  openAwardMedia(
    activeAwardIndex + (event.key === "ArrowRight" ? 1 : -1),
    "close",
  );
});
document.querySelectorAll("[data-film]").forEach((button) => {
  button.addEventListener("click", () =>
    showFilm(filmById.get(button.dataset.film)),
  );
});
document.querySelectorAll("[data-youtube]").forEach((button) => {
  button.addEventListener("click", () =>
    showFilm(youtube.find((film) => film.id === button.dataset.youtube)),
  );
});

const tapeList = pick("#tape-list");
if (tapeList) {
  const featuredFilmIds = new Set(['intro','teaser','felicitation','nuros-1','nuros-2','nuros-3']);
  const tapeFilms = [...youtube, ...films.filter(film => !featuredFilmIds.has(film.id))];
  const cover = pick("#tape-image");
  const play = pick("#tape-play");
  const number = pick("#tape-channel");
  const meta = pick("#tape-type");
  const tapeName = pick("#tape-name");
  const channelNumber = (index) => String(index + 1).padStart(2, "0");
  let current = 0;
  let tuning;
  const buttons = tapeFilms.map((film, index) => {
    const button = control("", () => tune(index));
    button.className = "channel";
    button.setAttribute("aria-pressed", "false");
    button.append(
      create("span", "overline", channelNumber(index)),
      image(film.poster),
      create("strong", "", film.title),
    );
    tapeList.append(button);
    return button;
  });

  function tune(index, initial = false, focus = false) {
    const next = (index + tapeFilms.length) % tapeFilms.length;
    if (next === current && !initial) return;
    buttons[current].setAttribute("aria-pressed", "false");
    current = next;
    const film = tapeFilms[current];
    const button = buttons[current];
    button.setAttribute("aria-pressed", "true");
    cover.src = film.poster;
    cover.classList.toggle("portrait", film.id.startsWith("nuros"));
    number.textContent = "CH " + channelNumber(current);
    tapeName.textContent = film.title;
    meta.textContent = film.category + (film.year ? " / " + film.year : "");
    play.setAttribute("aria-label", "Open " + film.title);
    play.style.setProperty("--signal-hue", String(38 + current * 23));
    if (initial) return;
    if (focus) button.focus({ preventScroll: true });
    const scrollBehavior = reducedMotion.matches ? "instant" : "smooth";
    const listBounds = tapeList.getBoundingClientRect();
    const itemBounds = button.getBoundingClientRect();
    if (
      itemBounds.right > listBounds.right ||
      itemBounds.left < listBounds.left
    ) {
      tapeList.scrollBy({
        left: itemBounds.left - listBounds.left,
        behavior: scrollBehavior,
      });
    } else if (
      itemBounds.bottom > listBounds.bottom ||
      itemBounds.top < listBounds.top
    ) {
      tapeList.scrollBy({
        top: itemBounds.top - listBounds.top,
        behavior: scrollBehavior,
      });
    }
    if (!reducedMotion.matches) {
      tuning?.cancel();
      tuning = cover.animate(
        [
          {
            opacity: 0.15,
            transform: "scaleX(1.06) scaleY(.05)",
            filter: "saturate(0) brightness(2)",
          },
          {
            opacity: 1,
            transform: "scale(1.035)",
            filter: "saturate(1.25)",
            offset: 0.4,
          },
          { opacity: 0.86, transform: "scale(1)", filter: "none" },
        ],
        { duration: 430, easing: "cubic-bezier(.19,1,.22,1)" },
      );
    }
  }

  pick("#tape-prev").addEventListener("click", () => tune(current - 1));
  pick("#tape-next").addEventListener("click", () => tune(current + 1));
  play.addEventListener("click", () => showFilm(tapeFilms[current]));
  tapeList.addEventListener("keydown", (event) => {
    const direction = {
      ArrowLeft: -1,
      ArrowUp: -1,
      ArrowRight: 1,
      ArrowDown: 1,
    }[event.key];
    if (!direction) return;
    event.preventDefault();
    tune(current + direction, false, true);
  });
  tune(0, true);
}

const teamList = pick("#team-list");
if (teamList) {
  for (const club of clubs) {
    const article = create("article");
    const text = create("div");
    text.append(
      create("h3", "", club.title),
      create("p", "", club.description),
    );
    const logo = create("span", "team-logo");
    logo.append(image(club.image));
    article.append(logo, text);
    teamList.append(article);
  }
}

const awardGrid = pick("#award-grid");
if (awardGrid) {
  const groupMap = new Map(
    Object.entries({
      "School & academics": [
        "SCHOLAR AWARD AND COMMENDATION",
        "CERTIFICATES OF MERIT",
        "FRENCH",
        "ASSET",
        "SCHOOL AWARDS",
        "DPS - Primary",
      ],
      "Science & technology": [
        "SCIENCE SYMPOSIUM",
        "ADNOC",
        "STELLA SCIENCE FAIR",
        "CAMPK12",
        "FLL",
      ],
      "Competitions & culture": [
        "KENKEN",
        "ABACUS",
        "CHESS",
        "MASTERCHEF",
        "ISC Malayalam Samajam Awards",
        "Interschool awards",
        "TALENT AWARDS",
      ],
      "Community & environment": [
        "UN Earth Day Award",
        "Volunteering",
        "Adventure",
      ],
      "Additional records": ["MISCALLANEOUS", "Other recognition"],
    }),
  );
  const categoryLabels = {
    "SCHOLAR AWARD AND COMMENDATION": "Scholar awards & commendations",
    "CERTIFICATES OF MERIT": "Certificates of merit",
    KENKEN: "KenKen",
    "SCIENCE SYMPOSIUM": "Science symposium",
    FRENCH: "French",
    "STELLA SCIENCE FAIR": "Stella Science Fair",
    CAMPK12: "Camp K12",
    ABACUS: "Abacus",
    CHESS: "Chess",
    "SCHOOL AWARDS": "School awards",
    "DPS - Primary": "Primary school awards",
    MASTERCHEF: "MasterChef",
    MISCALLANEOUS: "Miscellaneous",
    FLL: "First LEGO League",
    "TALENT AWARDS": "Talent awards",
    "Other recognition": "Unlabelled in the original archive",
  };
  const label = (key) => categoryLabels[key] || key;
  const subjects = pick("#award-subjects");
  const search = pick("#award-search");
  const category = pick("#award-filter");
  const count = pick("#award-count");
  const order = pick("#award-order");
  const more = pick("#more");
  const pageSize = 12;
  const allCategories = [
    ...new Set(certificates.flatMap((cert) => cert.categories)),
  ];
  const options = [];
  let subject = "";
  let displayed = 0;

  const normalize = (text) =>
    text
      .toLowerCase()
      .normalize("NFKD")
      .replace(/\p{Diacritic}/gu, "");
  const records = certificates.map((cert, i) => {
    const groups = [...groupMap]
      .filter(([, categories]) =>
        cert.categories.some((key) => categories.includes(key)),
      )
      .map(([name]) => name);
    if (!groups.length) groups.push('Additional records');
    const title = cert.title || label(cert.categories[0]);
    const query = normalize(
      [
        title,
        cert.year,
        ...groups,
        ...cert.categories,
        ...cert.categories.map(label),
      ]
        .filter(Boolean)
        .join(" "),
    );
    return { ...cert, groups, title, query, accession: i + 1 };
  });

  function toggleSubject(name) {
    subject = name;
    options.forEach((option) =>
      option.setAttribute(
        "aria-pressed",
        String(option.dataset.subject === subject),
      ),
    );
    setCategories();
    render();
  }

  for (const name of ["", ...groupMap.keys()]) {
    const button = control(name || "All subjects", () => toggleSubject(name));
    button.dataset.subject = name;
    subjects.append(button);
    options.push(button);
  }
  options[0].setAttribute("aria-pressed", "true");

  function setCategories() {
    const keys = subject
      ? allCategories.filter(key => records.some(record => record.groups.includes(subject) && record.categories.includes(key)))
      : allCategories;
    keys.sort((a, b) => label(a).localeCompare(label(b)));
    category.replaceChildren(new Option("All categories", ""));
    for (const key of keys) category.add(new Option(label(key), key));
  }

  function updateFilters() {
    const terms = normalize(search.value.trim()).split(/\s+/).filter(Boolean);
    activeAwards = records.filter(
      (cert) =>
        (!subject || cert.groups.includes(subject)) &&
        (!category.value || cert.categories.includes(category.value)) &&
        terms.every((term) => cert.query.includes(term)),
    );
    if (order.value === "newest")
      activeAwards.sort(
        (a, b) => (parseInt(b.year) || 0) - (parseInt(a.year) || 0),
      );
    if (order.value === "oldest")
      activeAwards.sort(
        (a, b) => (parseInt(a.year) || 9999) - (parseInt(b.year) || 9999),
      );
    if (order.value === "title")
      activeAwards.sort((a, b) => a.title.localeCompare(b.title));
  }

  function render(append = false) {
    if (!append) {
      updateFilters();
      awardGrid.replaceChildren();
      displayed = 0;
    }
    if (!activeAwards.length)
      awardGrid.append(
        create("p", "award-empty", "No certificates match this search."),
      );
    const end = Math.min(displayed + pageSize, activeAwards.length);
    for (let i = displayed; i < end; i++) {
      const cert = activeAwards[i];
      const button = control("", () => openAwardMedia(i));
      button.className = "award-item";
      button.dataset.cursor = "OPEN CERTIFICATE";
      button.setAttribute(
        "aria-label",
        "Open " + cert.title + ", record " + cert.accession,
      );
      const thumbnail = create("span", "award-thumbnail");
      thumbnail.append(image(cert.thumb, cert.title));
      thumbnail.append(create('span', 'award-open', 'View certificate ↗'));
      button.append(
        thumbnail,
        create("strong", "", cert.title),
        create(
          "span",
          "overline",
          cert.year || "FILE " + String(cert.accession).padStart(3, "0"),
        ),
      );
      awardGrid.append(button);
    }
    if (append && end > displayed)
      awardGrid.children[displayed].focus({ preventScroll: true });
    displayed = end;
    count.textContent = displayed + " of " + activeAwards.length + " records";
    more.hidden = displayed >= activeAwards.length;
  }

  openAwardMedia = function (index, focus) {
    if (index < 0 || index >= activeAwards.length) return;
    activeAwardIndex = index;
    const cert = activeAwards[index];
    const panel = create("div");
    const viewport = create("div", "viewer-image-stage");
    viewport.tabIndex = 0;
    viewport.setAttribute(
      "aria-label",
      "Full-size certificate. Scroll to pan when zoomed.",
    );
    const full = image(cert.src, cert.title, false);
    full.addEventListener(
      "error",
      () => {
        viewport.replaceChildren(
          image(cert.thumb, cert.title + " thumbnail", false),
        );
        panel.append(
          create(
            "p",
            "",
            "The original image couldn’t load. The available preview is shown.",
          ),
        );
      },
      { once: true },
    );
    viewport.append(full);
    const controls = create("div", "viewer-tools");
    const prev = control("← Previous", () => openAwardMedia(index - 1, "prev"));
    const next = control("Next →", () => openAwardMedia(index + 1, "next"));
    const zoom = control("Zoom in", () => {
      const zoomed = viewport.classList.toggle("zoomed");
      zoom.textContent = zoomed ? "Reset zoom" : "Zoom in";
      zoom.setAttribute("aria-pressed", String(zoomed));
    });
    zoom.setAttribute("aria-pressed", "false");
    prev.disabled = index === 0;
    next.disabled = index === activeAwards.length - 1;
    controls.append(
      prev,
      next,
      zoom,
      create("span", "overline", index + 1 + " / " + activeAwards.length),
    );
    panel.append(viewport, controls);
    setViewer(cert.title, cert.src, panel);
    if (focus === "prev" && !prev.disabled) prev.focus();
    else if (focus === "next" && !next.disabled) next.focus();
    else if (focus) pick("#close-viewer").focus();
  };

  setCategories();
  const requestedCategory = new URLSearchParams(location.search).get(
    "category",
  );
  if (allCategories.includes(requestedCategory))
    category.value = requestedCategory;
  category.addEventListener("change", () => render());
  order.addEventListener("change", () => render());
  search.addEventListener("input", () => render());
  more.addEventListener("click", () => render(true));
  render();
}

if (!reducedMotion.matches) {
  const collage = pick("#hero-collage");
  if (collage) {
    try {
      if (!sessionStorage.getItem("saw-opening")) {
        document.documentElement.classList.add("opening");
        sessionStorage.setItem("saw-opening", "1");
      }
    } catch {}
  }

  if ("IntersectionObserver" in window) {
    document.documentElement.classList.add("js-motion");
    const reveal = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("seen");
          reveal.unobserve(entry.target);
        }
      },
      { threshold: 0.12 },
    );
    document
      .querySelectorAll("[data-reveal]")
      .forEach((item) => reveal.observe(item));
  }

  const heroAct = pick("#hero-act");
  const title = pick("#intro");
  const projectImages = [...document.querySelectorAll(".project-visual")];
  if (heroAct) {
    let scheduled = false;
    function syncScroll() {
      scheduled = false;
      if (innerWidth < 721) {
        collage.style.setProperty("--progress", "0");
        title.style.removeProperty("--title-travel");
        projectImages.forEach((visual) =>
          visual.style.removeProperty("--project-y"),
        );
        return;
      }
      const bounds = heroAct.getBoundingClientRect();
      const progress = Math.max(
        0,
        Math.min(1, -bounds.top / (bounds.height - innerHeight || 1)),
      );
      collage.style.setProperty("--progress", progress.toFixed(3));
      title.style.setProperty(
        "--title-travel",
        (-progress * 31).toFixed(1) + "px",
      );
      for (const visual of projectImages) {
        const box = visual.getBoundingClientRect();
        if (box.bottom < -120 || box.top > innerHeight + 120) continue;
        const travel = Math.max(
          -1,
          Math.min(
            1,
            (innerHeight / 2 - box.top - box.height / 2) / (innerHeight / 2),
          ),
        );
        visual.style.setProperty(
          "--project-y",
          (travel * 31).toFixed(1) + "px",
        );
      }
    }
    function requestScroll() {
      if (!scheduled) {
        scheduled = true;
        requestAnimationFrame(syncScroll);
      }
    }
    addEventListener("scroll", requestScroll, { passive: true });
    addEventListener("resize", requestScroll, { passive: true });
    requestScroll();
  }

  if (finePointer.matches) {
    const cursor = pick("#cursor-label");
    document.addEventListener(
      "pointermove",
      (event) => {
        const anchor = event.target.closest("[data-cursor]");
        cursor.classList.toggle("visible", Boolean(anchor));
        if (!anchor) return;
        cursor.textContent = anchor.dataset.cursor;
        cursor.style.setProperty(
          "--cx",
          Math.min(event.clientX + 14, innerWidth - cursor.offsetWidth - 8) +
            "px",
        );
        cursor.style.setProperty(
          "--cy",
          Math.min(event.clientY + 15, innerHeight - 40) + "px",
        );
      },
      { passive: true },
    );
    document.addEventListener("pointerleave", () =>
      cursor.classList.remove("visible"),
    );
    document.addEventListener("click", () =>
      cursor.classList.remove("visible"),
    );
    if (collage) {
      const hero = collage.closest(".hero");
      hero.addEventListener(
        "pointermove",
        (event) => {
          const box = collage.getBoundingClientRect();
          collage.style.setProperty(
            "--dx",
            ((event.clientX - box.left) / box.width - 0.5) * 34 + "px",
          );
          collage.style.setProperty(
            "--dy",
            ((event.clientY - box.top) / box.height - 0.5) * 32 + "px",
          );
        },
        { passive: true },
      );
      hero.addEventListener("pointerleave", () => {
        collage.style.setProperty("--dx", "0px");
        collage.style.setProperty("--dy", "0px");
      });
      const magnetic = pick(".collage-play");
      magnetic.addEventListener(
        "pointermove",
        (event) => {
          const box = magnetic.getBoundingClientRect();
          magnetic.style.translate =
            (event.clientX - box.left - box.width / 2) * 0.14 +
            "px " +
            (event.clientY - box.top - box.height / 2) * 0.18 +
            "px";
        },
        { passive: true },
      );
      magnetic.addEventListener("pointerleave", () =>
        magnetic.style.removeProperty("translate"),
      );
    }
  }

  function transitionCover(id, onCase, transition) {
    if (!transition || !id) return;
    const node = document.querySelector(
      onCase ? '[data-case-cover="' + id + '"]' : '[data-case="' + id + '"]',
    );
    if (!node) return;
    node.style.viewTransitionName = "case-cover";
    transition.finished
      .finally(() => node.style.removeProperty("view-transition-name"))
      .catch(() => {});
  }
  const slug = (url) =>
    url &&
    /\/(trilight|nuros|mediawaves)\.html$/.exec(new URL(url).pathname)?.[1];
  addEventListener("pageswap", (event) => {
    const from = slug(location.href);
    transitionCover(
      from || slug(event.activation?.entry?.url),
      Boolean(from),
      event.viewTransition,
    );
  });
  addEventListener("pagereveal", (event) => {
    const to = slug(location.href);
    transitionCover(
      to || slug(window.navigation?.activation?.from?.url),
      Boolean(to),
      event.viewTransition,
    );
  });
}

const theatre = document.querySelector("#award-theatre");
if (theatre) {
  const chapters = [
    [
      "Scholar awards",
      "SCHOLAR AWARD AND COMMENDATION",
      "certificate-1",
      "#ded4be",
    ],
    ["Science & innovation", "SCIENCE SYMPOSIUM", "certificate-12", "#c5d4c5"],
    ["First LEGO League", "FLL", "team-event-70", "#c8b1ec"],
    [
      "Earth Day recognition",
      "UN Earth Day Award",
      "certificate-43",
      "#dceb7a",
    ],
    ["Community & service", "Volunteering", "certificate-67", "#f0c7ac"],
    ["Academics & competitions", "ASSET", "certificate-103", "#c7d7e6"],
  ];
  let current = 0;
  let scrollIndex = -1;
  const cards = chapters.map(([title, category, photo, tone], index) => {
    const card = document.createElement("a");
    card.className = "honour-slide";
    card.href = "awards.html?category=" + encodeURIComponent(category);
    card.style.setProperty("--tone", tone);
    const heading = document.createElement("h3");
    heading.textContent = title;
    const picture = document.createElement("img");
    picture.src = "media/" + photo + ".webp";
    picture.alt = title;
    picture.loading = "lazy";
    const action = document.createElement("span");
    action.className = "overline";
    action.textContent = "EXPLORE THIS COLLECTION ↗";
    card.append(heading, picture, action);
    theatre.append(card);
    return card;
  });
  function present(index) {
    current = Math.max(0, Math.min(chapters.length - 1, index));
    cards.forEach((card, i) => {
      const distance = i - current;
      card.style.setProperty(
        "--x",
        distance * (innerWidth < 721 ? 74 : 57) + "vw",
      );
      card.style.setProperty("--z", -Math.abs(distance) * 190 + "px");
      card.style.setProperty("--angle", -distance * 27 + "deg");
      card.style.setProperty("--opacity", Math.abs(distance) > 1 ? "0" : "1");
      card.style.pointerEvents = Math.abs(distance) > 1 ? "none" : "auto";
      card.tabIndex = distance === 0 ? 0 : -1;
      card.setAttribute("aria-hidden", String(distance !== 0));
    });
    document.querySelector("#honours-caption").textContent =
      String(current + 1).padStart(2, "0") +
      " / " +
      chapters.length +
      " — " +
      chapters[current][0];
    document.querySelector("#honours-prev").disabled = current === 0;
    document.querySelector("#honours-next").disabled =
      current === chapters.length - 1;
  }
  document
    .querySelector("#honours-prev")
    .addEventListener("click", () => present(current - 1));
  document
    .querySelector("#honours-next")
    .addEventListener("click", () => present(current + 1));
  let touchStart = 0;
  theatre.addEventListener(
    "touchstart",
    (event) => (touchStart = event.changedTouches[0].clientX),
    { passive: true },
  );
  theatre.addEventListener(
    "touchend",
    (event) => {
      const travel = touchStart - event.changedTouches[0].clientX;
      if (Math.abs(travel) > 50) present(current + Math.sign(travel));
    },
    { passive: true },
  );
  let queued = false;
  function syncHonours() {
    queued = false;
    if (reducedMotion.matches) return;
    const region = document.querySelector("#recognition");
    const bounds = region.getBoundingClientRect();
    if (bounds.top > innerHeight || bounds.bottom < 0) return;
    const progress = Math.max(
      0,
      Math.min(1, -bounds.top / Math.max(1, bounds.height - innerHeight)),
    );
    const index = Math.round(progress * (chapters.length - 1));
    if (index !== scrollIndex) {
      scrollIndex = index;
      present(index);
    }
  }
  addEventListener(
    "scroll",
    () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(syncHonours);
      }
    },
    { passive: true },
  );
  addEventListener("resize", () => present(current));
  present(0);
}

if (finePointer.matches && !reducedMotion.matches) {
  const dot = create("span", "pointer-dot");
  const trail = create("span", "pointer-trail");
  dot.setAttribute("aria-hidden", "true");
  trail.setAttribute("aria-hidden", "true");
  document.body.append(dot, trail);
  let x = 0,
    y = 0,
    trailX = 0,
    trailY = 0,
    frame = 0;
  function follow() {
    trailX += (x - trailX) * 0.19;
    trailY += (y - trailY) * 0.19;
    trail.style.transform =
      "translate3d(" + (trailX - 10) + "px," + (trailY - 10) + "px,0)";
    if (Math.abs(x - trailX) + Math.abs(y - trailY) > 0.2)
      frame = requestAnimationFrame(follow);
    else frame = 0;
  }
  document.addEventListener(
    "pointermove",
    (event) => {
      x = event.clientX;
      y = event.clientY;
      if (!document.documentElement.classList.contains("pointer-active")) {
        trailX = x;
        trailY = y;
      }
      document.documentElement.classList.add("pointer-active");
      const overControl = Boolean(
        event.target.closest("a,button,select,input"),
      );
      document.documentElement.classList.toggle("pointer-hover", overControl);
      const radius = overControl ? 8 : 4.5;
      dot.style.transform =
        "translate3d(" + (x - radius) + "px," + (y - radius) + "px,0)";
      if (!frame) frame = requestAnimationFrame(follow);
    },
    { passive: true },
  );
  const hide = () =>
    document.documentElement.classList.remove("pointer-active");
  document.addEventListener("pointerleave", hide);
  addEventListener("blur", hide);
}
