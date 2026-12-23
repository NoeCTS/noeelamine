(function () {
  "use strict";

  const MONUMENTS = window.NIMES_MONUMENTS || [];
  const ALL_SHOTS = window.NIMES_SHOTS || {};
  const ALL_DRAWINGS = window.NIMES_DRAWINGS || [];
  const DRAWINGS_NOTE = window.NIMES_DRAWINGS_NOTE ||
    "Dessins de travail réalisés par IA lors de la construction et du contrôle du modèle 3D, et non des relevés d’archéologues.";

  const root = document.getElementById("monumentApp");
  const monId = document.body.getAttribute("data-monument-id");
  const mon = MONUMENTS.find((x) => x.id === monId);
  if (!root || !mon) return;

  const nextMon = MONUMENTS.find((x) => x.id === mon.nextId) || MONUMENTS[0];
  const isMob = window.innerWidth <= 820;
  const heroPos = isMob ? mon.heroPosMob : mon.heroPos;
  const eraText = mon.is3d ? "en l’an 150" : mon.mediaLabel;
  const heroAlt = mon.is3d
    ? `${mon.name} en l’an 150, reconstitution 3D`
    : `${mon.name}, ${mon.mediaLabel}`;
  const lowerHasAccent = /[àâäéèêëîïôöùûü]/i.test(mon.heroLine2 || "");

  document.title = mon.is3d
    ? `${mon.name} en l’an 150 — Nîmes`
    : `${mon.name} — Nîmes`;

  function esc(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fmtOrdinalsHtml(s) {
    return esc(s).replace(/\b(XIX|[0-9]+)e\b/g, "$1<sup>e</sup>");
  }

  const shotRows = Array.isArray(ALL_SHOTS[mon.id]) ? ALL_SHOTS[mon.id] : [];
  const flatShots = [];
  shotRows.forEach((row) => {
    row.forEach((s) => {
      flatShots.push(Object.assign({ _sidx: flatShots.length }, s));
    });
  });

  const isRedTitleHero = mon.heroType === "red-title";
  const heroHtml = isRedTitleHero
    ? `
      <header class="mon-hero-red" aria-labelledby="monTitle">
        <a class="mon-red-close" href="index.html#archives">fermer</a>
        <h1 id="monTitle" class="mon-red-title">
          ${mon.heroLine1 ? `<span class="mon-red-line-1">${mon.heroLine1}</span>` : ""}
          <span class="mon-red-line-2${lowerHasAccent ? " has-lower-accent" : ""}">${mon.heroLine2}</span>
          <span class="mon-red-era">${eraText}</span>
        </h1>
      </header>`
    : `
      <section class="mon-hero" aria-labelledby="monTitle">
        <img class="mon-hero-img" src="${mon.img}" alt="${esc(heroAlt)}" style="object-position:${heroPos}">
        <h1 id="monTitle"
            class="mon-hero-title tone-${mon.titleTone} align-${mon.titleAlign}${mon.mobAlign === "right" ? " mob-align-right" : ""}"
            style="--word-desk:${mon.deskWordSize};--word-mob:${mon.mobWordSize}">
          ${mon.heroLine1 ? `<span class="mon-line-1">${mon.heroLine1}</span>` : ""}
          <span class="mon-line-2${mon.heroLine1 ? (lowerHasAccent ? " has-lower-accent" : "") : " is-single-line"}">${mon.heroLine2}</span>
          <span class="mon-era">${eraText}</span>
        </h1>
        <a class="mon-close tone-${mon.closeTone}" href="index.html#archives">fermer</a>
      </section>`;

  let shotCursor = 0;
  const shotsRowsHtml = shotRows.map((row) => {
    if (row.length === 1) {
      const s = flatShots[shotCursor++];
      return `
        <figure class="shot-row-wide shot-item">
          <button type="button" class="shot-btn" data-shot-idx="${s._sidx}" aria-label="Ouvrir ${esc(s.title)} en plein écran">
            <img class="shot-img" src="${esc(s.img)}" width="${s.w}" height="${s.h}" alt="${esc(mon.name)}, ${esc(s.title)}, en l’an 150" loading="lazy">
          </button>
          <figcaption class="shot-label">${esc(s.title)}</figcaption>
        </figure>`;
    }
    const items = row.map(() => flatShots[shotCursor++]);
    return `
      <div class="shot-row-pair">
        ${items.map((s) => {
          const ar = (s.w && s.h) ? (s.w / s.h) : 1.5;
          return `
            <figure class="shot-pair-cell shot-item" style="flex:${ar.toFixed(6)} 1 0%">
              <button type="button" class="shot-btn" data-shot-idx="${s._sidx}" aria-label="Ouvrir ${esc(s.title)} en plein écran">
                <img class="shot-img" src="${esc(s.img)}" width="${s.w}" height="${s.h}" alt="${esc(mon.name)}, ${esc(s.title)}, en l’an 150" loading="lazy">
              </button>
              <figcaption class="shot-label">${esc(s.title)}</figcaption>
            </figure>`;
        }).join("")}
      </div>`;
  }).join("");

  const shotsSectionHtml = flatShots.length
    ? `
      <section class="mon-shots${isRedTitleHero ? " is-after-red-hero" : ""}" id="vues" aria-label="Vues en 3D en l’an 150">
        ${shotsRowsHtml}
        <p class="shots-honesty">Aucun historien n’a encore vérifié ces reconstitutions.</p>
      </section>`
    : "";

  const leftDocs = [];
  const rightDocs = [];
  const wideDocs = [];
  mon.docs.forEach((doc, idx) => {
    const item = Object.assign({ _idx: idx }, doc);
    if (doc.col === "wide") wideDocs.push(item);
    else if (doc.col === "right") rightDocs.push(item);
    else leftDocs.push(item);
  });

  function docCardHtml(d) {
    return `
      <button type="button" class="doc-btn" data-doc-idx="${d._idx}" aria-label="Ouvrir ${esc(d.title)}, ${esc(d.year)}, ${esc(d.author)}">
        <img class="doc-img" src="${esc(d.img)}" alt="${esc(d.year)}, ${esc(d.title)}, ${esc(d.author)}" loading="lazy">
        <span class="doc-year">${fmtOrdinalsHtml(d.year)}</span>
        <span class="doc-author">${esc(d.author)}</span>
      </button>`;
  }

  const twoColHtml = (leftDocs.length || rightDocs.length)
    ? `<div class="docs-layout">
         <div class="docs-col">${leftDocs.map(docCardHtml).join("")}</div>
         <div class="docs-col">${rightDocs.map(docCardHtml).join("")}</div>
       </div>`
    : "";

  const wideHtml = wideDocs.length
    ? `<div class="docs-wide-stack">${wideDocs.map(docCardHtml).join("")}</div>`
    : "";

  const monDrawings = ALL_DRAWINGS
    .filter((d) => d.monumentId === mon.id)
    .map((d, idx) => Object.assign({ _didx: idx }, d));
  const featuredDrawings = monDrawings.filter((d) => d.featured);
  const galleryDrawings = monDrawings.filter((d) => !d.featured);

  function renderCreditsInline(credits) {
    if (!credits || !credits.length) return "";
    const parts = credits.map((c) => {
      const label = `${esc(c.author)} (${esc(c.licence)})`;
      return c.url
        ? `<a class="drawing-credit-link" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${label}</a>`
        : `<span>${label}</span>`;
    });
    const prefix = credits.length > 1 ? "Images intégrées\u00a0: " : "Image intégrée\u00a0: ";
    return `<p class="drawing-credits">${prefix}${parts.join("\u00a0; ")}</p>`;
  }

  function drawingFeatureHtml(d) {
    return `
      <figure class="drawing-feature">
        <button type="button" class="drawing-img-btn" data-drawing-idx="${d._didx}" aria-label="Agrandir le dessin\u00a0: ${esc(d.title)}">
          <img class="drawing-feature-img" src="${esc(d.img)}" alt="${esc(d.title)} — ${esc(d.caption)}" loading="lazy">
        </button>
        <figcaption class="drawing-figcap">
          <p class="drawing-title">${esc(d.title)}</p>
          <p class="drawing-caption">${esc(d.caption)}</p>
          ${renderCreditsInline(d.credits)}
        </figcaption>
      </figure>`;
  }

  function drawingGalleryHtml(d) {
    return `
      <figure class="drawing-tile">
        <button type="button" class="drawing-thumb-btn" data-drawing-idx="${d._didx}" aria-label="Agrandir le dessin\u00a0: ${esc(d.title)}">
          <img class="drawing-thumb-img" src="${esc(d.img)}" alt="${esc(d.title)}" loading="lazy">
        </button>
        <figcaption class="drawing-tile-cap">
          <p class="drawing-tile-title">${esc(d.title)}</p>
          ${renderCreditsInline(d.credits)}
        </figcaption>
      </figure>`;
  }

  const drawingsSectionHtml = monDrawings.length
    ? `
      <section class="mon-drawings" id="dessins" aria-labelledby="drawingsTitle">
        <h2 id="drawingsTitle" class="drawings-banner">dessins de travail</h2>
        <p class="drawings-note">${esc(DRAWINGS_NOTE)}</p>
        ${featuredDrawings.length ? `<div class="drawings-featured${featuredDrawings.length > 1 ? " is-pair" : ""}">${featuredDrawings.map(drawingFeatureHtml).join("")}</div>` : ""}
        ${galleryDrawings.length ? `<div class="drawings-gallery">${galleryDrawings.map(drawingGalleryHtml).join("")}</div>` : ""}
        <div class="drawings-archive-wrap">
          <a class="drawings-archive-link" href="sources.html?lieu=drawings">tous les dessins de travail</a>
        </div>
      </section>`
    : "";

  root.innerHTML = `
    <main>
      ${heroHtml}
      ${shotsSectionHtml}
      <section class="mon-history" aria-label="Histoire">
        <ul class="history-rows">
          ${mon.history.map((row) => `
            <li class="history-row">
              <p class="history-num">${row.num}</p>
              <p class="history-text">${row.text}</p>
            </li>`).join("")}
        </ul>
      </section>
      <section class="mon-sources" aria-labelledby="sourcesTitle">
        <h2 id="sourcesTitle" class="sources-banner">les sources</h2>
        ${twoColHtml}
        ${wideHtml}
        <div class="all-sources-wrap">
          <a class="all-sources-link" href="sources.html?lieu=${mon.archPlace}">toutes les sources</a>
        </div>
      </section>

      ${drawingsSectionHtml}
      <a class="mon-next" href="${nextMon.file}" aria-label="Monument suivant\u00a0: ${esc(nextMon.name)}">
        <div class="mon-next-copy">
          <span class="mon-next-kicker">suivant</span>
          <span class="mon-next-name">${nextMon.name}</span>
        </div>
        <span class="mon-next-arch">
          <img src="${nextMon.img}" alt="${esc(nextMon.name)}" style="object-position:${nextMon.archPos}">
        </span>
      </a>
    </main>
    <div class="doc-lightbox" id="docLightbox" role="dialog" aria-modal="true" aria-labelledby="lbTitle" tabindex="-1" hidden>
      <div class="lightbox-top">
        <span id="lbYear" class="doc-author"></span>
        <div class="lightbox-nav" id="lbShotNav" hidden>
          <button type="button" class="lightbox-nav-btn" id="lbPrev">précédent</button>
          <button type="button" class="lightbox-nav-btn" id="lbNext">suivant</button>
          <button type="button" class="lightbox-nav-btn" id="lbToday" hidden aria-pressed="false">aujourd’hui</button>
        </div>
        <button type="button" class="lightbox-close" id="lbClose">fermer</button>
      </div>
      <div class="lightbox-stage" id="lbStage">
        <img id="lbImg" src="" alt="">
        <div id="lbShotMount" class="lb-vue-mount" hidden></div>
      </div>
      <div class="lightbox-meta">
        <div class="lightbox-copy">
          <p id="lbTitle" class="lightbox-title"></p>
          <p id="lbSub" class="lightbox-sub"></p>
          <p id="lbCredits" class="lightbox-credits" hidden></p>
        </div>
        <a id="lbOrig" class="lightbox-orig" href="#" target="_blank" rel="noopener noreferrer">original</a>
      </div>
    </div>
  `;

  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const shotEls = Array.from(root.querySelectorAll(".shot-item"));
  if (!reducedMotion && "IntersectionObserver" in window && shotEls.length) {
    document.documentElement.classList.add("has-shot-reveal");
    const io = new IntersectionObserver((entries) => {
      entries.forEach((ent) => {
        if (ent.isIntersecting) {
          ent.target.classList.add("is-shown");
          io.unobserve(ent.target);
        }
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.01 });
    shotEls.forEach((el) => io.observe(el));
  } else {
    shotEls.forEach((el) => el.classList.add("is-shown"));
  }

  const lb = document.getElementById("docLightbox");
  const lbImg = document.getElementById("lbImg");
  const lbShotMount = document.getElementById("lbShotMount");
  const lbShotNav = document.getElementById("lbShotNav");
  const lbPrev = document.getElementById("lbPrev");
  const lbNext = document.getElementById("lbNext");
  const lbToday = document.getElementById("lbToday");
  const lbYear = document.getElementById("lbYear");
  const lbTitle = document.getElementById("lbTitle");
  const lbSub = document.getElementById("lbSub");
  const lbCredits = document.getElementById("lbCredits");
  const lbOrig = document.getElementById("lbOrig");
  const lbClose = document.getElementById("lbClose");

  let lastTrigger = null;
  let lbMode = null; // "shot" | "doc" | "drawing"
  let currentShotIdx = 0;
  let shotCompareActive = false;
  let shotSplit = 100;
  let lbSliderCtrl = null;
  const preloaded = new Set();

  function preloadUrl(url) {
    if (!url || preloaded.has(url)) return;
    preloaded.add(url);
    const im = new Image();
    im.src = url;
  }

  function mountLightboxShot(shot, compareOn, splitPct) {
    const hasNow = Boolean(shot && shot.now && shot.now.img);
    const ar = (shot.w && shot.h) ? (shot.w / shot.h) : 1.6;
    let split = Math.max(0, Math.min(100, Number(splitPct)));

    if (hasNow && compareOn) {
      lbShotMount.innerHTML = `
        <div class="vue-stage-box is-lightbox" style="--vue-ar:${ar.toFixed(6)};--split:${split.toFixed(2)}%">
          <img class="vue-img vue-img-now" src="${esc(shot.now.img)}" width="${shot.now.w || shot.w}" height="${shot.now.h || shot.h}" alt="${esc(shot.title)}, en 2026" draggable="false">
          <img class="vue-img vue-img-then" src="${esc(shot.img)}" width="${shot.w}" height="${shot.h}" alt="${esc(shot.title)}, en l’an 150" draggable="false">
          <span class="vue-corner vue-corner-left" aria-hidden="true">150</span>
          <span class="vue-corner vue-corner-right" aria-hidden="true">2026</span>
          <div class="vue-divider" role="slider" tabindex="0" aria-label="Comparer l’an 150 et 2026 pour ${esc(shot.title)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(split)}">
            <span class="vue-divider-line" aria-hidden="true"></span>
          </div>
        </div>`;

      const box = lbShotMount.querySelector(".vue-stage-box");
      const divider = lbShotMount.querySelector(".vue-divider");
      const cLeft = lbShotMount.querySelector(".vue-corner-left");
      const cRight = lbShotMount.querySelector(".vue-corner-right");
      let dragging = false;

      function applySplit(pct) {
        split = Math.max(0, Math.min(100, pct));
        shotSplit = split;
        box.style.setProperty("--split", `${split.toFixed(2)}%`);
        divider.setAttribute("aria-valuenow", String(Math.round(split)));
        cLeft.classList.toggle("is-hidden", split <= 5);
        cRight.classList.toggle("is-hidden", split >= 95);
      }

      applySplit(split);

      const updateFromClientX = (clientX) => {
        const r = box.getBoundingClientRect();
        if (r.width <= 0) return;
        applySplit(((clientX - r.left) / r.width) * 100);
      };

      divider.addEventListener("pointerdown", (e) => {
        if (e.button && e.button !== 0) return;
        dragging = true;
        e.stopPropagation();
        e.preventDefault();
        try { divider.setPointerCapture(e.pointerId); } catch (_) {}
        updateFromClientX(e.clientX);
      });
      divider.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        e.stopPropagation();
        updateFromClientX(e.clientX);
      });
      const stopDrag = (e) => {
        if (!dragging) return;
        dragging = false;
        try { divider.releasePointerCapture(e.pointerId); } catch (_) {}
      };
      divider.addEventListener("pointerup", stopDrag);
      divider.addEventListener("pointercancel", stopDrag);

      divider.addEventListener("keydown", (e) => {
        const step = e.shiftKey ? 15 : 5;
        if (e.key === "ArrowLeft") { e.preventDefault(); e.stopPropagation(); applySplit(split - step); }
        else if (e.key === "ArrowRight") { e.preventDefault(); e.stopPropagation(); applySplit(split + step); }
        else if (e.key === "Home") { e.preventDefault(); e.stopPropagation(); applySplit(0); }
        else if (e.key === "End") { e.preventDefault(); e.stopPropagation(); applySplit(100); }
      });

      return { setSplit: applySplit, getSplit: () => split };
    }

    lbShotMount.innerHTML = `
      <div class="vue-stage-box is-lightbox" style="--vue-ar:${ar.toFixed(6)}">
        <img class="vue-img" src="${esc(shot.img)}" width="${shot.w}" height="${shot.h}" alt="${esc(shot.title)}, en l’an 150" draggable="false">
      </div>`;
    return { setSplit: () => {}, getSplit: () => 100 };
  }

  function renderLightboxShot(idx) {
    if (!flatShots.length) return;
    currentShotIdx = ((idx % flatShots.length) + flatShots.length) % flatShots.length;
    shotCompareActive = false;
    shotSplit = 100;
    const shot = flatShots[currentShotIdx];
    const hasNow = Boolean(shot.now && shot.now.img);

    lbImg.hidden = true;
    lbImg.src = "";
    lbShotMount.hidden = false;
    lbShotNav.hidden = false;
    lbPrev.hidden = flatShots.length <= 1;
    lbNext.hidden = flatShots.length <= 1;
    lbToday.hidden = !hasNow;
    lbToday.setAttribute("aria-pressed", "false");
    lbToday.classList.remove("is-active");
    lbOrig.hidden = true;
    lbCredits.hidden = true;
    lbCredits.innerHTML = "";

    lbYear.textContent = flatShots.length > 1
      ? `${currentShotIdx + 1} sur ${flatShots.length}`
      : "en l’an 150";
    lbTitle.className = "lightbox-title";
    lbTitle.textContent = shot.title;
    lbSub.textContent = "En l’an 150. Aucun historien n’a encore vérifié ces reconstitutions.";

    lbSliderCtrl = mountLightboxShot(shot, false, 100);

    const nextShot = flatShots[(currentShotIdx + 1) % flatShots.length];
    if (nextShot) preloadUrl(nextShot.img);
  }

  function toggleTodayInLightbox() {
    if (lbMode !== "shot") return;
    const shot = flatShots[currentShotIdx];
    if (!shot || !shot.now) return;

    if (!shotCompareActive) {
      shotCompareActive = true;
      shotSplit = 50;
      lbSliderCtrl = mountLightboxShot(shot, true, 50);
      lbToday.setAttribute("aria-pressed", "true");
      lbToday.classList.add("is-active");
      lbSub.textContent = "Glissez la ligne verticale pour comparer 150 et 2026. Aucun historien n’a encore vérifié ces reconstitutions.";
    } else if (shotSplit > 5) {
      lbSliderCtrl.setSplit(0);
    } else {
      shotCompareActive = false;
      shotSplit = 100;
      lbSliderCtrl = mountLightboxShot(shot, false, 100);
      lbToday.setAttribute("aria-pressed", "false");
      lbToday.classList.remove("is-active");
      lbSub.textContent = "En l’an 150. Aucun historien n’a encore vérifié ces reconstitutions.";
    }
  }

  const lbBackdrop = root.querySelector("main");

  function getLightboxFocusables() {
    const sel = 'button:not([disabled]):not([hidden]), a[href]:not([hidden]), [tabindex]:not([tabindex="-1"]):not([hidden])';
    return Array.from(lb.querySelectorAll(sel)).filter((el) => {
      if (el.closest("[hidden]")) return false;
      const cs = window.getComputedStyle(el);
      return cs.display !== "none" && cs.visibility !== "hidden" && el.offsetParent !== null;
    });
  }

  function setBackgroundInert(on) {
    if (!lbBackdrop) return;
    lbBackdrop.inert = Boolean(on);
    if (on) lbBackdrop.setAttribute("aria-hidden", "true");
    else lbBackdrop.removeAttribute("aria-hidden");
  }

  function showLightbox(trigger, viaKeyboard) {
    lastTrigger = trigger || null;
    setBackgroundInert(true);
    lb.hidden = false;
    document.body.style.overflow = "hidden";
    if (viaKeyboard) {
      const f = getLightboxFocusables();
      (f[0] || lbClose).focus();
    } else {
      lb.focus({ preventScroll: true });
    }
  }

  function openShot(idx, trigger, viaKeyboard) {
    lbMode = "shot";
    renderLightboxShot(idx);
    showLightbox(trigger, viaKeyboard);
  }

  function openDoc(idx, trigger, viaKeyboard) {
    const d = mon.docs[idx];
    if (!d) return;
    lbMode = "doc";
    lbSliderCtrl = null;
    lbShotMount.hidden = true;
    lbShotMount.innerHTML = "";
    lbShotNav.hidden = true;
    lbImg.hidden = false;
    lbImg.src = d.img;
    lbImg.alt = `${d.year}, ${d.title}, ${d.author}`;
    lbYear.innerHTML = fmtOrdinalsHtml(d.year);
    lbTitle.className = "lightbox-title";
    lbTitle.textContent = d.title;
    lbSub.textContent = `${d.author}, ${d.licence}`;
    lbCredits.hidden = true;
    lbCredits.innerHTML = "";
    if (d.url) {
      lbOrig.href = d.url;
      lbOrig.hidden = false;
    } else {
      lbOrig.hidden = true;
    }
    showLightbox(trigger, viaKeyboard);
  }

  function openDrawing(idx, trigger, viaKeyboard) {
    const d = monDrawings[idx];
    if (!d) return;
    lbMode = "drawing";
    lbSliderCtrl = null;
    lbShotMount.hidden = true;
    lbShotMount.innerHTML = "";
    lbShotNav.hidden = true;
    lbImg.hidden = false;
    lbImg.src = d.img;
    lbImg.alt = `${d.title} — ${d.caption}`;
    lbYear.textContent = "dessin de travail";
    lbTitle.className = "lightbox-title is-plain";
    lbTitle.textContent = d.title;
    lbSub.textContent = `${d.caption} ${d.learned} Base de données\u00a0: ${d.basis}.`;
    if (d.credits && d.credits.length) {
      const links = d.credits.map((c) => {
        const txt = `${esc(c.author)} (${esc(c.licence)})`;
        return c.url
          ? `<a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${txt}</a>`
          : `<span>${txt}</span>`;
      });
      const prefix = d.credits.length > 1 ? "Images intégrées\u00a0: " : "Image intégrée\u00a0: ";
      lbCredits.innerHTML = `${prefix}${links.join("\u00a0; ")}`;
      lbCredits.hidden = false;
    } else {
      lbCredits.hidden = true;
      lbCredits.innerHTML = "";
    }
    lbOrig.hidden = true;
    showLightbox(trigger, viaKeyboard);
  }

  function closeLightbox() {
    if (lb.hidden) return;
    lb.hidden = true;
    lbMode = null;
    lbSliderCtrl = null;
    lbShotMount.innerHTML = "";
    document.body.style.overflow = "";
    setBackgroundInert(false);
    if (lastTrigger && typeof lastTrigger.focus === "function") lastTrigger.focus();
  }

  root.querySelectorAll("[data-shot-idx]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      openShot(Number(btn.getAttribute("data-shot-idx")), btn, e.detail === 0);
    });
  });

  root.querySelectorAll(".doc-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      openDoc(Number(btn.getAttribute("data-doc-idx")), btn, e.detail === 0);
    });
  });

  root.querySelectorAll("[data-drawing-idx]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      openDrawing(Number(btn.getAttribute("data-drawing-idx")), btn, e.detail === 0);
    });
  });

  lbPrev.addEventListener("click", () => {
    if (lbMode === "shot") renderLightboxShot(currentShotIdx - 1);
  });
  lbNext.addEventListener("click", () => {
    if (lbMode === "shot") renderLightboxShot(currentShotIdx + 1);
  });
  lbToday.addEventListener("click", toggleTodayInLightbox);
  lbClose.addEventListener("click", closeLightbox);
  lb.addEventListener("click", (e) => {
    if (e.target === lb) closeLightbox();
  });

  window.addEventListener("keydown", (e) => {
    if (lb.hidden) return;
    if (e.key === "Escape") {
      closeLightbox();
      return;
    }
    if (e.key === "Tab") {
      const focusables = getLightboxFocusables();
      if (!focusables.length) {
        e.preventDefault();
        lb.focus();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (!lb.contains(active) || active === lb) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
        return;
      }
      if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
        return;
      }
      if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
        return;
      }
      return;
    }
    if (lbMode === "shot" && flatShots.length > 1) {
      if (document.activeElement && document.activeElement.classList.contains("vue-divider")) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); renderLightboxShot(currentShotIdx - 1); }
      else if (e.key === "ArrowRight") { e.preventDefault(); renderLightboxShot(currentShotIdx + 1); }
    }
  });

  window.addEventListener("resize", () => {
    const img = root.querySelector(".mon-hero-img");
    if (img) img.style.objectPosition = window.innerWidth <= 820 ? mon.heroPosMob : mon.heroPos;
  });

  window.__nimesShots = {
    count: () => flatShots.length,
    open: (i) => openShot(typeof i === "number" ? i : 0, root.querySelector("[data-shot-idx]"), false),
    toggleToday: toggleTodayInLightbox,
    setSplit: (p) => { if (lbSliderCtrl) lbSliderCtrl.setSplit(p); },
    close: closeLightbox,
    revealAll: () => shotEls.forEach((el) => el.classList.add("is-shown"))
  };
})();
