(function () {
  "use strict";

  const ART = window.NIMES_OPENING_ART;
  const MONUMENTS = window.NIMES_MONUMENTS || [];
  const CFG = window.NIMES_SITE_CONFIG || { showFilmScreen: true };
  if (!ART || !MONUMENTS.length) return;

  // One-setting film screen toggle (can also be tested with ?film=0)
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

  // ===== 1 & 2. OPENING (Desktop untouched; Fix 1 + stone arches inside belly on portrait phone) =====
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

  // ===== 4. LES ARCHIVES: 5 monument arches with true semicircular 1.1 s arch expansion =====
  const archivesStage = document.getElementById("archivesStage");
  const archGrid = document.getElementById("archGrid");
  let activePortal = null;
  let animRaf = null;

  // Cubic-bezier(0.6, 0, 0.2, 1) solver matching monuments.py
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

  function renderArches() {
    archGrid.innerHTML = MONUMENTS.map((m, idx) => `
      <a class="arch-item" href="${m.file}" data-idx="${idx}" role="listitem">
        <span class="arch-win">
          <img src="${m.img}" alt="${m.name}, ${m.mediaLabel}" style="object-position:${m.archPos}">
        </span>
        <span class="arch-name">${m.name}</span>
        <span class="arch-kind">${m.mediaLabel}</span>
      </a>
    `).join("");

    archGrid.querySelectorAll(".arch-item").forEach((link) => {
      link.addEventListener("click", (e) => {
        if (isReduced() || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
          return;
        }
        e.preventDefault();
        const idx = Number(link.getAttribute("data-idx"));
        launchArchZoom(link, MONUMENTS[idx]);
      });
    });
  }

  function createPortalState(link, mon) {
    clearPortal();
    const win = link.querySelector(".arch-win");
    const r = win.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isMob = vw <= 820;
    const heroPos = isMob ? mon.heroPosMob : mon.heroPos;
    const eraText = mon.is3d ? "en l’an 150" : mon.mediaLabel;

    const portal = document.createElement("div");
    portal.className = "arch-portal";
    const lowerHasAccent = /[àâäéèêëîïôöùûü]/i.test(mon.heroLine2 || "");
    portal.innerHTML = `
      <img src="${mon.img}" alt="" style="object-position:${heroPos}">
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

    // Fade out title and all other arches completely during the first third (t = 0..0.33)
    const bgOp = clamp01(1 - t / 0.33);
    archivesStage.style.opacity = bgOp.toFixed(3);
    archivesStage.style.transform = `scale(${(1 + 0.55 * e).toFixed(3)})`;

    // Expand opening rectangle from arch bounds to full viewport
    const curT = st.top * (1 - e);
    const curR = st.right * (1 - e);
    const curB = st.bottom * (1 - e);
    const curL = st.left * (1 - e);
    const curW = Math.max(1, st.vw - curL - curR);
    const curH = Math.max(1, st.vh - curT - curB);

    // Stay a TRUE semicircular arch (radius = half current width, clamped to height)
    // until the final tenth (t = 0.90..1.00), then square off smoothly to 0.
    const squareK = t <= 0.90 ? 1 : clamp01(1 - (t - 0.90) / 0.10);
    const rad = Math.min(curW * 0.5, curH * 0.88) * squareK;

    st.portal.style.clipPath = `inset(${curT.toFixed(1)}px ${curR.toFixed(1)}px ${curB.toFixed(1)}px ${curL.toFixed(1)}px round ${rad.toFixed(1)}px ${rad.toFixed(1)}px 0px 0px)`;

    // Reveal the monument hero title smoothly near the end of expansion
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

  // Deterministic preview helper for halfway-open arch screenshot
  window.previewArchAt = function (idx, progress) {
    const link = archGrid.querySelector(`.arch-item[data-idx="${idx}"]`);
    const mon = MONUMENTS[idx];
    if (!link || !mon) return;
    const st = createPortalState(link, mon);
    applyPortalFrame(st, Number(progress));
  };
  window.clearArchPreview = clearPortal;

  // Reset portal cleanly when returning via browser Back button (bfcache)
  window.addEventListener("pageshow", clearPortal);

  computeLayout();
  renderArches();
  if (!isReduced()) renderArchProgress(readRunwayProgress());

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => {
    computeLayout();
    if (!isReduced()) renderArchProgress(readRunwayProgress());
  });
})();
