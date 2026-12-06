/* ------------------------------------------------------------------
   1. CURATED PHOTO COLLECTION
   ------------------------------------------------------------------- */
const GALLERY_ITEMS = [
  { file: "images.jpg", title: "Fjord Ferry & Red Cabins", category: "Coastal" },
  { file: "images (1).jpg", title: "Mitre Peak Reflection", category: "Peaks" },
  { file: "images (2).jpg", title: "Volcanic Horizon", category: "Peaks" },
  { file: "images (3).jpg", title: "Basalt Shore Dusk", category: "Coastal" },
  { file: "images4.jpg", title: "Twilight Skiff", category: "Sunset" },
  { file: "shopping.webp", title: "Emerald Lagoon", category: "Coastal" },
  { file: "shopping (1).webp", title: "Harvest Moon Silhouette", category: "Nocturne" },
  { file: "shopping (2).webp", title: "Cumulus Mirror", category: "Coastal" },
  { file: "shopping (3).webp", title: "Moonlit Sea Gate", category: "Nocturne" },
  { file: "shopping (4).webp", title: "Crimson Cliffs & Moon", category: "Nocturne" },
  { file: "shopping (5).webp", title: "Palm Cove Sunset", category: "Sunset" },
  { file: "shopping (6).webp", title: "Crimson Horizon", category: "Sunset" },
  { file: "shopping (7).webp", title: "Amber Ocean Glow", category: "Sunset" },
  { file: "shopping (8).webp", title: "Nebula Tide", category: "Nocturne" },
  { file: "shopping (9).webp", title: "Rosewater Sun", category: "Sunset" },
  { file: "shopping (10).webp", title: "Afterglow Shoreline", category: "Coastal" }
  
].map(item => ({
  ...item,
  src: encodeURI("images/" + item.file)
}));

/* ------------------------------------------------------------------
   2. STATE & DOM REFERENCES
   ------------------------------------------------------------------- */
const stage = document.getElementById("stage");
const filtersEl = document.getElementById("filters");
const countPill = document.getElementById("countPill");
const viewButtons = [...document.querySelectorAll(".view-btn")];
const launchSlideshowBtn = document.getElementById("launchSlideshow");
const srStatus = document.getElementById("srStatus");

const lb = document.getElementById("lb");
const lbFrame = document.getElementById("lbFrame");
const lbImg = document.getElementById("lbImg");
const lbCounter = document.getElementById("lbCounter");
const lbCat = document.getElementById("lbCat");
const lbProgress = document.getElementById("lbProgress");
const lbPlay = document.getElementById("lbPlay");
const lbZoom = document.getElementById("lbZoom");
const lbClose = document.getElementById("lbClose");
const lbPrev = document.getElementById("lbPrev");
const lbNext = document.getElementById("lbNext");
const thumbs = document.getElementById("thumbs");

const mqMobile = window.matchMedia("(max-width: 520px)");
const mqTablet = window.matchMedia("(max-width: 1023px)");
const mqReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const EXPAND_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3h6v6h-2V6.41l-4.29 4.3-1.42-1.42L17.59 5H15V3zM9 21H3v-6h2v2.59l4.29-4.3 1.42 1.42L6.41 19H9v2z"/></svg>`;

let activeCategory = "All";
let viewMode = "grid";
let filteredItems = [...GALLERY_ITEMS];
let currentIndex = 0;
let opener = null;
let loadToken = 0;
let showTimer = null;
let slideshowTimer = null;
let isPlaying = false;
let isZoomed = false;
let revealObserver = null;
let switchTimer = null;

function revealItem(el, staggerIndex) {
  el.style.setProperty("--i", Math.min(staggerIndex, 10));
  el.classList.add("in-view");
  el.addEventListener("animationend", () => {
    el.classList.add("revealed");
  }, { once: true });
}

