// Eén jaar als landschap. De heuvel is zo hoog als de dagen lang zijn (Nederland), dus de zomer is de top.
// De zon staat boven de gekozen vakantie. Aanwijzen, slepen of pijltjestoetsen kiezen de dichtstbijzijnde.
const tijdlijn = (() => {
const MAANDEN = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
const NS = "http://www.w3.org/2000/svg";
const s = (naam, eig = {}, ...kind) => { const e = document.createElementNS(NS, naam); for (const k in eig) e.setAttribute(k, eig[k]); e.append(...kind); return e; };
const h = (naam, klas, tekst) => { const e = document.createElement(naam); if (klas) e.className = klas; if (tekst) e.textContent = tekst; return e; };
const dagNr = (d, j) => (Date.UTC(...d.split("-").map((x, i) => i === 1 ? x - 1 : +x)) - Date.UTC(j, 0, 1)) / 864e5;
const licht = d => .5 + .5 * Math.sin(2 * Math.PI * (d - 80) / 365); // 0 = kortste dag, 1 = langste dag

// Kleuren door het jaar: [deel van het jaar, lucht, verre heuvel, heuvel]
const KLEUREN = [
  [0, "#a9c9e2", "#c3d7e6", "#f4f8fb"], [.13, "#b4d3e6", "#b9cfd6", "#dfe9e4"], [.25, "#b9e0ee", "#9cc3a4", "#93bf78"], [.38, "#9fdaf0", "#7db48c", "#5fa35c"],
  [.52, "#7fcff0", "#6fae8e", "#4f9a52"], [.62, "#8fd2ec", "#a9b878", "#c9b24c"], [.74, "#f6d3a0", "#cf9a63", "#d98336"], [.86, "#e6c5ae", "#b08a78", "#a65f3d"], [.95, "#b9cbdc", "#b9c8d6", "#dfe7ec"], [1, "#a9c9e2", "#c3d7e6", "#f4f8fb"]];
const verloop = (id, k) => s("linearGradient", {id}, ...KLEUREN.map(r => s("stop", {offset: r[0], "stop-color": r[k]})));

const boom = (x, y, d, m) => {
  const g = s("g", {transform: `translate(${x} ${y}) scale(${m})`}), stam = (hoog, k = "#6b4a35") => s("path", {d: `M0 2V${-hoog}`, stroke: k, "stroke-width": 3});
  if (d < 62 || d > 335) g.append(stam(6), s("path", {d: "M-10-4L0-34L10-4z", fill: "#3f7466"}), s("path", {d: "M-5-19L0-34L5-19L2-21L0-18L-2-21z", fill: "#fff"}));
  else if (d < 125) g.append(stam(18), s("circle", {cx: 0, cy: -24, r: 11, fill: "#f3a9bd"}), s("circle", {cx: 4, cy: -28, r: 5, fill: "#fbd3dd"}));
  else if (d < 262) g.append(stam(18), s("circle", {cx: 0, cy: -25, r: 12, fill: "#2f7a4c"}), s("circle", {cx: 4, cy: -29, r: 5, fill: "#4b9a5e"}));
  else g.append(stam(18), s("circle", {cx: 0, cy: -24, r: 11, fill: d % 2 ? "#c4512c" : "#e39a35"}), s("circle", {cx: 4, cy: -28, r: 5, fill: d % 2 ? "#de7442" : "#f0b95a"}));
  return g;
};
const parasol = (x, y, m) => s("g", {transform: `translate(${x} ${y}) scale(${m}) rotate(8)`}, s("path", {d: "M0 2V-26", stroke: "#fff", "stroke-width": 2.5}), s("path", {d: "M-18-20a18 15 0 0 1 36 0z", fill: "#d8432f"}), s("path", {d: "M-6-20a6 15 0 0 1 12 0z", fill: "#fff"}));

return (jaar, plannen, keuzebalk, {ga, wanneer, hoeLang, woord, vandaag, hoofdletter, strookje}) => {
  const el = h("div"), boven = h("div", "bijschrift"), tekst = h("div", "wat"), vak = h("div", "landschap"), onder = h("div", "onder");
  const lang = (Date.UTC(jaar + 1, 0, 1) - Date.UTC(jaar, 0, 1)) / 864e5;
  const ps = plannen.map(p => { const a = Math.max(0, dagNr(p.van, jaar)), b = Math.min(lang, dagNr(p.tot || p.van, jaar) + 1); return {p, a, b, m: (a + b) / 2}; });
  let gekozen = ps.find(x => x.p.soort === "vakantie" && x.p.van >= String(jaar)) || ps[0], W = 0, zon, vlakken = [];
  boven.append(tekst, keuzebalk); el.append(boven, vak, onder);
  if (!ps.length) { tekst.append(h("p", "naam", "Nog niets in " + jaar)); }
  vak.tabIndex = 0; vak.setAttribute("role", "slider"); vak.setAttribute("aria-label", "Vakanties in " + jaar); vak.setAttribute("aria-valuemin", 1); vak.setAttribute("aria-valuemax", Math.max(1, ps.length));

  const wijs = eerste => {
    if (!gekozen) return;
    const {p, m} = gekozen, naam = h("p", "naam", p.naam), regel = h("p", "", hoofdletter(wanneer(p))), wat = h("p", "woord " + p.status, woord(p));
    wat.append(h("span", "", ", " + hoeLang(p)));
    const knop = h("button", "tweede smal", "Bekijken"); knop.addEventListener("click", () => ga("plan", p.id)); knop.setAttribute("aria-label", p.naam + " bekijken");
    const links = h("div"); onder.replaceChildren(...[strookje(p)].filter(Boolean)); links.append(naam, regel, wat); if (p.bij) links.append(h("p", "bij", p.bij)); tekst.replaceChildren(links, knop);
    vak.setAttribute("aria-valuenow", ps.indexOf(gekozen) + 1); vak.setAttribute("aria-valuetext", `${p.naam}, ${wanneer(p)}, ${woord(p)}`);
    if (!W) return;
    const x = m / lang * W;
    zon.style.transform = `translate(${Math.min(W - 22, Math.max(22, x))}px, ${zonY(m)}px)`; if (eerste) { zon.getBoundingClientRect(); zon.classList.add("los"); }
    for (const v of vlakken) { const aan = v.x === gekozen; for (const e of [v.baan, v.vlag]) e.classList.toggle("aan", aan); if (aan) v.vlag.parentNode.append(v.vlag); }
    document.querySelectorAll(".plannen [data-id]").forEach(r => r.classList.toggle("aan", r.dataset.id === p.id));
  };
  let zonY = () => 0;
  const teken = () => {
    const breed = Math.round(vak.clientWidth); if (!breed || breed === W) return; W = breed;
    const ruim = W > 640, H = ruim ? 330 : 236, grond = H - 62, amp = ruim ? 118 : 74, laag = ruim ? 52 : 34, X = d => d / lang * W, id = "t" + jaar;
    const kruin = d => grond - laag - amp * licht(d);
    zonY = d => Math.max(26, kruin(d) - (ruim ? 78 : 52));
    const heuvel = f => { let d = `M0 ${grond}`; for (let i = 0; i <= 73; i++) d += `L${(i / 73 * W).toFixed(1)} ${f(i / 73 * lang).toFixed(1)}`; return d + `L${W} ${grond}z`; };
    const ver = d => kruin(d) - (ruim ? 26 : 17) - (ruim ? 15 : 9) * Math.sin(d / 13) - (ruim ? 7 : 4) * Math.sin(d / 5.3);
    const svg = s("svg", {viewBox: `0 0 ${W} ${H}`, width: W, height: H, "aria-hidden": "true"});
    svg.append(s("defs", {}, verloop(id + "l", 1), verloop(id + "v", 2), verloop(id + "h", 3), s("clipPath", {id: id + "c"}, s("rect", {width: W, height: grond, rx: 6}))));
    const beeld = s("g", {"clip-path": `url(#${id}c)`}); svg.append(beeld);
    beeld.append(s("rect", {width: W, height: grond, fill: `url(#${id}l)`}));
    zon = s("g", {class: "zon"}, s("circle", {r: ruim ? 34 : 24, fill: "#fff", opacity: .28}), s("circle", {r: ruim ? 22 : 15, fill: "#ffd45c"}));
    beeld.append(zon, s("path", {d: heuvel(ver), fill: `url(#${id}v)`}), s("path", {d: heuvel(kruin), fill: `url(#${id}h)`}));
    // vakanties lichten op in het landschap
    vlakken = ps.map(x => {
      const a = X(x.a), b = Math.max(a + 5, X(x.b)), baan = s("rect", {class: "baan", x: a, y: 0, width: b - a, height: grond});
      beeld.append(baan); return {x, baan, a, b};
    });
    for (let i = 0, n = ruim ? 34 : 15; i < n; i++) {
      const d = (i + .5) / n * lang + (i * 7 % 5 - 2), dx = X(d), diep = (i * 5 % 4) / 4, y = kruin(d) + (ruim ? 10 : 7) + diep * (laag - 8);
      if (ps.some(q => q.p.soort === "vakantie" && Math.abs(X(q.a) - dx) < (ruim ? 24 : 13))) continue;
      const z = ps.find(q => /^Zomer/.test(q.p.naam) && d > q.a + 8 && d < q.b);
      beeld.append(z && i % 2 ? parasol(dx, y, (ruim ? 1 : .62) + diep * .25) : boom(dx, y, Math.round(d), (ruim ? .95 : .55) + diep * .3));
    }
    // vlag op de heuvel: kleur én teken geven de stand
    vlakken.forEach(v => {
      const om = v.a > W - 34, k = ruim ? 1.25 : .82, y = kruin(v.x.a) + 3;
      const vl = s("g", {class: "vlag " + v.x.p.status, transform: `translate(${Math.min(W - 3, Math.max(3, v.a))} ${y})`});
      const teken = {rood: "M9-40h8", oranje: "M8.5-42.5a4.4 4.4 0 1 1 6 4q-1.6 1-1.6 2.600M12.900-32.400v.1", groen: "M8-40l3.700 4l6.500-7.500"}[v.x.p.status];
      vl.append(s("g", {transform: `scale(${k})`}, s("path", {d: "M0 0V-52", stroke: "#1d2b4f", "stroke-width": 3, "stroke-linecap": "round"}), s("path", {class: "doek", d: om ? "M0-52h-26l6 11l-6 11h26z" : "M0-52h26l-6 11l6 11h-26z"}),
        s("path", {d: teken, transform: om ? "translate(-25 0)" : "", fill: "none", stroke: v.x.p.status === "oranje" ? "#1d2b4f" : "#fff", "stroke-width": 2.6, "stroke-linecap": "round", "stroke-linejoin": "round"})));
      v.vlag = vl; beeld.append(vl);
    });
    // maanden
    for (let m = 0; m < 12; m++) {
      const a = X((Date.UTC(jaar, m, 1) - Date.UTC(jaar, 0, 1)) / 864e5), b = X((Date.UTC(jaar, m + 1, 1) - Date.UTC(jaar, 0, 1)) / 864e5);
      if (m) svg.append(s("path", {class: "tik", d: `M${a} ${grond}v8`}));
      svg.append(s("text", {class: "maand", x: (a + b) / 2, y: grond + 20, "text-anchor": "middle"}, W > 900 ? MAANDEN[m] : W > 420 ? MAANDEN[m].slice(0, 3) : MAANDEN[m][0].toUpperCase()));
    }
    let eind = -99;
    vlakken.forEach(v => {
      svg.append(s("rect", {class: "staaf " + v.x.p.status, x: Math.min(v.a, W - 7), y: grond + 28, width: Math.max(7, v.b - v.a), height: 9, rx: 4.5}));
      const kort = v.x.p.naam.replace(/s?vakantie$/, ""), br = kort.length * 7.6, mid = Math.min(W - br / 2, Math.max(br / 2, (v.a + v.b) / 2));
      const buren = vlakken.filter(q => q !== v && q.x.p.soort === "vakantie" && q.b - q.a > v.b - v.a);
      if (mid - br / 2 < eind + 4 || v.x.p.soort !== "vakantie" || buren.some(q => Math.abs((q.a + q.b) / 2 - mid) < br / 2 + 22)) return;
      eind = mid + br / 2; svg.append(s("text", {class: "naampje", x: mid, y: grond + 55, "text-anchor": "middle"}, kort));
    });
    const nu = dagNr(vandaag(), jaar);
    if (nu >= 0 && nu < lang) { const x = X(nu + .5), kant = x > W - 70 ? "end" : "start"; beeld.append(s("path", {class: "nu", d: `M${x} 0V${grond}`}), s("text", {class: "nutekst", x: x + (kant === "end" ? -6 : 6), y: 18, "text-anchor": kant}, "Vandaag")); }
    vak.replaceChildren(svg); wijs(true);
  };
  const kies = id => { const x = ps.find(q => q.p.id === id); if (x && x !== gekozen) { gekozen = x; wijs(); } };
  const bij = e => { const d = (e.clientX - vak.getBoundingClientRect().left) / W * lang, af = q => d < q.a ? q.a - d : d > q.b ? d - q.b : 0; return ps.reduce((a, q) => !a || af(q) < af(a) ? q : a, null); };
  let sleep = false;
  vak.addEventListener("pointerdown", e => { sleep = true; const q = bij(e); if (q) kies(q.p.id); });
  vak.addEventListener("pointermove", e => { if (e.pointerType !== "mouse" && !sleep) return; const q = bij(e); if (q) kies(q.p.id); });
  for (const t of ["pointerup", "pointercancel"]) vak.addEventListener(t, () => { sleep = false; });
  vak.addEventListener("click", e => { if (e.pointerType === "mouse" && gekozen) ga("plan", gekozen.p.id); });
  vak.addEventListener("keydown", e => {
    const i = ps.indexOf(gekozen), n = {ArrowRight: i + 1, ArrowUp: i + 1, ArrowLeft: i - 1, ArrowDown: i - 1, Home: 0, End: ps.length - 1}[e.key];
    if (e.key === "Enter" && gekozen) return ga("plan", gekozen.p.id);
    if (n === undefined) return; e.preventDefault(); if (ps[n]) kies(ps[n].p.id);
  });
  const kijk = new ResizeObserver(teken); kijk.observe(vak); wijs();
  return {el, kies, weg: () => kijk.disconnect()};
};
})();
