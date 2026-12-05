"use strict";

const hand = document.querySelector(".canonical-hand");
const problem = document.querySelector(".canonical-page .problem");
const unsafe = new Set(["\\url","\\href","\\includegraphics","\\htmlStyle","\\htmlData","\\htmlId"]);
const macros = {"\\lim":"\\mathop{\\htmlClass{hs-lim}{\\mathrm{lim}}}\\limits","\\sum":"∑\\limits"};

if (problem && window.renderMathInElement) {
  renderMathInElement(problem,{delimiters:[{left:"\\(",right:"\\)",display:false}],throwOnError:true});
}
if (hand && window.katex) {
  const errors = [];
  for (const item of hand.querySelectorAll(".tex[data-tex]")) {
    try {
      const tex = item.dataset.tex.replace(/(?<!\\)(\\int|\\lim|\\sum)\s*\\(?:no|display)?limits(?![A-Za-z])/g, "$1 ");
      if ([...unsafe].some(command => tex.includes(command))) throw new Error("Unsupported TeX command");
      katex.render(tex,item,{
        throwOnError:true,strict:"ignore",displayMode:false,macros:{...macros},
        trust: ctx => ctx.command==="\\htmlClass" && /^(hs-lim|r-[a-z0-9-]+)$/.test(ctx.class),
      });
    } catch (error) {
      item.classList.add("hand-tex-error");
      item.textContent=item.dataset.tex;
      errors.push(String(error));
    }
  }
  for (const op of hand.querySelectorAll(".katex-html .op-symbol, .katex-html .hs-lim .mathrm")) {
    const kind = {"∫":"int","∑":"sum","lim":"lim"}[op.textContent];
    if (kind) op.dataset.op=kind;
  }
  if (window.EpsilonMathSkin) {
    EpsilonMathSkin.apply(hand);
    document.fonts.ready.then(() => EpsilonMathSkin.refresh());
  }
  window.CanonicalHandCheck={errors,ready:true};
}
