(function () {
  "use strict";

  const ARRIVE_KEY = "nimes_arch_arrive";
  const ORIGIN_KEY = "nimes_arch_origin";
  const RETURN_KEY = "nimes_arch_return";
  const FORWARD_MS = 1000;
  const REVERSE_MS = 700;
  const TITLE_OUT_MS = 150;
  const MAX_WAIT_MS = 2500;

  let activeRun = null;

  function inout(x) {
    const t = x < 0 ? 0 : x > 1 ? 1 : x;
    return t * t * (3 - 2 * t);
  }

  function solve(vw, vh, hole, m) {
    const margin = typeof m === "number" ? m : 1.04;
    const l = hole[0], t = hole[1], a = hole[2], b = hole[3];
    let S = Math.max(1.15, (vw * margin) / Math.max(1, a));
    let guard = 0;
    while (guard < 4000) {
      guard += 1;
      const r = (S * a) / 2;
      const spring = vh * margin - S * (b - a / 2);
      const ok = spring <= 0 || (spring * spring + (vw / 2) * (vw / 2) <= (r * 0.985) * (r * 0.985));
      if (ok) break;
      S *= 1.004;
    }
    const cx = (vw / 2 - S * (l + a / 2)) / (1 - S);
    const cy = (vh * margin - S * (t + b)) / (1 - S);
    return { S, cx, cy };
  }

  function fit(box, ar, pos) {
    const x = box[0], y = box[1], w = box[2], h = box[3];
    const H = Math.max(h, w / ar);
    const W = H * ar;
    return [x + pos[0] * (w - W), y + pos[1] * (h - H), W, H];
  }

  function parsePos(str) {
    const parts = String(str || "50% 50%").trim().split(/\s+/);
    const parseOne = (tok, fallback) => {
      if (!tok) return fallback;
      if (tok === "left" || tok === "top") return 0;
      if (tok === "center") return 0.5;
      if (tok === "right" || tok === "bottom") return 1;
      const n = parseFloat(tok);
      return Number.isFinite(n) ? n / 100 : fallback;
    };
    return [parseOne(parts[0], 0.5), parseOne(parts[1], 0.5)];
  }

  function computeFrame(p, vw, vh, hole, ar, pa, ph, lead, hoverScale, solved) {
    const S = solved.S, cx = solved.cx, cy = solved.cy;
    const s = Math.pow(S, inout(p));
    const l = hole[0], t = hole[1], a = hole[2], b = hole[3];
    const L = cx + s * (l - cx);
    const T = cy + s * (t - cy);
    const A = s * a;
    const Bh = s * b;

    let P0 = fit(hole, ar, pa);
    if (hoverScale && hoverScale > 1.0001) {
      const mcx = l + a / 2;
      const mcy = t + b / 2;
      P0 = [
        mcx + (P0[0] - mcx) * hoverScale,
        mcy + (P0[1] - mcy) * hoverScale,
        P0[2] * hoverScale,
        P0[3] * hoverScale,
      ];
    }
    const P1 = fit([0, 0, vw, vh], ar, ph);
    const q = inout(p / lead);
    const P = [
      P0[0] + (P1[0] - P0[0]) * q,
      P0[1] + (P1[1] - P0[1]) * q,
      P0[2] + (P1[2] - P0[2]) * q,
      P0[3] + (P1[3] - P0[3]) * q,
    ];
    const f = (l + a / 2 - P0[0]) / P0[2];
    const u = (s - 1) / (S - 1);
    P[0] = L + A / 2 + u * (P1[0] + f * P1[2] - vw / 2) - f * P[2];

    const vx0 = Math.max(0, L);
    const vy0 = Math.max(0, T);
    const vx1 = Math.min(vw, L + A);
    const vy1 = Math.min(vh, T + Bh);
    P[0] = Math.max(Math.min(P[0], vx0), vx1 - P[2]);
    P[1] = Math.max(Math.min(P[1], vy0), vy1 - P[3]);
    return { s, cx, cy, L, T, A, Bh, P };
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

  function readImageAr(im) {
    if (im && im.naturalWidth > 0 && im.naturalHeight > 0) {
      return im.naturalWidth / im.naturalHeight;
    }
    return null;
  }

  function resolveMoveImages(mon) {
    const MEDIA = window.NIMES_MEDIA || null;
    const hm = (MEDIA && MEDIA.heroes && MEDIA.heroes[mon.id]) || null;
    const vw = document.documentElement.clientWidth || window.innerWidth;
    const vh = window.innerHeight;
    const isMob = vw <= 820;

    if (!hm || !Array.isArray(hm.variants) || !hm.variants.length) {
      return {
        masterAr: null,
        moveSrc: mon.img,
        moveCrop: [0, 0, 1, 1],
        destOpenSrc: mon.img,
        archCrop: [0, 0, 1, 1],
      };
    }

    const masterAr = (hm.w > 0 && hm.h > 0) ? (hm.w / hm.h) : null;
    const coverCssW = Math.max(vw, Math.round(vh * (masterAr || (vw / Math.max(1, vh)))));
    const moveSrc = pickVariant(hm.variants, coverCssW, isMob);
    const destOpenSrc = (isMob && hm.mob && Array.isArray(hm.mob.variants) && hm.mob.variants.length)
      ? pickVariant(hm.mob.variants, vw, true)
      : moveSrc;
    const archCrop = (hm.arch && Array.isArray(hm.arch.crop) && hm.arch.crop.length === 4)
      ? hm.arch.crop
      : [0, 0, 1, 1];

    return { masterAr, moveSrc, moveCrop: [0, 0, 1, 1], destOpenSrc, archCrop };
  }

  function preloadDecode(url) {
    if (!url) return Promise.resolve(null);
    const im = new Image();
    im.src = url;
    if (im.complete && im.naturalWidth > 0) {
      if (typeof im.decode === "function") {
        return im.decode().then(() => im).catch(() => im);
      }
      return Promise.resolve(im);
    }
    return new Promise((resolve) => {
      const done = () => resolve(im);
      if (typeof im.decode === "function") {
        im.decode().then(done).catch(() => {
          if (im.complete) done();
          else { im.onload = done; im.onerror = done; }
        });
      } else {
        im.onload = done;
        im.onerror = done;
      }
    });
  }

  function archClipPath(L, T, A, Bh) {
    const x = L - 0.5;
    const y = T - 0.5;
    const w = A + 1.0;
    const h = Bh + 1.0;
    const r = w * 0.5;
    const yr = y + r;
    const yb = y + h;
    const xr = x + w;
    return `path("M ${x.toFixed(2)} ${yb.toFixed(2)} L ${x.toFixed(2)} ${yr.toFixed(2)} A ${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${xr.toFixed(2)} ${yr.toFixed(2)} L ${xr.toFixed(2)} ${yb.toFixed(2)} Z")`;
  }

  function readHoverScale(imgEl) {
    if (!imgEl) return 1;
    try {
      const tf = window.getComputedStyle(imgEl).transform;
      if (!tf || tf === "none") return 1;
      const m = new DOMMatrixReadOnly(tf);
      const sc = Math.hypot(m.a, m.b);
      return Number.isFinite(sc) && sc > 1 ? sc : 1;
    } catch (_) {
      return 1;
    }
  }

  function createSession(opts) {
    const mon = opts.mon;
    const wallEl = opts.wallEl;
    const archWin = opts.archWin;
    const archImg = archWin ? archWin.querySelector("img") : null;
    const vw = document.documentElement.clientWidth || window.innerWidth;
    const vh = window.innerHeight;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const rect = archWin.getBoundingClientRect();
    const hole = [rect.left, rect.top, rect.width, rect.height];
    const solved = solve(vw, vh, hole, 1.04);
    const lead = vw >= vh ? 0.30 : 0.70;
    const isMob = vw <= 820;
    const pa = parsePos(mon.archPos);
    const ph = parsePos(isMob ? mon.heroPosMob : mon.heroPos);
    const hoverScale = opts.useHoverScale ? readHoverScale(archImg) : 1;
    const info = resolveMoveImages(mon);

    const archCurrentSrc = (archImg && (archImg.currentSrc || archImg.getAttribute("src"))) || info.moveSrc;

    const cityLayer = document.createElement("div");
    cityLayer.className = "arch-move-city";
    cityLayer.style.visibility = "hidden";
    const imgEl = document.createElement("img");
    imgEl.className = "arch-move-img";
    imgEl.alt = "";
    imgEl.draggable = false;
    cityLayer.appendChild(imgEl);
    document.body.appendChild(cityLayer);

    const baseW = 1000;
    const baseH = 1000;
    imgEl.style.width = `${baseW}px`;
    imgEl.style.height = `${baseH}px`;

    const probe = new Image();
    probe.src = info.moveSrc;
    let activeCrop = info.moveCrop;
    const moveReady = probe.complete && probe.naturalWidth > 0;
    if (moveReady) {
      imgEl.src = info.moveSrc;
      activeCrop = info.moveCrop;
    } else {
      imgEl.src = archCurrentSrc;
      activeCrop = info.archCrop;
    }

    let ar = (info.masterAr && Number.isFinite(info.masterAr) && info.masterAr > 0)
      ? info.masterAr
      : (readImageAr(probe) || readImageAr(archImg) || readImageAr(imgEl));

    let revealed = false;
    let lastP = 0;

    function ensureRevealed() {
      if (revealed) return;
      revealed = true;
      if (archImg) archImg.style.visibility = "hidden";
      archWin.classList.add("is-arch-moving-hole");
      wallEl.classList.add("is-arch-moving-wall");
      cityLayer.style.visibility = "";
    }

    function applyP(p) {
      lastP = p;
      const effAr = ar || readImageAr(probe) || readImageAr(imgEl) || readImageAr(archImg) || (hole[2] / Math.max(1, hole[3]));
      if (!ar && (readImageAr(probe) || readImageAr(imgEl) || readImageAr(archImg))) {
        ar = readImageAr(probe) || readImageAr(imgEl) || readImageAr(archImg);
      }
      ensureRevealed();
      const fr = computeFrame(p, vw, vh, hole, effAr, pa, ph, lead, hoverScale, solved);
      const tx = fr.cx * (1 - fr.s);
      const ty = (fr.cy + scrollY) * (1 - fr.s);
      wallEl.style.transform = `translate3d(${tx.toFixed(3)}px, ${ty.toFixed(3)}px, 0) scale(${fr.s.toFixed(6)})`;

      cityLayer.style.clipPath = archClipPath(fr.L, fr.T, fr.A, fr.Bh);

      const c = activeCrop;
      const rx = fr.P[0] + c[0] * fr.P[2];
      const ry = fr.P[1] + c[1] * fr.P[3];
      const rw = (c[2] - c[0]) * fr.P[2];
      const rh = (c[3] - c[1]) * fr.P[3];
      imgEl.style.transform = `translate3d(${rx.toFixed(3)}px, ${ry.toFixed(3)}px, 0) scale(${(rw / baseW).toFixed(6)}, ${(rh / baseH).toFixed(6)})`;
      return fr;
    }

    let resolveArDone = null;
    let arTimer = null;
    function finishAr(val) {
      if (!val || !Number.isFinite(val) || val <= 0) return;
      if (!info.masterAr) ar = val;
      if (arTimer) { clearTimeout(arTimer); arTimer = null; }
      if (resolveArDone) {
        const fn = resolveArDone;
        resolveArDone = null;
        fn(ar);
      }
    }

    const arReadyPromise = ar
      ? Promise.resolve(ar)
      : new Promise((resolve) => {
          resolveArDone = resolve;
          const tryResolve = (im) => {
            const got = readImageAr(im) || readImageAr(probe) || readImageAr(imgEl) || readImageAr(archImg);
            if (got) finishAr(got);
          };
          const fallbackAr = () => {
            const got = readImageAr(probe) || readImageAr(imgEl) || readImageAr(archImg) || (hole[2] / Math.max(1, hole[3]));
            finishAr(got);
          };
          probe.addEventListener("load", () => tryResolve(probe), { once: true });
          probe.addEventListener("error", fallbackAr, { once: true });
          imgEl.addEventListener("load", () => tryResolve(imgEl), { once: true });
          imgEl.addEventListener("error", fallbackAr, { once: true });
          if (archImg && !archImg.complete) {
            archImg.addEventListener("load", () => tryResolve(archImg), { once: true });
          }
          arTimer = setTimeout(fallbackAr, MAX_WAIT_MS);
          tryResolve(probe);
        });

    const moveDecodePromise = moveReady
      ? Promise.resolve(probe)
      : preloadDecode(info.moveSrc).then((im) => {
          const got = readImageAr(im) || readImageAr(probe) || readImageAr(imgEl) || readImageAr(archImg);
          if (got && !info.masterAr) finishAr(got);
          if (cityLayer.isConnected) {
            imgEl.src = info.moveSrc;
            activeCrop = info.moveCrop;
            if (revealed) applyP(lastP);
          }
          return im;
        });

    const destDecodePromise = info.destOpenSrc === info.moveSrc
      ? moveDecodePromise
      : Promise.all([moveDecodePromise, preloadDecode(info.destOpenSrc)]);

    function destroy() {
      if (arTimer) { clearTimeout(arTimer); arTimer = null; }
      if (cityLayer.isConnected) cityLayer.remove();
      wallEl.classList.remove("is-arch-moving-wall");
      wallEl.style.transform = "";
      archWin.classList.remove("is-arch-moving-hole");
      if (archImg) archImg.style.visibility = "";
      document.documentElement.classList.remove("is-arch-returning");
    }

    return {
      applyP,
      destroy,
      destDecodePromise,
      arReadyPromise,
      hasAr: () => Boolean(ar),
      getAr: () => ar,
      solved,
      scrollY,
    };
  }

  function cleanup() {
    if (!activeRun) {
      document.documentElement.classList.remove("is-arch-returning");
      return;
    }
    const run = activeRun;
    activeRun = null;
    if (run.raf) cancelAnimationFrame(run.raf);
    if (run.timer) clearTimeout(run.timer);
    if (run.onKey) window.removeEventListener("keydown", run.onKey);
    if (run.session) run.session.destroy();
  }

  function startForward(opts) {
    if (activeRun) return false;
    const mon = opts.mon;
    const session = createSession({
      mon,
      wallEl: opts.wallEl,
      archWin: opts.archWin,
      useHoverScale: true,
    });

    const run = {
      raf: null,
      timer: null,
      session,
      cancelled: false,
      frames: [],
      onKey: null,
    };
    activeRun = run;

    run.onKey = (e) => {
      if (e.key === "Escape") {
        run.cancelled = true;
        cleanup();
      }
    };
    window.addEventListener("keydown", run.onKey);

    let destReady = false;
    let animDone = false;
    let navigated = false;
    let startTs = performance.now();

    function finishNavigation() {
      if (navigated || run.cancelled || activeRun !== run) return;
      navigated = true;
      if (run.timer) { clearTimeout(run.timer); run.timer = null; }
      try {
        sessionStorage.setItem(ARRIVE_KEY, JSON.stringify({
          id: mon.id,
          from: opts.from || "home",
          returnUrl: opts.returnUrl || "index.html",
          scrollY: session.scrollY,
          ts: Date.now(),
        }));
      } catch (_) {}
      if (typeof opts.onComplete === "function") {
        opts.onComplete({ frames: run.frames, elapsed: performance.now() - startTs });
        return;
      }
      window.location.href = mon.file;
    }

    session.destDecodePromise.then(() => {
      destReady = true;
      if (animDone) finishNavigation();
    });

    function begin() {
      if (run.cancelled || activeRun !== run) return;
      startTs = performance.now();

      run.timer = setTimeout(() => {
        if (animDone) finishNavigation();
      }, MAX_WAIT_MS);

      session.applyP(0);
      run.frames.push(0);

      function tick(now) {
        if (run.cancelled || activeRun !== run) return;
        const elapsed = now - startTs;
        const p = Math.min(1, elapsed / FORWARD_MS);
        session.applyP(p);
        run.frames.push(elapsed);
        if (p < 1) {
          run.raf = requestAnimationFrame(tick);
        } else {
          run.raf = null;
          animDone = true;
          if (destReady || elapsed >= MAX_WAIT_MS) {
            finishNavigation();
          }
        }
      }
      run.raf = requestAnimationFrame(tick);
    }

    if (session.hasAr()) {
      begin();
    } else {
      session.arReadyPromise.then(begin);
    }
    return true;
  }

  function startReverse(opts) {
    if (activeRun) cleanup();
    const session = createSession({
      mon: opts.mon,
      wallEl: opts.wallEl,
      archWin: opts.archWin,
      useHoverScale: false,
    });

    const run = {
      raf: null,
      timer: null,
      session,
      cancelled: false,
      frames: [],
      onKey: null,
    };
    activeRun = run;

    run.onKey = (e) => {
      if (e.key === "Escape") {
        run.cancelled = true;
        cleanup();
        if (typeof opts.onDone === "function") opts.onDone();
      }
    };
    window.addEventListener("keydown", run.onKey);

    function begin() {
      if (run.cancelled || activeRun !== run) return;
      session.applyP(1);
      document.documentElement.classList.remove("is-arch-returning");

      const startTs = performance.now();
      function tick(now) {
        if (run.cancelled || activeRun !== run) return;
        const elapsed = now - startTs;
        const p = Math.max(0, 1 - elapsed / REVERSE_MS);
        session.applyP(p);
        run.frames.push(elapsed);
        if (p > 0) {
          run.raf = requestAnimationFrame(tick);
        } else {
          run.raf = null;
          cleanup();
          if (typeof opts.onDone === "function") opts.onDone();
        }
      }
      run.raf = requestAnimationFrame(tick);
    }

    if (session.hasAr()) {
      begin();
    } else {
      session.arReadyPromise.then(begin);
    }
  }

  function previewAt(opts, p) {
    cleanup();
    const session = createSession({
      mon: opts.mon,
      wallEl: opts.wallEl,
      archWin: opts.archWin,
      useHoverScale: Boolean(opts.useHoverScale),
    });
    activeRun = { raf: null, timer: null, session, cancelled: false, frames: [], onKey: null };
    const clamped = Math.max(0, Math.min(1, Number(p)));
    if (session.hasAr()) {
      session.applyP(clamped);
    } else {
      session.arReadyPromise.then(() => {
        if (activeRun && activeRun.session === session) {
          session.applyP(clamped);
        }
      });
    }
    return session;
  }

  function consumeFresh(key, maxAgeMs) {
    try {
      const raw = sessionStorage.getItem(key);
      if (!raw) return null;
      sessionStorage.removeItem(key);
      const data = JSON.parse(raw);
      if (!data || (Date.now() - Number(data.ts || 0)) > (maxAgeMs || 8000)) return null;
      return data;
    } catch (_) {
      return null;
    }
  }

  function readOrigin() {
    try {
      const raw = sessionStorage.getItem(ORIGIN_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function saveOrigin(obj) {
    try {
      if (obj) sessionStorage.setItem(ORIGIN_KEY, JSON.stringify(obj));
      else sessionStorage.removeItem(ORIGIN_KEY);
    } catch (_) {}
  }

  function saveReturn(obj) {
    try {
      sessionStorage.setItem(RETURN_KEY, JSON.stringify(obj));
    } catch (_) {}
  }

  function preloadForMonument(mon) {
    const info = resolveMoveImages(mon);
    preloadDecode(info.moveSrc);
    if (info.destOpenSrc !== info.moveSrc) preloadDecode(info.destOpenSrc);
  }

  window.addEventListener("pageshow", (e) => {
    if (e.persisted) cleanup();
  });

  window.NimesArchMove = {
    FORWARD_MS,
    REVERSE_MS,
    TITLE_OUT_MS,
    solve,
    fit,
    computeFrame,
    preloadForMonument,
    startForward,
    startReverse,
    previewAt,
    cleanup,
    consumeArrive: () => consumeFresh(ARRIVE_KEY, 8000),
    consumeReturn: () => consumeFresh(RETURN_KEY, 8000),
    readOrigin,
    saveOrigin,
    saveReturn,
    isActive: () => Boolean(activeRun),
  };
})();