function attachImageFade(container) {
  const img = container.querySelector("img");
  if (!img) return;
  const markReady = () => img.classList.add("img-ready");
  if (img.complete && img.naturalWidth > 0) {
    markReady();
  } else {
    img.addEventListener("load", markReady, { once: true });
    img.addEventListener("error", markReady, { once: true });
  }
}

function setupScrollReveal() {
  if (revealObserver) {
    revealObserver.disconnect();
    revealObserver = null;
  }

  const items = [...stage.querySelectorAll(".card, .tile")];
  items.forEach(attachImageFade);

  if (mqReducedMotion.matches || !("IntersectionObserver" in window)) {
    items.forEach(el => el.classList.add("revealed"));
    return;
  }

  revealObserver = new IntersectionObserver((entries, observer) => {
    let wave = 0;
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      revealItem(entry.target, wave++);
      observer.unobserve(entry.target);
    });
  }, {
    threshold: 0.06,
    rootMargin: "0px 0px -20px 0px"
  });

  items.forEach(el => revealObserver.observe(el));
}

function switchStage(updateFn) {
  clearTimeout(switchTimer);
  if (mqReducedMotion.matches) {
    updateFn();
    return;
  }
  stage.classList.add("is-switching");
  switchTimer = setTimeout(() => {
    updateFn();
    requestAnimationFrame(() => stage.classList.remove("is-switching"));
  }, 170);
}

/* ------------------------------------------------------------------
   3. FILTERS & STAGE RENDERING
   ------------------------------------------------------------------- */
function getCategories() {
  const counts = { All: GALLERY_ITEMS.length };
  GALLERY_ITEMS.forEach(item => {
    counts[item.category] = (counts[item.category] || 0) + 1;
  });
  return Object.entries(counts);
}

function renderFilters() {
  filtersEl.innerHTML = "";
  getCategories().forEach(([cat, count]) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "filter-btn" + (cat === activeCategory ? " active" : "");
    btn.setAttribute("aria-pressed", String(cat === activeCategory));
    btn.innerHTML = `${cat}<span class="f-count">${count}</span>`;
    btn.addEventListener("click", () => {
      if (cat === activeCategory) return;
      activeCategory = cat;
      filteredItems = cat === "All"
        ? [...GALLERY_ITEMS]
        : GALLERY_ITEMS.filter(it => it.category === cat);
      renderFilters();
      switchStage(() => {
        renderStage();
        buildThumbs();
      });
      announce(`Showing ${filteredItems.length} ${cat === "All" ? "" : cat + " "}photos`);
    });
    filtersEl.appendChild(btn);
  });
}

function getDiamondCols() {
  if (mqMobile.matches) return 2;
  if (mqTablet.matches) return 3;
  return 4;
}

