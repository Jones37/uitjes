(() => {
"use strict";
const app = document.getElementById("app");
const WOORD = {ja: "Ja", misschien: "Misschien", nee: "Nee"};
const kaal = matchMedia("(prefers-reduced-motion:reduce)").matches;

// Kleine bouwer: alle tekst gaat via textContent, dus inhoud kan nooit als code op de pagina komen.
const maak = (soort, eig = {}, ...kind) => {
  const e = document.createElement(soort);
  for (const [k, v] of Object.entries(eig)) {
    if (k === "klik") e.addEventListener("click", v);
    else if (v === true) e.setAttribute(k, "");
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  e.append(...kind.filter(k => k != null && k !== false));
  return e;
};
// Lijntekeningen, 24 bij 24.
const LIJN = {
  plek: "M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0zM15 10a3 3 0 1 1-6 0a3 3 0 0 1 6 0z",
  auto: "M5 17H3v-5l2-5h14l2 5v5h-2M9 17h6M3 12h18M5 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0M15 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
  eten: "M4 2v7a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2V2M7 2v20M20 15V2a5 5 0 0 0-5 5v6a2 2 0 0 0 2 2h3zv7",
  bed: "M2 5v15M2 9h17a3 3 0 0 1 3 3v8M2 17h20M6 9v8",
  parkeren: "M4 3h16v18H4zM9.500 17V7H13a3 3 0 0 1 0 6H9.500"};
const lijnbeeld = naam => { const t = document.createElement("template"); t.innerHTML = `<svg class="lijnbeeld" viewBox="0 0 24 24" aria-hidden="true"><path d="${LIJN[naam]}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>`; return t.content.firstChild; };
const MAAT = u => typeof u === "string" && /^https:\/\/thumb\.wikimedia\.org\/.*\/960px-/.test(u);
// Een foto in het formaat dat nodig is; zonder foto blijft een groot beeld weg en krijgt een klein vakje een icoon.
const foto = (f, breed, anders = "plek", tekst = "") => {
  const vak = maak("span", {class: "foto"}), leeg = () => breed > 250 ? vak.classList.add("weg") : vak.replaceChildren(lijnbeeld(anders));
  if (!f || !MAAT(f.u)) { leeg(); return vak; }
  const beeld = maak("img", {src: f.u.replace("/960px-", `/${breed}px-`), alt: tekst, width: "360", height: "240", loading: "lazy", decoding: "async", referrerpolicy: "no-referrer"});
  beeld.addEventListener("error", leeg); vak.append(beeld); return vak;
};
const beeldVan = o => o.stappen?.find(x => x.fotos)?.fotos[0] || (Object.hasOwn(BEELDEN, o.beeld) ? BEELDEN[o.beeld] : null);
const grootBeeld = o => { const f = beeldVan(o); return maak("div", {class: "beeld"}, maak("button", {"aria-label": "Foto groot bekijken: " + (f?.wat || o.naam), klik: () => kijk([f], 0)}, foto(f, 960))); };
// Foto's groot bekijken. Veeg voor de volgende; een tik op de foto haalt hem dichterbij. Hier staat ook wie de foto maakte.
let kijker = null;
const kijk = (fs, nr) => {
  const rij = maak("ul", {}, ...fs.map(f => {
    const vlak = maak("div", {class: "vlak"}), knop = maak("button", {"aria-label": "Dichterbij: " + (f.wat || "foto"), "aria-pressed": "false"}, maak("img", {src: f.u, alt: f.wat || "", width: "960", height: "640", decoding: "async", referrerpolicy: "no-referrer"}));
    knop.addEventListener("click", e => {
      const b = knop.getBoundingClientRect(), x = (e.clientX - b.left) / b.width || .5, y = (e.clientY - b.top) / b.height || .5, dicht = vlak.classList.toggle("dichtbij");
      knop.setAttribute("aria-pressed", String(dicht)); if (dicht) vlak.scrollTo(knop.offsetWidth * x - vlak.clientWidth / 2, knop.offsetHeight * y - vlak.clientHeight / 2);
    });
    vlak.append(knop);
    return maak("li", {}, vlak, maak("p", {}, f.wat && f.wat + ". ", maak("a", {href: f.bron, target: "_blank", rel: "noopener noreferrer"}, "Foto: " + f.door)));
  }));
  kijker = maak("dialog", {class: "kijker", "aria-label": "Foto's"}, maak("button", {class: "sluit", klik: () => history.back()}, "Sluiten"), rij);
  kijker.addEventListener("cancel", e => { e.preventDefault(); history.back(); });
  document.body.append(kijker); kijker.showModal(); rij.scrollLeft = rij.clientWidth * nr;
  // De terugknop en de veeg terug sluiten alleen de foto.
  history.pushState({...history.state, foto: true}, "");
};
const sluitFoto = () => { kijker.close(); kijker.remove(); kijker = null; };

// ---- opslag op dit toestel ----
const los = {};
const lees = k => { if (window.VOORBEELD) return los[k] ? JSON.parse(los[k]) : null; try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const schrijf = (k, v) => { if (window.VOORBEELD) { los[k] = JSON.stringify(v); return; } try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const uitLink = new URLSearchParams(location.hash.slice(1));
const inLink = uitLink.get("k"), direct = uitLink.get("ga");
const code = window.VOORBEELD ? "voorbeeld" : inLink || lees("kiezen-code");
if (inLink) schrijf("kiezen-code", inLink);
// De code blijft in het adres staan, zodat een snelkoppeling op het beginscherm van een iPhone hem meeneemt.
if (code && !window.VOORBEELD) history.replaceState(history.state, "", "#k=" + encodeURIComponent(code));
// Wie dit toestel gebruikt. Dat is geen slot (dat is de code), alleen zodat ieders keuzes apart blijven.
let wie = lees("kiezen-wie") || "";

// ---- verbinding ----
const vraag = async (bericht, ms = 25000) => {
  if (window.VOORBEELD) return window.VOORBEELD({...bericht, wie});
  const stop = new AbortController(), klok = setTimeout(() => stop.abort(), ms);
  try {
    // text/plain houdt het een eenvoudig verzoek; Apps Script beantwoordt geen voorcontrole van de browser.
    const r = await fetch(ADRES, {method: "POST", credentials: "omit", headers: {"Content-Type": "text/plain;charset=utf-8"}, body: JSON.stringify({...bericht, code, wie}), signal: stop.signal});
    return await r.json();
  } finally { clearTimeout(klok); }
};

// ---- toestand ----
let tab = "nu", maand = "", gekozenDag = "", deel = {};
let data = null, R = null, st = null, scherm = "", terugNaarEinde = false, bezig = false, stand = 0, jaar = 0;
const nummer = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, "0")).join("");
const sleutel = () => "kiezen-" + code + "-" + wie + "-" + R.ronde, voorraad = () => "kiezen-inhoud-" + code + "-" + wie;
const leeg = () => ({keuzes: {}, liefst: "", opmerking: "", plek: 0, extra: false, bewaard: ""});
const inhoud = () => JSON.stringify([st.keuzes, st.liefst, st.opmerking.trim()]);
const vast = () => schrijf(sleutel(), st);
const neem = d => { if (d.wie && wie && d.wie !== wie) return; data = d; schrijf(voorraad(), d); };
// Periodes staan als één rij tussen de plannen; de rest van de site ziet alleen echte plannen.
const periodes = () => data.plannen.find(p => p.soort === "periodes")?.lijst || [];
const plannen = () => data.plannen.filter(p => p.soort !== "periodes");
const ik = () => data.mensen?.find(m => m.id === wie);
const kiesRonde = id => {
  R = data.rondes[id];
  const hier = lees(sleutel());
  st = {...leeg(), ...hier};
  if (!hier && R.mijn) { Object.assign(st, R.mijn); st.bewaard = inhoud(); }
  // Een optie die intussen is afgestreept, telt niet meer mee.
  const er = new Set(R.opties.map(o => o.id));
  for (const id of Object.keys(st.keuzes)) if (!er.has(id)) delete st.keuzes[id];
  if (!er.has(st.liefst)) st.liefst = "";
  if (st.bewaard) { const [k, l, t] = JSON.parse(st.bewaard); for (const id of Object.keys(k)) if (!er.has(id)) delete k[id]; st.bewaard = JSON.stringify([k, er.has(l) ? l : "", t]); }
};
const eerst = () => Math.min(R.eerst || 3, R.opties.length);
const met = k => R.opties.filter(o => st.keuzes[o.id] === k);
const favorieten = () => met("ja").length ? met("ja") : met("misschien");

// Drie hoofddelen, op elk hoofdscherm op dezelfde plek. Alles daaronder is één stap diep en heeft "Terug".
const HOOFD = ["nu", "kalender", "ideeen"];
const TABS = {nu: ["Nu", "M12 21a9 9 0 1 0 0-18a9 9 0 0 0 0 18zM12 7v5l3 2"], kalender: ["Kalender", "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"], ideeen: ["Ideeën", "M12 3l2.600 5.600l6 .700l-4.500 4.100l1.200 6L12 16.400L6.700 19.400l1.200-6L3.400 9.300l6-.700z"]};
// Het menu wordt één keer gemaakt en staat onder #app, het enige deel dat schuift. Zo kan het nooit meeschuiven of blijven hangen.
const menu = maak("nav", {class: "tabs", "aria-label": "Hoofddelen", hidden: true}, ...HOOFD.map(t => {
  const k = maak("button", {"data-deel": t, klik: () => scherm === t ? app.scrollTo({top: 0, behavior: kaal ? "auto" : "smooth"}) : ga(t)}), svg = document.createElement("template");
  svg.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${TABS[t][1]}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  k.append(svg.content.firstChild, maak("span", {}, TABS[t][0])); return k;
}));
app.after(menu);
// Inzoomen staat uit. Safari op de iPhone slaat de instelling in de pagina over, daarom ook hier.
for (const e of ["gesturestart", "gesturechange"]) document.addEventListener(e, x => x.preventDefault(), {passive: false});
document.addEventListener("touchmove", e => { if (e.touches.length > 1) e.preventDefault(); }, {passive: false});
// De iPhone schuift de hele pagina omhoog voor het toetsenbord en zet hem niet altijd terug.
const typt = () => /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName) && document.activeElement.type !== "checkbox";
const zetRecht = () => setTimeout(() => { if (!typt() && (scrollX || scrollY)) scrollTo(0, 0); }, 80);
document.addEventListener("focusout", zetRecht); window.visualViewport?.addEventListener("resize", zetRecht);
const toon = (naam, ...delen) => {
  scherm = naam; stand++; bezig = false; app.className = "s-" + naam;
  app.replaceChildren(...delen.flat().filter(Boolean));
  menu.hidden = ![...HOOFD, "plan"].includes(naam); document.body.classList.toggle("metmenu", !menu.hidden);
  for (const k of menu.children) k.dataset.deel === tab ? k.setAttribute("aria-current", "page") : k.removeAttribute("aria-current");
  app.scrollTop = 0;
  const h = app.querySelector("h1,h2");
  if (h) { h.tabIndex = -1; h.focus({preventScroll: true}); }
};
const melding = (kop, tekst, knop) => toon("melding", maak("h1", {class: "titel"}, kop), maak("p", {class: "zin"}, tekst), knop && maak("div", {class: "balk"}, maak("button", {class: "groot", klik: knop[1]}, knop[0])));

// ---- schermen ----
const start = () => {
  const o = R.opties.slice(0, 3);
  toon("start",
    maak("div", {class: "boven"}, naarBegin()),
    maak("h1", {class: "titel"}, R.titel),
    maak("p", {class: "zin"}, R.intro),
    maak("div", {class: "drieluik"}, ...o.map(x => foto(beeldVan(x), 330))),
    maak("div", {class: "balk"}, maak("button", {class: "groot", klik: () => { vast(); verder(); }}, Object.keys(st.keuzes).length ? "Verdergaan" : "Beginnen")));
};
const verder = () => {
  const eind = st.extra ? R.opties.length : eerst();
  st.plek < eind ? kaart() : favoriet();
};
const kaart = () => {
  const o = R.opties[st.plek], gekozen = st.keuzes[o.id], eind = st.extra ? R.opties.length : eerst();
  const beeld = grootBeeld(o);
  const kies = (k, knop) => {
    if (bezig) return; bezig = true;
    st.keuzes[o.id] = k;
    if (st.liefst && st.keuzes[st.liefst] !== "ja") st.liefst = "";
    if (!terugNaarEinde) st.plek++;
    vast();
    for (const b of knop.parentNode.children) b.setAttribute("aria-pressed", b === knop);
    beeld.querySelector(".stempel")?.remove();
    beeld.append(maak("div", {class: "stempel " + k}, WOORD[k]));
    const toen = stand;
    setTimeout(() => { if (toen !== stand) return; if (terugNaarEinde) { terugNaarEinde = false; st.plek = eind; vast(); favoriet(); } else verder(); }, kaal ? 350 : 650);
  };
  const rechts = terugNaarEinde ? "" : st.extra
    ? maak("button", {class: "stil", klik: () => { st.plek = R.opties.length; vast(); favoriet(); }}, "Genoeg gezien")
    : `${st.plek + 1} van ${eind}`;
  toon("kaart",
    maak("div", {class: "boven"},
      terugNaarEinde ? maak("button", {class: "stil", klik: () => { terugNaarEinde = false; st.plek = eind; einde(); }}, "Terug")
        : st.plek > 0 ? maak("button", {class: "stil", klik: () => { st.plek--; vast(); kaart(); }}, "Vorige") : naarBegin(),
      maak("span", {}, rechts)),
    beeld,
    maak("h1", {class: "titel"}, o.naam), maak("p", {class: "plek"}, o.plek),
    o.advies && maak("p", {class: "advies"}, o.advies),
    maak("p", {class: "zin"}, o.zin),
    maak("dl", {class: "feiten"}, ...o.feiten.flatMap(([k, v]) => [maak("dt", {}, k), maak("dd", {}, v)])),
    maak("details", {}, maak("summary", {}, "Meer weten"),
      maak("dl", {class: "meer"}, ...o.meer.flatMap(([k, v]) => [maak("dt", {}, k), maak("dd", {}, v)])),
      maak("ul", {}, ...o.links.filter(l => l[1].startsWith("https://")).map(([t, u]) => maak("li", {}, maak("a", {href: u, target: "_blank", rel: "noopener noreferrer"}, t))))),
    maak("div", {class: "balk"}, maak("div", {class: "antwoord", role: "group", "aria-label": `${R.vraag} ${o.naam}`},
      ...Object.keys(WOORD).map(k => { const b = maak("button", {"aria-pressed": String(gekozen === k)}, WOORD[k]); b.addEventListener("click", () => kies(k, b)); return b; }))));
};
const favoriet = () => {
  const f = favorieten();
  if (f.length < 2) { st.liefst = f.length ? f[0].id : ""; vast(); return einde(); }
  if (f.some(o => o.id === st.liefst)) return einde();
  const kies = id => { st.liefst = id; vast(); einde(); };
  toon("favoriet",
    maak("h1", {class: "titel"}, "Welke het liefst?"),
    maak("ul", {class: "rijen"}, ...f.map(o => maak("li", {}, maak("button", {class: "kies", klik: () => kies(o.id)}, foto(beeldVan(o), 250), maak("span", {}, o.naam))))),
    maak("div", {class: "balk"}, maak("button", {class: "groot", klik: () => kies("")}, "Maakt me niet uit")));
};
const rijen = () => maak("ul", {class: "rijen"}, ...R.opties.filter(o => st.keuzes[o.id]).map(o => maak("li", {}, maak("button", {
  "aria-label": `${o.naam}, ${WOORD[st.keuzes[o.id]]}. Veranderen`,
  klik: () => { st.plek = R.opties.indexOf(o); terugNaarEinde = true; kaart(); }}, foto(beeldVan(o), 250), maak("span", {}, o.naam), maak("span", {}, o.id === st.liefst && met("ja").length + met("misschien").length > 1 ? "Het liefst" : WOORD[st.keuzes[o.id]])))));
const einde = () => {
  const over = R.opties.length - R.opties.filter(o => st.keuzes[o.id]).length;
  const vak = maak("textarea", {id: "op", maxlength: "1000", "aria-describedby": "uitleg"});
  vak.value = st.opmerking;
  vak.addEventListener("input", () => { st.opmerking = vak.value; vast(); });
  const fout = maak("div", {role: "alert"});
  const knop = maak("button", {class: "groot"}, "Klaar");
  knop.addEventListener("click", () => bewaar(knop, fout));
  toon("einde",
    maak("h1", {class: "titel"}, "Wil je nog iets zeggen" + (ik()?.naam ? ", " + ik().naam : "") + "?"),
    maak("label", {for: "op", id: "uitleg"}, "Hoeft niet. Mis je een plek, schrijf die dan hier."),
    vak, rijen(),
    maak("div", {class: "balk"}, fout, knop,
      over > 0 && maak("button", {class: "stil midden", klik: () => {
        st.extra = true; const i = R.opties.findIndex(o => !st.keuzes[o.id]); st.plek = i; vast(); kaart();
      }}, over === 1 ? "Nog 1 ander land bekijken" : `Nog ${over} andere bekijken`)));
};
const bewaar = async (knop, fout) => {
  if (knop.disabled) return;
  const wat = inhoud(), van = wie;
  if (wat === st.bewaard) return klaar();
  knop.disabled = true; knop.textContent = "Even bewaren"; fout.replaceChildren();
  // Hetzelfde antwoord houdt bij een nieuwe poging hetzelfde nummer, zodat het nooit dubbel in de lijst komt.
  if (st.poging?.wat !== wat) st.poging = {wat, id: nummer()};
  vast();
  const toen = stand;
  try {
    const r = await vraag({actie: "bewaar", ronde: R.ronde, id: st.poging.id, keuzes: st.keuzes, liefst: st.liefst, opmerking: st.opmerking.trim()});
    if (!r || !r.goed) throw new Error("geweigerd");
    if (van !== wie) return;
    st.bewaard = wat; vast(); neem(r); if (data.rondes[R.ronde]) R = data.rondes[R.ronde];
    if (toen === stand) klaar();
  } catch {
    knop.disabled = false; knop.textContent = "Opnieuw proberen";
    fout.replaceChildren(maak("p", {class: "fout"}, "Nog niet bewaard. Kijk of je internet hebt en probeer het opnieuw. Je antwoorden staan nog op dit toestel."));
  }
};
const klaar = () => {
  const t = document.createElement("template");
  t.innerHTML = '<svg class="vink" viewBox="0 0 100 100" aria-hidden="true"><path pathLength="1" d="M50 6a44 44 0 1 1-.1 0"/><path pathLength="1" d="M30 52l14 14 27-31"/></svg>';
  const samen = (R.samen || []).map(id => R.opties.find(o => o.id === id)).filter(Boolean);
  toon("klaar", t.content.firstChild,
    maak("h1", {}, "Bewaard"), maak("p", {class: "zin ruim"}, "Je hoeft niets meer te doen."),
    samen.length > 0 && maak("p", {class: "advies ruim"}, "Dit vinden jullie allebei leuk: " + samen.map(o => o.naam).join(", ") + "."),
    maak("div", {class: "balk"}, maak("button", {class: "tweede", klik: () => ga("ideeen")}, "Naar de ideeën"),
      maak("button", {class: "stil midden", klik: () => { st.plek = R.opties.length; einde(); }}, "Toch iets veranderen")));
};
const keuzeBegin = () => st.bewaard && st.bewaard === inhoud() ? klaar() : start();

// ---- overzicht ----
const KLEUR = {rood: ["Nog niets"], oranje: ["Bezig"], groen: ["Besloten"]};
// Zelfde tekens als in de tijdlijn: leeg is nog niets, half is bezig, vol met vinkje is besloten.
const stoplicht = status => {
  const t = document.createElement("template");
  t.innerHTML = `<svg class="licht ${status}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/>${status === "oranje" ? '<path class="vol" d="M12 2a10 10 0 0 1 0 20z"/>' : status === "groen" ? '<path class="vink" d="M7.500 12.500l3 3l6-6.500"/>' : ""}</svg>`;
  return t.content.firstChild;
};
const woord = p => p.label || KLEUR[p.status][0];
const MND = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
const DAG = ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"];
const los3 = d => d.split("-").map(Number);
const wanneer = p => {
  if (!p.van) return p.wanneer || "Nog geen dag";
  const [j, m, d] = los3(p.van);
  if (!p.tot || p.tot === p.van) return `${DAG[new Date(j, m - 1, d).getDay()]} ${d} ${MND[m - 1]}`;
  const [j2, m2, d2] = los3(p.tot);
  if (m === m2 && d2 === d + 1) return `${d} en ${d2} ${MND[m - 1]}`;
  return `${d}${m === m2 && j === j2 ? "" : " " + MND[m - 1]} t/m ${d2} ${MND[m2 - 1]}`;
};
const vandaag = () => { const n = new Date(); return [n.getFullYear(), n.getMonth() + 1, n.getDate()].map(x => String(x).padStart(2, "0")).join("-"); };
const voorbij = p => p.van && (p.tot || p.van) < vandaag();
const teKiezen = p => p.keuze && data.rondes[p.keuze] && p.status === "oranje";
const dagen = d => Math.round((new Date(...los3(d).map((x, i) => i === 1 ? x - 1 : x)) - new Date(...los3(vandaag()).map((x, i) => i === 1 ? x - 1 : x))) / 864e5);
const hoeLang = p => {
  const n = dagen(p.van);
  if (n < 0) return "nu bezig";
  if (n < 2) return ["vandaag", "morgen"][n];
  if (n < 14) return `over ${n} dagen`;
  return n < 70 ? `over ${Math.round(n / 7)} weken` : `over ${Math.round(n / 30.4)} maanden`;
};
const rij = (p, extra = {}) => maak("li", {}, maak("button", {class: "plan", klik: () => ga("plan", p.id), ...extra}, stoplicht(p.status),
  maak("span", {}, maak("b", {}, p.naam), maak("span", {}, wanneer(p)), (p.kort || p.bij) && maak("span", {}, p.kort || p.bij)),
  maak("span", {class: "rechts"}, maak("span", {class: "woord " + p.status}, woord(p)), p.van && !voorbij(p) && maak("span", {class: "telaf"}, hoeLang(p)))));
const lijst = ps => maak("ul", {class: "plannen"}, ...ps.map(p => rij(p)));
const naarBegin = () => maak("button", {class: "stil", klik: () => ga("begin")}, "Terug");
const op = (a, b) => (a.van || "9999") < (b.van || "9999") ? -1 : 1;

const idee = p => maak("li", {}, maak("button", {class: "idee", klik: () => ga("plan", p.id)}, foto(beeldVan(p), 500),
  maak("b", {}, p.naam), maak("span", {}, p.stappen ? [p.kort, p.van ? "past op " + wanneer(p) : p.wanneer && p.wanneer[0].toLowerCase() + p.wanneer.slice(1)].filter(Boolean).join(", ") : woord(p))));

// ---- Ideeën: waar jullie over kunnen beslissen ----
const TREDE = ["Ontvangen", "Wordt uitgezocht", "Klaar"];
const ideeen = () => {
  const nu = plannen().filter(p => !voorbij(p)), stem = nu.filter(teKiezen).sort(op), los = nu.filter(p => p.soort !== "vakantie" && p.status !== "groen" && !(p.wens && !p.stappen)).sort(op);
  const oud = plannen().filter(p => p.soort !== "vakantie" && voorbij(p) && p.status === "groen").sort(op).reverse(), vz = verzoeken();
  toon("ideeen", maak("h1", {class: "alleenlezen"}, "Ideeën"),
    ...stem.map(p => { const r = data.rondes[p.keuze]; return maak("section", {class: "stem"}, maak("h2", {class: "tussen"}, r.titel),
      maak("div", {class: "drieluik"}, ...r.opties.slice(0, 3).map(o => foto(beeldVan(o), 330))),
      maak("button", {class: r.mijn ? "tweede" : "groot", klik: () => ga("keuze", p.keuze)}, r.mijn ? "Mijn keuze bekijken" : p.kiesknop || "Meekiezen")); }),
    maak("h2", {class: "tussen"}, "Een dagje weg"),
    los.length ? maak("ul", {class: "ideeen"}, ...los.map(idee)) : maak("p", {class: "zin"}, "Zeg waar je zin in hebt, dan komt hier een compleet plan."),
    maak("button", {class: "tweede", klik: () => ga("nieuw")}, "Uitje vragen"),
    vz.length > 0 && maak("section", {}, maak("h2", {class: "tussen"}, "Jullie verzoeken"), maak("ul", {class: "verzoeken"}, ...vz.map(v => maak("li", {}, maak("b", {}, v.wat),
      maak("ol", {class: "voortgang", "aria-label": "Stand: " + TREDE[v.trede - 1]}, ...TREDE.map((t, i) => maak("li", {class: i < v.trede ? "af" : null}, t))), v.trede === 3 && maak("button", {class: "stil", klik: () => ga("plan", v.id)}, "Voorstel bekijken")))),
      maak("p", {class: "bij"}, "Uitzoeken gebeurt niet meteen. Haast? Zeg het ook in de chat.")),
    oud.length > 0 && maak("details", {}, maak("summary", {}, "Geweest"), lijst(oud)));
};

// ---- De volgende stap: één ding dat nu aan de beurt is ----
const belNaam = k => `${k.naam} bellen`;
const volgende = p => {
  const n = dagen(p.van), nu = new Date(), klok = String(nu.getHours()).padStart(2, "0") + ":" + String(nu.getMinutes()).padStart(2, "0"), stappen = []; let nr = -1;
  for (const x of p.stappen) { if (x.dag) nr++; else stappen.push({...x, d: plus(p.van, Math.max(0, nr))}); }
  // Een keuze of een nee telt alleen zolang de plekken van toen er nog staan.
  const bij = x => { const k = p.kies?.find(q => q.stap === x.wat), namen = (x.keuzes || []).map(q => q.naam); return !k || !x.keuzes || (k.optie === "geen" ? k.van === namen.join("|") : namen.includes(k.optie)) ? k?.optie : ""; };
  const dag = d => ["vandaag", "morgen"][dagen(d)] || DAG[(weekdag(d) + 1) % 7], komt = stappen.filter(x => x.d > vandaag() || (x.d === vandaag() && x.tijd > klok));
  const eten = () => {
    for (const x of komt.filter(q => q.keuzes && dagen(q.d) <= 7)) {
      if (!bij(x)) return {d: x.d, kop: `Kies waar jullie ${dag(x.d)} eten`, zin: `Er ${x.keuzes.length === 1 ? "staat 1 plek" : `staan ${x.keuzes.length} plekken`} klaar.${x.terug ? "" : ` Mijn advies: ${x.keuzes[0].naam}.`}`, stap: x.wat, knop: "Plek kiezen"};
      const k = x.keuzes.find(q => q.naam === bij(x));
      if (k?.bel && !(p.ingepakt || []).includes("dag:" + belNaam(k))) return {d: x.d, kop: `Bel ${k.naam} voor ${dag(x.d)}`, zin: `Vraag of er om ${x.tijd} plek is voor jullie.`, bel: k};
    }
  };
  // Onderweg telt wat er zo komt, behalve als het eten van vandaag nog niet geregeld is.
  const straks = n <= 0 && komt.find(x => x.d === vandaag()), regel = eten();
  // Vlak voor vertrek gaat inpakken voor alles: de avond ervoor vanaf 17:00 en op de dag zelf tot jullie weggaan.
  const inpakken = () => {
    if (!(n >= 0 && n <= 2 && p.mee)) return;
    const t = p.mee.tassen.map(id => (data.tassen || []).find(q => q.id === id)).filter(Boolean), klaar = t.filter(q => q.items.every(i => (p.ingepakt || []).includes(q.id + ":" + i))).length;
    if (klaar < t.length) return {kop: "Pak de tassen in", zin: `${klaar} van de ${t.length} klaar. ${n === 0 ? "Jullie gaan vandaag." : `Jullie gaan ${["vandaag", "morgen", "overmorgen"][n]}${stappen[0]?.wat === "Vertrek" ? " om " + stappen[0].tijd : ""} weg.`}`, mee: true, knop: "Inpaklijst openen"};
  }, tas = inpakken();
  if (tas && ((n === 1 && klok >= "17:00") || (n === 0 && klok < (stappen[0]?.tijd || "")))) return tas;
  if (straks && regel?.d !== vandaag()) {
    const bezigMet = stappen.filter(x => x.d === vandaag() && x.tijd <= klok).pop(), plek = x => bij(x) && bij(x) !== "geen" ? `${x.wat}: ${bij(x)}` : x.wat;
    return {kop: `${straks.tijd} ${plek(straks)}`, zin: bezigMet ? `Nu: ${plek(bezigMet)}.` : "Zo begint de dag.", stap: straks.wat, knop: "Bekijk deze stap"};
  }
  if (regel) return regel;
  if (tas) return tas;
  return {kop: n > 1 ? "Alles is geregeld" : "Jullie zijn er klaar voor", zin: komt[0] ? `Eerst: ${komt[0].wat}, ${dag(komt[0].d)} om ${komt[0].tijd}.` : "Geniet ervan."};
};
const stapKaart = (p, wissel) => {
  const v = volgende(p), fout = maak("div", {role: "alert"}), acties = [];
  if (v.bel) {
    const gebeld = maak("button", {}, "Gebeld");
    gebeld.addEventListener("click", async () => {
      if (gebeld.disabled) return; gebeld.disabled = true; fout.replaceChildren(); const wat = belNaam(v.bel);
      try {
        for (const doe of ["erbij", "aan"]) { const a = await vraag({actie: "mee", plan: p.id, tas: "dag", doe, wat}); if (!a?.goed) throw new Error("geweigerd"); }
        if (!p.mee.dag.includes(wat)) p.mee.dag.push(wat); p.ingepakt = [...(p.ingepakt || []), "dag:" + wat]; schrijf(voorraad(), data); if (scherm === "nu") teken();
      } catch { gebeld.disabled = false; fout.replaceChildren(maak("p", {class: "fout"}, "Nog niet bewaard. Kijk of je internet hebt en probeer het opnieuw.")); }
    });
    acties.push(maak("a", {href: "tel:" + v.bel.bel.replace(/\D/g, "")}, "Bel " + v.bel.bel), gebeld);
  } else if (v.knop) acties.push(maak("button", {klik: () => {
    if (v.mee) { wissel("meenemen"); const m = document.getElementById("mee"); if (m) { m.open = true; m.scrollIntoView({block: "start"}); m.querySelector("summary").focus({preventScroll: true}); } return; }
    const li = [...document.querySelectorAll(".stap")].find(e => e.querySelector(".watregel b").textContent === v.stap); if (li) { wissel(li.closest("[data-dagdeel]").dataset.dagdeel); li.open = true; li.scrollIntoView({block: "start"}); li.querySelector("summary").focus({preventScroll: true}); } }}, v.knop));
  return maak("section", {class: "stapnu", "aria-label": "Nu aan de beurt"}, maak("h1", {}, v.kop), maak("p", {}, v.zin), acties.length > 0 && maak("div", {class: "acties"}, ...acties), fout);
};
// Verzoeken: waar het staat. "bezig" wordt in het blad gezet als het uitzoeken begint.
const verzoeken = () => plannen().filter(p => !voorbij(p)).flatMap(p => [
  ...(p.wens && p.status !== "groen" ? [{wat: p.soort === "vakantie" ? `${p.naam}: ${p.wens}` : p.wens, trede: p.stappen ? 3 : p.bezig ? 2 : 1, id: p.id}] : []),
  ...(p.kies || []).filter(k => k.optie === "geen" && p.stappen?.some(x => x.wat === k.stap && (x.keuzes || []).map(q => q.naam).join("|") === k.van)).map(k => ({wat: `Iets anders voor ${k.stap}${k.reden ? ": " + k.reden : ""}`, trede: p.bezig ? 2 : 1, id: p.id}))]);

// ---- Nu: het eerstvolgende uitje, meteen open ----
const nuScherm = () => {
  const straks = plannen().filter(p => p.soort !== "vakantie" && p.status === "groen" && p.van && p.stappen && !voorbij(p)).sort(op)[0], stem = plannen().find(p => teKiezen(p) && !data.rondes[p.keuze].mijn);
  if (straks && dagen(straks.van) < 31) return plan(straks.id, true);
  const vrij = plannen().filter(p => p.soort === "vakantie" && !voorbij(p)).sort(op)[0];
  toon("nu", maak("section", {class: "stapnu", "aria-label": "Nu aan de beurt"}, maak("h1", {}, stem ? data.rondes[stem.keuze].titel : "Kies jullie volgende uitje"),
      maak("p", {}, stem ? data.rondes[stem.keuze].intro : "De plannen liggen klaar bij Ideeën."), maak("div", {class: "acties"}, maak("button", {klik: () => stem ? ga("keuze", stem.keuze) : ga("ideeen")}, stem ? "Meekiezen" : "Ideeën bekijken"))),
    maak("p", {class: "zin"}, straks ? `Het eerste uitje is ${straks.naam}, ${wanneer(straks)}.` : "Is er een uitje gekozen, dan staat hier het hele plan voor de dag."),
    vrij && maak("p", {class: "zin"}, `${dagen(vrij.van) <= 0 ? "Jullie hebben nu vrij" : "Jullie zijn weer vrij"}: ${vrij.naam}, ${wanneer(vrij)}.`),
    straks && maak("button", {class: "tweede ruimte", klik: () => ga("plan", straks.id)}, "Uitje bekijken"), wieLijn());
};
const hoofdletter = t => t[0].toUpperCase() + t.slice(1);

// Verstuurt iets over een plan. De tekst blijft staan tot de opslag het heeft bevestigd.
const stuur = async (knop, fout, bericht, daarna) => {
  if (knop.disabled) return;
  const tekst = knop.textContent, toen = stand;
  knop.disabled = true; knop.textContent = "Even doorgeven"; fout.replaceChildren();
  const vorige = lees("kiezen-poging"), wat = JSON.stringify(bericht), id = vorige?.wat === wat ? vorige.id : nummer();
  schrijf("kiezen-poging", {wat, id});
  try {
    const r = await vraag({...bericht, id});
    if (!r || !r.goed) throw new Error("geweigerd");
    schrijf("kiezen-poging", null); neem(r); daarna(toen === stand);
  } catch {
    knop.disabled = false; knop.textContent = tekst;
    fout.replaceChildren(maak("p", {class: "fout"}, "Nog niet doorgegeven. Kijk of je internet hebt en probeer het opnieuw."));
  }
};
const link = (t, u) => typeof u === "string" && u.startsWith("https://") ? maak("a", {href: u, target: "_blank", rel: "noopener noreferrer"}, t) : t;
const parkeer = k => maak("div", {class: "parkeer"},
  maak("details", {}, maak("summary", {}, maak("span", {class: "pbord", "aria-hidden": "true"}, "P"), maak("span", {}, k.kort || k.tarief)),
    maak("p", {}, maak("b", {}, k.naam)), maak("p", {}, k.tarief + (k.zeker === false && !/bevestigd/.test(k.tarief) ? " (niet bevestigd)" : "") + ". " + k.lopen + "."), maak("p", {}, k.waarom), k.let && maak("p", {}, k.let),
    maak("p", {class: "plinks"}, k.looproute && link("Mooie looproute", k.looproute), k.bron && link("Tarief nakijken", k.bron))),
  maak("a", {href: k.route, target: "_blank", rel: "noopener noreferrer", "aria-label": "Route naar " + k.naam}, "Route"));

// ---- een activiteit: één regel, met foto's en uitleg na een tik ----
const fotoStrook = alle => {
  const fs = alle.filter(f => MAAT(f.u)), strook = maak("div", {class: "fotos", role: "group", "aria-label": "Foto's"});
  strook.append(...fs.map((f, i) => {
    const beeld = maak("img", {src: f.u.replace("/960px-", "/500px-"), alt: "", width: "480", height: "320", referrerpolicy: "no-referrer", decoding: "async"}), knop = maak("button", {"aria-label": "Foto groot bekijken: " + f.wat, klik: () => kijk(fs, i)}, beeld);
    beeld.addEventListener("error", () => { knop.remove(); if (!strook.children.length) strook.replaceWith(maak("p", {}, "De foto's laden nu niet.")); });
    return knop;
  }));
  return strook;
};
const kaartknop = (naam, zoek) => { const a = maak("a", {class: "kaartknop", href: opKaart(zoek), target: "_blank", rel: "noopener noreferrer", "aria-label": naam + " in Google Maps"}, lijnbeeld("plek"), "Maps"); return a; };
const opKaart = a => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(a);
const weerzin = w => { const z = w.querySelector(".alleenlezen")?.textContent; return z ? z[0].toUpperCase() + z.slice(1) + "." : ""; };
const stap = (p, y, w, open) => {
  const namen = (y.keuzes || []).map(k => k.naam), k0 = p.kies?.find(k => k.stap === y.wat);
  const geen = k0?.optie === "geen" && k0.van === namen.join("|"), gekozen = y.keuzes?.find(k => k.naam === k0?.optie), x = gekozen ? {...y, ...gekozen} : y;
  const bij = geen ? "Er komt een nieuw voorstel" : gekozen ? gekozen.naam : y.keuzes ? "Nog kiezen" : "";
  const soort = x.maps && /hotel/i.test(x.maps) || /^Inchecken/.test(x.wat) ? "bed" : y.keuzes || /eten|ontbijt|lunch|pannenkoek/i.test(x.wat) ? "eten" : /^Parkeren/.test(x.wat) ? "parkeren" : /^(Vertrek|Naar huis)/.test(x.wat) ? "auto" : "plek";
  const kop = [maak("span", {class: "tijd"}, x.tijd), foto(geen ? null : x.fotos?.[0], 250, soort), maak("span", {class: "watregel"}, maak("b", {}, x.wat), bij && maak("span", {class: "bij"}, bij)), w].filter(Boolean);
  if (!x.uitleg && !x.parkeer && !x.fotos && !x.route && !x.link && !x.maps && !x.keuzes) return maak("li", {}, maak("div", {class: "stapkop"}, ...kop));
  const vak = maak("details", {class: "stap", open: open ? "" : null}, maak("summary", {class: "stapkop"}, ...kop)), li = maak("li", {}, vak), fout = maak("div", {role: "alert"});
  // Foto's pas ophalen als iemand de activiteit opent; dat scheelt laden onderweg.
  const fotos = () => { if (vak.open && x.fotos && !geen && !vak.querySelector(".fotos")) vak.querySelector("summary").after(fotoStrook(x.fotos)); };
  vak.addEventListener("toggle", e => e.target === vak && fotos());
  const kies = (woorden, optie, soort = "stil", reden) => {
    const k = maak("button", {class: soort, "aria-label": soort === "tweede" ? woorden + ": " + optie : null}, woorden);
    k.addEventListener("click", () => stuur(k, fout, {actie: "kies", plan: p.id, stap: y.wat, optie, reden: reden?.value.trim() || ""}, hier => {
      if (!hier) return;
      const q = data.plannen.find(z => z.id === p.id), verder = q?.stappen.find(z => (z.sleutel || z.wat) === (y.sleutel || y.wat));
      if (!verder) return ga("plan", p.id, true);
      const nieuw = stap(q, verder, w, true); li.replaceWith(nieuw); nieuw.querySelector("summary").focus({preventScroll: true});
      if (nieuw.getBoundingClientRect().top < 0) nieuw.scrollIntoView({block: "start"});
    }));
    return k;
  };
  const vraagNieuw = woorden => {
    const knop = maak("button", {class: "stil"}, woorden), vakje = maak("div", {class: "zoek"}, knop);
    knop.addEventListener("click", () => {
      document.getElementById("reden")?.closest(".zoek").terug();
      const veld = maak("input", {type: "text", id: "reden", maxlength: "200", autocomplete: "off"});
      vakje.terug = () => vakje.replaceChildren(knop);
      vakje.replaceChildren(maak("label", {for: "reden"}, "Waar heb je wel zin in? Hoeft niet."), veld, kies("Vraag een nieuw voorstel", "geen", "stil", veld)); veld.focus();
    });
    return vakje;
  };
  const links = k => maak("p", {class: "plinks"}, k.maps && kaartknop(k.naam || k.wat, k.maps), k.route && link("Route", k.route), k.bel && maak("a", {href: "tel:" + k.bel.replace(/\D/g, "")}, "Bel " + k.bel), k.link && link(k.linktekst || "Meer weten", k.link));
  // Staat er nog iets klaar, dan wisselt de site zelf. Pas als dat op is, gaat er een vraag naar Claude.
  const mag = !voorbij(p), anders = (woorden, terug) => mag ? [y.meer > 0 ? kies(woorden, "volgende") : vraagNieuw(woorden), y.terug && kies(terug, "vorige"),
    !(y.meer > 0) && y.zoek && maak("p", {class: "plinks"}, link("Zelf zoeken in Google Maps", opKaart(y.zoek)))] : [];
  const lijst = () => [maak("p", {}, maak("b", {}, y.vraag || "Wat kiezen jullie?"), " Bel daarna even, want rond feestdagen kunnen tijden anders zijn."),
    maak("ul", {class: "keuzes"}, ...y.keuzes.map((k, i) => maak("li", {}, maak("p", {class: "knaam"}, maak("b", {}, k.naam), i === 0 && !y.terug && maak("span", {class: "tip"}, "Mijn advies")), maak("p", {}, k.zin),
      maak("div", {class: "krij"}, k.maps && kaartknop(k.naam, k.maps), mag && (k === gekozen ? maak("span", {class: "tip"}, "Gekozen") : kies("Kies deze", k.naam, "tweede")))))), ...anders("Geen van deze", "Vorige plekken")];
  const inhoud = geen ? [maak("p", {}, `Doorgegeven${k0.reden ? ": " + k0.reden : ""}. Het nieuwe voorstel komt niet meteen. Is er haast? Zeg het dan ook even in de chat met Claude.`), mag && kies(y.keuzes ? "Toch een van de plekken kiezen" : "Toch dit doen", "")]
    : y.keuzes && !gekozen ? lijst()
    : [w && maak("p", {class: "weerlang"}, weerzin(w)), (x.uitleg || x.zin) && maak("p", {}, x.zin || x.uitleg), x.parkeer && parkeer(x.parkeer), links(x), gekozen && maak("details", {class: "anders"}, maak("summary", {}, "Andere plekken"), ...lijst().filter(Boolean)), ...(!y.keuzes && y.ruil ? anders("Liever iets anders", "Vorige activiteit") : [])];
  vak.append(maak("div", {class: "stapin"}, ...inhoud.filter(Boolean), fout));
  if (open) fotos();
  return li;
};

// ---- dagen van een vakantie ----
const datumVan = d => { const [j, m, x] = los3(d); return new Date(Date.UTC(j, m - 1, x)); };
const plus = (d, n) => { const t = datumVan(d); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const weekdag = d => (datumVan(d).getUTCDay() + 6) % 7; // 0 = maandag
const dagNaam = d => { const [, m, x] = los3(d); return `${DAG[(weekdag(d) + 1) % 7]} ${x} ${MND[m - 1]}`; };
const reizenVan = p => [...(p.weg || []).map(w => ({...w, zeker: p.status === "groen"})),
  ...plannen().filter(x => x.soort !== "vakantie" && x.van && x.tot > x.van).map(x => ({van: x.van, tot: x.tot, naam: x.roepnaam || x.naam, zeker: x.status === "groen", plan: x.id}))];
// Eerste werkdag: de eerste maandag t/m vrijdag na de vakantie, tenzij het plan zelf een datum heeft.
const werkDag = p => { if (p.werk) return p.werk; let d = plus(p.tot, 1); while (weekdag(d) > 4) d = plus(d, 1); return d; };
// Wat er op één dag is: op reis, inpakken, uitrusten of vrij, met alles wat er al staat.
const dagInfo = (d, p, reizen) => {
  const reis = reizen.find(w => w.van <= d && d <= w.tot), straks = !reis && reizen.find(w => w.van === plus(d, 1)), net = !reis && reizen.find(w => w.tot === plus(d, -1));
  const uitjes = plannen().filter(x => x.soort !== "vakantie" && x.van === d && (x.tot || d) === d);
  return {d, per: periodes().filter(x => x.van <= d && d <= x.tot), reis, vrij: d >= p.van && d <= p.tot, soort: reis ? "weg" : straks ? "inpakken" : net ? "uitrusten" : "", zeker: (reis || straks || net)?.zeker, om: reis || straks || net,
    feest: p.bijdag?.[d], uitjes, eigen: (data.dagen || []).filter(x => x.datum === d).sort((a, b) => (a.tijd || "99") < (b.tijd || "99") ? -1 : 1)};
};
const dagenVan = p => { const reizen = reizenVan(p), uit = []; for (let d = p.van; d <= p.tot; d = plus(d, 1)) uit.push(dagInfo(d, p, reizen)); return uit; };
const samenVrij = (a, b) => { let n = 0, t = 0; for (let d = a; d <= b; d = plus(d, 1)) if (weekdag(d) > 4 && d >= vandaag() && !periodes().some(q => q.bezet && q.van <= d && d <= q.tot)) { t++; if (!(data.dagen || []).some(x => x.datum === d)) n++; } return [n, t]; };
const telling = p => {
  const ds = dagenVan(p), n = f => ds.filter(f).length, weg = n(x => x.reis), over = n(x => !x.soort && !x.eigen.length && !x.uitjes.some(u => u.status === "groen"));
  return `${ds.length} dagen vrij${weg ? `, ${weg} weg${ds.some(x => x.reis && !x.zeker) ? " (voorstel)" : ""}` : ""}, ${over} nog leeg. Werk begint ${dagNaam(werkDag(p))}.`;
};
const vol = x => x.eigen.length || x.uitjes.some(u => u.status === "groen");

const TEKEN = {inpakken: "M4 8h16v11H4zM9 8V5h6v3M9 8v11M15 8v11", uitrusten: "M4 12V8a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v4M2 12h3v4h14v-4h3v7H2zM5 19v2M19 19v2"};
const teken2 = soort => { const t = document.createElement("template"); t.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${TEKEN[soort]}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`; return t.content.firstChild; };
let netWeg = null;
const maandVan = d => d.slice(0, 7), maandPlus = (m, n) => { const [j, k] = m.split("-").map(Number), t = j * 12 + k - 1 + n; return Math.floor(t / 12) + "-" + String(t % 12 + 1).padStart(2, "0"); };
const maandNaam = m => MND[Number(m.slice(5)) - 1] + " " + m.slice(0, 4), laatsteDag = m => plus(maandPlus(m, 1) + "-01", -1);
const kalender = () => {
  const nu = vandaag(), vakanties = plannen().filter(p => p.soort === "vakantie" && p.van).sort(op), los = plannen().filter(p => p.van && p.soort !== "vakantie");
  if (!maand) { maand = maandVan(nu); gekozenDag = ""; }
  const reizen = [...vakanties.flatMap(v => (v.weg || []).map(w => ({...w, zeker: v.status === "groen"}))), ...los.filter(x => x.tot > x.van).map(x => ({van: x.van, tot: x.tot, naam: x.roepnaam || x.naam, zeker: x.status === "groen", plan: x.id}))];
  const werk = new Set(vakanties.map(werkDag)), hoort = d => vakanties.find(v => v.van <= d && d <= v.tot);
  const info = d => dagInfo(d, hoort(d) || {van: "9", tot: "0"}, reizen);
  const vak = maak("div", {class: "weken"}), paneel = maak("section", {class: "dagpaneel", "aria-live": "polite"}), onder = maak("div"), titel = maak("h1", {class: "maandnaam", "aria-live": "polite"});
  let knoppen = {};
  const opnieuw = d => hier => { if (!hier) return; const y = app.scrollTop; gekozenDag = d; kalender(); app.scrollTop = y; document.querySelector(`[data-dag="${d}"]`)?.focus({preventScroll: true}); };
  const toonDag = d => {
    gekozenDag = d;
    for (const k in knoppen) knoppen[k].setAttribute("aria-pressed", String(k === d));
    const x = info(d), v = hoort(d), fout = maak("div", {role: "alert"}), wd = (weekdag(d) + 1) % 7, voorzet = x.per.find(q => q.voorzet)?.voorzet || "", bezet = x.per.some(q => q.bezet);
    const zin = {weg: () => (x.zeker ? "Jullie zijn weg: " : "Voorstel om weg te zijn: ") + x.om.naam + (d === x.om.van ? ", vertrekdag" : d === x.om.tot ? ", terug naar huis" : "") + ".",
      inpakken: () => `Tijd om in te pakken. Morgen begint ${x.om.naam}${x.zeker ? "" : " (voorstel)"}.`, uitrusten: () => `Uitrusten na ${x.om.naam}${x.zeker ? "" : " (voorstel)"}.`}[x.soort];
    const passend = x.soort || bezet || !(v || wd === 0 || wd === 6) ? [] : plannen().filter(u => u.soort !== "vakantie" && u.stappen && u.status !== "groen" && !u.van && d >= nu && (!u.dagen || u.dagen.includes(wd)));
    const wat = maak("input", {type: "text", id: "wat", maxlength: "80", autocomplete: "off"}), tijd = maak("input", {type: "time", id: "tijd"}), zet = maak("button", {class: "tweede", type: "submit"}, "Op deze dag zetten");
    wat.value = voorzet;
    const form = maak("form", {class: "dagform", novalidate: true}, maak("label", {for: "wat"}, "Wat gaan jullie doen?"), wat, maak("label", {for: "tijd"}, "Hoe laat? Hoeft niet."), tijd, fout, zet);
    form.addEventListener("submit", e => {
      e.preventDefault();
      if (!wat.value.trim() || wat.value.trim() === voorzet.trim()) { fout.replaceChildren(maak("p", {class: "fout"}, voorzet ? "Vul aan met wie, of schrijf iets anders." : "Schrijf eerst op wat jullie gaan doen, zoals: ontbijt met vrienden.")); return wat.focus(); }
      stuur(zet, fout, {actie: "dag", datum: d, wat: wat.value.trim(), tijd: tijd.value}, opnieuw(d));
    });
    const eigen = x.eigen.map(e => { const w = maak("button", {class: "stil", "aria-label": e.wat + " weghalen"}, "Weghalen"); w.addEventListener("click", () => stuur(w, fout, {actie: "dagweg", dag: e.id}, hier => { netWeg = e; opnieuw(d)(hier); }));
      return maak("li", {}, maak("span", {class: "tijd"}, e.tijd || "Dag"), maak("b", {}, e.wat), w); });
    const terug = netWeg?.datum === d && maak("button", {class: "stil"}, `${netWeg.wat} terugzetten`);
    if (terug) terug.addEventListener("click", () => stuur(terug, fout, {actie: "dagweg", dag: netWeg.id, terug: true}, hier => { netWeg = null; opnieuw(d)(hier); }));
    const vrijTekst = [x.feest, ...x.per.map(q => q.naam), v && !bezet && v.naam].filter(Boolean).join(", ");
    const openen = maak("details", {}, maak("summary", {}, "Zelf iets op deze dag zetten"), form);
    wat.addEventListener("focus", () => setTimeout(() => wat.setSelectionRange(wat.value.length, wat.value.length)), {once: true});
    paneel.replaceChildren(...[maak("h2", {}, hoofdletter(dagNaam(d))), vrijTekst && maak("p", {}, vrijTekst + "."), ...x.per.filter(q => q.bezet && q.zin).map(q => maak("p", {}, q.zin)), zin && maak("p", {}, zin()),
      x.reis?.plan && maak("button", {class: "tweede smal", klik: () => ga("plan", x.reis.plan)}, "Dagplan bekijken"),
      werk.has(d) && maak("p", {}, "Het werk begint weer."),
      !zin && !vrijTekst && !werk.has(d) && !x.eigen.length && !x.uitjes.length && maak("p", {}, "Nog niets gepland."),
      (x.eigen.length > 0 || x.uitjes.length > 0) && maak("ul", {class: "opdag"}, ...x.uitjes.map(u => maak("li", {}, maak("span", {class: "tijd"}, u.status === "groen" ? "Uitje" : "Idee"), maak("b", {}, u.naam), maak("button", {class: "stil", "aria-label": u.naam + " bekijken", klik: () => ga("plan", u.id)}, "Bekijken"))), ...eigen), terug,
      passend.length > 0 && maak("div", {}, maak("p", {}, "Past op deze dag:"), ...passend.slice(0, 2).map(u => maak("button", {class: "stil links", klik: () => { dagVoor = {id: u.id, d}; ga("plan", u.id); }}, u.naam))),
      d >= nu ? openen : fout].filter(Boolean));
    paneel.hidden = false;
  };
  // Balken in één week: elke balk krijgt de eerste vrije regel, zodat ze nooit over elkaar vallen.
  const weekrij = (ma, m) => {
    const ds = Array.from({length: 7}, (_, i) => info(plus(ma, i))), rijtje = maak("div", {class: "week"}), regels = [], zo = ds[6].d;
    const balk = (van, tot, naam, klas, icoon) => {
      const a = Math.max(0, ds.findIndex(x => x.d >= van)), b = tot >= zo ? 6 : ds.findLastIndex(x => x.d <= tot);
      let r = regels.findIndex(q => q.every(([c, e]) => b < c || a > e)); if (r < 0) r = regels.push([]) - 1; regels[r].push([a, b]);
      return maak("span", {class: "band " + klas + (ds[a].d === van ? " begin" : "") + (ds[b].d === tot ? " eind" : ""), "aria-hidden": "true", style: `grid-column:${a + 1}/${b + 2};grid-row:${r + 2}`}, icoon, maak("span", {}, naam));
    };
    const raakt = q => q.van <= zo && q.tot >= ma, banden = [];
    for (const q of periodes().filter(q => raakt(q) && q.tot > q.van)) banden.push(balk(q.van, q.tot, q.naam, "per " + q.kleur + (q.los ? " los" : "")));
    for (const q of reizen.filter(raakt)) banden.push(balk(q.van, q.tot, q.naam, "weg" + (q.zeker ? "" : " mis")));
    for (const x of ds) if (x.soort === "inpakken" || x.soort === "uitrusten") banden.push(balk(x.d, x.d, hoofdletter(x.soort), "rust" + (x.zeker ? "" : " mis"), teken2(x.soort)));
    for (const x of ds) if (werk.has(x.d)) banden.push(balk(x.d, ds[Math.max(4, weekdag(x.d))].d, "Werk begint", "werk"));
    rijtje.style.gridTemplateRows = `26px ${regels.map(() => "18px").join(" ")} minmax(0,auto)`;
    ds.forEach((x, i) => {
      const [, mm, dd] = los3(x.d), feest = x.feest || x.per.find(q => q.van === q.tot)?.naam, items = [...x.uitjes.map(u => [u.status === "groen" ? "uitje" : "idee", u.naam]), ...x.eigen.map(e => ["eigen", (e.tijd ? e.tijd + " " : "") + e.wat])];
      const lees = [dagNaam(x.d), x.d === nu && "vandaag", hoort(x.d)?.naam, x.feest, ...x.per.map(q => q.naam), x.soort && {weg: "weg", inpakken: "inpakken", uitrusten: "uitrusten"}[x.soort] + (x.zeker ? "" : ", voorstel"), ...items.map(t => (t[0] === "idee" ? "idee: " : "") + t[1]), werk.has(x.d) && "werk begint"].filter(Boolean).join(", ");
      const k = knoppen[x.d] = maak("button", {class: ["dagvak", maandVan(x.d) !== m && "ander", x.vrij && !x.per.some(q => q.bezet) && "vrij", x.d < nu && "om", x.d === nu && "nu"].filter(Boolean).join(" "), style: `grid-column:${i + 1}`, "data-dag": x.d, "aria-label": lees, klik: () => toonDag(x.d)}, maak("span", {class: "cijfer"}, String(dd)));
      rijtje.append(k, maak("span", {class: "inhoud", "aria-hidden": "true", style: `grid-column:${i + 1};grid-row:${regels.length + 2}`}, feest && maak("span", {class: "feest"}, feest), ...items.map(t => maak("span", {class: "item " + t[0]}, t[1]))));
    });
    rijtje.append(...banden); return rijtje;
  };
  // Staat er één besloten uitje in de vakantie, dan is dat samen één regel die het uitje opent.
  const hoortBij = v => v.soort === "vakantie" && v.kort ? los.find(u => u.status === "groen" && u.naam === v.kort && u.van >= v.van && u.van <= v.tot) : null;
  const inMaand = (m, a, b) => a <= laatsteDag(m) && b >= m + "-01";
  let lijn;
  const zetMaand = (m, dag) => {
    maand = m; knoppen = {}; titel.textContent = hoofdletter(maandNaam(m));
    vak.replaceChildren(maak("div", {class: "week koppen", "aria-hidden": "true"}, ...["ma", "di", "wo", "do", "vr", "za", "zo"].map(t => maak("span", {}, t))));
    for (let w = plus(m + "-01", -weekdag(m + "-01")); w <= laatsteDag(m); w = plus(w, 7)) vak.append(weekrij(w, m));
    const vs = vakanties.filter(v => inMaand(m, v.van, v.tot)), us = los.filter(u => u.status === "groen" && inMaand(m, u.van, u.tot || u.van)).sort(op), per = [];
    for (const q of periodes().filter(q => inMaand(m, q.van, q.tot))) { const er = per.find(x => x.naam === q.naam); if (er) er.tot = q.tot; else per.push({...q}); }
    onder.replaceChildren(...[(vs.length > 0 || us.length > 0 || per.length > 0) && maak("h2", {class: "tussen"}, "In " + maandNaam(m).split(" ")[0]),
      maak("ul", {class: "plannen"}, ...[...vs, ...us.filter(u => !vs.some(v => hoortBij(v)?.id === u.id))].map(p => rij(p, hoortBij(p) && {klik: () => ga("plan", hoortBij(p).id)}))), per.length > 0 && maak("ul", {class: "periodes"}, ...per.map(q => {
        const [vrijN, totN] = q.avond ? samenVrij(q.van, q.tot) : [0, 0];
        return maak("li", {}, maak("i", {class: "vlag " + q.kleur + (q.los ? " los" : ""), "aria-hidden": "true"}), maak("div", {}, maak("b", {}, q.naam), maak("span", {}, wanneer(q)), q.zin && maak("span", {}, q.zin), totN > 0 && maak("span", {}, vrijN === totN ? `Alle ${totN} weekendavonden zijn nog vrij.` : `Nog ${vrijN} van de ${totN} weekendavonden vrij.`)));
      }))].filter(Boolean));
    lijn?.maand(m);
    const d = dag || (knoppen[gekozenDag] && maandVan(gekozenDag) === m ? gekozenDag : maandVan(nu) === m ? nu : "");
    if (d) toonDag(d); else { gekozenDag = ""; paneel.hidden = true; }
  };
  lijn = tijdlijn(maandVan(nu), vakanties, periodes(), {wanneer, woord, vandaag, naarMaand: (m, v) => zetMaand(m, v ? (v.van < nu ? nu : v.van) : "")});
  const pijl = (n, naam, pad) => { const k = maak("button", {class: "pijl", "aria-label": naam, klik: () => zetMaand(maandPlus(maand, n))}), t = document.createElement("template"); t.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${pad}" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"/></svg>`; k.append(t.content.firstChild); return k; };
  toon("kalender", maak("section", {class: "jaar", "aria-label": "Het hele jaar"}, lijn.el),
    maak("div", {class: "maandvak"}, maak("div", {}, maak("div", {class: "maandkop"}, pijl(-1, "Vorige maand", "M15 5l-7 7 7 7"), titel, pijl(1, "Volgende maand", "M9 5l7 7-7 7")), vak), maak("div", {}, paneel, onder)));
  zetMaand(maand);
};
let dagVoor = null;

// ---- weer: per stap, alleen als de dag dichtbij genoeg is. Er gaan alleen afgeronde coördinaten en datums naar de weerdienst. ----
const WEERDAGEN = 6;
const LUCHT = {zon: '<circle cx="12" cy="12" r="5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>', wolk: '<path d="M7 18a4 4 0 0 1 0-8a5.500 5.500 0 0 1 10.500 1a3.500 3.500 0 0 1 0 7z"/>', regen: '<path d="M7 14a4 4 0 0 1 0-8a5.500 5.500 0 0 1 10.500 1a3.500 3.500 0 0 1 0 7zM8 17l-1 4M12.500 17l-1 4M17 17l-1 4"/>', sneeuw: '<path d="M7 14a4 4 0 0 1 0-8a5.500 5.500 0 0 1 10.500 1a3.500 3.500 0 0 1 0 7zM8 18v.1M12 20v.1M16 18v.1"/>'};
const lucht = soort => { const t = document.createElement("template"); t.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${LUCHT[soort]}</svg>`; return t.content.firstChild; };
const weerOphalen = async (plekken, van, tot) => {
  const sl = "kiezen-weer-" + van + tot + plekken.join(";"), oud = lees(sl);
  if (oud && Date.now() - oud.t < 36e5) return oud.w;
  const u = new URL("https://api.open-meteo.com/v1/forecast");
  for (const [k, v] of Object.entries({latitude: plekken.map(x => x[0]).join(), longitude: plekken.map(x => x[1]).join(), hourly: "temperature_2m,precipitation_probability,weather_code", timezone: "Europe/Amsterdam", start_date: van, end_date: tot})) u.searchParams.set(k, v);
  const stop = new AbortController(), klok = setTimeout(() => stop.abort(), 10000);
  try {
    const a = await fetch(u, {credentials: "omit", referrerPolicy: "no-referrer", signal: stop.signal});
    if (!a.ok) throw new Error("weer");
    const w = [].concat(await a.json()).map(x => x.hourly); schrijf(sl, {t: Date.now(), w}); return w;
  } finally { clearTimeout(klok); }
};
// Het weer van een hele dag: ochtend, middag en avond, op de plek waar jullie dan zijn, met één zin erboven.
const DELEN = [["Ochtend", 8, 12], ["Middag", 12, 18], ["Avond", 18, 23]];
const dagzin = uren => {
  const nat = uren.filter(x => x.kans >= 50), t = uren.map(x => x.graden), laag = Math.round(Math.min(...t)), hoog = Math.round(Math.max(...t)), wat = nat.some(x => x.sneeuw) ? "sneeuw" : "regen", klok = u => u + ":00";
  const van = nat[0]?.uur, tot = nat.length && nat[nat.length - 1].uur + 1, begin = uren[0].uur, eind = uren[uren.length - 1].uur + 1, heel = nat.length === tot - van;
  const zin = !nat.length ? (uren.some(x => x.kans >= 30) ? `Meestal droog, kleine kans op ${wat}` : "De hele dag waarschijnlijk droog")
    : nat.length >= uren.length * .8 ? `Bijna de hele dag ${wat}` : !heel ? `Af en toe ${wat} tussen ${klok(van)} en ${klok(tot)}`
    : tot === eind ? `Eerst droog, vanaf ongeveer ${klok(van)} ${wat}` : van === begin ? `Tot ongeveer ${klok(tot)} ${wat}, daarna droog` : `Kans op ${wat} tussen ${klok(van)} en ${klok(tot)}`;
  return `${zin}. ${laag === hoog ? laag : laag + "\u00a0tot\u00a0" + hoog} °C.`;
};
const vulDag = (vak, regels, plekken, w) => {
  const stappen = regels.filter(r => r.dataset.d === vak.dataset.dagweer), uren = [];
  for (let uur = 8; uur < 23 && stappen.length; uur++) {
    const af = r => uur < r.dataset.van ? r.dataset.van - uur : uur >= r.dataset.tot ? uur - r.dataset.tot + 1 : 0, r = stappen.reduce((a, b) => af(b) < af(a) ? b : a);
    const u = w[plekken.indexOf(r.dataset.weer)], i = u ? u.time.indexOf(`${vak.dataset.dagweer}T${String(uur).padStart(2, "0")}:00`) : -1;
    if (i >= 0 && u.temperature_2m[i] != null && u.precipitation_probability[i] != null) uren.push({uur, graden: u.temperature_2m[i], kans: u.precipitation_probability[i], code: u.weather_code[i] ?? 0, sneeuw: [71, 73, 75, 77, 85, 86].includes(u.weather_code[i])});
  }
  const delen = DELEN.map(([naam, van, tot]) => [naam, uren.filter(x => x.uur >= van && x.uur < tot)]).filter(x => x[1].length);
  if (!delen.length) return vak.replaceChildren(maak("p", {}, "Voor deze dag is er nog geen weer."));
  vak.replaceChildren(maak("p", {}, dagzin(uren)), maak("ul", {}, ...delen.map(([naam, x]) => {
    const kans = Math.max(...x.map(q => q.kans)), sneeuw = x.some(q => q.sneeuw), soort = kans >= 30 ? (sneeuw ? "sneeuw" : "regen") : Math.max(...x.map(q => q.code)) <= 1 ? "zon" : "wolk";
    return maak("li", {}, lucht(soort), `${naam} ${Math.round(x.reduce((a, q) => a + q.graden, 0) / x.length)}°` + (kans >= 30 ? `, ${kans}% ${sneeuw ? "sneeuw" : "regen"}` : ""));
  })));
};
const vulWeer = async p => {
  const mijn = stand, dagvakken = [...document.querySelectorAll("[data-dagweer]")], regels = [...document.querySelectorAll("[data-weer]")], van = p.van < vandaag() ? vandaag() : p.van, tot = p.tot || p.van;
  if (!regels.length || !p.van || voorbij(p)) return;
  const kop = document.getElementById("weerkop");
  if (dagen(tot) > WEERDAGEN) { dagvakken.forEach(v => v.remove()); if (kop) kop.textContent = "Het weer zie je hier vanaf een week van tevoren."; return; }
  const plekken = [...new Set(regels.map(r => r.dataset.weer))];
  let w; try { w = await weerOphalen(plekken.map(x => x.split(",").map(Number)), van, tot); } catch {
    if (mijn === stand) dagvakken.forEach((v, i) => v.replaceChildren(maak("p", {}, "Het weer laden lukt nu niet."), i === 0 ? maak("button", {class: "stil", klik: () => { dagvakken.forEach(q => q.replaceChildren(maak("p", {}, "Weer laden"))); vulWeer(p); }}, "Opnieuw proberen") : ""));
    return;
  }
  if (mijn !== stand) return;
  dagvakken.forEach(v => vulDag(v, regels, plekken, w));
  let nat = false, natBuiten = false; const natte = new Set();
  for (const r of regels) {
    const u = w[plekken.indexOf(r.dataset.weer)], uren = [];
    u?.time.forEach((t, i) => { if (t.slice(0, 10) === r.dataset.d && Number(t.slice(11, 13)) >= Number(r.dataset.van) && Number(t.slice(11, 13)) < Number(r.dataset.tot)) uren.push(i); });
    const kans = Math.max(...uren.map(i => u.precipitation_probability[i] ?? -1)), graden = uren.map(i => u.temperature_2m[i]).filter(x => x != null), c = Math.max(...uren.map(i => u.weather_code[i] ?? 0));
    if (!uren.length || kans < 0 || !graden.length) continue;
    const sneeuw = kans >= 30 && uren.some(i => [71, 73, 75, 77, 85, 86].includes(u.weather_code[i])), soort = sneeuw ? "sneeuw" : kans >= 30 ? "regen" : c <= 1 ? "zon" : "wolk";
    if (kans >= 60) { nat = true; natte.add(r.dataset.d); if (r.dataset.buiten) natBuiten = true; }
    const g = Math.round(graden.reduce((a, b) => a + b) / graden.length), zin = `${g} °C, ` + (kans < 30 ? "waarschijnlijk droog" : `${kans}% kans op ${sneeuw ? "sneeuw" : "regen"}`);
    r.replaceChildren(lucht(soort), maak("span", {"aria-hidden": "true"}, g + "°"), maak("span", {class: "alleenlezen"}, zin));
    const lang = r.closest("li").querySelector(".weerlang"); if (lang) lang.textContent = zin[0].toUpperCase() + zin.slice(1) + ".";
  }
  document.getElementById("weerbron")?.replaceChildren(maak("a", {href: "https://open-meteo.com/", target: "_blank", rel: "noopener noreferrer"}, "Weergegevens: Open-Meteo"));
  if (nat) document.getElementById("inpakken")?.bijRegen(natte.size === 1 ? DAG[new Date(...los3([...natte][0]).map((x, i) => i === 1 ? x - 1 : x)).getDay()] + " regen" : "regen");
  const plan2 = document.getElementById("regenplan"); if (plan2 && natBuiten) { plan2.open = true; plan2.classList.add("nodig"); document.getElementById("weerkop").after(plan2); }
};

// ---- inpakken: vaste tassen, dicht tot je erop tikt. Vinkjes staan meteen goed en gaan op de achtergrond naar de opslag, zodat jullie dezelfde lijst zien. ----
let rijtjeMee = Promise.resolve(), meeOpen = "";
const meenemen = p => {
  const vak = maak("details", {class: "mee", id: "mee"}), kop = maak("summary", {}), fout = maak("div", {role: "alert"});
  let nat = "";
  const tassen = p.mee.tassen.map(id => (data.tassen || []).find(t => t.id === id)).filter(Boolean), dag = {id: "dag", items: p.mee.dag}, regen = (p.mee.regen || []).filter(x => !tassen.some(t => t.items.includes(x)));
  // regenspullen komen er vanzelf bij als er regen verwacht wordt
  const inhoud = t => t === dag && nat ? [...regen, ...t.items.filter(x => !regen.includes(x))] : t.items, reden = (t, x) => t !== dag ? (nat && p.mee.regen?.includes(x) ? nat : "") : nat && regen.includes(x) ? nat : p.mee.waarom?.[x], sleutel = (t, x) => t.id + ":" + x, erin = (t, x) => (p.ingepakt || []).includes(sleutel(t, x));
  const pas = (doe, t, x) => {
    if (doe === "erbij") { if (!t.items.includes(x)) t.items.push(x); return; }
    p.ingepakt = (p.ingepakt || []).filter(y => y !== sleutel(t, x));
    if (doe === "aan") p.ingepakt.push(sleutel(t, x));
    if (doe === "eraf" && t.items.includes(x)) t.items.splice(t.items.indexOf(x), 1);
  };
  const telOp = () => {
    const klaar = tassen.filter(t => t.items.every(x => erin(t, x))).length, n = tassen.length;
    kop.textContent = klaar === n ? "Tassen inpakken, alles klaar" : `Tassen inpakken, ${klaar} van ${n} klaar`;
  };
  const stuurMee = (doe, t, x, opnieuw) => {
    fout.replaceChildren(); pas(doe, t, x); opnieuw();
    rijtjeMee = rijtjeMee.then(async () => {
      try { const a = await vraag({actie: "mee", plan: p.id, tas: t.id, doe, wat: x}); if (!a?.goed) throw new Error("geweigerd"); schrijf(voorraad(), data); }
      catch { pas({aan: "uit", uit: "aan", erbij: "eraf", eraf: "erbij"}[doe], t, x); opnieuw(true); fout.replaceChildren(maak("p", {class: "fout"}, `"${x}" is niet bewaard. Kijk of je internet hebt en probeer het opnieuw.`)); }
    });
  };
  const tasje = t => {
    const teller = maak("span", {class: "teller"}), lijst = maak("ul"), onder = maak("div"), vakje = t === dag ? maak("div", {class: "tas nu"}, maak("h3", {}, "Deze keer niet vergeten"), lijst, onder) : maak("details", {name: "tas", class: "tas"}, maak("summary", {}, maak("span", {}, t.naam), teller), lijst, onder);
    let aanpassen = false, weg = "";
    const tel = () => { const n = t.items.filter(x => erin(t, x)).length; teller.textContent = n === t.items.length ? "Klaar" : `${n} van ${t.items.length}`; teller.classList.toggle("af", n === t.items.length); telOp(); };
    const teken = () => {
      lijst.replaceChildren(...inhoud(t).map(x => {
        const los = !reden(t, x) && x.match(/^(.+?)\s*\(([^()]+)\)$/), waarom = los ? los[2] : reden(t, x);
        const naam = maak("span", {}, los ? los[1] : x, waarom && maak("small", {}, ` (${waarom})`));
        if (aanpassen) return maak("li", {}, naam, !(t === dag && nat && regen.includes(x)) && maak("button", {class: "stil", "aria-label": x + " weghalen", klik: () => { weg = x; stuurMee("eraf", t, x, teken); onder.querySelector("button")?.focus(); }}, "Weghalen"));
        const v = maak("input", {type: "checkbox"}); v.checked = erin(t, x); v.addEventListener("change", () => stuurMee(v.checked ? "aan" : "uit", t, x, opnieuw => opnieuw ? teken() : tel()));
        return maak("li", {}, maak("label", {}, v, naam));
      }));
      const wissel = maak("button", {class: "stil", klik: () => { aanpassen = !aanpassen; weg = ""; teken(); onder.querySelector(aanpassen ? "input" : "button").focus(); }}, aanpassen ? "Klaar met aanpassen" : "Lijst aanpassen");
      if (!aanpassen) onder.replaceChildren(wissel);
      else {
        const veld = maak("input", {type: "text", id: "extra-" + t.id, maxlength: "60", autocomplete: "off"});
        const form = maak("form", {class: "meeform", novalidate: true}, maak("label", {for: "extra-" + t.id}, "Wat moet er nog in?"), maak("div", {}, veld, maak("button", {class: "tweede", type: "submit"}, "Toevoegen")), maak("p", {class: "klein"}, t.id === "dag" ? "Alleen voor dit uitje. Een reden mag erbij, zoals: Vlieger (strand)." : "Dit geldt voor elk uitje."));
        form.addEventListener("submit", e => {
          e.preventDefault(); const x = veld.value.trim();
          if (!x) { fout.replaceChildren(maak("p", {class: "fout"}, "Schrijf eerst op wat erbij moet.")); return veld.focus(); }
          weg = ""; if (!inhoud(t).includes(x)) stuurMee("erbij", t, x, teken); else teken();
          onder.querySelector("input").focus();
        });
        onder.replaceChildren(...[weg && maak("p", {class: "terugzet", role: "status"}, `${weg} is weggehaald. `, maak("button", {class: "stil", klik: () => { const x = weg; weg = ""; stuurMee("erbij", t, x, teken); }}, "Terugzetten")), form, wissel].filter(Boolean));
      }
      tel();
    };
    teken(); vakje.teken = teken; return vakje;
  };
  vak.open = meeOpen === p.id; vak.addEventListener("toggle", e => { if (e.target === vak) meeOpen = vak.open ? p.id : ""; });
  const boven = tasje(dag), vakken = tassen.map(tasje); vak.append(kop, maak("div", {}, ...vakken)); telOp();
  const geheel = maak("section", {id: "inpakken"}, boven, vak, fout); geheel.bijRegen = waarom => { nat = waarom; for (const v of [boven, ...vakken]) if (!v.querySelector("form")) v.teken(); /* niet hertekenen terwijl iemand de lijst aanpast */ };
  return geheel;
};

// ---- route van één dag: kaart en rijtijden. De kaart laadt pas als iemand hem opent. ----
const duur = m => m < 60 ? m + " min" : `${Math.floor(m / 60)} uur${m % 60 ? ` en ${m % 60} min` : ""}`;
const haalKaart = () => haalKaart.bezig ||= new Promise((ja, nee) => {
  const map = window.VOORBEELD ? "site/" : "", s = maak("script", {src: map + "leaflet.js"});
  s.onload = () => ja(window.L); s.onerror = () => { haalKaart.bezig = null; s.remove(); nee(); };
  document.head.prepend(maak("link", {rel: "stylesheet", href: map + "leaflet.css"})); document.head.append(s);
});
const punten = t => t.split(" ").map(x => x.split(",").map(Number));
const rit = r => {
  const auto = r.stukken.filter(s => s.lijn), vak = maak("div", {class: "ritkaart"}), rijen = [];
  let toonStuk = () => {};
  const kies = i => { rijen.forEach((k, n) => k.setAttribute("aria-pressed", String(n === i && k.getAttribute("aria-pressed") !== "true"))); toonStuk(rijen.findIndex(k => k.getAttribute("aria-pressed") === "true")); };
  const lijst = maak("ol", {class: "ritten"}, ...r.stukken.map(s => {
    if (!s.lijn) return maak("li", {}, maak("div", {class: "ritrij"}, maak("span", {class: "tijd"}, s.tijd), maak("span", {class: "watregel"}, s.lopen), maak("span", {class: "maat"}, s.duur)));
    const i = rijen.length, k = maak("button", {class: "ritrij", "aria-pressed": "false", klik: () => kies(i)}, maak("span", {class: "tijd"}, s.tijd), maak("span", {class: "watregel"}, maak("span", {class: "stopnr", "aria-hidden": "true"}, String(i + 2)), s.naar), maak("span", {class: "maat"}, `${duur(s.min)}, ${s.km} km`, s.omweg && maak("small", {}, `${s.omweg} min extra`)));
    rijen.push(k); return maak("li", {}, k);
  }));
  const som = n => auto.reduce((t, s) => t + s[n], 0);
  const geheel = maak("details", {class: "rit"}, maak("summary", {}, `Route: ${duur(som("min"))} rijden, ${som("km")} km`), vak, lijst, maak("p", {class: "klein"}, "Zonder files. De lijn is vereenvoudigd. Extra: zoveel langer rijd je door die stop."), maak("p", {class: "plinks"}, link("Hele route in Google Maps", r.maps)));
  geheel.addEventListener("toggle", async () => {
    if (!geheel.open || vak.children.length) return;
    vak.append(maak("p", {}, "Kaart laden"));
    try {
      const L = await haalKaart(), doek = maak("div", {class: "doek", role: "group", "aria-label": "Kaart met de route"});
      vak.replaceChildren(doek);
      // Eén vinger schuift de pagina, twee vingers schuiven de kaart.
      const kaart = L.map(doek, {preferCanvas: true, dragging: !L.Browser.mobile, scrollWheelZoom: false, zoomSnap: .25, maxZoom: 13, zoomControl: false});
      kaart.attributionControl.setPrefix(false); L.control.zoom({position: "bottomleft", zoomInTitle: "Dichterbij", zoomOutTitle: "Verder weg"}).addTo(kaart);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {maxZoom: 13, referrerPolicy: "origin", attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}).addTo(kaart);
      const lijnen = auto.map(s => { const l = punten(s.lijn); L.polyline(l, {color: "#fff", weight: 8, interactive: false}).addTo(kaart); return L.polyline(l, {color: "#1f6b8a", weight: 4, interactive: false}).addTo(kaart); });
      const stops = [[auto[0].van, punten(auto[0].lijn)[0]], ...auto.map(s => [s.naar, punten(s.lijn).at(-1)])];
      stops.forEach(([naam, plek], i) => L.marker(plek, {keyboard: false, zIndexOffset: -i * 1000, icon: L.divIcon({className: "stopnr", html: String(i + 1), iconSize: [24, 24]})}).bindTooltip(maak("span", {}, naam), {direction: "top", offset: [0, -10]}).addTo(kaart));
      toonStuk = i => {
        lijnen.forEach((l, n) => l.setStyle({color: n === i ? "#b32f16" : "#1f6b8a", weight: n === i ? 6 : 4}));
        kaart.fitBounds(i < 0 ? L.latLngBounds(lijnen.flatMap(l => l.getLatLngs())) : lijnen[i].getBounds(), {padding: [24, 24], animate: !matchMedia("(prefers-reduced-motion:reduce)").matches});
      };
      kaart.setView([52, 5], 7); toonStuk(rijen.findIndex(k => k.getAttribute("aria-pressed") === "true"));
    } catch { vak.replaceChildren(maak("p", {}, "De kaart laden lukt nu niet. De tijden hieronder kloppen wel.")); }
  });
  geheel.addEventListener("toggle", () => { if (!geheel.open && !vak.querySelector(".doek")) vak.replaceChildren(); });
  return geheel;
};

const plan = (id, hier = false) => {
  const p = data.plannen.find(x => x.id === id);
  if (!p) return ga("begin", "", true);
  const kop = [!hier && maak("div", {class: "boven"}, naarBegin()),
    maak("div", {class: "kop"}, maak("div", {}, maak(hier ? "h2" : "h1", {}, p.naam), maak("p", {class: "plek"}, [wanneer(p) + (p.van && !hier ? " " + (p.tot || p.van).slice(0, 4) : ""), p.van && !voorbij(p) && hoeLang(p)].filter(Boolean).join(", "))), !hier && maak("p", {class: "woord " + p.status}, woord(p)))];
  if (!hier && beeldVan(p)) kop.splice(1, 0, grootBeeld(p));
  const tekst = maak("div", {}, p.bij && maak("p", {class: "zin"}, p.bij + "."), p.tekst && maak("p", {class: "zin"}, p.tekst));
  const wens = p.wens && maak("p", {class: "zin"}, `Jullie wens: ${p.wens}`);
  const fout = maak("div", {role: "alert"});
  const ook = p.soort === "vakantie" && p.van ? [maak("p", {class: "zin"}, hoofdletter(telling(p))), maak("button", {class: "stil", klik: () => { maand = maandVan(p.van < vandaag() ? vandaag() : p.van); gekozenDag = p.van < vandaag() ? vandaag() : p.van; ga("kalender"); }}, "In de kalender bekijken")] : [];
  if (p.stappen?.length) {
    let dn = -1; const uur = t => Number(t.slice(0, 2)) + (Number(t.slice(3)) >= 45 ? 1 : 0);
    const stapweer = (x, i) => {
      if (x.dag) { dn++; return null; }
      if (!x.plek || !p.van) return null;
      const na = p.stappen[i + 1], a = uur(x.tijd), b = Math.min(24, a + 4, Math.max(a + 1, na?.tijd ? uur(na.tijd) : a + 2));
      return maak("span", {class: "weer", "data-weer": x.plek.join(), "data-d": plus(p.van, Math.max(0, dn)), "data-van": a, "data-tot": b, "data-buiten": x.buiten ? "1" : null});
    };
    const dagweer = (i, nr) => { const d = p.van && plus(p.van, nr), eind = p.stappen.findIndex((q, j) => j > i && q.dag); return d && d >= vandaag() && p.stappen.slice(i + 1, eind < 0 ? undefined : eind).some(q => q.plek) && maak("div", {class: "dagweer", "data-dagweer": d}, maak("p", {}, "Weer laden")); };
    const beslis = maak("button", {class: "groot"}, "Dit doen we"), dag = maak("input", {type: "date", id: "dag", min: vandaag()});
    dag.value = dagVoor?.id === id ? dagVoor.d : p.van || "";
    beslis.addEventListener("click", () => {
      if (!dag.value) { fout.replaceChildren(maak("p", {class: "fout"}, "Kies eerst een dag.")); return dag.focus(); }
      const wd = new Date(...los3(dag.value).map((x, i) => i === 1 ? x - 1 : x)).getDay();
      if (dag.value < vandaag()) { fout.replaceChildren(maak("p", {class: "fout"}, "Die dag is al geweest. Kies een andere.")); return dag.focus(); }
      if (p.dagen && !p.dagen.includes(wd)) { fout.replaceChildren(maak("p", {class: "fout"}, `Dit kan alleen op ${p.dagen.map(d => DAG[d]).join(", ").replace(/, ([^,]*)$/, " of $1")}.`)); return dag.focus(); }
      stuur(beslis, fout, {actie: "besluit", plan: id, ja: true, datum: dag.value}, blijft => blijft && teken());
    });
    const nee = maak("button", {class: "stil midden"}, "Toch niet doen");
    nee.addEventListener("click", () => stuur(nee, fout, {actie: "besluit", plan: id, ja: false}, blijft => blijft && teken()));
    // Per dag een eigen lijst. Een dag die geweest is, klapt dicht.
    const groepen = []; let nr = -1;
    p.stappen.forEach((x, i) => {
      if (x.dag || !groepen.length) { nr++; groepen.push({d: p.van && p.tot > p.van ? plus(p.van, nr) : "", naam: x.dag, ol: maak("ol", {class: "dag"}), weer: x.dag && dagweer(i, nr), rit: x.rit?.stukken && rit(x.rit)}); }
      if (x.dag) stapweer(x, i); else groepen[groepen.length - 1].ol.append(stap(p, x, stapweer(x, i)));
    });
    // Elke dag heeft een eigen knop, zodat er één dag tegelijk op het scherm past.
    const dagdelen = groepen.map((q, i) => ["dag" + i, groepen.length > 1 ? hoofdletter((q.naam || "").replace(/^(\S\S)\S*( \d+).*$/, "$1$2")) : "Dagplan", maak("div", {"data-dagdeel": "dag" + i}, q.naam && maak("h3", {class: "alleenlezen"}, q.naam), q.weer || (!p.stappen[0].dag && dagweer(-1, 0)), q.rit, q.ol)]);
    const regen = p.regen && maak("details", {id: "regenplan"}, maak("summary", {}, "Plan als het regent"), maak("p", {}, p.regen));
    const teRegelen = (p.vooraf || []).filter(([, u]) => u || !hier), vooraf = teRegelen.length ? [maak("h3", {}, "Vooraf regelen"), maak("ul", {class: "punten"}, ...teRegelen.map(([t, u]) => maak("li", {}, link(t, u))))] : [];
    const mee = p.mee && meenemen(p), vakken = {...Object.fromEntries(dagdelen.map(q => [q[0], q[2]])), meenemen: maak("div", {}, ...vooraf, mee)}, knopjes = maak("div", {class: "keuzebalk", role: "group", "aria-label": "Dagplan of meenemen"});
    const wissel = naam => { deel[id + vandaag()] = naam; for (const n in vakken) vakken[n].hidden = n !== naam; if (regen) regen.hidden = naam === "meenemen"; for (const k of knopjes.children) k.setAttribute("aria-pressed", String(k.dataset.deel === naam)); };
    knopjes.append(...[...dagdelen, ["meenemen", "Meenemen"]].map(([n, t]) => maak("button", {"data-deel": n, klik: () => wissel(n)}, t)));
    toon(hier ? "nu" : "plan", hier && stapKaart(p, naam => wissel(naam)), ...kop, !hier && tekst, !hier && wens,
      !hier && p.feiten && maak("dl", {class: "feiten"}, ...p.feiten.flatMap(([k, v]) => [maak("dt", {}, k), maak("dd", {}, v)])),
      knopjes, maak("p", {id: "weerkop", class: "weerkop"}), ...dagdelen.map(q => q[2]), regen, vakken.meenemen,
      p.status === "groen" ? !p.vastgelegd && !hier && maak("div", {class: "balk"}, fout, nee)
        : [maak("label", {for: "dag"}, "Welke dag?"), dag, maak("div", {class: "balk"}, fout, beslis, maak("button", {class: "stil midden", klik: () => ga("wens", id)}, "Liever iets anders"))],
      maak("p", {id: "weerbron", class: "weerkop bron"}), hier && wieLijn());
    const straks = groepen.findIndex(q => q.d === vandaag()); wissel(deel[id + vandaag()] || "dag" + Math.max(0, straks));
    return vulWeer(p);
  }
  if (teKiezen(p)) {
    const r = data.rondes[p.keuze], samen = (r.samen || []).map(i => r.opties.find(o => o.id === i)?.naam).filter(Boolean);
    return toon("plan", ...kop, tekst,
      samen.length > 0 && maak("p", {class: "advies ruim"}, "Dit vinden jullie allebei leuk: " + samen.join(", ") + "."),
      ...ook, maak("div", {class: "balk"}, maak("button", {class: "groot", klik: () => ga("keuze", p.keuze)}, r.mijn ? "Mijn keuze bekijken" : p.kiesknop || "Meekiezen")));
  }
  const idee = p.voorstel && !p.wens && p.status === "rood", goed = maak("button", {class: "groot"}, "Goed idee, zoek dit uit");
  goed.addEventListener("click", () => stuur(goed, fout, {actie: "wens", plan: id, tekst: "Goed idee: " + p.voorstel}, blijft => blijft && teken()));
  toon("plan", ...kop, tekst, wens,
    idee && maak("p", {class: "advies"}, "Idee: " + p.voorstel), idee && p.prijs && maak("p", {class: "zin"}, "Prijs: " + p.prijs + "."), idee && p.link && maak("p", {class: "punten"}, link("Bekijk het voorstel", p.link)),
    ...ook, p.status !== "groen" && maak("div", {class: "balk"}, fout, idee && goed,
      maak("button", {class: idee ? "stil midden" : "groot", klik: () => ga("wens", id)}, idee ? "Liever iets anders" : p.wens ? "Wens aanpassen" : "Zeg waar je zin in hebt")));
};
// Eén formulier voor een wens bij een plan en voor een nieuw uitje.
const wens = id => {
  const p = id && data.plannen.find(x => x.id === id), ks = "kiezen-concept-" + (id || "nieuw"), c = lees(ks) || {tekst: p?.wens || "", wanneer: ""};
  const fout = maak("div", {role: "alert"}), vak = maak("textarea", {id: "op", maxlength: "1000"}), dag = maak("input", {type: "date", id: "dag", min: vandaag()});
  vak.value = c.tekst; dag.value = c.wanneer;
  for (const v of [vak, dag]) v.addEventListener("input", () => schrijf(ks, {tekst: vak.value, wanneer: dag.value}));
  const knop = maak("button", {class: "groot"}, p ? "Wens doorgeven" : "Uitje vragen");
  knop.addEventListener("click", () => {
    if (!vak.value.trim()) { fout.replaceChildren(maak("p", {class: "fout"}, "Schrijf eerst op waar je zin in hebt.")); return vak.focus(); }
    stuur(knop, fout, {actie: "wens", plan: id || "", tekst: vak.value.trim(), datum: p ? "" : dag.value}, hier => { schrijf(ks, null); if (hier) id ? ga("plan", id, true) : ga("begin", "", true); });
  });
  toon("wens", maak("div", {class: "boven"}, maak("button", {class: "stil", klik: () => id ? ga("plan", id) : ga("begin")}, "Terug")),
    maak("h1", {class: "titel"}, "Waar heb je zin in?"),
    maak("label", {for: "op"}, p ? `Voor ${p.naam}. Eén zin is genoeg.` : "Eén zin is genoeg, zoals: museum en daarna iets eten."), vak,
    !p && maak("label", {for: "dag"}, "Welke dag? Hoeft niet."), !p && dag,
    maak("div", {class: "balk"}, fout, knop));
};

// ---- heen en terug ----
const teken = () => {
  let {v = "nu", id = "", van = tab} = history.state || {}; tab = van; if (v === "begin") v = tab;
  if (HOOFD.includes(v)) tab = v;
  if (v === "keuze" && data.rondes[id]) { terugNaarEinde = false; kiesRonde(id); return keuzeBegin(); }
  if (v === "plan") return plan(id);
  if (v === "wens") return wens(id);
  if (v === "nieuw") return wens("");
  ({nu: nuScherm, kalender, ideeen}[v] || nuScherm)(); app.scrollTop = history.state?.y || 0;
};
const ga = (v, id = "", vervang = false) => {
  if (v === "begin") v = tab;
  if (!vervang) history.replaceState({...history.state, y: app.scrollTop}, "");
  history[vervang ? "replaceState" : "pushState"]({v, id, van: tab}, ""); teken();
};
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
addEventListener("popstate", () => { if (kijker) return sluitFoto(); if (data && (ik() || !data.mensen)) teken(); });

// ---- wie ben je ----
const wieLijn = () => ik() ? maak("p", {class: "wie"}, `Je bent ${ik().naam || "nog zonder naam"}. `, maak("button", {class: "stil", klik: wieBenJe}, "Wisselen")) : null;
const word = async m => {
  const was = wie; wie = m.id; schrijf("kiezen-wie", wie);
  // De gegevens van de ander horen bij de ander; haal je eigen antwoorden op.
  if (was !== wie && data?.wie !== wie) { data = null; app.replaceChildren(maak("p", {class: "laden"}, "Even laden")); return laad(); }
  schrijf(voorraad(), data); klaarVoorGebruik();
};
const wieBenJe = () => {
  const m = data.mensen;
  toon("wie", maak("h1", {class: "titel"}, "Wie ben je?"), maak("p", {class: "zin"}, "Dan blijven jullie antwoorden uit elkaar. Je hoeft dit maar één keer te kiezen."),
    maak("div", {class: "namen"}, ...m.map(x => maak("button", {class: "tweede", klik: () => x.naam ? word(x) : hoeHeetJe(x)}, x.naam || "Iemand anders"))));
};
const hoeHeetJe = m => {
  const veld = maak("input", {type: "text", id: "naam", maxlength: "30", autocomplete: "given-name"}), fout = maak("div", {role: "alert"}), knop = maak("button", {class: "groot", type: "submit"}, "Verder");
  const form = maak("form", {novalidate: true}, maak("label", {class: "ruim", for: "naam"}, "Je voornaam"), veld, maak("div", {class: "balk"}, fout, knop));
  form.addEventListener("submit", async e => {
    e.preventDefault(); const naam = veld.value.trim(); if (knop.disabled) return;
    if (!naam) { fout.replaceChildren(maak("p", {class: "fout"}, "Vul eerst je voornaam in.")); return veld.focus(); }
    knop.disabled = true; knop.textContent = "Even bewaren"; fout.replaceChildren();
    const was = wie; wie = m.id;
    try { const r = await vraag({actie: "naam", naam}); if (!r?.goed) throw new Error("geweigerd"); neem(r); await word(m); }
    catch { wie = was; knop.disabled = false; knop.textContent = "Verder"; fout.replaceChildren(maak("p", {class: "fout"}, "Nog niet bewaard. Kijk of je internet hebt en probeer het opnieuw.")); }
  });
  toon("wie", maak("div", {class: "boven"}, maak("button", {class: "stil", klik: wieBenJe}, "Terug")), maak("h1", {class: "titel"}, "Hoe heet je?"), form);
};

// ---- laden ----
const klaarVoorGebruik = () => {
  if (data.mensen && !ik()) return wieBenJe();
  if (direct && data.rondes[direct] && !history.state) { tab = "ideeen"; history.replaceState({v: "ideeen", van: tab}, ""); history.pushState({v: "keuze", id: direct, van: tab}, ""); }
  teken();
};
// Niet verversen terwijl iemand al ergens mee bezig is.
const vrij = () => !kijker && ["nu", "kalender", "ideeen", "plan", "klaar"].includes(scherm) && !document.getElementById("wat")?.value && !document.getElementById("mee")?.open && !document.querySelector("#inpakken form, .stap[open], .dagpaneel details[open]");
const balkje = document.createElement("div"); balkje.setAttribute("role", "status"); app.before(balkje);
let gehaald = 0;
const ververs = async () => {
  const toen = stand, eersteKeer = !data;
  try {
    const r = await vraag({actie: "laad"});
    if (r.fout === "code") { data = null; return melding("Deze link werkt niet meer", "Vraag om een nieuwe link."); }
    if (!r.goed) throw new Error("laden");
    neem(r); gehaald = Date.now(); balkje.replaceChildren();
    if (eersteKeer || (scherm === "wie" && !document.getElementById("naam"))) klaarVoorGebruik();
    else if (toen === stand && vrij()) { const y = app.scrollTop; teken(); app.scrollTop = y; }
  } catch {
    if (data) balkje.replaceChildren(maak("p", {class: "offline"}, "Geen verbinding. Je ziet de laatst bewaarde versie."));
    else melding("Laden lukt nu niet", "Kijk of je internet hebt.", ["Opnieuw proberen", () => { app.replaceChildren(maak("p", {class: "laden"}, "Even laden")); ververs(); }]);
  }
};
const laad = () => {
  if (!code) return melding("Open je eigen link", "Deze pagina werkt alleen met de link die je hebt gekregen.");
  const oud = lees(voorraad());
  if (oud?.plannen) { data = oud; klaarVoorGebruik(); }
  ververs();
  addEventListener("online", ververs);
  // Een app op het beginscherm blijft vaak open staan: bij terugkomen na 1 minuut opnieuw ophalen.
  document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - gehaald > 6e4) ververs(); });
};
if ("serviceWorker" in navigator && !window.VOORBEELD) navigator.serviceWorker.register("sw.js").catch(() => {});
laad();
})();
