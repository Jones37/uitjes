// Het jaar als lage strook, op schaal. Een vakantie is leeg (nog niets), half gevuld (bezig) of vol met een vinkje (besloten).
// Aanwijzen, slepen of pijltjestoetsen kiezen de dichtstbijzijnde.
const tijdlijn = (() => {
const MAANDEN = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
const NS = "http://www.w3.org/2000/svg";
const s = (naam, eig = {}, ...kind) => { const e = document.createElementNS(NS, naam); for (const k in eig) e.setAttribute(k, eig[k]); e.append(...kind); return e; };
const h = (naam, klas, tekst) => { const e = document.createElement(naam); if (klas) e.className = klas; if (tekst) e.textContent = tekst; return e; };
const dagNr = (d, j) => (Date.UTC(...d.split("-").map((x, i) => i === 1 ? x - 1 : +x)) - Date.UTC(j, 0, 1)) / 864e5;
const BOVEN = 24, HOOG = 30, H = 86;

return (jaar, plannen, keuzebalk, {ga, wanneer, hoeLang, woord, vandaag, hoofdletter, strookje}) => {
  const el = h("div"), boven = h("div", "bijschrift"), tekst = h("div", "wat"), vak = h("div", "landschap"), onder = h("div", "onder");
  const lang = (Date.UTC(jaar + 1, 0, 1) - Date.UTC(jaar, 0, 1)) / 864e5;
  const ps = plannen.map(p => ({p, a: Math.max(0, dagNr(p.van, jaar)), b: Math.min(lang, dagNr(p.tot || p.van, jaar) + 1)}));
  let gekozen = ps.find(x => x.p.soort === "vakantie" && x.p.van >= String(jaar)) || ps[0], W = 0, wijzer, staven = [];
  boven.append(tekst, keuzebalk); el.append(boven, vak, onder);
  if (!ps.length) tekst.append(h("p", "naam", "Nog niets in " + jaar));
  vak.tabIndex = 0; vak.setAttribute("role", "slider"); vak.setAttribute("aria-label", "Vakanties in " + jaar); vak.setAttribute("aria-valuemin", 1); vak.setAttribute("aria-valuemax", Math.max(1, ps.length));

  const wijs = () => {
    if (!gekozen) return;
    const {p} = gekozen, naam = h("p", "naam", p.naam), regel = h("p", "", hoofdletter(wanneer(p))), wat = h("p", "woord " + p.status, woord(p));
    wat.append(h("span", "", ", " + hoeLang(p)));
    const knop = h("button", "tweede smal", "Bekijken"); knop.addEventListener("click", () => ga("plan", p.id)); knop.setAttribute("aria-label", p.naam + " bekijken");
    const links = h("div"); onder.replaceChildren(...[strookje(p)].filter(Boolean)); links.append(naam, regel, wat); if (p.bij) links.append(h("p", "bij", p.bij)); tekst.replaceChildren(links, knop);
    vak.setAttribute("aria-valuenow", ps.indexOf(gekozen) + 1); vak.setAttribute("aria-valuetext", `${p.naam}, ${wanneer(p)}, ${woord(p)}`);
    if (!W) return;
    for (const v of staven) { const aan = v.x === gekozen; v.naam?.classList.toggle("aan", aan); if (aan) wijzer.style.transform = `translateX(${Math.min(W - 7, Math.max(7, (v.a + v.b) / 2))}px)`; }
    document.querySelectorAll(".plannen [data-id]").forEach(r => r.classList.toggle("aan", r.dataset.id === p.id));
  };
  const teken = () => {
    const breed = Math.round(vak.clientWidth); if (!breed || breed === W) return; W = breed;
    const X = d => d / lang * W, midden = BOVEN + HOOG / 2, id = "half" + jaar;
    const svg = s("svg", {viewBox: `0 0 ${W} ${H}`, width: W, height: H, "aria-hidden": "true"},
      s("defs", {}, s("linearGradient", {id}, s("stop", {offset: .5, class: "half"}), s("stop", {offset: .5, class: "heel"}))), s("rect", {class: "spoor", x: 0, y: BOVEN, width: W, height: HOOG, rx: 6}));
    for (let m = 0; m < 12; m++) {
      const a = X((Date.UTC(jaar, m, 1) - Date.UTC(jaar, 0, 1)) / 864e5), b = X((Date.UTC(jaar, m + 1, 1) - Date.UTC(jaar, 0, 1)) / 864e5);
      if (m) svg.append(s("path", {class: "tik", d: `M${a} ${BOVEN}v${HOOG}`}));
      svg.append(s("text", {class: "maand", x: (a + b) / 2, y: 15, "text-anchor": "middle"}, W > 900 ? MAANDEN[m] : W > 420 ? MAANDEN[m].slice(0, 3) : MAANDEN[m][0].toUpperCase()));
    }
    staven = ps.map(x => {
      const b = Math.max(X(x.b), Math.min(W, X(x.a) + 9)), a = Math.min(X(x.a), b - 9), breedte = b - a, st = x.p.status;
      const staaf = s("rect", {class: "staaf " + st, x: a + 1.25, y: BOVEN + 1.25, width: breedte - 2.5, height: HOOG - 2.5, rx: Math.min(5, breedte / 3)});
      if (st === "oranje") staaf.setAttribute("fill", `url(#${id})`);
      svg.append(staaf);
      if (st === "groen" && breedte > 18) svg.append(s("path", {class: "teken", d: `M${(a + b) / 2 - 5} ${midden}l4 4l7-8`}));
      return {x, a, b};
    });
    let eind = -99;
    staven.forEach(v => {
      const kort = v.x.p.naam.replace(/s?vakantie$/, ""), br = kort.length * 7.6, mid = Math.min(W - br / 2, Math.max(br / 2, (v.a + v.b) / 2));
      const buren = staven.filter(q => q !== v && q.x.p.soort === "vakantie" && q.b - q.a > v.b - v.a);
      if (mid - br / 2 < eind + 4 || v.x.p.soort !== "vakantie" || buren.some(q => Math.abs((q.a + q.b) / 2 - mid) < br / 2 + 22)) return;
      eind = mid + br / 2; v.naam = s("text", {class: "naampje", x: mid, y: H - 6, "text-anchor": "middle"}, kort); svg.append(v.naam);
    });
    wijzer = s("path", {class: "wijzer", d: `M-6 ${BOVEN + HOOG + 10}l6-7l6 7z`}); svg.append(wijzer);
    const nu = dagNr(vandaag(), jaar);
    if (nu >= 0 && nu < lang) { const x = X(nu + .5); svg.append(s("path", {class: "nulijn", d: `M${x} ${BOVEN - 4}V${BOVEN + HOOG + 4}`}), s("circle", {class: "nupunt", cx: x, cy: BOVEN - 4, r: 4})); }
    vak.replaceChildren(svg); wijs();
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
