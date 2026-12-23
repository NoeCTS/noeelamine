(function () {
  "use strict";

  const ART = window.NIMES_OPENING_ART;
  const MONUMENTS = window.NIMES_MONUMENTS || [];
  const CFG = window.NIMES_SITE_CONFIG || { showFilmScreen: true };
  const MEDIA = window.NIMES_MEDIA || null;
  const I18N = window.NIMES_I18N || null;
  if (!ART || !MONUMENTS.length) return;
  const t = (k, fallback) => (I18N && I18N.t(k)) || fallback;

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

  const skyAria = t("homeSkyAria", "Nîmes en l’an 150, reconstitution en 3D");
  const skyMarkup = `<svg class="sky-title-svg" viewBox="${ART.skyTitleViewBox}" preserveAspectRatio="xMidYMin meet" role="img" aria-label="${skyAria}">${ART.skyTitleInner}</svg>`;
  skyTitleWrap.innerHTML = skyMarkup;
  stillSkyTitleWrap.innerHTML = skyMarkup;

  const hintMobVB = ART.hintMobViewBox || "986 671 184 27";
  hintWrap.innerHTML = `
    <svg class="hint-svg hint-desk-svg" id="hintSvg" preserveAspectRatio="none" aria-hidden="true">${ART.hintInner}</svg>
    <svg class="hint-mob-svg" viewBox="${hintMobVB}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${ART.hintInner}</svg>`;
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

  const langSwitchEl = document.querySelector(".home-lang-switch");
  const archivesEl = document.getElementById("archives");

  function syncHomeLangTone(p) {
    if (!langSwitchEl) return;
    let useInk = false;
    if (isReduced()) {
      const stillArenes = document.querySelector(".still-arenes");
      if (stillArenes) {
        const r = stillArenes.getBoundingClientRect();
        useInk = r.top <= 40 && r.bottom > 60;
      }
    } else {
      const archTop = archivesEl ? archivesEl.getBoundingClientRect().top : 99999;
      useInk = p >= 0.44 && archTop > 48;
    }
    langSwitchEl.classList.toggle("tone-ink", useInk);
    langSwitchEl.classList.toggle("tone-bone", !useInk);
  }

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
    syncHomeLangTone(p);
  }

  function readRunwayProgress() {
    const travel = Math.max(1, runway.offsetHeight - window.innerHeight);
    return clamp01(window.scrollY / travel);
  }

  let rafPending = false;
  function onScroll() {
    if (rafPending) return;
    rafPending = true;
    window.requestAnimationFrame(() => {
      rafPending = false;
      if (isReduced()) syncHomeLangTone(0);
      else renderArchProgress(readRunwayProgress());
    });
  }

  const wallEl = document.getElementById("top");
  const archGrid = document.getElementById("archGrid");
  const ARCH_MOVE = window.NimesArchMove || null;

  function archImgHtml(m) {
    const hm = MEDIA && MEDIA.heroes && MEDIA.heroes[m.id];
    const arch = hm && hm.arch && hm.arch.variants && hm.arch.variants.length ? hm.arch : null;
    const alt = m.subtitle ? `${m.name}, ${m.subtitle}, ${m.mediaLabel}` : `${m.name}, ${m.mediaLabel}`;
    if (arch) {
      return `<img src="${arch.img}" srcset="${srcsetOf(arch.variants)}" sizes="(max-width: 820px) calc(100vw - 40px), 46vh" width="${arch.w}" height="${arch.h}" loading="lazy" decoding="async" alt="${alt}" style="object-position:${m.archPos}">`;
    }
    const w = (hm && hm.w) || 1600;
    const h = (hm && hm.h) || 1000;
    return `<img src="${m.img}" width="${w}" height="${h}" loading="lazy" decoding="async" alt="${alt}" style="object-position:${m.archPos}">`;
  }

  function renderArches() {
    archGrid.innerHTML = MONUMENTS.map((m, idx) => `
      <a class="arch-item" href="${m.file}" data-idx="${idx}" data-mon-id="${m.id}" role="listitem">
        <span class="arch-win">
          ${archImgHtml(m)}
        </span>
        <span class="arch-name">${m.name}</span>
        ${m.subtitle ? `<span class="arch-sub">${m.subtitle}</span>` : ""}
        <span class="arch-kind">${m.mediaLabel}</span>
      </a>
    `).join("");

    archGrid.querySelectorAll(".arch-item").forEach((link) => {
      const idx = Number(link.getAttribute("data-idx"));
      const mon = MONUMENTS[idx];
      const preload = () => { if (ARCH_MOVE) ARCH_MOVE.preloadForMonument(mon); };
      link.addEventListener("pointerenter", preload);
      link.addEventListener("focus", preload);
      link.addEventListener("click", (e) => {
        if (!ARCH_MOVE || isReduced() || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
          return;
        }
        e.preventDefault();
        if (ARCH_MOVE.isActive()) return;
        const archWin = link.querySelector(".arch-win");
        if (!archWin) { window.location.href = mon.file; return; }
        ARCH_MOVE.startForward({
          mon,
          wallEl,
          archWin,
          from: "home",
          returnUrl: window.location.pathname + window.location.search,
          viaKeyboard: e.detail === 0,
        });
      });
    });
  }

  function maybeRunReturnMove() {
    if (!ARCH_MOVE || isReduced()) {
      if (ARCH_MOVE) ARCH_MOVE.clearHoldBackdrop();
      else document.documentElement.classList.remove("is-arch-returning");
      return;
    }
    const ret = ARCH_MOVE.consumeReturn();
    if (!ret || !ret.id) {
      ARCH_MOVE.clearHoldBackdrop();
      return;
    }
    const mon = MONUMENTS.find((x) => x.id === ret.id);
    const link = archGrid.querySelector(`.arch-item[data-mon-id="${ret.id}"]`);
    const archWin = link ? link.querySelector(".arch-win") : null;
    if (!mon || !link || !archWin) {
      ARCH_MOVE.clearHoldBackdrop();
      return;
    }

    if (ret.from === "home" && typeof ret.scrollY === "number") {
      window.scrollTo(0, ret.scrollY);
    } else {
      link.scrollIntoView({ block: "center" });
    }
    renderArchProgress(readRunwayProgress());

    ARCH_MOVE.startReverse({
      mon,
      wallEl,
      archWin,
      onDone: () => {
        if (!ret.viaKeyboard) {
          link.classList.add("is-silent-focus");
          const clearSilent = () => {
            link.classList.remove("is-silent-focus");
            link.removeEventListener("blur", clearSilent);
            window.removeEventListener("keydown", clearSilent, true);
          };
          link.addEventListener("blur", clearSilent);
          window.addEventListener("keydown", clearSilent, true);
        }
        try {
          link.focus({ preventScroll: true, focusVisible: Boolean(ret.viaKeyboard) });
        } catch (_) {
          link.focus({ preventScroll: true });
        }
      },
    });
  }

  window.previewArchAt = function (idx, progress) {
    if (!ARCH_MOVE) return;
    const link = archGrid.querySelector(`.arch-item[data-idx="${idx}"]`);
    const mon = MONUMENTS[idx];
    const archWin = link ? link.querySelector(".arch-win") : null;
    if (!link || !mon || !archWin) return;
    ARCH_MOVE.previewAt({ mon, wallEl, archWin, useHoverScale: false }, progress);
  };
  window.clearArchPreview = function () {
    if (ARCH_MOVE) ARCH_MOVE.cleanup();
  };

  computeLayout();
  renderArches();
  if (!isReduced()) renderArchProgress(readRunwayProgress());
  else syncHomeLangTone(0);
  if (I18N) I18N.syncLangSwitch();
  maybeRunReturnMove();

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => {
    syncEffDpr();
    computeLayout();
    if (!isReduced()) renderArchProgress(readRunwayProgress());
  });
})();