function planDiamondRows(total, cols) {
  function paritySizes(c) {
    const res = [];
    for (let k = c; k >= 1; k -= 2) res.push(k);
    return res;
  }

  const evenSizes = paritySizes(cols);
  const oddSizes = paritySizes(Math.max(1, cols - 1));
  const memo = new Map();

  function search(rem, isEven, prevStart, prevTake) {
    if (rem === 0) return [];
    const key = `${rem}|${isEven ? 1 : 0}|${prevStart ?? "n"}|${prevTake ?? "n"}`;
    if (memo.has(key)) return memo.get(key);

    const offset = isEven ? 0 : 0.5;
    const maxCap = isEven ? cols : Math.max(1, cols - 1);
    const sizes = isEven ? evenSizes : oddSizes;

    let best = null;
    for (const take of sizes) {
      if (take > rem) continue;
      if (prevTake !== null && take > prevTake + 1) continue;
      const start = offset + (maxCap - take) / 2;
      if (prevStart !== null) {
        const prevEnd = prevStart + prevTake - 1;
        const curEnd = start + take - 1;
        if (start < prevStart - 0.5 || curEnd > prevEnd + 0.5) continue;
      }
      const rest = search(rem - take, !isEven, start, take);
      if (rest) {
        best = [{ cap: maxCap, take, offset, start }, ...rest];
        break;
      }
    }

    memo.set(key, best);
    return best;
  }

  const seqTrue = search(total, true, null, null);
  const seqFalse = search(total, false, null, null);

  let chosen = seqTrue;
  if (!chosen || (seqFalse && seqFalse.length + 1 < chosen.length)) {
    chosen = seqFalse;
  }

  if (chosen) {
    return chosen.map((r, i) => ({ ...r, halfStep: i }));
  }

  /* Safe fallback if no tight sequence exists */
  const rows = [];
  let rem = total;
  let halfStep = 0;
  while (rem > 0) {
    const isEven = halfStep % 2 === 0;
    let cap = isEven ? cols : Math.max(1, cols - 1);
    let offset = isEven ? 0 : 0.5;
    const take = Math.min(cap, rem);
    if ((cap - take) % 2 !== 0) {
      if (rows.length === 0) {
        offset = (cols - take) / 2;
        cap = take;
      } else {
        halfStep += 1;
        const nextEven = halfStep % 2 === 0;
        cap = nextEven ? cols : Math.max(1, cols - 1);
        offset = nextEven ? 0 : 0.5;
      }
    }
    const start = offset + (cap - take) / 2;
    rows.push({ cap, take, offset, start, halfStep });
    rem -= take;
    halfStep += 1;
  }
  return rows;
}

function renderStage() {
  stage.dataset.view = viewMode;
  stage.innerHTML = "";

  const total = filteredItems.length;
  countPill.textContent = `${total} ${total === 1 ? "Photo" : "Photos"}`;

  if (viewMode === "grid") {
    filteredItems.forEach((it, idx) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "card";
      card.style.setProperty("--i", idx);
      card.setAttribute("aria-label", `Open ${it.title} (${it.category})`);
      card.innerHTML = `
        <img src="${it.src}" alt="${it.title}" loading="lazy" decoding="async">
        <span class="card-meta">
          <span class="card-cat">${it.category}</span>
          <span class="card-open" aria-hidden="true">${EXPAND_SVG}</span>
        </span>`;
      card.addEventListener("click", () => openLightbox(idx, card));
      stage.appendChild(card);
    });
    setupScrollReveal();
    return;
  }

  /* Diamond lattice layout */
  const cols = getDiamondCols();
  const rows = planDiamondRows(total, cols);

  const lastHalfStep = rows.length ? rows[rows.length - 1].halfStep : 0;
  document.documentElement.style.setProperty("--cols", cols);
  document.documentElement.style.setProperty("--half-rows", lastHalfStep);

  let index = 0;
  rows.forEach(row => {
    for (let k = 0; k < row.take; k++, index++) {
      const it = filteredItems[index];
      const idx = index;
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "tile";
      tile.style.setProperty("--x", row.start + k);
      tile.style.setProperty("--y", row.halfStep * 0.5);
      tile.style.setProperty("--i", idx);
      tile.setAttribute("aria-label", `Open ${it.title} (${it.category})`);
      tile.innerHTML = `
        <span class="dia">
          <img src="${it.src}" alt="${it.title}" loading="lazy" decoding="async">
        </span>
        <span class="tile-overlay">
          <span class="tile-badge">${it.category}</span>
          <span class="tile-expand" aria-hidden="true">${EXPAND_SVG}</span>
        </span>`;
      tile.addEventListener("click", () => openLightbox(idx, tile));
      stage.appendChild(tile);
    }
  });
  setupScrollReveal();
}

