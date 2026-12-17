// Layout / a11y probe executed inside the page. Returns plain JSON.
// html/body use `overflow-x: clip`, so page-level horizontal scroll is masked:
// we look for *elements* that extend past the viewport instead of scrollWidth alone.
() => {
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const out = {
    vw, vh,
    docScrollWidth: Math.max(document.documentElement.scrollWidth, document.body ? document.body.scrollWidth : 0),
    overflow: [], clippedText: [], smallTargets: [], tinyText: 0, tinyTextSamples: [],
    unlabeled: [], imgNoAlt: 0, inputsNoLabel: [], h1: [], lang: document.documentElement.lang || "",
  };
  if (!document.body) return out;

  const desc = (el) => {
    let s = el.tagName.toLowerCase();
    if (el.id) s += "#" + el.id;
    const cls = (el.getAttribute("class") || "").split(/\s+/).filter(Boolean).slice(0, 3);
    if (cls.length) s += "." + cls.join(".");
    const t = (el.innerText || el.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 50);
    return t ? `${s} "${t}"` : s;
  };
  const visible = (el, cs) => {
    if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const isSrOnly = (r, cs) => r.width <= 1 && r.height <= 1 || cs.clip === "rect(0px, 0px, 0px, 0px)";
  const clippedByAncestor = (el) => {
    for (let a = el.parentElement; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (/(hidden|clip|auto|scroll)/.test(cs.overflowX) || /(hidden|clip)/.test(cs.overflow)) {
        const r = a.getBoundingClientRect();
        if (r.right <= vw + 1 && r.left >= -1) return true;
      }
    }
    return false;
  };
  const hasContent = (el) =>
    (el.innerText || "").trim().length > 0 ||
    el.querySelector("a,button,input,select,textarea,img,svg[role=img],[role=button]") !== null ||
    /^(A|BUTTON|INPUT|SELECT|TEXTAREA|IMG)$/.test(el.tagName);

  const all = document.body.querySelectorAll("*");
  const offenders = new Set();
  for (const el of all) {
    if (el.closest("[aria-hidden=true]") || el.closest(".maplibregl-map, .leaflet-container")) continue;
    const cs = getComputedStyle(el);
    if (!visible(el, cs)) continue;
    const r = el.getBoundingClientRect();
    if (isSrOnly(r, cs)) continue;
    if ((r.right > vw + 1 || r.left < -1) && cs.pointerEvents !== "none" && hasContent(el) && !clippedByAncestor(el)) {
      // only report outermost offender
      let parentOffends = false;
      for (const o of offenders) if (o.contains(el)) { parentOffends = true; break; }
      if (!parentOffends) {
        offenders.add(el);
        if (out.overflow.length < 12) out.overflow.push({ el: desc(el), left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width), position: cs.position });
      }
    }
    // text clipped inside its own box (no ellipsis, no scroll container)
    if ((cs.overflowX === "hidden" || cs.overflow === "hidden") && cs.textOverflow !== "ellipsis" &&
        el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 1 && !el.classList.contains("sr-only") &&
        [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 2) &&
        out.clippedText.length < 10) {
      out.clippedText.push({ el: desc(el), scrollWidth: el.scrollWidth, clientWidth: el.clientWidth });
    }
    // tiny text
    const direct = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1);
    if (direct && parseFloat(cs.fontSize) < 12) {
      out.tinyText++;
      if (out.tinyTextSamples.length < 6) out.tinyTextSamples.push({ el: desc(el), fontSize: cs.fontSize });
    }
  }

  // interactive targets
  const interactive = document.body.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,[role=button],[role=link],[role=tab],[role=switch],[role=checkbox]');
  for (const el of interactive) {
    if (el.closest("[aria-hidden=true]") || el.closest(".maplibregl-ctrl-attrib")) continue;
    // content of a closed <details> keeps a box under content-visibility but is not reachable
    const closed = el.closest("details:not([open])");
    if (closed && !el.closest("summary")) continue;
    if (el.matches(".leaflet-marker-icon, .maplibregl-marker")) { out.mapMarkers = (out.mapMarkers || 0) + 1; continue; }
    const cs = getComputedStyle(el);
    if (!visible(el, cs)) continue;
    const r = el.getBoundingClientRect();
    if (isSrOnly(r, cs)) continue;
    // inline links inside running text are exempt (WCAG 2.5.8 inline exception)
    const inlineText = el.tagName === "A" && cs.display === "inline" && el.parentElement &&
      [...el.parentElement.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
    // a checkbox/radio wrapped in a <label> gets the label's hit area
    const label = el.closest("label");
    const lr = label ? label.getBoundingClientRect() : null;
    const w = lr ? Math.max(r.width, lr.width) : r.width;
    const h = lr ? Math.max(r.height, lr.height) : r.height;
    if (!inlineText && (w < 24 || h < 24) && out.smallTargets.length < 15) {
      out.smallTargets.push({ el: desc(el), w: Math.round(w), h: Math.round(h) });
    }
    // accessible name
    const name = (el.getAttribute("aria-label") || el.getAttribute("title") || "").trim() ||
      (el.getAttribute("aria-labelledby") ? "ok" : "") ||
      (el.innerText || "").trim() ||
      [...el.querySelectorAll("img[alt]")].map((i) => i.alt).join("").trim() ||
      (el.tagName === "INPUT" ? (el.labels && el.labels.length ? "ok" : el.getAttribute("placeholder") ? "" : "") : "") ||
      (el.value && el.tagName === "INPUT" && /button|submit/.test(el.type) ? el.value : "");
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) {
      const labelled = (el.labels && el.labels.length) || el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || el.getAttribute("title");
      if (!labelled && !/^(submit|button|reset)$/.test(el.type) && out.inputsNoLabel.length < 10) {
        out.inputsNoLabel.push(desc(el) + (el.getAttribute("placeholder") ? ` [placeholder="${el.getAttribute("placeholder")}"]` : ""));
      }
    } else if (!name && out.unlabeled.length < 10) {
      out.unlabeled.push(desc(el) + ` (${Math.round(r.width)}x${Math.round(r.height)})`);
    }
  }
  for (const img of document.images) if (!img.hasAttribute("alt")) out.imgNoAlt++;
  out.h1 = [...document.querySelectorAll("h1")].map((h) => (h.innerText || "").trim().slice(0, 80));
  return out;
}
