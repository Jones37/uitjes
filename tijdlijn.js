// Twaalf maanden als lage strook, op schaal. Een vakantie is leeg (nog niets), half gevuld (bezig) of vol met een vinkje (besloten).
// Tikken of Enter springt naar die maand; aanwijzen of pijltjestoetsen laten alvast zien wat het is.
const tijdlijn = (() => {
const MAANDEN = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
const NS = "http://www.w3.org/2000/svg";
const s = (naam, eig = {}, ...kind) => { const e = document.createElementNS(NS, naam); for (const k in eig) e.setAttribute(k, eig[k]); e.append(...kind); return e; };
const h = (naam, klas) => { const e = document.createElement(naam); if (klas) e.className = klas; return e; };
const DAG = d => Date.UTC(...d.split("-").map((x, i) => i === 1 ? x - 1 : +x)) / 864e5;
const erbij = (m, n) => { const [j, k] = m.split("-").map(Number), t = j * 12 + k - 1 + n; return Math.floor(t / 12) + "-" + String(t % 12 + 1).padStart(2, "0"); };
const BOVEN = 20, HOOG = 24, H = 68;

return (begin, plannen, periodes, {wanneer, woord, vandaag, naarMaand}) => {
  const el = h("div"), vak = h("div", "landschap"), regel = h("p", "uitleg"); el.append(vak, regel);
  let start = begin, ps = [], gekozen = null, maand = begin, W = 0, wijzer, staven = [];
  vak.tabIndex = 0; vak.setAttribute("role", "slider"); vak.setAttribute("aria-label", "Vakanties in dit jaar"); vak.setAttribute("aria-valuemin", 1);
  const einde = () => erbij(start, 12), dag = d => DAG(d) - DAG(start + "-01"), lang = () => DAG(einde() + "-01") - DAG(start + "-01"), X = d => d / lang() * W;
  const zoek = () => { ps = plannen.filter(p => p.van < einde() && (p.tot || p.van) >= start).map(p => ({p, a: Math.max(0, dag(p.van)), b: Math.min(lang(), dag(p.tot || p.van) + 1)})); vak.setAttribute("aria-valuemax", Math.max(1, ps.length)); };
  const wijs = x => {
    gekozen = x || null;
    const tekst = x ? `${x.p.naam}, ${wanneer(x.p)}. ${woord(x.p)}.` : "";
    regel.textContent = tekst || "Tik op een vakantie."; vak.setAttribute("aria-valuenow", x ? ps.indexOf(x) + 1 : 1); vak.setAttribute("aria-valuetext", tekst || "Nog niets gekozen");
    for (const v of staven) v.naam?.classList.toggle("aan", v.x === x);
  };
  const teken = () => {
    const breed = Math.round(vak.clientWidth); if (!breed) return; W = breed;
    const midden = BOVEN + HOOG / 2, id = "half" + start;
    const svg = s("svg", {viewBox: `0 0 ${W} ${H}`, width: W, height: H, "aria-hidden": "true"},
      s("defs", {}, s("linearGradient", {id}, s("stop", {offset: .5, class: "half"}), s("stop", {offset: .5, class: "heel"}))), s("rect", {class: "spoor", x: 0, y: BOVEN, width: W, height: HOOG, rx: 6}));
    for (let i = 0; i < 12; i++) {
      const m = erbij(start, i), a = X(dag(m + "-01")), b = X(dag(erbij(m, 1) + "-01")), naam = MAANDEN[+m.slice(5) - 1];
      if (m === maand) svg.append(s("rect", {class: "kader", x: a + 1, y: 1, width: b - a - 2, height: BOVEN + HOOG, rx: 6}));
      else if (i && m !== erbij(maand, 1)) svg.append(s("path", {class: "tik", d: `M${a} ${BOVEN}v${HOOG}`}));
      svg.append(s("text", {class: "maand" + (m === maand ? " aan" : ""), x: (a + b) / 2, y: 14, "text-anchor": "middle"}, W > 900 ? naam : W > 420 ? (naam === "maart" ? "mrt" : naam.slice(0, 3)) : naam[0].toUpperCase()));
    }
    staven = ps.map(x => {
      const b = Math.max(X(x.b), Math.min(W, X(x.a) + 9)), a = Math.min(X(x.a), b - 9), breedte = b - a, st = x.p.status;
      const staaf = s("rect", {class: "staaf " + st, x: a + 1.25, y: BOVEN + 3.25, width: breedte - 2.5, height: HOOG - 6.5, rx: Math.min(5, breedte / 3)});
      if (st === "oranje") staaf.setAttribute("fill", `url(#${id})`);
      svg.append(staaf);
      if (st === "groen" && breedte > 18) svg.append(s("path", {class: "teken", d: `M${(a + b) / 2 - 5} ${midden}l4 4l7-8`}));
      return {x, a, b};
    });
    for (const q of periodes) if (q.van < einde() && q.tot >= start) { const a = X(Math.max(0, dag(q.van))), b = X(Math.min(lang(), dag(q.tot) + 1)); svg.append(s("rect", {class: "dun " + q.kleur, x: a, y: BOVEN + HOOG + 3, width: Math.max(4, b - a), height: 4, rx: 2})); }
    const vrij = [];
    // De langste vakanties krijgen het eerst een naam; wat niet past blijft leeg.
    for (const v of [...staven].sort((p, q) => (q.b - q.a) - (p.b - p.a))) {
      const kort = v.x.p.naam.replace(/s?vakantie$/, ""), br = kort.length * 6.6, mid = Math.min(W - br / 2, Math.max(br / 2, (v.a + v.b) / 2));
      if (v.x.p.soort !== "vakantie" || vrij.some(([a, b]) => mid - br / 2 < b + 4 && mid + br / 2 > a - 4)) continue;
      vrij.push([mid - br / 2, mid + br / 2]); v.naam = s("text", {class: "naampje", x: mid, y: H - 5, "text-anchor": "middle"}, kort); svg.append(v.naam);
    }
    const nu = dag(vandaag());
    if (nu >= 0 && nu < lang()) { const x = Math.max(4, X(nu + .5)); svg.append(s("path", {class: "nulijn", d: `M${x} ${BOVEN}V${BOVEN + HOOG}`}), s("circle", {class: "nupunt", cx: x, cy: BOVEN, r: 4})); }
    vak.replaceChildren(svg); wijs(gekozen);
  };
  const plek = e => (e.clientX - vak.getBoundingClientRect().left) / W * lang();
  // Een tik vlak bij een vakantie is voor die vakantie, anders voor de maand.
  const bij = e => { const d = plek(e), ruim = 22 / W * lang(), af = q => d < q.a ? q.a - d : d > q.b ? d - q.b : 0, q = ps.reduce((a, x) => !a || af(x) < af(a) ? x : a, null); return q && af(q) <= ruim ? q : null; };
  const open = q => { wijs(q); naarMaand(q.p.van < vandaag() ? vandaag().slice(0, 7) : q.p.van.slice(0, 7), q.p); };
  vak.addEventListener("pointermove", e => { if (e.pointerType === "mouse") { const q = bij(e); if (q && q !== gekozen) wijs(q); } });
  vak.addEventListener("click", e => { const q = bij(e); if (q) return open(q); wijs(null); naarMaand(erbij(start, Math.min(11, Math.max(0, Math.floor(plek(e) / lang() * 12))))); });
  vak.addEventListener("keydown", e => {
    const i = ps.indexOf(gekozen), n = {ArrowRight: i + 1, ArrowUp: i + 1, ArrowLeft: Math.max(0, i - 1), ArrowDown: Math.max(0, i - 1), Home: 0, End: ps.length - 1}[e.key];
    if (e.key === "Enter" && gekozen) return open(gekozen);
    if (n === undefined) return; e.preventDefault(); if (ps[n]) wijs(ps[n]);
  });
  new ResizeObserver(() => requestAnimationFrame(() => { if (Math.round(vak.clientWidth) !== W) teken(); })).observe(vak); zoek(); wijs(null);
  return {el, maand: m => {
    maand = m; const oud = start;
    while (m >= einde()) start = erbij(start, 12); while (m < start) start = erbij(start, -12);
    if (oud !== start) zoek();
    if (gekozen && !(gekozen.p.van.slice(0, 7) <= m && (gekozen.p.tot || gekozen.p.van).slice(0, 7) >= m)) gekozen = null;
    if (W) teken();
  }};
};
})();