function setViewMode(nextView) {
  if (nextView === viewMode) return;
  viewMode = nextView;
  viewButtons.forEach(btn => {
    const active = btn.dataset.view === viewMode;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  switchStage(() => renderStage());
  announce(`Switched to ${viewMode} layout`);
}

viewButtons.forEach(btn => {
  btn.addEventListener("click", () => setViewMode(btn.dataset.view));
});

mqMobile.addEventListener("change", () => { if (viewMode === "diamond") renderStage(); });
mqTablet.addEventListener("change", () => { if (viewMode === "diamond") renderStage(); });

/* ------------------------------------------------------------------
   4. LIGHTBOX & NAVIGATION
   ------------------------------------------------------------------- */
function buildThumbs() {
  thumbs.innerHTML = "";
  filteredItems.forEach((it, i) => {
    const t = document.createElement("button");
    t.type = "button";
    t.setAttribute("role", "tab");
    t.setAttribute("aria-label", `View ${it.title}`);
    t.setAttribute("aria-selected", "false");
    t.innerHTML = `<img src="${it.src}" alt="" loading="lazy">`;
    t.addEventListener("click", () => show(i, i > currentIndex ? 1 : -1));
    thumbs.appendChild(t);
  });
}

function preloadAdjacent(idx) {
  if (filteredItems.length <= 1) return;
  [-1, 1].forEach(offset => {
    const target = filteredItems[(idx + offset + filteredItems.length) % filteredItems.length];
    const img = new Image();
    img.src = target.src;
  });
}

function resetZoom() {
  isZoomed = false;
  lb.classList.remove("zoomed");
  lbZoom.setAttribute("aria-pressed", "false");
  lbImg.style.transformOrigin = "center center";
}

function toggleZoom(forceState) {
  isZoomed = typeof forceState === "boolean" ? forceState : !isZoomed;
  lb.classList.toggle("zoomed", isZoomed);
  lbZoom.setAttribute("aria-pressed", String(isZoomed));
  if (!isZoomed) {
    lbImg.style.transformOrigin = "center center";
  }
}

function restartProgressAnimation() {
  if (!isPlaying) return;
  lbProgress.classList.remove("animate");
  void lbProgress.offsetWidth;
  lbProgress.classList.add("animate");
}

function show(i, dir = 0) {
  if (!filteredItems.length) return;
  const total = filteredItems.length;
  currentIndex = (i + total) % total;
  const item = filteredItems[currentIndex];
  const token = ++loadToken;

  resetZoom();
  clearTimeout(showTimer);

  lbImg.classList.remove("ready");
  lbImg.style.setProperty("--shift", `${dir * 26}px`);

  [...thumbs.children].forEach((btn, k) => {
    const active = k === currentIndex;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", String(active));
  });

  if (thumbs.children[currentIndex]) {
    thumbs.children[currentIndex].scrollIntoView({
      inline: "center",
      block: "nearest",
      behavior: mqReducedMotion.matches ? "auto" : "smooth"
    });
  }

  lbCounter.textContent = `${String(currentIndex + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
  lbCat.textContent = item.category;

  const delay = mqReducedMotion.matches ? 0 : 90;
  showTimer = setTimeout(() => {
    if (token !== loadToken) return;
    const loader = new Image();
    loader.onload = () => {
      if (token !== loadToken) return;
      lbImg.src = item.src;
      lbImg.alt = item.title;
      requestAnimationFrame(() => lbImg.classList.add("ready"));
      preloadAdjacent(currentIndex);
    };
    loader.onerror = () => {
      if (token !== loadToken) return;
      lbImg.src = item.src;
      lbImg.alt = `${item.title} (failed to load)`;
      lbImg.classList.add("ready");
    };
    loader.src = item.src;
  }, delay);

  if (isPlaying) {
    restartProgressAnimation();
  }
  announce(`${item.title}, photo ${currentIndex + 1} of ${total}`);
}

function startSlideshow() {
  stopSlideshow();
  isPlaying = true;
  lb.classList.add("playing");
  lbPlay.setAttribute("aria-pressed", "true");
  lbPlay.setAttribute("aria-label", "Pause slideshow");
  restartProgressAnimation();
  slideshowTimer = setInterval(() => {
    show(currentIndex + 1, 1);
  }, 3600);
}

function stopSlideshow() {
  isPlaying = false;
  clearInterval(slideshowTimer);
  slideshowTimer = null;
  lb.classList.remove("playing");
  lbProgress.classList.remove("animate");
  lbPlay.setAttribute("aria-pressed", "false");
  lbPlay.setAttribute("aria-label", "Play slideshow");
}

function toggleSlideshow() {
  if (isPlaying) stopSlideshow();
  else startSlideshow();
}

function openLightbox(i, triggerEl, autoplay = false) {
  opener = triggerEl || document.activeElement;
  lb.classList.add("open");
  lb.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  show(i, 0);
  if (autoplay) startSlideshow();
  else stopSlideshow();
  lb.focus();
}

function closeLightbox() {
  stopSlideshow();
  resetZoom();
  lb.classList.remove("open");
  lb.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  if (opener && document.contains(opener)) opener.focus();
}

function announce(text) {
  srStatus.textContent = text;
}

/* Lightbox interactions */
lbPrev.addEventListener("click", () => {
  if (isPlaying) startSlideshow();
  show(currentIndex - 1, -1);
});

lbNext.addEventListener("click", () => {
  if (isPlaying) startSlideshow();
  show(currentIndex + 1, 1);
});

lbClose.addEventListener("click", closeLightbox);
lbPlay.addEventListener("click", toggleSlideshow);
lbZoom.addEventListener("click", () => toggleZoom());

lbImg.addEventListener("click", e => {
  if (!isZoomed) {
    const rect = lbImg.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    lbImg.style.transformOrigin = `${xPct}% ${yPct}%`;
    toggleZoom(true);
  } else {
    toggleZoom(false);
  }
});

lbFrame.addEventListener("mousemove", e => {
  if (!isZoomed) return;
  const rect = lbFrame.getBoundingClientRect();
  const xPct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
  const yPct = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
  lbImg.style.transformOrigin = `${xPct}% ${yPct}%`;
});

lb.addEventListener("click", e => {
  if (e.target === lb) closeLightbox();
});

launchSlideshowBtn.addEventListener("click", () => {
  openLightbox(0, launchSlideshowBtn, true);
});

/* Keyboard navigation & focus trap */
document.addEventListener("keydown", e => {
  if (!lb.classList.contains("open")) return;

  if (e.key === "Escape") {
    closeLightbox();
  } else if (e.key === "ArrowLeft") {
    if (isPlaying) startSlideshow();
    show(currentIndex - 1, -1);
  } else if (e.key === "ArrowRight") {
    if (isPlaying) startSlideshow();
    show(currentIndex + 1, 1);
  } else if (e.key === "Home") {
    e.preventDefault();
    show(0, -1);
  } else if (e.key === "End") {
    e.preventDefault();
    show(filteredItems.length - 1, 1);
  } else if (e.key === " ") {
    if (document.activeElement.tagName !== "BUTTON") {
      e.preventDefault();
      toggleSlideshow();
    }
  } else if (e.key === "z" || e.key === "Z") {
    toggleZoom();
  } else if (e.key === "Tab") {
    const focusables = [...lb.querySelectorAll("button:not([disabled])")];
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
});

/* Touch swipe navigation */
let touchStartX = 0;
let touchStartY = 0;
lb.addEventListener("touchstart", e => {
  touchStartX = e.touches[0].clientX;
  touchStartY = e.touches[0].clientY;
}, { passive: true });

lb.addEventListener("touchend", e => {
  if (isZoomed) return;
  const dx = e.changedTouches[0].clientX - touchStartX;
  const dy = e.changedTouches[0].clientY - touchStartY;
  if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
    if (isPlaying) startSlideshow();
    show(currentIndex + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  }
});

/* Initialize */
renderFilters();
renderStage();
buildThumbs();
