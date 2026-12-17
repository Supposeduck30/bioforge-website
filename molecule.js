/* BioForge schematic 3D peptide viewer. Canvas 2D with a hand-rolled perspective projection, no libraries.
   The shape is ILLUSTRATIVE: a compact chain relaxed with bond, disulfide and spacing constraints.
   It is not a predicted or experimental structure, and it contains no real sequence. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;

  /* ---------- colour helpers (palette aware) ---------- */
  function parse(c) {
    c = (c || "").trim();
    if (c.charAt(0) === "#") {
      if (c.length === 4) c = "#" + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
      return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
    }
    var m = c.match(/[\d.]+/g);
    return m ? [+m[0], +m[1], +m[2]] : [128, 128, 128];
  }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function rgb(c, a) { return "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + "," + (a == null ? 1 : a) + ")"; }
  var COL = {};
  function readColors() {
    var cs = getComputedStyle(root);
    ["ink", "deep", "accent", "paper", "tint"].forEach(function (k) { COL[k] = parse(cs.getPropertyValue("--" + k)); });
    COL.base = mix(COL.deep, COL.paper, 0.22);
  }
  readColors();

  /* ---------- geometry ---------- */
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pull(a, b, len, k) {
    var dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    var d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
    var f = (d - len) / d * k;
    a[0] += dx * f * 0.5; a[1] += dy * f * 0.5; a[2] += dz * f * 0.5;
    b[0] -= dx * f * 0.5; b[1] -= dy * f * 0.5; b[2] -= dz * f * 0.5;
  }
  /* spec: {n, cys[], pairs[[i,j]], flag[], swap[]}.  stretch > 1 elongates along x (hero banner). */
  function build(spec, seed, stretch) {
    var n = spec.n, rand = rng(seed), P = [], i, j, it;
    for (i = 0; i < n; i++) {
      var a = i * 0.95;
      P.push([Math.cos(a) * 1.1 + (rand() - 0.5) * 0.35, Math.sin(a) * 1.1 + (rand() - 0.5) * 0.35, (i - n / 2) * 0.38 + (rand() - 0.5) * 0.35]);
    }
    for (it = 0; it < 700; it++) {
      for (i = 0; i < n; i++) { P[i][0] *= 0.996; P[i][1] *= 0.996; P[i][2] *= 0.996; }
      for (i = 0; i < n - 1; i++) pull(P[i], P[i + 1], 1, 1);
      spec.pairs.forEach(function (p) { pull(P[p[0]], P[p[1]], 1.5, 0.5); });
      for (i = 0; i < n; i++) for (j = i + 2; j < n; j++) {
        var dx = P[j][0] - P[i][0], dy = P[j][1] - P[i][1], dz = P[j][2] - P[i][2];
        var d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d < 1.2 && d > 1e-6) { var f = (1.2 - d) / d * 0.25; P[i][0] -= dx * f; P[i][1] -= dy * f; P[i][2] -= dz * f; P[j][0] += dx * f; P[j][1] += dy * f; P[j][2] += dz * f; }
      }
    }
    var c = [0, 0, 0];
    P.forEach(function (p) { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; });
    c = c.map(function (v) { return v / n; });
    var R = 0;
    P.forEach(function (p) { p[0] -= c[0]; p[1] -= c[1]; p[2] -= c[2]; R = Math.max(R, Math.hypot(p[0], p[1], p[2])); });
    var sc = 1 / R, sx = stretch || 1, rx = 0, ryz = 0;
    P.forEach(function (p) { p[0] *= sc * sx; p[1] *= sc; p[2] *= sc; rx = Math.max(rx, Math.abs(p[0])); ryz = Math.max(ryz, Math.hypot(p[1], p[2])); });
    var kind = [];
    for (i = 0; i < n; i++) kind.push(spec.cys.indexOf(i) > -1 ? "cys" : spec.flag.indexOf(i) > -1 ? "flag" : spec.swap.indexOf(i) > -1 ? "swap" : "plain");
    return { p: P, n: n, kind: kind, pairs: spec.pairs, rx: rx, ryz: ryz, br: 0.3 * sc * (stretch ? 1 : 1) };
  }

  /* ---------- views sharing one rotation ---------- */
  function Group() { this.views = []; this.rot = { yaw: 0.7, pitch: 0.3 }; this.idleUntil = 0; this.running = false; this.visible = 0; this.dragging = false; }
  Group.prototype.add = function (canvas, geom, o) {
    var v = new View(this, canvas, geom, o || {});
    this.views.push(v);
    return v;
  };
  Group.prototype.kick = function () {
    if (this.running) return;
    this.running = true; this.last = performance.now();
    var self = this;
    requestAnimationFrame(function tick(now) {
      var dt = Math.min(0.05, (now - self.last) / 1000); self.last = now;
      var active = false;
      if (!reduce && now > self.idleUntil && self.visible > 0 && !self.dragging) { self.rot.yaw += dt * 0.2; active = true; }
      self.views.forEach(function (v) { if (v.visible) { if (v.step(dt)) active = true; v.draw(now / 1000); } });
      if (active || self.dragging) requestAnimationFrame(tick); else self.running = false;
    });
  };
  Group.prototype.idle = function (ms) { this.idleUntil = performance.now() + ms; };
  function group() { return new Group(); }

  function View(g, canvas, geom, o) {
    this.g = g; this.c = canvas; this.geom = geom; this.ctx = canvas.getContext("2d");
    this.t = o.t || 0; this.target = this.t; this.visible = false; this.w = 0; this.h = 0; this.dpr = 1;
    var self = this;
    function size() {
      var r = canvas.getBoundingClientRect(); self.dpr = Math.min(2, window.devicePixelRatio || 1);
      self.w = Math.max(1, r.width); self.h = Math.max(1, r.height);
      canvas.width = Math.round(self.w * self.dpr); canvas.height = Math.round(self.h * self.dpr);
      g.kick();
    }
    if ("ResizeObserver" in window) new ResizeObserver(size).observe(canvas); else { window.addEventListener("resize", size); size(); }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        var was = self.visible; self.visible = en[0].isIntersecting;
        if (self.visible && !was) { g.visible++; g.kick(); } else if (!self.visible && was) { g.visible--; }
      }, { threshold: 0.05 }).observe(canvas);
    } else { self.visible = true; g.visible++; g.kick(); }
    /* drag + keys */
    var lx = 0, ly = 0;
    canvas.addEventListener("pointerdown", function (e) {
      if (e.button !== 0) return;
      g.dragging = true; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); canvas.classList.add("is-drag"); g.kick();
    });
    canvas.addEventListener("pointermove", function (e) {
      if (!g.dragging) return;
      g.rot.yaw += (e.clientX - lx) * 0.009;
      if (e.pointerType !== "touch") g.rot.pitch = Math.max(-0.9, Math.min(0.9, g.rot.pitch + (e.clientY - ly) * 0.009));
      lx = e.clientX; ly = e.clientY; g.idle(3500); g.kick();
    });
    function end() { g.dragging = false; canvas.classList.remove("is-drag"); g.idle(3500); }
    canvas.addEventListener("pointerup", end); canvas.addEventListener("pointercancel", end);
    canvas.addEventListener("keydown", function (e) {
      var k = e.key, h = true;
      if (k === "ArrowLeft") g.rot.yaw -= 0.2; else if (k === "ArrowRight") g.rot.yaw += 0.2;
      else if (k === "ArrowUp") g.rot.pitch = Math.max(-0.9, g.rot.pitch - 0.15); else if (k === "ArrowDown") g.rot.pitch = Math.min(0.9, g.rot.pitch + 0.15);
      else h = false;
      if (h) { e.preventDefault(); g.idle(5000); g.kick(); }
    });
  }
  View.prototype.setTarget = function (t) { this.target = t; if (reduce) this.t = t; this.g.kick(); };
  View.prototype.setGeom = function (geom) { this.geom = geom; this.g.kick(); };
  View.prototype.step = function (dt) {
    var d = this.target - this.t;
    if (Math.abs(d) < 0.002) { this.t = this.target; return false; }
    this.t += Math.sign(d) * Math.min(Math.abs(d), dt * 1.6); return true;
  };
  View.prototype.draw = function (time) {
    var ctx = this.ctx, g = this.geom, w = this.w, h = this.h, rot = this.g.rot, i;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    var cy = Math.cos(rot.yaw), sy = Math.sin(rot.yaw), cp = Math.cos(rot.pitch), sp = Math.sin(rot.pitch);
    var D = Math.max(g.rx, 1.2) * 4;
    var k = Math.min((w / 2) / (g.rx + 0.3), (h / 2) / (g.ryz + 0.25 * g.rx + 0.3)) * 0.92, f = k * D;
    var pr = [];
    for (i = 0; i < g.n; i++) {
      var p = g.p[i], x1 = p[0] * cy + p[2] * sy, z1 = -p[0] * sy + p[2] * cy;
      var y2 = p[1] * cp - z1 * sp, z2 = p[1] * sp + z1 * cp, s = f / (D + z2);
      pr.push({ x: w / 2 + x1 * s, y: h / 2 - y2 * s, z: z2, s: s });
    }
    var zmin = -(g.rx + 1), zr = 2 * (g.rx + 1), items = [];
    for (i = 0; i < g.n - 1; i++) items.push({ z: (pr[i].z + pr[i + 1].z) / 2, a: i, b: i + 1, t: 0 });
    g.pairs.forEach(function (q) { items.push({ z: (pr[q[0]].z + pr[q[1]].z) / 2, a: q[0], b: q[1], t: 1 }); });
    for (i = 0; i < g.n; i++) items.push({ z: pr[i].z, a: i, t: 2 });
    items.sort(function (a, b) { return b.z - a.z; });
    var t = this.t, accent = COL.accent, pulse = reduce ? 0 : Math.sin(time * 3.2) * 0.5 + 0.5;
    ctx.lineCap = "round";
    for (var n = 0; n < items.length; n++) {
      var it = items[n], depth = Math.max(0, Math.min(1, (it.z - zmin) / zr)), fog = 1 - 0.55 * depth;
      if (it.t === 0) {
        var A = pr[it.a], B = pr[it.b];
        ctx.strokeStyle = rgb(mix(COL.base, COL.paper, 0.3), 0.75 * fog); ctx.lineWidth = Math.max(1.5, g.br * 0.55 * (A.s + B.s) / 2);
        ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
      } else if (it.t === 1) {
        var C = pr[it.a], E = pr[it.b];
        ctx.strokeStyle = rgb(COL.paper, 0.9 * fog); ctx.lineWidth = Math.max(1.4, g.br * 0.32 * (C.s + E.s) / 2);
        ctx.beginPath(); ctx.moveTo(C.x, C.y); ctx.lineTo(E.x, E.y); ctx.stroke();
      } else {
        var P = pr[it.a], kind = g.kind[it.a], r = Math.max(2.5, g.br * P.s), col;
        if (kind === "cys") col = COL.paper;
        else if (kind === "flag") col = mix(mix(COL.ink, COL.deep, 0.55), accent, t);
        else if (kind === "swap") col = mix(COL.base, accent, t);
        else col = COL.base;
        ctx.globalAlpha = fog;
        var gr = ctx.createRadialGradient(P.x - r * 0.35, P.y - r * 0.35, r * 0.1, P.x, P.y, r);
        gr.addColorStop(0, rgb(mix(col, [255, 255, 255], 0.5))); gr.addColorStop(0.55, rgb(col)); gr.addColorStop(1, rgb(mix(col, COL.ink, 0.55)));
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(P.x, P.y, r, 0, 6.2832); ctx.fill();
        if (kind === "flag" && t < 0.999) {
          ctx.strokeStyle = rgb(accent, 1 - t); ctx.lineWidth = Math.max(2, r * 0.3);
          ctx.beginPath(); ctx.arc(P.x, P.y, r * 1.02, 0, 6.2832); ctx.stroke();
          ctx.strokeStyle = rgb(accent, (0.25 + 0.3 * pulse) * (1 - t)); ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(P.x, P.y, r * (1.55 + 0.25 * pulse), 0, 6.2832); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    }
  };

  /* redraw when the palette switches */
  new MutationObserver(function () { readColors(); groups.forEach(function (g) { g.kick(); }); }).observe(root, { attributes: true, attributeFilter: ["data-palette"] });
  var groups = [];
  window.BFMol = {
    build: build,
    group: function () { var g = group(); groups.push(g); return g; }
  };
})();
