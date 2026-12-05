"use strict";

window.EpsilonMathSkin = (() => {
  const svgNS = "http://www.w3.org/2000/svg";
  const face = /^KaTeX_(Main|Math|AMS|Caligraphic|Fraktur|SansSerif|Script|Size[1-4]|Typewriter)$/;
  const cssRules = ".frac-line, .overline-line, .underline-line";
  const radicalSlot = ".sqrt > .vlist-t > .vlist-r > .vlist > span > .hide-tail";
  const roots = new Map();
  const compactScale = 0.94;

  function ink(host, width, height, path, stroke) {
    let svg = [...host.children].find(node => node.classList.contains("eps-pen-stroke"));
    if (!svg) {
      svg = document.createElementNS(svgNS, "svg");
      svg.setAttribute("class", "eps-pen-stroke");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("preserveAspectRatio", "none");
      const line = document.createElementNS(svgNS, "path");
      line.setAttribute("fill", "none");
      line.setAttribute("stroke", "currentColor");
      line.setAttribute("stroke-linecap", "round");
      line.setAttribute("stroke-linejoin", "round");
      line.setAttribute("vector-effect", "non-scaling-stroke");
      svg.append(line);
      host.append(svg);
    }
    svg.setAttribute("viewBox", "0 0 " + width + " " + height);
    svg.firstElementChild.setAttribute("d", path);
    svg.firstElementChild.setAttribute("stroke-width", stroke);
  }

  function fractionRule(node) {
    const style = getComputedStyle(node);
    const width = parseFloat(style.width);
    if (!(width > 0)) return false;
    const fs = parseFloat(style.fontSize);
    const cap = Math.min(fs * .029, width*.12);
    const h = fs*.065;
    ink(node, width, h, "M" + cap + " " + h*.63
      + " C" + width*.27 + " " + h*.10 + " " + width*.58 + " " + h*.60
      + " " + (width-cap) + " " + h*.32, fs*.052);
    node.classList.add("eps-pen-rule");
    return true;
  }

  function radical(node) {
    const original = [...node.children].find(el => el.tagName.toLowerCase() === "svg" && !el.classList.contains("eps-pen-stroke"));
    if (!original) return false;
    const style = getComputedStyle(node);
    const w = parseFloat(style.width), h = parseFloat(style.height);
    if (!(w > 0 && h > 0)) return false;
    const fs = parseFloat(style.fontSize);
    const pad = Math.min(parseFloat(node.style.minWidth || "0.85") * fs, w * .79);
    const up = fs*.09, right = w-fs*.022;
    ink(node, w, h, "M" + pad*.09 + " " + h*.58 + " Q" + pad*.16 + " " + h*.55
      + " " + pad*.22 + " " + h*.51 + " L" + pad*.44 + " " + h*.86
      + " Q" + pad*.48 + " " + h*.91 + " " + pad*.52 + " " + h*.82
      + " L" + pad*.88 + " " + up + " Q" + w*.60 + " " + up*.67
      + " " + right + " " + up*.85, fs*.065);
    node.classList.add("eps-pen-root");
    return true;
  }

  function layout(container) {
    return {
      rules: [...container.querySelectorAll(cssRules)].filter(fractionRule).length,
      radicals: [...container.querySelectorAll(radicalSlot)].filter(radical).length,
    };
  }

  function sizeRow(container, compact) {
    for (const base of container.querySelectorAll(":scope > .base")) {
      if (!compact) {
        base.classList.remove("eps-pen-compact");
        base.style.removeProperty("--eps-compact-width");
        base.style.removeProperty("--eps-compact-reduction");
        continue;
      }
      const metric = getComputedStyle(base);
      const width = parseFloat(metric.width);
      const em = parseFloat(metric.fontSize);
      if (!(width > 0 && em > 0)) continue;
      // Offset the advance by the same amount as the ink. KaTeX line breaks remain available.
      base.style.setProperty("--eps-compact-width", compactScale);
      base.style.setProperty("--eps-compact-reduction", ((compactScale - 1) * width / em).toFixed(5) + "em");
      base.classList.add("eps-pen-compact");
    }
  }

  function apply(root, {compact = true} = {}) {
    const containers = root.matches?.(".katex-html") ? [root] : [...root.querySelectorAll(".katex-html")];
    const counts = {fonts: 0, rules: 0, radicals: 0};
    for (const container of containers) {
      container.classList.add("epsilon-math-ink");
      const spans = [...container.querySelectorAll("span")];
      for (const leaf of spans) {
        if (leaf.childElementCount || !leaf.textContent.trim()) continue;
        if (leaf.dataset.epsInk) {
          counts.fonts++;
          continue;
        }
        const primary = getComputedStyle(leaf).fontFamily.split(",")[0].trim().replace(/["']/g, "");
        const match = face.exec(primary);
        if (!match) continue; // Text with an explicitly chosen non-math font keeps that face.
        leaf.style.fontFamily = '"EpsilonInk_' + match[1] + '", ' + getComputedStyle(leaf).fontFamily;
        leaf.dataset.epsInk = match[1];
        counts.fonts++;
      }
      const marks = layout(container);
      sizeRow(container, compact);
      counts.rules += marks.rules;
      counts.radicals += marks.radicals;
      roots.set(container, compact);
    }
    return counts;
  }

  function refresh() {
    for (const [container, compact] of roots) {
      if (!container.isConnected) roots.delete(container);
      else {
        layout(container);
        sizeRow(container, compact);
      }
    }
  }

  if (typeof window.addEventListener === "function") {
    window.addEventListener("beforeprint", refresh);
  }

  return {apply, refresh};
})();
