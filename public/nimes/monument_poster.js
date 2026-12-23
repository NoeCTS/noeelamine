(function () {
  "use strict";

  const MONUMENTS = window.NIMES_MONUMENTS || [];
  const ALL_SHOTS = window.NIMES_SHOTS || {};
  const ALL_DRAWINGS = window.NIMES_DRAWINGS || [];
  const MEDIA = window.NIMES_MEDIA || null;
  const I18N = window.NIMES_I18N || null;
  const isEn = Boolean(I18N && I18N.isEn);
  const t = (k, fallback) => (I18N && I18N.t(k)) || fallback;
  const DRAWINGS_NOTE = window.NIMES_DRAWINGS_NOTE ||
    t("drawingsNote", "Dessins de travail faits pour construire et contrôler le modèle 3D. Ce ne sont pas des relevés d’archéologues.");

  const root = document.getElementById("monumentApp");
  const monId = document.body.getAttribute("data-monument-id");
  const mon = MONUMENTS.find((x) => x.id === monId);
  if (!root || !mon) return;

  function syncEffDpr() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    document.documentElement.style.setProperty("--eff-dpr", String(dpr));
  }
  syncEffDpr();

  function esc(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fmtOrdinalsHtml(s) {
    if (I18N) return I18N.fmtOrdinals(s);
    return esc(s).replace(/\b(XIX|[0-9]+)e\b/g, "$1<sup>e</sup>");
  }

  function srcsetOf(variants) {
    if (!Array.isArray(variants) || !variants.length) return "";
    return variants.map((v) => `${v.src} ${v.w}w`).join(", ");
  }

  function phonePool(variants) {
    if (!Array.isArray(variants) || !variants.length) return [];
    const sub = variants.filter((v) => v.w <= 1600);
    return sub.length ? sub : [variants[variants.length - 1]];
  }

  function pickViewerVariant(variants, stageCssW, fallbackSrc) {
    if (!Array.isArray(variants) || !variants.length) return fallbackSrc || "";
    const isPhone = window.innerWidth <= 820;
    const pool = isPhone ? phonePool(variants) : variants;
    const dpr = isPhone ? Math.min(window.devicePixelRatio || 1, 3) : Math.min(window.devicePixelRatio || 1, 2);
    const need = Math.round(Math.max(320, stageCssW) * dpr);
    const asc = pool.slice().sort((a, b) => a.w - b.w);
    const hit = asc.find((v) => v.w >= need);
    return (hit || asc[asc.length - 1]).src;
  }

  function docStemFromPath(path) {
    const m = String(path || "").match(/assets\/docs\/([A-Za-z0-9_-]+?)(?:_w\d+)?\./);
    return m ? m[1] : "";
  }

  function docMediaOf(d) {
    const stem = docStemFromPath(d.img);
    return (MEDIA && MEDIA.docs && stem && MEDIA.docs[stem]) || null;
  }

  function responsivePictureHtml(opts) {
    const variants = opts.variants;
    const mobVariants = opts.mobVariants;
    const loadAttrs = opts.eager ? 'fetchpriority="high" decoding="sync"' : 'loading="lazy" decoding="async"';
    const dimAttrs = (opts.w && opts.h) ? `width="${opts.w}" height="${opts.h}"` : "";
    const styleAttr = opts.style ? ` style="${opts.style}"` : "";
    const picCls = opts.picClass ? ` class="${opts.picClass}"` : "";

    if (Array.isArray(variants) && variants.length) {
      const mPool = (Array.isArray(mobVariants) && mobVariants.length) ? mobVariants : phonePool(variants);
      const mobMedia = opts.mobMedia || "(max-width: 820px)";
      return `<picture${picCls}>
        <source media="${mobMedia}" srcset="${srcsetOf(mPool)}" sizes="${opts.sizesMob}">
        <img class="${opts.imgClass}" src="${esc(opts.fallbackSrc)}" srcset="${srcsetOf(variants)}" sizes="${opts.sizesDesk}" ${dimAttrs} ${loadAttrs} alt="${esc(opts.alt)}"${styleAttr}>
      </picture>`;
    }
    return `<img class="${opts.imgClass}" src="${esc(opts.fallbackSrc)}" ${dimAttrs} ${loadAttrs} alt="${esc(opts.alt)}"${styleAttr}>`;
  }

  const nextMon = MONUMENTS.find((x) => x.id === mon.nextId) || MONUMENTS[0];
  const isMob = window.innerWidth <= 820;
  const heroPos = isMob ? mon.heroPosMob : mon.heroPos;
  const eraText = mon.is3d ? t("era150", "en l’an 150") : mon.mediaLabel;
  const heroNameWithSub = mon.subtitle ? `${mon.name}, ${mon.subtitle}` : mon.name;
  const heroAlt = mon.is3d
    ? `${heroNameWithSub}${isEn ? "," : ""}${t("heroAlt3dSuffix", " en l’an 150, reconstitution 3D")}`
    : `${heroNameWithSub}, ${mon.mediaLabel}`;
  const lowerHasAccent = /[àâäéèêëîïôöùûü]/i.test(mon.heroLine2 || "");

  document.title = mon.is3d
    ? `${mon.name}${t("monTitle3dSuffix", " en l’an 150 — Nîmes")}`
    : `${mon.name}${t("monTitlePlainSuffix", " — Nîmes")}`;

  const heroMedia = (MEDIA && MEDIA.heroes && MEDIA.heroes[mon.id]) || null;
  const heroAr = (heroMedia && heroMedia.w && heroMedia.h) ? (heroMedia.w / heroMedia.h) : 1.6;
  const heroVh = Math.round(heroAr * 100);
  const heroDeskSizes = `(min-aspect-ratio: ${Math.round(heroAr * 10)} / 10) 100vw, ${heroVh}vh`;

  const shotRows = Array.isArray(ALL_SHOTS[mon.id]) ? ALL_SHOTS[mon.id] : [];
  const flatShots = [];
  shotRows.forEach((row) => {
    row.forEach((s) => {
      flatShots.push(Object.assign({ _sidx: flatShots.length }, s));
    });
  });

  const isRedTitleHero = mon.heroType === "red-title";
  const heroPictureHtml = responsivePictureHtml({
    picClass: "mon-hero-picture",
    imgClass: "mon-hero-img",
    variants: heroMedia ? heroMedia.variants : null,
    mobVariants: heroMedia && heroMedia.mob ? heroMedia.mob.variants : null,
    mobMedia: "(max-width: 820px)",
    fallbackSrc: heroMedia ? heroMedia.img : mon.img,
    sizesDesk: heroDeskSizes,
    sizesMob: "100vw",
    w: heroMedia ? heroMedia.w : 1800,
    h: heroMedia ? heroMedia.h : 1125,
    alt: heroAlt,
    style: `object-position:${heroPos}`,
    eager: true,
  });

  const closeLabel = t("close", "fermer");
  const langSwitchHeroHtml = I18N
    ? I18N.renderLangSwitchHtml(mon.file, `mon-lang-switch tone-${isRedTitleHero ? "bone" : mon.titleTone}`)
    : "";

  const heroHtml = isRedTitleHero
    ? `
      <header class="mon-hero-red" aria-labelledby="monTitle">
        <div class="mon-red-bar">
          <a class="mon-red-close" href="index.html#archives">${esc(closeLabel)}</a>
          ${langSwitchHeroHtml}
        </div>
        <h1 id="monTitle" class="mon-red-title">
          ${mon.heroLine1 ? `<span class="mon-red-line-1">${mon.heroLine1}</span>` : ""}
          <span class="mon-red-line-2${lowerHasAccent ? " has-lower-accent" : ""}">${mon.heroLine2}</span>
          ${mon.subtitle ? `<span class="mon-red-sub">${esc(mon.subtitle)}</span>` : ""}
          <span class="mon-red-era">${eraText}</span>
        </h1>
      </header>`
    : `
      <section class="mon-hero" aria-labelledby="monTitle">
        ${heroPictureHtml}
        ${langSwitchHeroHtml}
        <h1 id="monTitle"
            class="mon-hero-title tone-${mon.titleTone} align-${mon.titleAlign}${mon.mobAlign === "right" ? " mob-align-right" : ""}${mon.subtitle ? " has-mon-sub" : ""}"
            style="--word-desk:${mon.deskWordSize};--word-mob:${mon.mobWordSize}">
          ${mon.heroLine1 ? `<span class="mon-line-1">${mon.heroLine1}</span>` : ""}
          <span class="mon-line-2${mon.heroLine1 ? (lowerHasAccent ? " has-lower-accent" : "") : " is-single-line"}">${mon.heroLine2}</span>
          ${mon.subtitle ? `<span class="mon-sub">${esc(mon.subtitle)}</span>` : ""}
          <span class="mon-era">${eraText}</span>
        </h1>
        <a class="mon-close tone-${mon.closeTone}" href="index.html#archives">${esc(closeLabel)}</a>
      </section>`;

  const openShotPre = t("openShotAriaPrefix", "Ouvrir ");
  const openShotSuf = t("openShotAriaSuffix", " en plein écran");
  const shotAltEra = t("shotAltEra", "en l’an 150");
  const shotAltNow = t("shotAltNow", "en 2026");

  let shotCursor = 0;
  const shotsRowsHtml = shotRows.map((row) => {
    if (row.length === 1) {
      const s = flatShots[shotCursor++];
      const picHtml = responsivePictureHtml({
        imgClass: "shot-img",
        variants: s.variants,
        fallbackSrc: s.img,
        sizesDesk: "100vw",
        sizesMob: "100vw",
        w: s.w,
        h: s.h,
        alt: `${mon.name}, ${s.title}, ${shotAltEra}`,
        eager: false,
      });
      return `
        <figure class="shot-row-wide shot-item">
          <button type="button" class="shot-btn" data-shot-idx="${s._sidx}" aria-label="${esc(openShotPre)}${esc(s.title)}${esc(openShotSuf)}">
            ${picHtml}
          </button>
          <figcaption class="shot-label">${esc(s.title)}</figcaption>
        </figure>`;
    }
    const items = row.map(() => flatShots[shotCursor++]);
    const arSum = items.reduce((acc, it) => acc + ((it.w && it.h) ? (it.w / it.h) : 1.5), 0);
    return `
      <div class="shot-row-pair">
        ${items.map((s) => {
          const ar = (s.w && s.h) ? (s.w / s.h) : 1.5;
          const cellVw = Math.max(20, Math.round((88 * ar) / arSum));
          const picHtml = responsivePictureHtml({
            imgClass: "shot-img",
            variants: s.variants,
            fallbackSrc: s.img,
            sizesDesk: `${cellVw}vw`,
            sizesMob: "100vw",
            w: s.w,
            h: s.h,
            alt: `${mon.name}, ${s.title}, ${shotAltEra}`,
            eager: false,
          });
          return `
            <figure class="shot-pair-cell shot-item" style="flex:${ar.toFixed(6)} 1 0%">
              <button type="button" class="shot-btn" data-shot-idx="${s._sidx}" aria-label="${esc(openShotPre)}${esc(s.title)}${esc(openShotSuf)}">
                ${picHtml}
              </button>
              <figcaption class="shot-label">${esc(s.title)}</figcaption>
            </figure>`;
        }).join("")}
      </div>`;
  }).join("");

  const shotsSectionHtml = flatShots.length
    ? `
      <section class="mon-shots${isRedTitleHero ? " is-after-red-hero" : ""}" id="vues" aria-label="${esc(t("shotsSectionAria", "Vues en 3D en l’an 150"))}">
        ${shotsRowsHtml}
        <p class="shots-honesty">${esc(t("shotsHonesty", "Aucun historien n’a encore vérifié ces reconstitutions."))}</p>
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
    const dm = docMediaOf(d);
    const natW = dm ? dm.w : 9999;
    const natH = dm ? dm.h : 9999;
    const frameStyle = dm ? ` style="--nat-w:${natW};--nat-h:${natH}"` : "";
    const picHtml = responsivePictureHtml({
      imgClass: "doc-img",
      variants: dm ? dm.variants : null,
      fallbackSrc: dm ? dm.img : d.img,
      sizesDesk: d.col === "wide" ? "92vw" : "44vw",
      sizesMob: "calc(100vw - 40px)",
      w: dm ? dm.w : 0,
      h: dm ? dm.h : 0,
      alt: `${d.year}, ${d.title}, ${d.author}`,
      eager: false,
    });
    return `
      <button type="button" class="doc-btn" data-doc-idx="${d._idx}" aria-label="${esc(t("openDocAriaPrefix", "Ouvrir "))}${esc(d.title)}, ${esc(d.year)}, ${esc(d.author)}">
        <span class="doc-frame"${frameStyle}>
          ${picHtml}
          <span class="doc-year">${fmtOrdinalsHtml(d.year)}</span>
          <span class="doc-author">${esc(d.author)}</span>
        </span>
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

  const creditSep = isEn ? "; " : "\u00a0; ";
  const drawAltSep = isEn ? ": " : " — ";

  function renderCreditsInline(credits) {
    if (!credits || !credits.length) return "";
    const parts = credits.map((c) => {
      const label = `${esc(c.author)} (${esc(c.licence)})`;
      return c.url
        ? `<a class="drawing-credit-link" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${label}</a>`
        : `<span>${label}</span>`;
    });
    const prefix = credits.length > 1
      ? t("creditPluralPrefix", "Images intégrées\u00a0: ")
      : t("creditSinglePrefix", "Image intégrée\u00a0: ");
    return `<p class="drawing-credits">${esc(prefix)}${parts.join(creditSep)}</p>`;
  }

  function drawingFeatureHtml(d) {
    const picHtml = responsivePictureHtml({
      imgClass: "drawing-feature-img",
      variants: d.variants,
      fallbackSrc: d.img,
      sizesDesk: featuredDrawings.length > 1 ? "44vw" : "92vw",
      sizesMob: "calc(100vw - 40px)",
      w: d.w,
      h: d.h,
      alt: `${d.title}${drawAltSep}${d.caption}`,
      eager: false,
    });
    return `
      <figure class="drawing-feature">
        <button type="button" class="drawing-img-btn" data-drawing-idx="${d._didx}" aria-label="${esc(t("enlargeDrawingAriaPrefix", "Agrandir le dessin\u00a0: "))}${esc(d.title)}">
          ${picHtml}
        </button>
        <figcaption class="drawing-figcap">
          <p class="drawing-title">${esc(d.title)}</p>
          <p class="drawing-caption">${esc(d.caption)}</p>
          ${renderCreditsInline(d.credits)}
        </figcaption>
      </figure>`;
  }

  function drawingGalleryHtml(d) {
    const picHtml = responsivePictureHtml({
      imgClass: "drawing-thumb-img",
      variants: d.variants,
      fallbackSrc: d.img,
      sizesDesk: "30vw",
      sizesMob: "calc(50vw - 27px)",
      w: d.w,
      h: d.h,
      alt: d.title,
      eager: false,
    });
    return `
      <figure class="drawing-tile">
        <button type="button" class="drawing-thumb-btn" data-drawing-idx="${d._didx}" aria-label="${esc(t("enlargeDrawingAriaPrefix", "Agrandir le dessin\u00a0: "))}${esc(d.title)}">
          ${picHtml}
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
        <h2 id="drawingsTitle" class="drawings-banner">${esc(t("drawingsBanner", "dessins de travail"))}</h2>
        <p class="drawings-note">${esc(DRAWINGS_NOTE)}</p>
        ${featuredDrawings.length ? `<div class="drawings-featured${featuredDrawings.length > 1 ? " is-pair" : ""}">${featuredDrawings.map(drawingFeatureHtml).join("")}</div>` : ""}
        ${galleryDrawings.length ? `<div class="drawings-gallery">${galleryDrawings.map(drawingGalleryHtml).join("")}</div>` : ""}
        <div class="drawings-archive-wrap">
          <a class="drawings-archive-link" href="sources.html?lieu=drawings">${esc(t("allDrawingsLink", "tous les dessins de travail"))}</a>
        </div>
      </section>`
    : "";

  const nextHeroMedia = (MEDIA && MEDIA.heroes && MEDIA.heroes[nextMon.id]) || null;
  const nextArch = nextHeroMedia && nextHeroMedia.arch && nextHeroMedia.arch.variants ? nextHeroMedia.arch : null;
  const nextArchImgHtml = nextArch
    ? `<img src="${nextArch.img}" srcset="${srcsetOf(nextArch.variants)}" sizes="(max-width: 820px) 66vw, 24vw" width="${nextArch.w}" height="${nextArch.h}" loading="lazy" decoding="async" alt="${esc(nextMon.name)}" style="object-position:${nextMon.archPos}">`
    : `<img src="${nextMon.img}" width="1600" height="1000" loading="lazy" decoding="async" alt="${esc(nextMon.name)}" style="object-position:${nextMon.archPos}">`;

  const ARCH_MOVE = window.NimesArchMove || null;
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const arriveInfo = (ARCH_MOVE && !reducedMotion) ? ARCH_MOVE.consumeArrive() : null;
  const isArrivingHere = Boolean(arriveInfo && arriveInfo.id === mon.id);
  const hasHoldBackdrop = document.documentElement.classList.contains("is-arch-arriving");
  if (ARCH_MOVE) {
    if (isArrivingHere) {
      ARCH_MOVE.saveOrigin({
        id: mon.id,
        from: arriveInfo.from || "home",
        returnUrl: arriveInfo.returnUrl || "index.html",
        scrollY: arriveInfo.scrollY,
        viaKeyboard: Boolean(arriveInfo.viaKeyboard),
      });
    } else {
      ARCH_MOVE.clearHoldBackdrop();
      if (!document.referrer || !document.referrer.includes(window.location.origin)) {
        ARCH_MOVE.saveOrigin(null);
      }
    }
  }

  function waitHeroDecode(img, limitMs) {
    if (!img) return Promise.resolve();
    return new Promise((resolve) => {
      let done = false;
      const finish = () => { if (!done) { done = true; clearTimeout(t); resolve(); } };
      const t = setTimeout(finish, limitMs || 1500);
      const runDecode = () => {
        if (typeof img.decode === "function") {
          img.decode().then(finish).catch(finish);
        } else {
          finish();
        }
      };
      if (img.complete) {
        if (img.naturalWidth > 0) runDecode();
        else finish();
      } else {
        img.addEventListener("load", runDecode, { once: true });
        img.addEventListener("error", finish, { once: true });
      }
    });
  }

  function mountMonumentPage() {
    root.innerHTML = `
    <main>
      ${heroHtml}
      ${shotsSectionHtml}

      <section class="mon-history" aria-label="${esc(t("historyAria", "Histoire"))}">
        <ul class="history-rows">
          ${mon.history.map((row) => `
            <li class="history-row">
              <p class="history-num">${row.num}</p>
              <p class="history-text">${row.text}</p>
            </li>`).join("")}
        </ul>
      </section>

      <section class="mon-sources" aria-labelledby="sourcesTitle">
        <h2 id="sourcesTitle" class="sources-banner">${esc(t("sourcesBanner", "les sources"))}</h2>
        ${twoColHtml}
        ${wideHtml}
        <div class="all-sources-wrap">
          <a class="all-sources-link" href="sources.html?lieu=${mon.archPlace}">${esc(t("allSourcesLink", "toutes les sources"))}</a>
        </div>
      </section>

      ${drawingsSectionHtml}

      <a class="mon-next" href="${nextMon.file}" aria-label="${esc(t("nextMonumentAriaPrefix", "Monument suivant\u00a0: "))}${esc(nextMon.name)}">
        <div class="mon-next-copy">
          <span class="mon-next-kicker">${esc(t("next", "suivant"))}</span>
          <span class="mon-next-name">${nextMon.name}</span>
          ${nextMon.subtitle ? `<span class="mon-next-sub">${esc(nextMon.subtitle)}</span>` : ""}
        </div>
        <span class="mon-next-arch">
          ${nextArchImgHtml}
        </span>
      </a>
    </main>

    <div class="doc-lightbox" id="docLightbox" role="dialog" aria-modal="true" aria-labelledby="lbTitle" tabindex="-1" hidden>
      <div class="lightbox-top">
        <span id="lbYear" class="lightbox-counter"></span>
        <div class="lightbox-nav" id="lbShotNav" hidden>
          <button type="button" class="lightbox-nav-btn" id="lbPrev">${esc(t("previous", "précédent"))}</button>
          <button type="button" class="lightbox-nav-btn" id="lbNext">${esc(t("next", "suivant"))}</button>
          <button type="button" class="lightbox-nav-btn" id="lbToday" hidden aria-pressed="false">${esc(t("today", "aujourd’hui"))}</button>
        </div>
        <button type="button" class="lightbox-close" id="lbClose">${esc(closeLabel)}</button>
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
        <a id="lbOrig" class="lightbox-orig" href="#" target="_blank" rel="noopener noreferrer">${esc(t("original", "original"))}</a>
      </div>
    </div>
  `;

  if (I18N) I18N.syncLangSwitch();

  const titleEl = root.querySelector("#monTitle");
  const closeBtn = root.querySelector(".mon-close, .mon-red-close");
  const langSwitchEl = root.querySelector(".mon-lang-switch");
  const heroEl = root.querySelector(".mon-hero");
  const heroImgEl = root.querySelector(".mon-hero-img");

  let heroHoldUrl = "";
  if (isArrivingHere) {
    if (titleEl) titleEl.classList.add("is-title-hidden");
    if (closeBtn) closeBtn.classList.add("is-title-hidden");
    if (langSwitchEl) langSwitchEl.classList.add("is-title-hidden");
    heroHoldUrl = ARCH_MOVE && typeof ARCH_MOVE.readFrameSnapshot === "function"
      ? ARCH_MOVE.readFrameSnapshot()
      : "";
    if (heroEl && heroHoldUrl) {
      heroEl.style.background = `#120d0a url('${heroHoldUrl}') 0 0 / 100% 100% no-repeat`;
      const clearHeroBg = () => { heroEl.style.background = ""; };
      if (heroImgEl) {
        if (heroImgEl.complete && heroImgEl.naturalWidth > 0) {
          if (typeof heroImgEl.decode === "function") heroImgEl.decode().then(clearHeroBg, clearHeroBg);
          else clearHeroBg();
        } else {
          heroImgEl.addEventListener("load", () => {
            if (typeof heroImgEl.decode === "function") heroImgEl.decode().then(clearHeroBg, clearHeroBg);
            else clearHeroBg();
          }, { once: true });
          heroImgEl.addEventListener("error", clearHeroBg, { once: true });
        }
      }
    }
    const revealPage = () => {
      if (ARCH_MOVE) ARCH_MOVE.clearHoldBackdrop();
      requestAnimationFrame(() => {
        if (titleEl) {
          titleEl.classList.add("is-title-fade-in");
          titleEl.classList.remove("is-title-hidden");
        }
        if (closeBtn) {
          closeBtn.classList.add("is-title-fade-in");
          closeBtn.classList.remove("is-title-hidden");
        }
        if (langSwitchEl) {
          langSwitchEl.classList.add("is-title-fade-in");
          langSwitchEl.classList.remove("is-title-hidden");
        }
      });
    };
    waitHeroDecode(heroImgEl, 1500).then(revealPage);
  }

  let closingOut = false;
  if (closeBtn && ARCH_MOVE) {
    const preloadReturn = () => ARCH_MOVE.preloadForMonument(mon);
    closeBtn.addEventListener("pointerenter", preloadReturn);
    closeBtn.addEventListener("focus", preloadReturn);
    closeBtn.addEventListener("click", (e) => {
      if (reducedMotion || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      const origin = ARCH_MOVE.readOrigin();
      if (!origin || origin.id !== mon.id) return;
      e.preventDefault();
      if (closingOut) return;
      closingOut = true;
      const viaKeyboard = e.detail === 0;
      preloadReturn();
      if (titleEl) titleEl.classList.add("is-title-fade-out");
      closeBtn.classList.add("is-title-fade-out");
      if (langSwitchEl) langSwitchEl.classList.add("is-title-fade-out");
      ARCH_MOVE.saveReturn({
        id: mon.id,
        from: origin.from || "home",
        scrollY: origin.scrollY,
        viaKeyboard,
        ts: Date.now(),
      });
      const sameLangReturn = Boolean(origin.returnUrl && (/\/en\//.test(origin.returnUrl) === isEn));
      setTimeout(() => {
        if (heroImgEl && heroImgEl.complete && heroImgEl.naturalWidth > 0) {
          ARCH_MOVE.captureHeroElementSnapshot(heroImgEl);
        } else if (heroHoldUrl && typeof ARCH_MOVE.saveFrameSnapshot === "function") {
          ARCH_MOVE.saveFrameSnapshot(heroHoldUrl);
        }
        window.location.href = (origin.from === "home" && sameLangReturn) ? origin.returnUrl : "index.html";
      }, ARCH_MOVE.TITLE_OUT_MS);
    });
  }

  const nextLink = root.querySelector(".mon-next");
  const wallEl = root.querySelector("main");
  if (nextLink && wallEl && ARCH_MOVE) {
    const preloadNext = () => ARCH_MOVE.preloadForMonument(nextMon);
    nextLink.addEventListener("pointerenter", preloadNext);
    nextLink.addEventListener("focus", preloadNext);
    nextLink.addEventListener("click", (e) => {
      if (reducedMotion || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      if (ARCH_MOVE.isActive()) return;
      const archWin = nextLink.querySelector(".mon-next-arch");
      if (!archWin) { window.location.href = nextMon.file; return; }
      ARCH_MOVE.startForward({
        mon: nextMon,
        wallEl,
        archWin,
        from: mon.id,
        viaKeyboard: e.detail === 0,
      });
    });
  }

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
  const lbStage = document.getElementById("lbStage");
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
  const lbBackdrop = root.querySelector("main");

  let lastTrigger = null;
  let lbMode = null;
  let lbToken = 0;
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

  function currentStageWidth() {
    const r = lbStage ? lbStage.getBoundingClientRect() : null;
    if (r && r.width > 0) return r.width;
    return Math.round(window.innerWidth * 0.92);
  }

  function upgradeImgWithoutFlash(imgEl, targetUrl, token) {
    if (!imgEl || !targetUrl) return;
    let absTarget = targetUrl;
    try { absTarget = new URL(targetUrl, window.location.href).href; } catch (_) {}
    if (imgEl.currentSrc === absTarget || imgEl.src === absTarget) return;

    const pre = new Image();
    pre.src = targetUrl;
    const done = () => {
      if (lbToken === token && !lb.hidden && imgEl.isConnected) {
        imgEl.src = targetUrl;
      }
    };
    if (typeof pre.decode === "function") {
      pre.decode().then(done).catch(() => {
        if (pre.complete && pre.naturalWidth > 0) done();
      });
    } else {
      pre.onload = done;
    }
  }

  function loadedSrcFromTrigger(trigger, fallback) {
    if (!trigger) return fallback;
    const im = trigger.querySelector("img");
    return (im && (im.currentSrc || im.getAttribute("src"))) || fallback;
  }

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

  function mountLightboxShot(shot, compareOn, splitPct, initialThenSrc, token) {
    const hasNow = Boolean(shot && shot.now && shot.now.img);
    const ar = (shot.w && shot.h) ? (shot.w / shot.h) : 1.6;
    let split = Math.max(0, Math.min(100, Number(splitPct)));

    const stageW = currentStageWidth();
    const stageH = (lbStage && lbStage.getBoundingClientRect().height) || (window.innerHeight * 0.84);
    const boxCssW = Math.min(stageW, Math.round(stageH * ar));
    const bestThen = pickViewerVariant(shot.variants, boxCssW, shot.img);
    const startThen = initialThenSrc || bestThen;
    const natStyle = `--vue-ar:${ar.toFixed(6)};--nat-w:${shot.w || 9999};--nat-h:${shot.h || 9999}`;

    if (hasNow && compareOn) {
      const bestNow = pickViewerVariant(shot.now.variants, boxCssW, shot.now.img);
      const startNow = (shot.now.variants && shot.now.variants.length)
        ? (shot.now.img || bestNow)
        : bestNow;

      lbShotMount.innerHTML = `
        <div class="vue-stage-box is-lightbox" style="${natStyle};--split:${split.toFixed(2)}%">
          <img class="vue-img vue-img-now" src="${esc(startNow)}" width="${shot.now.w || shot.w}" height="${shot.now.h || shot.h}" alt="${esc(shot.title)}, ${esc(shotAltNow)}" draggable="false">
          <img class="vue-img vue-img-then" src="${esc(startThen)}" width="${shot.w}" height="${shot.h}" alt="${esc(shot.title)}, ${esc(shotAltEra)}" draggable="false">
          <span class="vue-corner vue-corner-left" aria-hidden="true">150</span>
          <span class="vue-corner vue-corner-right" aria-hidden="true">2026</span>
          <div class="vue-divider" role="slider" tabindex="0" aria-label="${esc(t("compareSliderAriaPrefix", "Comparer l’an 150 et 2026 pour "))}${esc(shot.title)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(split)}">
            <span class="vue-divider-line" aria-hidden="true"></span>
          </div>
        </div>`;

      const box = lbShotMount.querySelector(".vue-stage-box");
      const thenImg = lbShotMount.querySelector(".vue-img-then");
      const nowImg = lbShotMount.querySelector(".vue-img-now");
      const divider = lbShotMount.querySelector(".vue-divider");
      const cLeft = lbShotMount.querySelector(".vue-corner-left");
      const cRight = lbShotMount.querySelector(".vue-corner-right");
      let dragging = false;

      upgradeImgWithoutFlash(thenImg, bestThen, token);
      upgradeImgWithoutFlash(nowImg, bestNow, token);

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

      return { setSplit: applySplit, getSplit: () => split, currentThenSrc: () => thenImg.currentSrc || thenImg.src };
    }

    lbShotMount.innerHTML = `
      <div class="vue-stage-box is-lightbox" style="${natStyle}">
        <img class="vue-img" src="${esc(startThen)}" width="${shot.w}" height="${shot.h}" alt="${esc(shot.title)}, ${esc(shotAltEra)}" draggable="false">
      </div>`;
    const onlyImg = lbShotMount.querySelector(".vue-img");
    upgradeImgWithoutFlash(onlyImg, bestThen, token);
    return { setSplit: () => {}, getSplit: () => 100, currentThenSrc: () => onlyImg.currentSrc || onlyImg.src };
  }

  function renderLightboxShot(idx, initialSrc) {
    if (!flatShots.length) return;
    lbToken += 1;
    const token = lbToken;
    currentShotIdx = ((idx % flatShots.length) + flatShots.length) % flatShots.length;
    shotCompareActive = false;
    shotSplit = 100;
    const shot = flatShots[currentShotIdx];
    const hasNow = Boolean(shot.now && shot.now.img);

    const pageBtn = root.querySelector(`[data-shot-idx="${currentShotIdx}"]`);
    const seedSrc = initialSrc || loadedSrcFromTrigger(pageBtn, shot.img);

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
      ? `${currentShotIdx + 1}${t("shotOfSep", " sur ")}${flatShots.length}`
      : t("era150", "en l’an 150");
    lbTitle.className = "lightbox-title";
    lbTitle.textContent = shot.title;
    lbSub.textContent = t("lbShotSub", "En l’an 150. Aucun historien n’a encore vérifié ces reconstitutions.");

    lbSliderCtrl = mountLightboxShot(shot, false, 100, seedSrc, token);

    const nextShot = flatShots[(currentShotIdx + 1) % flatShots.length];
    if (nextShot) {
      const nextUrl = pickViewerVariant(nextShot.variants, currentStageWidth(), nextShot.img);
      preloadUrl(nextUrl);
    }
  }

  function toggleTodayInLightbox() {
    if (lbMode !== "shot") return;
    const shot = flatShots[currentShotIdx];
    if (!shot || !shot.now) return;

    const keepThen = (lbSliderCtrl && lbSliderCtrl.currentThenSrc && lbSliderCtrl.currentThenSrc()) || shot.img;
    if (!shotCompareActive) {
      lbToken += 1;
      shotCompareActive = true;
      shotSplit = 50;
      lbSliderCtrl = mountLightboxShot(shot, true, 50, keepThen, lbToken);
      lbToday.setAttribute("aria-pressed", "true");
      lbToday.classList.add("is-active");
      lbSub.textContent = t("lbShotCompareSub", "Glissez la ligne verticale pour comparer 150 et 2026. Aucun historien n’a encore vérifié ces reconstitutions.");
    } else if (shotSplit > 5) {
      lbSliderCtrl.setSplit(0);
    } else {
      lbToken += 1;
      shotCompareActive = false;
      shotSplit = 100;
      lbSliderCtrl = mountLightboxShot(shot, false, 100, keepThen, lbToken);
      lbToday.setAttribute("aria-pressed", "false");
      lbToday.classList.remove("is-active");
      lbSub.textContent = t("lbShotSub", "En l’an 150. Aucun historien n’a encore vérifié ces reconstitutions.");
    }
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
    const initialSrc = loadedSrcFromTrigger(trigger, "");
    showLightbox(trigger, viaKeyboard);
    renderLightboxShot(idx, initialSrc);
  }

  function openDoc(idx, trigger, viaKeyboard) {
    const d = mon.docs[idx];
    if (!d) return;
    lbToken += 1;
    const token = lbToken;
    lbMode = "doc";
    lbSliderCtrl = null;
    lbShotMount.hidden = true;
    lbShotMount.innerHTML = "";
    lbShotNav.hidden = true;

    const dm = docMediaOf(d);
    const seedSrc = loadedSrcFromTrigger(trigger, dm ? dm.img : d.img);
    lbImg.hidden = false;
    lbImg.style.setProperty("--nat-w", String(dm ? dm.w : 9999));
    lbImg.style.setProperty("--nat-h", String(dm ? dm.h : 9999));
    lbImg.src = seedSrc;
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
    if (dm && dm.variants) {
      const best = pickViewerVariant(dm.variants, currentStageWidth(), dm.img);
      upgradeImgWithoutFlash(lbImg, best, token);
    }
  }

  function openDrawing(idx, trigger, viaKeyboard) {
    const d = monDrawings[idx];
    if (!d) return;
    lbToken += 1;
    const token = lbToken;
    lbMode = "drawing";
    lbSliderCtrl = null;
    lbShotMount.hidden = true;
    lbShotMount.innerHTML = "";
    lbShotNav.hidden = true;

    const seedSrc = loadedSrcFromTrigger(trigger, d.img);
    lbImg.hidden = false;
    lbImg.style.setProperty("--nat-w", String(d.w || 9999));
    lbImg.style.setProperty("--nat-h", String(d.h || 9999));
    lbImg.src = seedSrc;
    lbImg.alt = `${d.title}${drawAltSep}${d.caption}`;
    lbYear.textContent = t("lbDrawingKicker", "dessin de travail");
    lbTitle.className = "lightbox-title is-plain";
    lbTitle.textContent = d.title;
    lbSub.textContent = `${d.caption} ${d.learned} ${t("lbDrawingBasisPrefix", "Base de données\u00a0: ")}${d.basis}.`;
    if (d.credits && d.credits.length) {
      const links = d.credits.map((c) => {
        const txt = `${esc(c.author)} (${esc(c.licence)})`;
        return c.url
          ? `<a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${txt}</a>`
          : `<span>${txt}</span>`;
      });
      const prefix = d.credits.length > 1
        ? t("creditPluralPrefix", "Images intégrées\u00a0: ")
        : t("creditSinglePrefix", "Image intégrée\u00a0: ");
      lbCredits.innerHTML = `${esc(prefix)}${links.join(creditSep)}`;
      lbCredits.hidden = false;
    } else {
      lbCredits.hidden = true;
      lbCredits.innerHTML = "";
    }
    lbOrig.hidden = true;
    showLightbox(trigger, viaKeyboard);
    if (d.variants) {
      const best = pickViewerVariant(d.variants, currentStageWidth(), d.img);
      upgradeImgWithoutFlash(lbImg, best, token);
    }
  }

  function closeLightbox() {
    if (lb.hidden) return;
    lbToken += 1;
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
    syncEffDpr();
    const img = root.querySelector(".mon-hero-img");
    if (img) img.style.objectPosition = window.innerWidth <= 820 ? mon.heroPosMob : mon.heroPos;
  });

  window.__nimesShots = {
    count: () => flatShots.length,
    open: (i) => openShot(typeof i === "number" ? i : 0, root.querySelector("[data-shot-idx]"), false),
    openDoc: (i) => openDoc(typeof i === "number" ? i : 0, root.querySelector(".doc-btn"), false),
    toggleToday: toggleTodayInLightbox,
    setSplit: (p) => { if (lbSliderCtrl) lbSliderCtrl.setSplit(p); },
    close: closeLightbox,
    revealAll: () => shotEls.forEach((el) => el.classList.add("is-shown")),
  };
  }

  if (isArrivingHere && !hasHoldBackdrop && !isRedTitleHero) {
    const pre = new Image();
    pre.decoding = "sync";
    pre.src = heroMedia ? heroMedia.img : mon.img;
    waitHeroDecode(pre, 1500).then(mountMonumentPage);
  } else {
    mountMonumentPage();
  }
})();
