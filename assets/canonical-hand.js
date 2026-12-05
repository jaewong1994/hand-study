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
  }
  function fitGraphs() {
    const layout=getComputedStyle(hand);
    const available=hand.clientWidth-parseFloat(layout.paddingLeft)-parseFloat(layout.paddingRight);
    for (const graph of hand.querySelectorAll(".blk.graph")) {
      graph.style.zoom="1";
      graph.style.marginLeft="0";
      const box=graph.getBoundingClientRect();
      let left=box.left, right=box.right;
      for (const label of graph.querySelectorAll(".glab")) {
        const r=label.getBoundingClientRect();
        left=Math.min(left,r.left);
        right=Math.max(right,r.right);
      }
      const scale=Math.min(1,(available-2)/Math.max(1,right-left));
      graph.style.zoom=String(scale);
      graph.style.marginLeft=Math.max(0,box.left-left)+"px";
    }
  }
  document.fonts.ready.then(() => {
    if (window.EpsilonMathSkin) EpsilonMathSkin.refresh();
    fitGraphs();
    window.CanonicalHandCheck={errors,ready:true};
  });
  window.addEventListener("resize",fitGraphs,{passive:true});
}
