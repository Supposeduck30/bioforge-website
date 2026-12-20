/* BioForge site. Vanilla JS, no dependencies.
   Every number rendered here is taken verbatim from the Innovation Brief (§4–5).
   Sequence visuals are SCHEMATIC: positions/counts are illustrative, never real sequences. */
(function () {
  "use strict";
  document.documentElement.classList.add("js");
  var SVGNS = "http://www.w3.org/2000/svg";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function el(tag, attrs, parent, text) {
    var n = document.createElementNS(SVGNS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* ---------------- Data (Innovation Brief §4, Quantitative performance) ---------------- */
  var DATA = {
    ctx: { name: "Chlorotoxin", evaluated: "3,727", pareto: 114, wtBurden: "4.09%", maxRed: 24.5, leadRed: 20.3, degWt: "3.50", both: "79%", runtime: "4.9 min" },
    plec: { name: "Plectasin", evaluated: "3,901", pareto: 97, wtBurden: "4.51%", maxRed: 27.8, leadRed: 24.7, degWt: "5.25", both: "71%", runtime: "4.6 min" }
  };
  /* Schematic layouts only (illustrative positions). */
  var SCHEMA = {
    ctx: { n: 36, cys: [1, 4, 15, 19, 27, 29, 32, 34], pairs: [[1, 19], [4, 27], [15, 32], [29, 34]], flag: [7, 11, 23], swap: [3, 7, 11, 13, 23, 25] },
    plec: { n: 40, cys: [3, 13, 17, 26, 33, 35], pairs: [[3, 26], [13, 33], [17, 35]], flag: [5, 9, 20, 29], swap: [5, 9, 11, 20, 22, 29, 31] }
  };

  /* ---------------- Nav ---------------- */
  var nav = $(".nav"), toggle = $(".nav__toggle"), links = $("#nav-links");
  window.addEventListener("scroll", function () { nav.classList.toggle("is-scrolled", window.scrollY > 8); }, { passive: true });
  toggle.addEventListener("click", function () {
    var open = links.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "Close" : "Menu";
  });
  links.addEventListener("click", function (e) {
    if (e.target.tagName === "A" && links.classList.contains("is-open")) {
      links.classList.remove("is-open"); toggle.setAttribute("aria-expanded", "false"); toggle.textContent = "Menu";
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && links.classList.contains("is-open")) { toggle.click(); toggle.focus(); }
  });
  if ("IntersectionObserver" in window) {
    var navLinks = $$('.nav__links a[href^="#"]:not(.nav__cta)');
    var map = {};
    navLinks.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && map[en.target.id]) {
          navLinks.forEach(function (a) { a.removeAttribute("aria-current"); });
          map[en.target.id].setAttribute("aria-current", "true");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(map).forEach(function (id) { var s = document.getElementById(id); if (s) spy.observe(s); });

  }

  /* ---------------- 5 of 129 strip ---------------- */
  var tk = $(".ticks129");
  if (tk) { for (var i = 0; i < 129; i++) { var d = document.createElement("i"); if (i < 5) d.className = "on"; tk.appendChild(d); } }

  /* ---------------- Hero: schematic 3D chain (not a real structure or sequence) ---------------- */
  (function hero() {
    var fig = $("#hero-specimen"); if (!fig || !window.BFMol) return;
    var cv = $("canvas", fig), label = $("[data-state-label]", fig);
    var spec = { n: 40, cys: [3, 9, 15, 22, 28, 35], pairs: [[3, 22], [9, 28], [15, 35]], flag: [6, 12, 19, 25, 31], swap: [] };
    var view = BFMol.group().add(cv, BFMol.build(spec, 11, 1.1), { t: 0 });
    var after = false;
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "strand__btn";
    function set(a) {
      after = a;
      fig.classList.toggle("is-after", a);
      label.textContent = a ? "Redesigned sequence" : "Original sequence";
      view.setTarget(a ? 1 : 0);
      btn.textContent = a ? "Show original" : "Show redesign";
      btn.setAttribute("aria-pressed", String(a));
    }
    btn.addEventListener("click", function () { set(!after); });
    label.insertAdjacentElement("afterend", btn);
    set(false);
    if (!reduceMotion && "IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { io.disconnect(); setTimeout(function () { if (!after) set(true); }, 1600); }
      }, { threshold: 0.5 });
      io.observe(fig);
    }
  })();

  /* ---------------- Palette tester (testing only: delete before submission) ---------------- */
  (function () {
    var root = document.documentElement, btns = $$("[data-set-palette]");
    var meta = document.querySelector('meta[name="theme-color"]');
    var INK = { a: "#14251D", b: "#192321" };
    function apply(p) {
      root.setAttribute("data-palette", p);
      btns.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-set-palette") === p)); });
      if (meta) meta.setAttribute("content", INK[p]);
      try { localStorage.setItem("bf-palette", p); } catch (e) {}
    }
    btns.forEach(function (b) { b.addEventListener("click", function () { apply(b.getAttribute("data-set-palette")); }); });
    apply(root.getAttribute("data-palette") || "a");
  })();

  /* ---------------- Generic radiogroup (arrow keys) ---------------- */
  function radiogroup(group, onChange) {
    var radios = $$('[role="radio"]', group);
    function select(r, focus) {
      radios.forEach(function (x) { x.setAttribute("aria-checked", String(x === r)); x.tabIndex = x === r ? 0 : -1; });
      if (focus) r.focus();
      onChange(r);
    }
    radios.forEach(function (r, i) {
      r.tabIndex = r.getAttribute("aria-checked") === "true" ? 0 : -1;
      r.addEventListener("click", function () { select(r); });
      r.addEventListener("keydown", function (e) {
        var k = e.key, n = null;
        if (k === "ArrowRight" || k === "ArrowDown") n = radios[(i + 1) % radios.length];
        if (k === "ArrowLeft" || k === "ArrowUp") n = radios[(i - 1 + radios.length) % radios.length];
        if (n) { e.preventDefault(); select(n, true); }
      });
    });
  }

  /* ---------------- Tabs ---------------- */
  $$("[data-tabs]").forEach(function (tabs) {
    var list = $$('[role="tab"]', tabs);
    function activate(t, focus) {
      list.forEach(function (x) {
        var on = x === t;
        x.setAttribute("aria-selected", String(on)); x.tabIndex = on ? 0 : -1;
        document.getElementById(x.getAttribute("aria-controls")).hidden = !on;
      });
      if (focus) t.focus();
    }
    list.forEach(function (t, i) {
      t.addEventListener("click", function () { activate(t); });
      t.addEventListener("keydown", function (e) {
        var n = null;
        if (e.key === "ArrowRight") n = list[(i + 1) % list.length];
        if (e.key === "ArrowLeft") n = list[(i - 1 + list.length) % list.length];
        if (e.key === "Home") n = list[0];
        if (e.key === "End") n = list[list.length - 1];
        if (n) { e.preventDefault(); activate(n, true); }
      });
    });
    $$('[role="tabpanel"]', tabs).forEach(function (p) { p.tabIndex = 0; });
  });

  /* ---------------- A. Inversion ---------------- */
  (function () {
    var stage = $(".invert__stage"); if (!stage) return;
    var cap = $("[data-caption]", stage), ms = $("[data-microbe-state]", stage), ps = $("[data-peptide-state]", stage);
    var TEXT = {
      conv: "Conventional metabolic engineering modifies a production organism to manufacture a predetermined product more efficiently. The drug is fixed, and the microbe is the variable.",
      bf: "BioForge inverts this: the production organism remains fixed, while the therapeutic peptide itself becomes the optimization variable, so the design accounts for the resources the microbe needs to build it."
    };
    radiogroup($(".invert__switch"), function (r) {
      var m = r.getAttribute("data-mode");
      stage.setAttribute("data-mode", m);
      cap.textContent = TEXT[m];
      ms.textContent = m === "conv" ? "ENGINEERED" : "FIXED";
      ps.textContent = m === "conv" ? "FIXED" : "OPTIMIZED";
    });
  })();

  /* ---------------- B. Before / after (two linked schematic 3D views) ---------------- */
  (function () {
    var cvs = $$("[data-strip]"); if (cvs.length < 2 || !window.BFMol) return;
    var metrics = $("[data-metrics]"), rows = $(".ba__views");
    var state = { t: "ctx" };
    var geoms = { ctx: BFMol.build(SCHEMA.ctx, 5, 1), plec: BFMol.build(SCHEMA.plec, 9, 1) };
    var grp = BFMol.group();
    var views = [grp.add(cvs[0], geoms.ctx, { t: 0 }), grp.add(cvs[1], geoms.ctx, { t: 1 })];
    var legend = document.createElement("p");
    legend.className = "ba__legend"; legend.setAttribute("aria-hidden", "true");
    legend.innerHTML = '<span><i class="k-cys"></i>Cysteine (position locked)</span>' +
      '<span><i class="k-flag"></i>Flagged chemical weak spot</span>' +
      '<span><i class="k-swap"></i>Redesigned residue</span>' +
      '<span><i class="k-bond"></i>Cysteine bond</span>';
    rows.parentNode.insertBefore(legend, rows);

    function render() {
      var d = DATA[state.t];
      views.forEach(function (v) { v.setGeom(geoms[state.t]); });
      cvs[0].setAttribute("aria-label", "Schematic 3D " + d.name + " original: flagged chemical weak spots present. Drag or use arrow keys to rotate.");
      cvs[1].setAttribute("aria-label", "Schematic 3D " + d.name + " lead redesign: no flagged chemical weak spots, cysteine positions unchanged. Drag or use arrow keys to rotate.");
      var m = [
        ["Predicted burden reduction", d.leadRed + "%", "acc", "Lead vs. the original's burden of " + d.wtBurden],
        ["Degradation liability index", d.degWt + " → 0", "acc", "Weighted score of flagged weak spots. 0 means none left"],
        ["Native cysteine positions", "100%", "", "Preserved"],
        ["Best trade-offs (Pareto-optimal)", String(d.pareto), "", "From " + d.evaluated + " evaluated in " + d.runtime]
      ];
      metrics.innerHTML = m.map(function (r) {
        return '<div><dt>' + r[0] + '</dt><dd class="' + r[2] + '">' + r[1] + '<small>' + r[3] + '</small></dd></div>';
      }).join("");
    }
    radiogroup($(".ba .seg"), function (r) { state.t = r.getAttribute("data-target"); render(); });
    render();
  })();

  /* ---------------- C. ATP bars ---------------- */
  (function () {
    var g = $(".bars-atp"); if (!g) return;
    var rows = [["Lysine", 30.3, true], ["Glutamate", 15.3], ["Alanine", 11.7]];
    var x0 = 110, w = 250, max = 32;
    [0, 10, 20, 30].forEach(function (t) {
      var x = x0 + (t / max) * w;
      el("line", { x1: x, x2: x, y1: 8, y2: 168, class: "grid" }, g);
      el("text", { x: x, y: 188, "text-anchor": "middle", class: "axis" }, g, t);
    });
    rows.forEach(function (r, i) {
      var y = 18 + i * 52;
      el("text", { x: 0, y: y + 23 }, g, r[0]);
      el("rect", { x: x0, y: y, width: (r[1] / max) * w, height: 34, class: "bar" + (r[2] ? " bar--hi" : "") }, g);
      el("text", { x: x0 + (r[1] / max) * w + 8, y: y + 25, class: "val" }, g, r[1]);
    });
  })();

  /* ---------------- Results charts ---------------- */
  (function () {
    var s1 = $('[data-chart="burden"]');
    if (s1) {
      var x0 = 120, w = 330, max = 30;
      [0, 10, 20, 30].forEach(function (t) {
        var x = x0 + (t / max) * w;
        el("line", { x1: x, x2: x, y1: 10, y2: 184, class: "c-grid" }, s1);
        el("text", { x: x, y: 204, "text-anchor": "middle", class: "c-axis" }, s1, t + "%");
      });
      ["ctx", "plec"].forEach(function (k, i) {
        var d = DATA[k], y = 22 + i * 86;
        el("text", { x: 0, y: y + 34, class: "c-cat" }, s1, d.name);
        el("rect", { x: x0, y: y, width: (d.maxRed / max) * w, height: 26, class: "c-max" }, s1);
        el("text", { x: x0 + (d.maxRed / max) * w + 8, y: y + 18, class: "c-val" }, s1, d.maxRed + "%");
        el("rect", { x: x0, y: y + 30, width: (d.leadRed / max) * w, height: 26, class: "c-lead" }, s1);
        el("text", { x: x0 + (d.leadRed / max) * w + 8, y: y + 48, class: "c-val c-val--acc" }, s1, d.leadRed + "%");
      });
    }
    var s2 = $('[data-chart="degr"]');
    if (s2) {
      var x1 = 120, w2 = 330, m2 = 6;
      [0, 2, 4, 6].forEach(function (t) {
        var x = x1 + (t / m2) * w2;
        el("line", { x1: x, x2: x, y1: 10, y2: 184, class: "c-grid" }, s2);
        el("text", { x: x, y: 204, "text-anchor": "middle", class: "c-axis" }, s2, t);
      });
      ["ctx", "plec"].forEach(function (k, i) {
        var d = DATA[k], y = 58 + i * 86, xs = x1 + (parseFloat(d.degWt) / m2) * w2;
        el("text", { x: 0, y: y + 5, class: "c-cat" }, s2, d.name);
        el("line", { x1: x1, x2: xs, y1: y, y2: y, class: "c-line" }, s2);
        el("circle", { cx: xs, cy: y, r: 9, class: "c-wt" }, s2);
        el("circle", { cx: x1, cy: y, r: 9, class: "c-zero" }, s2);
        el("text", { x: xs, y: y - 18, "text-anchor": "middle", class: "c-val" }, s2, d.degWt);
        el("text", { x: x1 + 16, y: y - 14, class: "c-val c-val--acc" }, s2, "0");
      });
    }
  })();

  /* ---------------- D. Pareto explorer (real data only) ----------------
     Loads data/pareto.json if present. Format documented in data/README.md.
     If the file is missing, the TODO panel stays visible and NO points are drawn. */
  (function () {
    var root = $("[data-pareto]"); if (!root) return;
    var plot = $("[data-pareto-plot]", root), empty = $("[data-pareto-empty]", root);
    var group = $(".pareto .seg");
    var dataset = null, current = "ctx";
    function draw() {
      if (!dataset || !dataset[current]) { plot.innerHTML = ""; return; }
      var t = dataset[current], P = t.points || [];
      var W = 760, H = 380, L = 64, R = 20, T = 20, B = 52;
      var xs = P.map(function (p) { return p.x; }), ys = P.map(function (p) { return p.y; });
      var xmin = Math.min.apply(null, xs), xmax = Math.max.apply(null, xs), ymin = Math.min.apply(null, ys), ymax = Math.max.apply(null, ys);
      var px = function (v) { return L + (v - xmin) / ((xmax - xmin) || 1) * (W - L - R); };
      var py = function (v) { return H - B - (v - ymin) / ((ymax - ymin) || 1) * (H - T - B); };
      plot.innerHTML = "";
      var svg = el("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": (t.name || "") + " Pareto front: " + P.length + " candidates plotted." }, plot);
      el("line", { x1: L, x2: W - R, y1: H - B, y2: H - B, class: "p-axis" }, svg);
      el("line", { x1: L, x2: L, y1: T, y2: H - B, class: "p-axis" }, svg);
      el("text", { x: (W + L) / 2, y: H - 12, "text-anchor": "middle", class: "p-lbl" }, svg, t.xLabel || "x");
      el("text", { x: 16, y: (H - B + T) / 2, transform: "rotate(-90 16 " + (H - B + T) / 2 + ")", "text-anchor": "middle", class: "p-lbl" }, svg, t.yLabel || "y");
      var tip = document.createElement("p"); tip.className = "p-tip"; tip.setAttribute("aria-live", "polite"); plot.appendChild(tip);
      P.slice().sort(function (a, b) { return (a.front ? 1 : 0) - (b.front ? 1 : 0) + (a.lead ? 2 : 0) - (b.lead ? 2 : 0); }).forEach(function (p) {
        var c = el("circle", { cx: px(p.x), cy: py(p.y), r: p.lead ? 7 : p.front ? 4.5 : 3, class: "p-dot" + (p.front ? " p-dot--front" : "") + (p.lead ? " p-dot--lead" : "") }, svg);
        if (p.front || p.lead) {
          c.setAttribute("tabindex", "0");
          var msg = (p.label || p.id || "Candidate") + ": " + (t.xLabel || "x") + " " + p.x + ", " + (t.yLabel || "y") + " " + p.y;
          c.setAttribute("aria-label", msg);
          c.addEventListener("mouseenter", function () { tip.textContent = msg; });
          c.addEventListener("focus", function () { tip.textContent = msg; });
        }
      });
    }
    radiogroup(group, function (r) { current = r.getAttribute("data-ptarget"); draw(); });
    fetch("data/pareto.json", { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error("missing"); return r.json();
    }).then(function (j) {
      if (!j || !(j.ctx || j.plec)) return; /* placeholder file: keep TODO panel */
      dataset = j; empty.hidden = true; draw();
    }).catch(function () { /* keep TODO panel */ });
  })();
  /* ---------------- E. Funnel explorer (figures from the Innovation Brief, quantitative performance) ---------------- */
  (function () {
    var root = $("[data-funnel]"); if (!root) return;
    var F = {
      both: { n: [7628, 211, 2], lead: "selected leads, one per peptide",
        d: [
          "Every redesign the optimizer scored for predicted metabolic burden and fit to the original shape: 3,727 for Chlorotoxin and 3,901 for Plectasin.",
          "Designs where neither goal can improve without the other getting worse: 114 for Chlorotoxin and 97 for Plectasin. All 114 Chlorotoxin designs have no methionine left, and 90 of Plectasin's 97 do. 79% of Chlorotoxin and 71% of Plectasin front designs improve burden and weak spots together.",
          "One lead per peptide, picked from the front. Chlorotoxin: burden 20.3% lower, weak-spot index 3.50 to 0. Plectasin: burden 24.7% lower, weak-spot index 5.25 to 0. Both keep every native cysteine. The single most extreme designs (24.5% and 27.8% lower) aren't the leads: they lean on small, cheap residues."
        ] },
      ctx: { n: [3727, 114, 1], lead: "selected lead",
        d: [
          "Every Chlorotoxin redesign the optimizer scored for predicted metabolic burden and fit to the original shape. The run took 4.9 minutes.",
          "Designs where neither goal can improve without the other getting worse. All 114 have no methionine left, and 90 of 114 (79%) improve burden and weak spots together.",
          "The lead: predicted burden 20.3% lower (4.09% to 3.26%), weak-spot index 3.50 to 0, 15 of 20 positions changed, all 8 native cysteines kept. The most extreme design (24.5% lower) isn't the lead because it leans on small, cheap residues."
        ] },
      plec: { n: [3901, 97, 1], lead: "selected lead",
        d: [
          "Every Plectasin redesign the optimizer scored for predicted metabolic burden and fit to the original shape. The run took 4.6 minutes.",
          "Designs where neither goal can improve without the other getting worse. 90 of the 97 have no methionine left, and 69 of 97 (71%) improve burden and weak spots together.",
          "The lead: predicted burden 24.7% lower (4.51% to 3.40%), weak-spot index 5.25 to 0, 21 of 27 positions changed, all 6 native cysteines kept. The most extreme design (27.8% lower) isn't the lead because it leans on small, cheap residues."
        ] }
    };
    var stages = $$(".fun__stage", root), state = { t: "both", s: 0 };
    var dt = $("[data-dt]", root), dd = $("[data-dd]", root);
    var TITLES = ["Evaluated", "Best trade-offs (the Pareto front)", "Selected"];
    function fmt(n) { return n.toLocaleString("en-US"); }
    function render() {
      var d = F[state.t], max = Math.log(d.n[0]);
      stages.forEach(function (b, i) {
        $("[data-n]", b).textContent = fmt(d.n[i]);
        var w = i === 0 ? 100 : Math.max(3, (Math.log(d.n[i]) / max) * 100);
        $(".fun__bar i", b).style.width = w + "%";
        b.setAttribute("aria-pressed", String(i === state.s));
      });
      $("[data-kept]", root).textContent = "(" + (d.n[1] / d.n[0] * 100).toFixed(1) + "% of evaluated)";
      $("[data-leadlabel]", root).textContent = d.lead;
      dt.textContent = TITLES[state.s] + ": " + fmt(d.n[state.s]);
      dd.textContent = d.d[state.s];
    }
    stages.forEach(function (b, i) { b.addEventListener("click", function () { state.s = i; render(); }); });
    radiogroup($(".seg", root), function (r) { state.t = r.getAttribute("data-ftarget"); render(); });
    render();
  })();

  /* ---------------- F. Savings calculator (pricing and worked example from the Innovation Brief) ----------------
     License $10,000, setup $10,000 (the brief's worked example), BioForge share 20% of verified savings.
     Break-even cut = (license + setup) / (spend x 0.8). The $20,000 pilot is excluded, as in the brief's example. */
  (function () {
    var root = $("[data-calc]"); if (!root) return;
    var spend = $("#calc-spend"), cut = $("#calc-cut"), so = $("#calc-spend-out"), co = $("#calc-cut-out");
    var LIC = 10000, SET = 10000, SHARE = 0.2;
    function $$c(k) { return $('[data-c="' + k + '"]', root); }
    function usd(n) { var s = "$" + Math.abs(Math.round(n)).toLocaleString("en-US"); return n < 0 ? "-" + s : s; }
    function seg(cls, v, total) { return '<i class="' + cls + '" style="flex-basis:' + (v / total * 100).toFixed(2) + '%"></i>'; }
    function render() {
      var S = +spend.value, p = +cut.value, sav = S * p / 100, share = sav * SHARE;
      var y1 = sav - LIC - SET - share, later = sav - share, bePct = (LIC + SET) / (S * (1 - SHARE)) * 100;
      so.textContent = usd(S); co.textContent = p + "%";
      $$c("savings").textContent = usd(sav); $$c("share").textContent = usd(share);
      $$c("year1").textContent = usd(y1); $$c("later").textContent = usd(later) + " a year";
      $$c("year1").className = y1 > 0.5 ? "pos" : (y1 < -0.5 ? "neg" : "");
      var v;
      if (Math.abs(y1) <= 0.5) v = "Breaks even within the first year.";
      else if (y1 > 0) v = "Pays back within the first year, with " + usd(y1) + " to spare.";
      else v = "Doesn't pay back in the first year: " + usd(-y1) + " short. At this spend it needs a cut of at least " + (Math.ceil(bePct * 10) / 10) + "%.";
      $$c("verdict").textContent = v;
      var total = Math.max(sav, LIC + SET + share, 1), keep = Math.max(0, y1);
      var bar = $("[data-bar]", root);
      bar.innerHTML = seg("b-lic", LIC, total) + seg("b-set", SET, total) + seg("b-shr", share, total) + (keep > 0 ? seg("b-keep", keep, total) : "");
      bar.setAttribute("aria-label", "Savings of " + usd(sav) + " a year, split into license " + usd(LIC) + ", setup " + usd(SET) + ", BioForge share " + usd(share) + (keep > 0 ? ", leaving " + usd(keep) + " for the customer." : ". Costs exceed savings in the first year."));
    }
    spend.addEventListener("input", render); cut.addEventListener("input", render);
    render();
  })();
})();
