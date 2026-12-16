/* Fewer Grounded Aircraft — interactive model. All figures in $M unless noted. */
(function () {
  "use strict";

  var MAINT_SPEND = 944; // $M, annual maintenance, materials and repairs (2025: $943.8M)
  var FLEET = 270;
  var BASE = { base: 1300, unit: 25, r1: 25, r2: 40, m1: 0.5, m2: 1.5, hc: 100, plat: 3.2, cm: 1 };
  var PRESETS = {
    base: BASE,
    half: Object.assign({}, BASE, { hc: 50 }),
    bear: { base: 1000, unit: 20, r1: 15, r2: 25, m1: 0.25, m2: 0.75, hc: 100, plat: 3.5, cm: 1.25 }
  };

  var $ = function (id) { return document.getElementById(id); };
  var fmtM = function (v, d) { d = d === undefined ? 1 : d; var s = Math.abs(v).toFixed(d); return (v < 0 ? "−$" : "$") + s + "M"; };
  var fmtK = function (v) { return "$" + Math.round(v) + "K"; };
  var fmtN = function (v) { return Math.round(v).toLocaleString("en-US"); };

  function css(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
  function palette() {
    return { ink: css("--ink"), ink2: css("--ink2"), mute: css("--mute"), line: css("--line"), amber: css("--amber"),
      good: css("--good"), bad: css("--bad"), navy: css("--navy"), card: css("--card") };
  }

  /* ---------- core model ---------- */
  function model(p) {
    var hc = p.hc / 100;
    var cost = {
      plat: [p.plat, p.plat],
      build: [1.5 * p.cm, 0.3 * p.cm],
      team: [0.9 * p.cm, 0.9 * p.cm],
      train: [0.3 * p.cm, 0.1 * p.cm]
    };
    var canc = [p.base * p.unit * (p.r1 / 100) / 1000 * hc, p.base * p.unit * (p.r2 / 100) / 1000 * hc];
    var mat = [MAINT_SPEND * (p.m1 / 100) * hc, MAINT_SPEND * (p.m2 / 100) * hc];
    var c = [0, 1].map(function (y) { return cost.plat[y] + cost.build[y] + cost.team[y] + cost.train[y]; });
    var b = [canc[0] + mat[0], canc[1] + mat[1]];

    // Monthly path: Year 1 costs front-loaded, benefits ramp from pilot to full rollout by month 9.
    var monthly = [], cum = 0, cumArr = [], payback = null;
    for (var m = 1; m <= 24; m++) {
      var mc, mb;
      if (m <= 12) {
        mc = cost.plat[0] / 12 + cost.team[0] / 12 + (m <= 6 ? cost.build[0] / 6 : 0) + (m <= 3 ? cost.train[0] / 3 : 0);
        mb = b[0] * (Math.min(m, 9) / 9) / 8; // weights sum to 8 over 12 months
      } else {
        mc = c[1] / 12;
        mb = b[1] / 12;
      }
      cum += mb - mc;
      monthly.push(mb - mc);
      cumArr.push(cum);
      if (payback === null && cum >= 0) payback = m;
    }
    return { cost: cost, canc: canc, mat: mat, c: c, b: b, tc: c[0] + c[1], tb: b[0] + b[1],
      net: b[0] + b[1] - c[0] - c[1], cum: cumArr, payback: payback };
  }

  /* ---------- state ---------- */
  var ids = ["base", "unit", "r1", "r2", "m1", "m2", "hc", "plat", "cm"];
  function read() { var p = {}; ids.forEach(function (k) { p[k] = parseFloat($(k).value); }); return p; }
  function write(p) { ids.forEach(function (k) { $(k).value = p[k]; }); }

  function labels(p) {
    $("o-base").textContent = fmtN(p.base);
    $("o-unit").textContent = fmtK(p.unit);
    $("o-r1").textContent = p.r1 + "%";
    $("o-r2").textContent = p.r2 + "%";
    $("o-m1").textContent = p.m1.toFixed(1) + "%";
    $("o-m2").textContent = p.m2.toFixed(1) + "%";
    $("o-hc").textContent = p.hc + "%";
    $("o-plat").textContent = fmtM(p.plat) + " (≈$" + (p.plat * 1000 / FLEET).toFixed(1) + "K/aircraft)";
    $("o-cm").textContent = p.cm.toFixed(1) + "×";
  }

  var charts = {};
  Chart.defaults.font.family = '"IBM Plex Sans", system-ui, sans-serif';
  Chart.defaults.animation = { duration: 250 };
  Chart.defaults.maintainAspectRatio = false;

  function baseOpts(P) {
    return {
      responsive: true,
      plugins: { legend: { labels: { color: P.ink2, boxWidth: 12, boxHeight: 12 } },
        tooltip: { backgroundColor: P.ink, titleColor: P.card, bodyColor: P.card } },
      scales: {
        x: { ticks: { color: P.mute }, grid: { color: P.line } },
        y: { ticks: { color: P.mute }, grid: { color: P.line } }
      }
    };
  }

  function render() {
    var p = read();
    labels(p);
    var r = model(p);
    var P = palette();

    // KPIs and outputs
    $("k-cost").textContent = fmtM(r.tc);
    $("k-ben").textContent = fmtM(r.tb);
    $("k-net").textContent = fmtM(r.net);
    $("k-net").className = "kpi-val " + (r.net >= 0 ? "good" : "bad");
    $("k-bcr").textContent = (r.tb / r.tc).toFixed(1) + "×";
    var pay = r.payback ? "Month " + r.payback : "Beyond 24 mo";
    $("k-pay").textContent = pay;
    $("m-cost").textContent = fmtM(r.tc);
    $("m-ben").textContent = fmtM(r.tb);
    $("m-net").textContent = fmtM(r.net);
    $("m-net").className = "big " + (r.net >= 0 ? "good" : "bad");
    $("m-pay").textContent = pay;
    var half = (r.tb * 0.5) / r.tc;
    $("half-ratio").textContent = half.toFixed(1) + ":1";

    // Ledger
    var rows = [
      ["OEM platform & data feeds", r.cost.plat],
      ["Data integration & model build", r.cost.build],
      ["Four-person team", r.cost.team],
      ["Training & change management", r.cost.train],
      ["Total cost", r.c, "sub"],
      ["Avoided maintenance cancellations", r.canc],
      ["Lower materials & rush logistics", r.mat],
      ["Total benefit", r.b, "sub"],
      ["Net", [r.b[0] - r.c[0], r.b[1] - r.c[1]], "net"]
    ];
    $("ledger").innerHTML = rows.map(function (row) {
      var a = row[1];
      return '<tr class="' + (row[2] || "") + '"><th scope="row">' + row[0] + "</th><td>" + fmtM(a[0]) + "</td><td>" + fmtM(a[1]) + "</td><td>" + fmtM(a[0] + a[1]) + "</td></tr>";
    }).join("");

    // Cumulative cash
    var months = r.cum.map(function (_, i) { return "M" + (i + 1); });
    var cumData = {
      labels: months,
      datasets: [{ label: "Cumulative net cash", data: r.cum.map(function (v) { return +v.toFixed(2); }),
        borderColor: P.amber, backgroundColor: P.amber + "33", fill: true, tension: 0.25, pointRadius: 0, borderWidth: 2.5 }]
    };
    if (!charts.cum) {
      var o = baseOpts(P);
      o.plugins.legend.display = false;
      o.plugins.tooltip.callbacks = { label: function (c) { return " " + fmtM(c.parsed.y); } };
      o.scales.y.ticks.callback = function (v) { return fmtM(v, 0); };
      o.scales.x.ticks.maxTicksLimit = 12;
      charts.cum = new Chart($("ch-cum"), { type: "line", data: cumData, options: o });
    } else { charts.cum.data = cumData; charts.cum.update(); }

    // Year stack
    var yearData = {
      labels: ["Year 1 cost", "Year 1 benefit", "Year 2 cost", "Year 2 benefit"],
      datasets: [
        { label: "Platform & data", data: [r.cost.plat[0], 0, r.cost.plat[1], 0], backgroundColor: P.ink },
        { label: "Integration & build", data: [r.cost.build[0], 0, r.cost.build[1], 0], backgroundColor: P.navy },
        { label: "Team", data: [r.cost.team[0], 0, r.cost.team[1], 0], backgroundColor: P.mute },
        { label: "Training", data: [r.cost.train[0], 0, r.cost.train[1], 0], backgroundColor: P.bad },
        { label: "Avoided cancellations", data: [0, r.canc[0], 0, r.canc[1]], backgroundColor: P.good },
        { label: "Materials & logistics", data: [0, r.mat[0], 0, r.mat[1]], backgroundColor: P.amber }
      ]
    };
    if (!charts.years) {
      var oy = baseOpts(P);
      oy.scales.x.stacked = true; oy.scales.y.stacked = true;
      oy.scales.y.ticks.callback = function (v) { return fmtM(v, 0); };
      oy.plugins.tooltip.callbacks = { label: function (c) { return c.parsed.y ? " " + c.dataset.label + ": " + fmtM(c.parsed.y) : null; } };
      charts.years = new Chart($("ch-years"), { type: "bar", data: yearData, options: oy });
    } else { charts.years.data = yearData; charts.years.update(); }

    renderTornado(p, P);
  }

  /* ---------- tornado ---------- */
  function renderTornado(p, P) {
    var baseNet = model(p).net;
    var drivers = [
      ["Baseline cancellations (900 → 1,700)", function (q, h) { q.base = h ? 1700 : 900; }],
      ["Cost per cancellation ($15K → $40K)", function (q, h) { q.unit = h ? 40 : 15; }],
      ["Cancellation cut (×0.5 → ×1.25)", function (q, h) { var f = h ? 1.25 : 0.5; q.r1 = p.r1 * f; q.r2 = p.r2 * f; }],
      ["Materials savings (×0.25 → ×2)", function (q, h) { var f = h ? 2 : 0.25; q.m1 = p.m1 * f; q.m2 = p.m2 * f; }],
      ["Platform cost ($4.5M → $2.4M / yr)", function (q, h) { q.plat = h ? 2.4 : 4.5; }],
      ["Build & team cost (×1.5 → ×0.75)", function (q, h) { q.cm = h ? 0.75 : 1.5; }]
    ].map(function (d) {
      var lo = Object.assign({}, p), hi = Object.assign({}, p);
      d[1](lo, false); d[1](hi, true);
      var a = model(lo).net, b = model(hi).net;
      return { name: d[0], lo: Math.min(a, b), hi: Math.max(a, b) };
    }).sort(function (x, y) { return (y.hi - y.lo) - (x.hi - x.lo); });
    var neg = drivers.filter(function (d) { return d.lo < 0; }).length;
    $("torn-note").textContent = neg === 0
      ? "At the current settings, net value stays positive in every single-driver scenario."
      : neg + " of 6 single-driver scenarios turn net value negative at the current settings.";

    var data = {
      labels: drivers.map(function (d) { return d.name; }),
      datasets: [{ label: "Net value range", data: drivers.map(function (d) { return [+d.lo.toFixed(2), +d.hi.toFixed(2)]; }),
        backgroundColor: drivers.map(function (d) { return d.lo < 0 ? P.bad : P.good; }), borderRadius: 2, barPercentage: 0.7 }]
    };
    if (!charts.tornado) {
      var o = baseOpts(P);
      o.indexAxis = "y";
      o.plugins.legend.display = false;
      o.plugins.tooltip.callbacks = { label: function (c) { var v = c.raw; return " " + fmtM(v[0]) + " to " + fmtM(v[1]); } };
      o.scales.x.ticks.callback = function (v) { return fmtM(v, 0); };
      o.scales.y.ticks.color = P.ink2;
      o.plugins.annotationBase = baseNet;
      charts.tornado = new Chart($("ch-tornado"), { type: "bar", data: data, options: o, plugins: [baseLine] });
    } else { charts.tornado.data = data; charts.tornado.update(); }
    charts.tornado.$base = baseNet;
  }

  // Draws a vertical line at the current base-case net value on the tornado chart.
  var baseLine = {
    id: "baseLine",
    afterDatasetsDraw: function (chart) {
      var v = chart.$base; if (v === undefined) return;
      var x = chart.scales.x.getPixelForValue(v), a = chart.chartArea, ctx = chart.ctx;
      ctx.save(); ctx.strokeStyle = palette().ink; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x, a.top); ctx.lineTo(x, a.bottom); ctx.stroke();
      ctx.fillStyle = palette().ink; ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.fillText("current " + fmtM(v), Math.min(x + 6, a.right - 110), a.bottom - 6);
      ctx.restore();
    }
  };

  /* ---------- AOG calculator ---------- */
  function renderAOG() {
    var day = +$("aogday").value, days = +$("aogdays").value, n = +$("aogn").value;
    $("o-aogday").textContent = fmtK(day);
    $("o-aogdays").textContent = days.toFixed(1);
    $("o-aogn").textContent = n;
    $("aog-one").textContent = fmtK(day * days);
    $("aog-all").textContent = fmtM(day * days * n / 1000) + " / yr";
  }

  /* ---------- benchmarks ---------- */
  function renderBench(P) {
    var data = {
      labels: ["Cancellation cut: this case, Y1", "Cancellation cut: this case, Y2", "Delta TechOps, 2010→2018",
        "Maintenance cost: this case, Y2", "Deloitte benchmark (low end)"],
      datasets: [{ data: [25, 40, 99, 1.5, 5],
        backgroundColor: [P.amber, P.amber, P.ink, P.amber, P.ink], borderRadius: 2, barPercentage: 0.7 }]
    };
    var o = baseOpts(P);
    o.indexAxis = "y"; o.plugins.legend.display = false;
    o.scales.x.max = 100;
    o.scales.x.ticks.callback = function (v) { return v + "%"; };
    o.scales.y.ticks.color = P.ink2;
    o.plugins.tooltip.callbacks = { label: function (c) { return " " + c.parsed.x + "%"; } };
    if (charts.bench) charts.bench.destroy();
    charts.bench = new Chart($("ch-bench"), { type: "bar", data: data, options: o });
  }

  /* ---------- pilot simulation (seeded, illustrative) ---------- */
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function renderPilot(P) {
    var eff = +$("eff").value / 100;
    $("o-eff").textContent = Math.round(eff * 100) + "%";
    var perTen = BASE.base / FLEET / 52 * 10; // weekly cancellations per 10 aircraft
    var R = rng(42), weeks = [], ctrl = [], pilot = [];
    for (var w = 1; w <= 13; w++) {
      var noiseC = 1 + (R() - 0.5) * 0.24, noiseP = 1 + (R() - 0.5) * 0.24;
      var ramp = w < 4 ? 0 : Math.min(1, (w - 3) / 3);
      weeks.push("Wk " + w);
      ctrl.push(+(perTen * noiseC).toFixed(3));
      pilot.push(+(perTen * noiseP * (1 - eff * ramp)).toFixed(3));
    }
    var data = { labels: weeks, datasets: [
      { label: "Control hubs", data: ctrl, borderColor: P.mute, backgroundColor: P.mute, tension: 0.3, borderWidth: 2, pointRadius: 3 },
      { label: "Pilot hub (60 E175s)", data: pilot, borderColor: P.good, backgroundColor: P.good, tension: 0.3, borderWidth: 2.5, pointRadius: 3 }
    ] };
    if (!charts.pilot) {
      var o = baseOpts(P);
      o.scales.y.min = 0;
      o.scales.y.title = { display: true, text: "Cancellations per 10 aircraft / week", color: P.mute };
      charts.pilot = new Chart($("ch-pilot"), { type: "line", data: data, options: o });
    } else { charts.pilot.data = data; charts.pilot.update(); }
  }

  /* ---------- decision loop ---------- */
  var FLAGS = 120;
  var bins = [], wts = [];
  (function () {
    var sum = 0;
    for (var c = 50; c <= 99; c++) {
      var w = Math.exp(-Math.pow((c - 88) / 8, 2)) + 0.35 * Math.exp(-Math.pow((c - 64) / 9, 2));
      bins.push(c); wts.push(w); sum += w;
    }
    wts = wts.map(function (w) { return w / sum * FLAGS; });
  })();
  function renderLoop(P) {
    var thr = +$("thr").value;
    $("o-thr").textContent = thr + "%";
    var auto = 0;
    bins.forEach(function (c, i) { if (c >= thr) auto += wts[i]; });
    var rev = FLAGS - auto;
    $("l-auto").textContent = Math.round(auto / FLAGS * 100) + "%";
    $("l-rev").textContent = Math.round(rev / FLAGS * 100) + "%";
    $("l-n").textContent = Math.round(rev);
    var data = { labels: bins.map(function (c) { return c + "%"; }), datasets: [{
      label: "Flags", data: wts.map(function (w) { return +w.toFixed(2); }),
      backgroundColor: bins.map(function (c) { return c >= thr ? P.good : P.amber; }), barPercentage: 1, categoryPercentage: 0.95 }] };
    if (!charts.loop) {
      var o = baseOpts(P);
      o.plugins.legend.display = false;
      o.plugins.tooltip.callbacks = { title: function (i) { return "Confidence " + i[0].label; },
        label: function (c) { return " " + c.parsed.y.toFixed(1) + " flags/night"; } };
      o.scales.x.ticks.maxTicksLimit = 10;
      o.scales.x.title = { display: true, text: "Model confidence", color: P.mute };
      o.scales.y.title = { display: true, text: "Flags per night", color: P.mute };
      charts.loop = new Chart($("ch-loop"), { type: "bar", data: data, options: o });
    } else { charts.loop.data = data; charts.loop.update(); }
  }

  /* ---------- wiring ---------- */
  function rebuildAll() {
    Object.keys(charts).forEach(function (k) { charts[k].destroy(); delete charts[k]; });
    var P = palette();
    render(); renderBench(P); renderPilot(P); renderLoop(P);
  }

  ids.forEach(function (k) { $(k).addEventListener("input", function () {
    document.querySelectorAll(".btn").forEach(function (b) { b.classList.remove("on"); });
    render();
  }); });
  document.querySelectorAll("[data-preset]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      write(PRESETS[btn.dataset.preset]);
      document.querySelectorAll(".btn").forEach(function (b) { b.classList.toggle("on", b === btn); });
      render();
    });
  });
  ["aogday", "aogdays", "aogn"].forEach(function (k) { $(k).addEventListener("input", renderAOG); });
  $("eff").addEventListener("input", function () { renderPilot(palette()); });
  $("thr").addEventListener("input", function () { renderLoop(palette()); });
  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    if (mq.addEventListener) mq.addEventListener("change", rebuildAll);
  }

  renderAOG();
  rebuildAll();
  document.querySelector('[data-preset="base"]').classList.add("on");

  // Expose the model for tests.
  window.__caseModel = model;
  window.__caseBase = BASE;
})();
