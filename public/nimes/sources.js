(function () {
  "use strict";

  const DATA = window.NIMES_SOURCES_DATA;
  const DRAWINGS = window.NIMES_DRAWINGS || [];
  const DRAWINGS_NOTE = window.NIMES_DRAWINGS_NOTE ||
    "Dessins de travail réalisés par IA lors de la construction et du contrôle du modèle 3D, et non des relevés d’archéologues.";
  if (!DATA) return;

  const GRANGENT = DATA.grangentGroup;
  const ENTRIES = DATA.entries || [];

  const filtersEl = document.getElementById("sourcesFilters");
  const filterBtns = Array.from(filtersEl.querySelectorAll(".src-filter-btn"));
  const searchInput = document.getElementById("sourcesSearch");
  const honestyEl = document.getElementById("sourcesHonesty");
  const countEl = document.getElementById("sourcesCount");
  const listEl = document.getElementById("sourcesList");
  const drawingsWrap = document.getElementById("sourcesDrawingsWrap");
  const moreWrap = document.getElementById("sourcesMoreWrap");
  const moreBtn = document.getElementById("sourcesMoreBtn");
  const closeLink = document.getElementById("sourcesClose");

  const lb = document.getElementById("docLightbox");
  const lbImg = document.getElementById("lbImg");
  const lbYear = document.getElementById("lbYear");
  const lbTitle = document.getElementById("lbTitle");
  const lbSub = document.getElementById("lbSub");
  const lbCredits = document.getElementById("lbCredits");
  const lbClose = document.getElementById("lbClose");
  let lastTrigger = null;

  const VALID_PLACES = new Set(["all", "arena", "sanctuary", "tour_magne", "maison_carree", "porte_auguste", "drawings"]);
  const PLACE_FALLBACK_FILE = {
    arena: "arenes.html",
    sanctuary: "fontaine.html",
    tour_magne: "tour-magne.html",
    maison_carree: "maison-carree.html",
    porte_auguste: "porte-auguste.html"
  };

  // In general archive "Dessins de travail", show folders 5, 6, 7 first, then monuments 1..4
  const DRAWING_FOLDER_ORDER = [
    { key: "5_roman_town", label: "ville romaine en 150" },
    { key: "6_city_today", label: "nîmes aujourd’hui" },
    { key: "7_light_and_camera", label: "lumière et caméras" },
    { key: "1_amphitheatre", label: "les arènes" },
    { key: "2_sanctuary", label: "la fontaine" },
    { key: "3_tour_magne", label: "tour magne" },
    { key: "4_maison_carree_forum", label: "maison carrée" }
  ];

  // General archive drawings (folders 5, 6, 7) also appear as rows under "Tout"
  const GENERAL_DRAWING_FOLDERS = new Set(["5_roman_town", "6_city_today", "7_light_and_camera"]);

  const qs = new URLSearchParams(window.location.search);
  const initialPlaceRaw = (qs.get("lieu") || qs.get("place") || "all").toLowerCase();
  const state = {
    place: VALID_PLACES.has(initialPlaceRaw) ? initialPlaceRaw : "all",
    query: (qs.get("q") || "").trim(),
    limit: 100,
    grangentOpen: false
  };

  if (state.query) searchInput.value = state.query;

  // "Fermer" returns to the page the visitor came from
  if (state.place !== "all" && PLACE_FALLBACK_FILE[state.place]) {
    closeLink.setAttribute("href", PLACE_FALLBACK_FILE[state.place]);
  }
  closeLink.addEventListener("click", (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (window.history.length > 1 && document.referrer) {
      e.preventDefault();
      window.history.back();
    }
  });

  function esc(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function norm(s) {
    return String(s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function syncFilterButtons() {
    filterBtns.forEach((btn) => {
      const active = btn.getAttribute("data-place") === state.place;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function matchesQuery(item, qNorm) {
    if (!qNorm) return true;
    const hay = norm(`${item.t} ${item.a} ${item.y} ${item.l}`);
    return hay.includes(qNorm);
  }

  function matchesDrawingQuery(d, qNorm) {
    if (!qNorm) return true;
    const credTxt = (d.credits || []).map((c) => `${c.author} ${c.licence}`).join(" ");
    const hay = norm(`${d.title} ${d.caption} ${d.learned} ${d.basis} ${d.folderLabel} ${credTxt}`);
    return hay.includes(qNorm);
  }

  function renderCreditsInline(credits) {
    if (!credits || !credits.length) return "";
    const parts = credits.map((c) => {
      const label = `${esc(c.author)} (${esc(c.licence)})`;
      return c.url
        ? `<a class="drawing-credit-link" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${label}</a>`
        : `<span>${label}</span>`;
    });
    const prefix = credits.length > 1 ? "Images intégrées : " : "Image intégrée : ";
    return `<p class="drawing-credits">${prefix}${parts.join(" ; ")}</p>`;
  }

  function openDrawingLightbox(d, trigger, viaKeyboard) {
    if (!d || !lb) return;
    lastTrigger = trigger || null;
    lbImg.src = d.img;
    lbImg.alt = `${d.title} — ${d.caption}`;
    lbYear.textContent = "dessin de travail";
    lbTitle.textContent = d.title;
    lbSub.textContent = `${d.caption} ${d.learned} Base de données : ${d.basis}.`;
    if (d.credits && d.credits.length) {
      const links = d.credits.map((c) => {
        const txt = `${esc(c.author)} (${esc(c.licence)})`;
        return c.url
          ? `<a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${txt}</a>`
          : `<span>${txt}</span>`;
      });
      lbCredits.innerHTML = `Image intégrée : ${links.join(" ; ")}`;
      lbCredits.hidden = false;
    } else {
      lbCredits.hidden = true;
      lbCredits.innerHTML = "";
    }
    lb.hidden = false;
    document.body.style.overflow = "hidden";
    if (viaKeyboard) lbClose.focus();
    else lb.focus({ preventScroll: true });
  }

  function closeLightbox() {
    if (!lb || lb.hidden) return;
    lb.hidden = true;
    document.body.style.overflow = "";
    if (lastTrigger) lastTrigger.focus();
  }

  if (lb && lbClose) {
    lbClose.addEventListener("click", closeLightbox);
    lb.addEventListener("click", (e) => {
      if (e.target === lb) closeLightbox();
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeLightbox();
    });
  }

  function renderLicence(item) {
    if (item.is3d) {
      return `<span class="source-tag-3d">Reconstitution 3D</span>`;
    }
    if (item.u) {
      return `<a class="source-lic-link" href="${esc(item.u)}" target="_blank" rel="noopener noreferrer">${esc(item.l)}</a>`;
    }
    return `<span>${esc(item.l)}</span>`;
  }

  function renderDrawingsView(qNorm) {
    honestyEl.textContent = DRAWINGS_NOTE;
    listEl.hidden = true;
    listEl.innerHTML = "";
    moreWrap.hidden = true;
    drawingsWrap.hidden = false;

    const matched = DRAWINGS.filter((d) => matchesDrawingQuery(d, qNorm));
    countEl.textContent = matched.length > 1 ? `${matched.length} dessins` : `${matched.length} dessin`;

    if (!matched.length) {
      drawingsWrap.innerHTML = `<p class="sources-empty">Aucun dessin de travail ne correspond à cette recherche.</p>`;
      return;
    }

    const byId = new Map(DRAWINGS.map((d) => [d.id, d]));
    const htmlGroups = [];

    DRAWING_FOLDER_ORDER.forEach((grp) => {
      const items = matched.filter((d) => d.folder === grp.key);
      if (!items.length) return;
      htmlGroups.push(`
        <section class="sources-drawings-group" aria-label="${esc(grp.label)}">
          <h2 class="sources-group-heading">${esc(grp.label)}</h2>
          <div class="drawings-gallery">
            ${items.map((d) => `
              <figure class="drawing-tile">
                <button type="button" class="drawing-thumb-btn" data-src-drawing="${esc(d.id)}" aria-label="Agrandir le dessin : ${esc(d.title)}">
                  <img class="drawing-thumb-img" src="${esc(d.img)}" alt="${esc(d.title)}" loading="lazy">
                </button>
                <figcaption class="drawing-tile-cap">
                  <p class="drawing-tile-title">${esc(d.title)}</p>
                  <p class="drawing-tile-sub">${esc(d.caption)}</p>
                  ${renderCreditsInline(d.credits)}
                </figcaption>
              </figure>
            `).join("")}
          </div>
        </section>
      `);
    });

    drawingsWrap.innerHTML = htmlGroups.join("");
    drawingsWrap.querySelectorAll("[data-src-drawing]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const d = byId.get(btn.getAttribute("data-src-drawing"));
        openDrawingLightbox(d, btn, e.detail === 0);
      });
    });
  }

  function render() {
    syncFilterButtons();
    const qNorm = norm(state.query);

    if (state.place === "drawings") {
      renderDrawingsView(qNorm);
      return;
    }

    honestyEl.textContent = "Aucun historien n’a encore vérifié ces reconstitutions 3D.";
    listEl.hidden = false;
    drawingsWrap.hidden = true;
    drawingsWrap.innerHTML = "";

    // Filter Grangent 1819 plates by monument & search query
    const matchingPlates = (GRANGENT.children || []).filter((ch) => {
      if (state.place !== "all" && ch.pl !== state.place) return false;
      return matchesQuery(ch, qNorm) || (qNorm && matchesQuery(GRANGENT, qNorm));
    });

    const filtered = ENTRIES.filter((e) => {
      if (state.place !== "all" && e.pl !== state.place) return false;
      return matchesQuery(e, qNorm);
    });

    // Under "Tout", include the 32 general-archive working drawings (folders 5, 6, 7) too
    const generalDrawings = state.place === "all"
      ? DRAWINGS.filter((d) => GENERAL_DRAWING_FOLDERS.has(d.folder) && matchesDrawingQuery(d, qNorm))
      : [];

    const totalCount = filtered.length + matchingPlates.length + generalDrawings.length;
    countEl.textContent = totalCount > 1 ? `${totalCount} documents` : `${totalCount} document`;

    if (totalCount === 0) {
      listEl.innerHTML = `<li class="sources-empty">Aucun document ne correspond à cette recherche.</li>`;
      moreWrap.hidden = true;
      return;
    }

    const parts = [];

    // Expandable 1819 Grangent group row
    if (matchingPlates.length > 0) {
      const nPl = matchingPlates.length;
      const groupTitle = state.place === "all"
        ? `Description des monumens antiques du Midi de la France (${nPl} planches et texte)`
        : `Description des monumens antiques du Midi de la France (${nPl} ${nPl > 1 ? "planches" : "planche"})`;
      const toggleLabel = state.grangentOpen
        ? "Masquer les planches"
        : `Voir les ${nPl} ${nPl > 1 ? "planches" : "planche"}`;

      parts.push(`
        <li class="source-row source-row-group">
          <span class="source-year">1819</span>
          <div class="source-title-col">
            <div>${esc(groupTitle)}</div>
            <button type="button" class="source-group-toggle" id="grangentToggle" aria-expanded="${state.grangentOpen ? "true" : "false"}">${toggleLabel}</button>
          </div>
          <div class="source-author-col">${esc(GRANGENT.a)}</div>
          <div class="source-lic-col">${renderLicence(GRANGENT)}</div>
        </li>
        <li${state.grangentOpen ? "" : " hidden"} id="grangentChildrenWrap">
          <ul class="source-children">
            ${matchingPlates.map((ch) => `
              <li class="source-child-row">
                <span>${esc(ch.t)}</span>
                <a class="source-lic-link" href="${esc(ch.u)}" target="_blank" rel="noopener noreferrer">${esc(ch.l)}</a>
              </li>
            `).join("")}
          </ul>
        </li>
      `);
    }

    const combined = filtered.map((e) => ({ kind: "entry", item: e }))
      .concat(generalDrawings.map((d) => ({ kind: "drawing", item: d })));
    const visible = combined.slice(0, state.limit);

    visible.forEach((row) => {
      if (row.kind === "entry") {
        const item = row.item;
        const yearText = item.y ? esc(item.y) : "";
        parts.push(`
          <li class="source-row">
            <span class="source-year">${yearText}</span>
            <div class="source-title-col">${esc(item.t)}</div>
            <div class="source-author-col">${esc(item.a)}</div>
            <div class="source-lic-col">${renderLicence(item)}</div>
          </li>
        `);
      } else {
        const d = row.item;
        const licHtml = d.credits && d.credits.length
          ? d.credits.map((c) => c.url
              ? `<a class="source-lic-link" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${esc(c.author)}, ${esc(c.licence)}</a>`
              : `<span>${esc(c.author)}, ${esc(c.licence)}</span>`
            ).join("<br>")
          : `<span class="source-tag-3d">Dessin de travail (IA)</span>`;
        parts.push(`
          <li class="source-row">
            <span class="source-year">2026</span>
            <div class="source-title-col">
              <div>${esc(d.title)}</div>
              <button type="button" class="source-group-toggle" data-row-drawing="${esc(d.id)}">Voir le dessin</button>
            </div>
            <div class="source-author-col">Dessin de travail (IA) — ${esc(d.folderLabel)}</div>
            <div class="source-lic-col">${licHtml}</div>
          </li>
        `);
      }
    });

    listEl.innerHTML = parts.join("");

    const gToggle = document.getElementById("grangentToggle");
    if (gToggle) {
      gToggle.addEventListener("click", () => {
        state.grangentOpen = !state.grangentOpen;
        render();
      });
    }

    const byId = new Map(DRAWINGS.map((d) => [d.id, d]));
    listEl.querySelectorAll("[data-row-drawing]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const d = byId.get(btn.getAttribute("data-row-drawing"));
        openDrawingLightbox(d, btn, e.detail === 0);
      });
    });

    moreWrap.hidden = combined.length <= state.limit;
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.place = btn.getAttribute("data-place") || "all";
      state.limit = 100;
      state.grangentOpen = false;
      render();
    });
  });

  searchInput.addEventListener("input", () => {
    state.query = searchInput.value.trim();
    state.limit = 100;
    render();
  });

  moreBtn.addEventListener("click", () => {
    state.limit += 150;
    render();
  });

  render();
})();
