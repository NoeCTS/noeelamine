(function () {
  "use strict";

  const TEXTS = window.NIMES_TEXTS || null;
  const htmlLang = (document.documentElement.getAttribute("lang") || "fr").toLowerCase();
  const isEn = htmlLang.startsWith("en");
  const base = isEn ? "../" : "";

  const stats = {
    unmatchedDocs: [],
    unmatchedShots: [],
    unmatchedDrawings: [],
    unmatchedSources: [],
    unmatchedGrangent: [],
  };

  function asset(path) {
    if (!path || !base) return path;
    const s = String(path);
    if (s.startsWith("http://") || s.startsWith("https://") || s.startsWith("/") || s.startsWith("../") || s.startsWith("data:")) {
      return s;
    }
    return base + s;
  }

  function rewriteVariants(variants) {
    if (!Array.isArray(variants) || !base) return;
    variants.forEach((v) => {
      if (v && v.src) v.src = asset(v.src);
    });
  }

  function normAssetStem(s) {
    return String(s || "")
      .replace(/^\.\.\//, "")
      .replace(/\.(webp|jpe?g|png)$/i, "")
      .replace(/_w\d+$/i, "");
  }

  // 1. Overlay translated texts onto shared data objects
  if (TEXTS) {
    if (window.NIMES_OPENING_ART && TEXTS.openingSvg) {
      const ov = TEXTS.openingSvg;
      if (ov.skyTitleViewBox) window.NIMES_OPENING_ART.skyTitleViewBox = ov.skyTitleViewBox;
      if (ov.skyTitleInner) window.NIMES_OPENING_ART.skyTitleInner = ov.skyTitleInner;
      if (ov.hintInner) window.NIMES_OPENING_ART.hintInner = ov.hintInner;
      if (ov.hintMobViewBox) window.NIMES_OPENING_ART.hintMobViewBox = ov.hintMobViewBox;
    }

    if (Array.isArray(window.NIMES_MONUMENTS) && TEXTS.monuments) {
      window.NIMES_MONUMENTS.forEach((m) => {
        const tm = TEXTS.monuments[m.id];
        if (!tm) return;
        m.name = tm.name;
        m.subtitle = tm.subtitle || "";
        m.heroLine1 = tm.heroLine1;
        m.heroLine2 = tm.heroLine2;
        m.mediaLabel = tm.mediaLabel;
        if (Array.isArray(tm.history)) m.history = tm.history;
        if (Array.isArray(m.docs) && tm.docs) {
          const docsByStem = {};
          Object.keys(tm.docs).forEach((k) => {
            docsByStem[normAssetStem(k)] = tm.docs[k];
          });
          const docsByTitle = tm.docsByTitle || {};
          m.docs.forEach((d) => {
            const td =
              tm.docs[d.img] ||
              docsByStem[normAssetStem(d.img)] ||
              docsByTitle[d.title];
            if (!td) {
              stats.unmatchedDocs.push(`${m.id}:${d.img}|${d.title}`);
              return;
            }
            d.year = td.year;
            d.author = td.author;
            d.title = td.title;
            d.licence = td.licence;
          });
        }
      });
    }

    if (window.NIMES_SHOTS && (TEXTS.shots || TEXTS.shotsByTitle)) {
      const shotsByStem = {};
      if (TEXTS.shots) {
        Object.keys(TEXTS.shots).forEach((k) => {
          shotsByStem[normAssetStem(k)] = TEXTS.shots[k];
        });
      }
      Object.keys(window.NIMES_SHOTS).forEach((mid) => {
        const rows = window.NIMES_SHOTS[mid];
        if (!Array.isArray(rows)) return;
        rows.forEach((row) => {
          row.forEach((s) => {
            if (!s) return;
            if (TEXTS.shots && s.img && Object.prototype.hasOwnProperty.call(TEXTS.shots, s.img)) {
              s.title = TEXTS.shots[s.img];
            } else if (s.img && Object.prototype.hasOwnProperty.call(shotsByStem, normAssetStem(s.img))) {
              s.title = shotsByStem[normAssetStem(s.img)];
            } else if (TEXTS.shotsByTitle && s.title && Object.prototype.hasOwnProperty.call(TEXTS.shotsByTitle, s.title)) {
              s.title = TEXTS.shotsByTitle[s.title];
            } else {
              stats.unmatchedShots.push(`${mid}:${s.img}|${s.title}`);
            }
          });
        });
      });
    }

    if (TEXTS.ui && TEXTS.ui.drawingsNote) {
      window.NIMES_DRAWINGS_NOTE = TEXTS.ui.drawingsNote;
    }

    if (Array.isArray(window.NIMES_DRAWINGS) && TEXTS.drawings) {
      window.NIMES_DRAWINGS.forEach((d) => {
        const td = TEXTS.drawings[d.id];
        if (!td) {
          stats.unmatchedDrawings.push(d.id);
          return;
        }
        d.folderLabel = td.folderLabel;
        d.title = td.title;
        d.caption = td.caption;
        d.learned = td.learned;
        d.basis = td.basis;
        if (Array.isArray(d.credits) && Array.isArray(td.credits)) {
          d.credits.forEach((c, idx) => {
            const tc = td.credits[idx];
            if (!tc) return;
            c.author = tc.author;
            c.licence = tc.licence;
          });
        }
      });
    }

    if (window.NIMES_SOURCES_DATA && TEXTS.grangent && TEXTS.sources) {
      const gg = window.NIMES_SOURCES_DATA.grangentGroup;
      if (gg && TEXTS.grangent.group) {
        gg.t = TEXTS.grangent.group.t;
        gg.a = TEXTS.grangent.group.a;
        gg.y = TEXTS.grangent.group.y;
        gg.l = TEXTS.grangent.group.l;
      }
      if (gg && Array.isArray(gg.children) && Array.isArray(TEXTS.grangent.children)) {
        gg.children.forEach((ch, idx) => {
          const tch = TEXTS.grangent.children[idx];
          if (!tch) {
            stats.unmatchedGrangent.push(`${idx}:${ch.t}`);
            return;
          }
          ch.t = tch.t;
          ch.a = tch.a;
          ch.y = tch.y;
          ch.l = tch.l;
        });
      }
      const entries = window.NIMES_SOURCES_DATA.entries;
      const byFr = TEXTS.sourcesByFr || {};
      const byFrTitle = {};
      Object.keys(byFr).forEach((k) => {
        const titlePart = k.split("|")[0];
        if (!Object.prototype.hasOwnProperty.call(byFrTitle, titlePart)) {
          byFrTitle[titlePart] = byFr[k];
        }
      });
      if (Array.isArray(entries)) {
        entries.forEach((e, idx) => {
          const key = `${e.t}|${e.a}|${e.y}`;
          const te =
            byFr[key] ||
            byFrTitle[e.t] ||
            (Array.isArray(TEXTS.sources) && entries.length === TEXTS.sources.length ? TEXTS.sources[idx] : null);
          if (!te) {
            stats.unmatchedSources.push(`${idx}:${e.t}`);
            return;
          }
          e.t = te.t;
          e.a = te.a;
          e.y = te.y;
          e.l = te.l;
        });
      }
    }
  }

  // 2. Prefix relative asset URLs when serving from /nimes/en/
  if (base) {
    if (Array.isArray(window.NIMES_MONUMENTS)) {
      window.NIMES_MONUMENTS.forEach((m) => {
        if (m.img) m.img = asset(m.img);
        if (Array.isArray(m.docs)) {
          m.docs.forEach((d) => {
            if (d.img) d.img = asset(d.img);
          });
        }
      });
    }

    if (window.NIMES_SHOTS) {
      Object.keys(window.NIMES_SHOTS).forEach((mid) => {
        const rows = window.NIMES_SHOTS[mid];
        if (!Array.isArray(rows)) return;
        rows.forEach((row) => {
          row.forEach((s) => {
            if (!s) return;
            if (s.img) s.img = asset(s.img);
            rewriteVariants(s.variants);
            if (s.now) {
              if (s.now.img) s.now.img = asset(s.now.img);
              rewriteVariants(s.now.variants);
            }
          });
        });
      });
    }

    if (Array.isArray(window.NIMES_DRAWINGS)) {
      window.NIMES_DRAWINGS.forEach((d) => {
        if (d.img) d.img = asset(d.img);
        rewriteVariants(d.variants);
      });
    }

    if (window.NIMES_MEDIA) {
      const M = window.NIMES_MEDIA;
      if (M.opening) {
        if (M.opening.img) M.opening.img = asset(M.opening.img);
        rewriteVariants(M.opening.variants);
        if (M.opening.mob) {
          if (M.opening.mob.img) M.opening.mob.img = asset(M.opening.mob.img);
          rewriteVariants(M.opening.mob.variants);
        }
      }
      if (M.heroes) {
        Object.keys(M.heroes).forEach((k) => {
          const h = M.heroes[k];
          if (!h) return;
          if (h.img) h.img = asset(h.img);
          rewriteVariants(h.variants);
          if (h.mob) {
            if (h.mob.img) h.mob.img = asset(h.mob.img);
            rewriteVariants(h.mob.variants);
          }
          if (h.arch) {
            if (h.arch.img) h.arch.img = asset(h.arch.img);
            rewriteVariants(h.arch.variants);
          }
        });
      }
      if (M.docs) {
        Object.keys(M.docs).forEach((k) => {
          const d = M.docs[k];
          if (!d) return;
          if (d.img) d.img = asset(d.img);
          rewriteVariants(d.variants);
        });
      }
    }
  }

  function t(key, vars) {
    const ui = (TEXTS && TEXTS.ui) || {};
    let val = Object.prototype.hasOwnProperty.call(ui, key) ? ui[key] : "";
    if (vars && typeof val === "string") {
      Object.keys(vars).forEach((vk) => {
        val = val.replace(new RegExp("\\{" + vk + "\\}", "g"), String(vars[vk]));
      });
    }
    return val;
  }

  function escHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fmtOrdinals(s) {
    const escaped = escHtml(s);
    if (isEn) return escaped;
    return escaped.replace(/\b(XIX|[0-9]+)e\b/g, "$1<sup>e</sup>");
  }

  function syncLangSwitch(overrideSearch) {
    const links = document.querySelectorAll(".lang-switch a[data-lang-base]");
    if (!links.length) return;
    const search = typeof overrideSearch === "string" ? overrideSearch : window.location.search;
    const hash = window.location.hash || "";
    links.forEach((a) => {
      const targetBase = a.getAttribute("data-lang-base");
      if (!targetBase) return;
      a.setAttribute("href", targetBase + search + hash);
    });
  }

  function renderLangSwitchHtml(pageFile, toneClass) {
    const otherHref = isEn ? `../${pageFile}` : `en/${pageFile}`;
    const navLabel = t("langSwitchLabel") || (isEn ? "Language" : "Langue");
    const otherLabel = t("langSwitchOtherLabel") || (isEn ? "Français" : "English");
    const cls = toneClass ? `lang-switch ${toneClass}` : "lang-switch";
    if (isEn) {
      return `<nav class="${cls}" aria-label="${escHtml(navLabel)}"><a class="lang-link" href="${otherHref}" data-lang-base="${otherHref}" hreflang="fr" lang="fr" aria-label="${escHtml(otherLabel)}">fr</a><span class="lang-sep" aria-hidden="true">/</span><span class="lang-current" aria-current="page">en</span></nav>`;
    }
    return `<nav class="${cls}" aria-label="${escHtml(navLabel)}"><span class="lang-current" aria-current="page">fr</span><span class="lang-sep" aria-hidden="true">/</span><a class="lang-link" href="${otherHref}" data-lang-base="${otherHref}" hreflang="en" lang="en" aria-label="${escHtml(otherLabel)}">en</a></nav>`;
  }

  window.addEventListener("hashchange", () => syncLangSwitch());
  document.addEventListener("DOMContentLoaded", () => syncLangSwitch());

  window.NIMES_I18N = {
    lang: isEn ? "en" : "fr",
    isEn,
    base,
    asset,
    t,
    fmtOrdinals,
    syncLangSwitch,
    renderLangSwitchHtml,
    texts: TEXTS,
    stats,
  };
})();
