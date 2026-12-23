(function () {
  "use strict";

  const ART = window.NIMES_OPENING_ART;
  const MONUMENTS = window.NIMES_MONUMENTS || [];
  const CFG = window.NIMES_SITE_CONFIG || { showFilmScreen: true };
  const MEDIA = window.NIMES_MEDIA || null;
  if (!ART || !MONUMENTS.length) return;

  function syncEffDpr() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    document.documentElement.style.setProperty("--eff-dpr", String(dpr));
  }
  syncEffDpr();

  function srcsetOf(variants) {
    if (!Array.isArray(variants) || !variants.length) return "";
    return variants.map((v) => `${v.src} ${v.w}w`).join(", ");
  }

  function phonePool(variants) {
    if (!Array.isArray(variants) || !variants.length) return [];
    const sub = variants.filter((v) => v.w <= 1600);
    return sub.length ? sub : [variants[variants.length - 1]];
  }

  function pickVariant(variants, targetCssW, isPhone) {
    if (!Array.isArray(variants) || !variants.length) return "";
    const pool = isPhone ? phonePool(variants) : variants;
    const dpr = isPhone ? Math.min(window.devicePixelRatio || 1, 3) : Math.min(window.devicePixelRatio || 1, 2);
    const need = Math.round(Math.max(320, targetCssW) * dpr);
    const asc = pool.slice().sort((a, b) => a.w - b.w);
    const hit = asc.find((v) => v.w >= need);
    return (hit || asc[asc.length - 1]).src;
  }

  function pickHeroForViewport(mon) {
    const hm = MEDIA && MEDIA.heroes && MEDIA.heroes[mon.id];
    const isMob = window.innerWidth <= 820;
    if (!hm) return { src: mon.img, pos: isMob ? mon.heroPosMob : mon.heroPos };
    if (isMob && hm.mob && hm.mob.variants && hm.mob.variants.length) {
      return {
        src: pickVariant(hm.mob.variants, window.innerWidth, true),
        pos: mon.heroPosMob,
      };
    }
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const ar = (hm.w && hm.h) ? (hm.w / hm.h) : 1.6;
    const coverCssW = Math.max(vw, Math.round(vh * ar));
    return {
      src: pickVariant(hm.variants, coverCssW, isMob),
      pos: isMob ? mon.heroPosMob : mon.heroPos,
    };
  }

  function applyOpeningPictures() {
    const op = MEDIA && MEDIA.opening;
    if (!op || !op.variants || !op.variants.length) return;
    const deskSrcset = srcsetOf(op.variants);
    const mobSrcset = op.mob && op.mob.variants ? srcsetOf(op.mob.variants) : srcsetOf(phonePool(op.variants));
    const deskSizes = "(min-aspect-ratio: 5 / 3) 100vw, 167vh";

    ["openingPicture", "stillArtPicture", "stillArenesPicture"].forEach((pid) => {
      const pic = document.getElementById(pid);
      if (!pic) return;
      const img = pic.querySelector("img");
      if (!img) return;
      if (mobSrcset) {
        let srcEl = pic.querySelector("source");
        if (!srcEl) {
          srcEl = document.createElement("source");
          pic.insertBefore(srcEl, img);
        }
        srcEl.media = "(max-aspect-ratio: 1 / 1)";
        srcEl.srcset = mobSrcset;
        srcEl.sizes = "100vw";
      }
      img.width = op.w;
      img.height = op.h;
      img.sizes = deskSizes;
      img.srcset = deskSrcset;
      img.src = op.img;
    });
  }
  applyOpeningPictures();

  const qs = new URLSearchParams(window.location.search);
  const showFilm = qs.get("film") === "0" ? false : CFG.showFilmScreen !== false;
  if (!showFilm) {
    const filmEl = document.getElementById("film");
    const archSection = document.getElementById("archives");
    if (filmEl) filmEl.remove();
    if (archSection) archSection.classList.add("no-film");
  }

  const forceReduced = qs.get("reduced") === "1";
  if (forceReduced) document.documentElement.classList.add("force-reduced-motion");
  const reducedQuery = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  function isReduced() {
    return forceReduced || Boolean(reducedQuery && reducedQuery.matches);
  }

  const runway = document.getElementById("scrollRunway");
  const sceneSheet = document.getElementById("sceneSheet");
  const sheetSvg = document.getElementById("sheetSvg");
  const hintWrap = document.getElementById("hintWrap");
  const skyTitleWrap = document.getElementById("skyTitleWrap");
  const arenesPhoto = document.querySelector(".scene-arenes .arenes-photo");
  const stillSheetSvg = document.getElementById("stillSheetSvg");
  const stillSkyTitleWrap = document.getElementById("stillSkyTitleWrap");

  sheetSvg.innerHTML = ART.sheetInner;
  stillSheetSvg.innerHTML = ART.sheetInner;

  const skyMarkup = `<svg class="sky-title-svg" viewBox="${ART.skyTitleViewBox}" preserveAspectRatio="xMidYMin meet" role="img" aria-label="Nîmes en l’an 150, reconstitution en 3D">${ART.skyTitleInner}</svg>`;
  skyTitleWrap.innerHTML = skyMarkup;
  stillSkyTitleWrap.innerHTML = skyMarkup;

  hintWrap.innerHTML = `
    <svg class="hint-svg hint-desk-svg" id="hintSvg" preserveAspectRatio="none" aria-hidden="true">${ART.hintInner}</svg>
    <svg class="hint-mob-svg" viewBox="986 671 184 27" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${ART.hintInner}</svg>`;
  const hintSvg = document.getElementById("hintSvg");
  const wordGroups = [sheetSvg.querySelector(".art-word"), stillSheetSvg.querySelector(".art-word")];

  const MID_X = ART.midArch.cx;
  const MID_Y = 598.0;
  let baseVB = { x: 0, y: 0, w: 1200, h: 720 };
  let maxScale = 44;

  function computeLayout() {
    const vw = Math.max(1, window.innerWidth);
    const vh = Math.max(1, window.innerHeight);
    const aspect = vw / vh;
    const isPortrait = aspect < 1;
    document.documentElement.classList.toggle("is-portrait-open", isPortrait);

    const wordTf = isPortrait ? "translate(600 410) scale(1.272727) translate(-600 -388)" : "";
    wordGroups.forEach((g) => {
      if (!g) return;
      if (wordTf) g.setAttribute("transform", wordTf);
      else g.removeAttribute("transform");
    });

    if (!isPortrait) {
      if (aspect >= 1200 / 720) {
        const h = 720, w = h * aspect;
        baseVB = { x: 600 - w / 2, y: 0, w, h };
      } else {
        const w = 1224, h = w / aspect;
        baseVB = { x: -12, y: 360 - h / 2, w, h };
      }
    } else {
      const w = 1200, h = w / aspect;
      baseVB = { x: 0, y: 352.25 - h * 0.47, w, h };
    }
    maxScale = Math.max(baseVB.w / 44, baseVB.h / 46) * 1.18;
    const baseStr = `${baseVB.x.toFixed(1)} ${baseVB.y.toFixed(1)} ${baseVB.w.toFixed(1)} ${baseVB.h.toFixed(1)}`;
    stillSheetSvg.setAttribute("viewBox", baseStr);
    hintSvg.setAttribute("viewBox", baseStr);
  }

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function smoothstep(a, b, x) { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }

  function renderArchProgress(p) {
    p = clamp01(p);
    hintWrap.style.opacity = (1 - smoothstep(0.015, 0.075, p)).toFixed(3);
    if (p < 0.475) {
      sceneSheet.style.visibility = "visible";
      const zt = clamp01((p - 0.02) / 0.445);
      const scale = zt <= 0 ? 1 : Math.pow(maxScale, Math.pow(zt, 1.08));
      const w = baseVB.w / scale;
      const h = baseVB.h / scale;
      const x = MID_X - (MID_X - baseVB.x) / scale;
      const y = MID_Y - (MID_Y - baseVB.y) / scale;
      sheetSvg.setAttribute("viewBox", `${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}`);
      if (arenesPhoto) {
        if (window.innerWidth < window.innerHeight) {
          const phScale = 1 + 0.38 * (1 - smoothstep(0.02, 0.44, p));
          arenesPhoto.style.transformOrigin = "center bottom";
          arenesPhoto.style.transform = phScale > 1.001 ? `scale(${phScale.toFixed(3)})` : "";
        } else {
          arenesPhoto.style.transform = "";
        }
      }
    } else {
      sceneSheet.style.visibility = "hidden";
      if (arenesPhoto) arenesPhoto.style.transform = "";
    }
  }

  function readRunwayProgress() {
    const travel = Math.max(1, runway.offsetHeight - window.innerHeight);
    return clamp01(window.scrollY / travel);
  }

  let rafPending = false;
  function onScroll() {
    if (isReduced()) return;
    if (rafPending) return;
    rafPending = true;
    window.requestAnimationFrame(() => {
      rafPending = false;
      renderArchProgress(readRunwayProgress());
    });
  }

  const archivesStage = document.getElementById("archivesStage");
  const archGrid = document.getElementById("archGrid");
  let activePortal = null;
  let animRaf = null;
  const preloadedHeroes = new Set();

  function preloadHero(mon) {
    const picked = pickHeroForViewport(mon);
    if (!picked.src || preloadedHeroes.has(picked.src)) return;
    preloadedHeroes.add(picked.src);
    const im = new Image();
    im.src = picked.src;
  }

  function bezierEase(t) {
    const p1x = 0.6, p1y = 0.0, p2x = 0.2, p2y = 1.0;
    const sampleX = (u) => ((3 * p1x - 3 * p2x + 1) * u + (3 * p2x - 6 * p1x)) * u * u + 3 * p1x * u;
    const sampleY = (u) => ((3 * p1y - 3 * p2y + 1) * u + (3 * p2y - 6 * p1y)) * u * u + 3 * p1y * u;
    let lo = 0, hi = 1, u = t;
    for (let i = 0; i < 12; i++) {
      u = (lo + hi) * 0.5;
      if (sampleX(u) < t) lo = u;
      else hi = u;
    }
    return sampleY(u);
  }

  function clearPortal() {
    if (animRaf) { cancelAnimationFrame(animRaf); animRaf = null; }
    if (activePortal) { activePortal.remove(); activePortal = null; }
    archivesStage.style.opacity = "";
    archivesStage.style.transform = "";
    archivesStage.style.transformOrigin = "";
  }

  function archImgHtml(m) {
    const hm = MEDIA && MEDIA.heroes && MEDIA.heroes[m.id];
    const arch = hm && hm.arch && hm.arch.variants && hm.arch.variants.length ? hm.arch : null;
    if (arch) {
      return `<img src="${arch.img}" srcset="${srcsetOf(arch.variants)}" sizes="(max-width: 820px) calc(100vw - 40px), 46vh" width="${arch.w}" height="${arch.h}" loading="lazy" decoding="async" alt="${m.name}, ${m.mediaLabel}" style="object-position:${m.archPos}">`;
    }
    const w = (hm && hm.w) || 1600;
    const h = (hm && hm.h) || 1000;
    return `<img src="${m.img}" width="${w}" height="${h}" loading="lazy" decoding="async" alt="${m.name}, ${m.mediaLabel}" style="object-position:${m.archPos}">`;
  }

  function renderArches() {
    archGrid.innerHTML = MONUMENTS.map((m, idx) => `
      <a class="arch-item" href="${m.file}" data-idx="${idx}" role="listitem">
        <span class="arch-win">
          ${archImgHtml(m)}
        </span>
        <span class="arch-name">${m.name}</span>
        <span class="arch-kind">${m.mediaLabel}</span>
      </a>
    `).join("");

    archGrid.querySelectorAll(".arch-item").forEach((link) => {
      const idx = Number(link.getAttribute("data-idx"));
      const mon = MONUMENTS[idx];
      link.addEventListener("pointerenter", () => preloadHero(mon));
      link.addEventListener("focus", () => preloadHero(mon));
      link.addEventListener("click", (e) => {
        if (isReduced() || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
          return;
        }
        e.preventDefault();
        launchArchZoom(link, mon);
      });
    });
  }

  function createPortalState(link, mon) {
    clearPortal();
    const win = link.querySelector(".arch-win");
    const winImg = win ? win.querySelector("img") : null;
    const r = win.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const picked = pickHeroForViewport(mon);
    const baseSrc = (winImg && winImg.currentSrc) || picked.src;
    const eraText = mon.is3d ? "en l’an 150" : mon.mediaLabel;

    const portal = document.createElement("div");
    portal.className = "arch-portal";
    const lowerHasAccent = /[àâäéèêëîïôöùûü]/i.test(mon.heroLine2 || "");
    portal.innerHTML = `
      <img class="arch-portal-base" src="${baseSrc}" alt="" style="object-position:${picked.pos}">
      <img class="arch-portal-hero" src="${picked.src}" alt="" style="object-position:${picked.pos}">
      <div class="mon-hero-title tone-${mon.titleTone} align-${mon.titleAlign}${mon.mobAlign === "right" ? " mob-align-right" : ""}"
           style="--word-desk:${mon.deskWordSize};--word-mob:${mon.mobWordSize};opacity:0">
        ${mon.heroLine1 ? `<span class="mon-line-1">${mon.heroLine1}</span>` : ""}
        <span class="mon-line-2${mon.heroLine1 ? (lowerHasAccent ? " has-lower-accent" : "") : " is-single-line"}">${mon.heroLine2}</span>
        <span class="mon-era">${eraText}</span>
      </div>`;
    document.body.appendChild(portal);
    activePortal = portal;

    const stageRect = archivesStage.getBoundingClientRect();
    const ox = r.left + r.width / 2 - stageRect.left;
    const oy = r.top + r.height * 0.55 - stageRect.top;
    archivesStage.style.transformOrigin = `${ox.toFixed(1)}px ${oy.toFixed(1)}px`;

    return {
      portal,
      titleEl: portal.querySelector(".mon-hero-title"),
      vw,
      vh,
      top: Math.max(0, r.top),
      right: Math.max(0, vw - r.right),
      bottom: Math.max(0, vh - r.bottom),
      left: Math.max(0, r.left),
    };
  }

  function applyPortalFrame(st, rawT) {
    const t = clamp01(rawT);
    const e = bezierEase(t);

    const bgOp = clamp01(1 - t / 0.33);
    archivesStage.style.opacity = bgOp.toFixed(3);
    archivesStage.style.transform = `scale(${(1 + 0.55 * e).toFixed(3)})`;

    const curT = st.top * (1 - e);
    const curR = st.right * (1 - e);
    const curB = st.bottom * (1 - e);
    const curL = st.left * (1 - e);
    const curW = Math.max(1, st.vw - curL - curR);
    const curH = Math.max(1, st.vh - curT - curB);

    const squareK = t <= 0.90 ? 1 : clamp01(1 - (t - 0.90) / 0.10);
    const rad = Math.min(curW * 0.5, curH * 0.88) * squareK;

    st.portal.style.clipPath = `inset(${curT.toFixed(1)}px ${curR.toFixed(1)}px ${curB.toFixed(1)}px ${curL.toFixed(1)}px round ${rad.toFixed(1)}px ${rad.toFixed(1)}px 0px 0px)`;

    if (st.titleEl) {
      const titleOp = clamp01((t - 0.72) / 0.24);
      st.titleEl.style.opacity = titleOp.toFixed(3);
    }
  }

  function launchArchZoom(link, mon) {
    const st = createPortalState(link, mon);
    const duration = 1100;
    const start = performance.now();

    function step(now) {
      const t = clamp01((now - start) / duration);
      applyPortalFrame(st, t);
      if (t < 1) {
        animRaf = requestAnimationFrame(step);
      } else {
        animRaf = null;
        window.location.href = mon.file;
      }
    }
    applyPortalFrame(st, 0);
    animRaf = requestAnimationFrame(step);
  }

  window.previewArchAt = function (idx, progress) {
    const link = archGrid.querySelector(`.arch-item[data-idx="${idx}"]`);
    const mon = MONUMENTS[idx];
    if (!link || !mon) return;
    const st = createPortalState(link, mon);
    applyPortalFrame(st, Number(progress));
  };
  window.clearArchPreview = clearPortal;

  window.addEventListener("pageshow", clearPortal);

  computeLayout();
  renderArches();
  if (!isReduced()) renderArchProgress(readRunwayProgress());

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => {
    syncEffDpr();
    computeLayout();
    if (!isReduced()) renderArchProgress(readRunwayProgress());
  });
})();
