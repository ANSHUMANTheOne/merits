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
  const tapeFilms = [...youtube, ...films];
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
    article.append(image(club.image), text);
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
      ? groupMap.get(subject).filter((key) => allCategories.includes(key))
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
      thumbnail.append(image(cert.thumb));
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
  if (heroAct && projectImages.length) {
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
