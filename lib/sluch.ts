import { type Grupa, nazwa } from "./utwory.ts";

/** Ile centów (setnych półtonu) wolno chybić. Początkujący, więc łagodnie; zawodowiec miałby około 10. */
export const CZYSTO = 35;
const INNY = 80;

export type Ton = { midi: number; pewnosc: number; glosnosc: number };

/** Wysokość dźwięku metodą YIN. midi = NaN, gdy nie słychać jednego wyraźnego tonu. Zakres skrzypiec w pierwszej pozycji. */
export function ton(buf: Float32Array, hz: number, od = 0, dl = buf.length): Ton {
  const tMin = Math.floor(hz / 1150), tMax = Math.ceil(hz / 175), okno = dl - tMax - 1;
  let e = 0;
  for (let i = od; i < od + dl; i++) e += buf[i] * buf[i];
  const glosnosc = Math.sqrt(e / dl);
  if (glosnosc < 0.003) return { midi: NaN, pewnosc: 0, glosnosc };

  const d = new Float32Array(tMax + 2);
  let suma = 0, wybrany = 0, najmniejszy = 1, przy = 0;
  for (let t = 1; t <= tMax + 1; t++) {
    let s = 0;
    for (let i = od; i < od + okno; i++) { const r = buf[i] - buf[i + t]; s += r * r; }
    suma += s;
    d[t] = suma ? (s * t) / suma : 1;
    if (t > tMin && t <= tMax && d[t] < najmniejszy) { najmniejszy = d[t]; przy = t; }
    // pierwszy wyraźny dołek, a nie najgłębszy: najgłębszy bywa oktawę za nisko
    if (!wybrany && t > tMin + 1 && d[t - 1] < 0.15 && d[t] >= d[t - 1]) { wybrany = t - 1; break; }
  }
  const t = wybrany || przy;
  if (!t) return { midi: NaN, pewnosc: 0, glosnosc };
  const a = d[t - 1], b = d[t], c = d[t + 1], dol = a + c - 2 * b;
  const okres = t + (t > 1 && dol > 0 ? (a - c) / (2 * dol) : 0);
  return { midi: 69 + 12 * Math.log2(hz / okres / 440), pewnosc: 1 - b, glosnosc };
}

const mediana = (l: number[]) => { const s = [...l].sort((x, y) => x - y), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : NaN; };

export type Dzwiek = { midi: number; od: number; do: number; gra: number; cisza: number; falowanie: number };

/** Nagranie → kolejne dźwięki. Równe powtórki tego samego dźwięku mogą dać jeden wpis. */
export function dzwieki(pcm: Float32Array, hz: number): Dzwiek[] {
  const KROK = 0.01, hop = Math.round(hz * KROK), dl = Math.round(hz * 0.05), ramki: Ton[] = [];
  for (let i = 0; i + dl <= pcm.length; i += hop) ramki.push(ton(pcm, hz, i, dl));
  const glosne = ramki.map((r) => r.glosnosc).sort((a, b) => a - b), prog = Math.max(0.004, 0.1 * (glosne[Math.floor(glosne.length * 0.95)] ?? 0));
  const slychac = ramki.map((r) => r.glosnosc > prog && r.pewnosc > 0.75 && r.midi > 53.5 ? r.midi : NaN);
  const wys = slychac.map((m, i) => (Number.isNaN(m) ? NaN : mediana(slychac.slice(Math.max(0, i - 2), i + 3).filter((x) => !Number.isNaN(x)))));

  // Nowy dźwięk zaczyna się, gdy wysokość odejdzie na co najmniej 50 ms. Krótsze odejścia to zgrzyty.
  // Próg 0,35 półtonu, bo u początkującego za niskie G bywa ledwie pół półtonu nad F#.
  const surowe: number[][] = [];
  let biezacy: number[] = [], inne: number[] = [];
  const srodek = (l: number[]) => mediana(l.slice(-25).map((i) => wys[i]));
  wys.forEach((m, i) => {
    if (Number.isNaN(m)) return;
    if (!biezacy.length || Math.abs(m - srodek(biezacy)) <= 0.35) { biezacy.push(i); inne = []; return; }
    if (inne.length && Math.abs(m - srodek(inne)) > 0.35) inne = [];
    inne.push(i);
    if (inne.length >= 5) { surowe.push(biezacy); biezacy = inne; inne = []; }
  });
  if (biezacy.length) surowe.push(biezacy);

  const w: (Dzwiek & { r: number[] })[] = [];
  for (const r of surowe) {
    if (r.length < 7) continue;
    const midi = mediana(r.slice(Math.floor(r.length * 0.2), Math.ceil(r.length * 0.8)).map((i) => wys[i])), o = w[w.length - 1];
    if (o && Math.abs(o.midi - midi) < 0.25) { o.r.push(...r); o.midi = mediana(o.r.map((i) => wys[i])); } else w.push({ midi, r: [...r], od: 0, do: 0, gra: 0, cisza: 0, falowanie: 0 });
  }
  return w.map(({ midi, r }) => {
    let cisza = 0;
    for (let i = 1; i < r.length; i++) cisza = Math.max(cisza, r[i] - r[i - 1] - 1);
    const db = r.slice(Math.floor(r.length * 0.15), Math.ceil(r.length * 0.85)).map((i) => 20 * Math.log10(ramki[i].glosnosc)), sr = db.reduce((a, b) => a + b, 0) / db.length;
    return { midi, od: r[0] * KROK, do: (r[r.length - 1] + 1) * KROK, gra: r.length * KROK, cisza: cisza * KROK, falowanie: Math.sqrt(db.reduce((a, b) => a + (b - sr) ** 2, 0) / db.length) };
  });
}

export type Stan = "czysto" | "nisko" | "wysoko" | "inny" | "brak";
export type OcenaGrupy = { stan: Stan; centy: number | null; slyszane: string | null; od: number | null; dlugosc: number | null };
export type Wynik = {
  grupy: OcenaGrupy[]; czyste: number; razem: number;
  /** Centy, o które całe skrzypce są rozstrojone. 0, gdy strój jest w porządku. */
  stroj: number;
  tempo: number | null; rowneTempo: number | null; przerwy: number; falowanie: number | null; od: number; do: number;
};

/** Dopasowuje usłyszane dźwięki do nut: jedna grupa może zebrać kilka. Gadanie przed i po, zgrzyty i pominięte nuty nie psują reszty. */
function dopasuj(s: Dzwiek[], g: Grupa[], przesuniecie: number) {
  const n = s.length, m = g.length, k = Array.from({ length: n + 1 }, () => new Float64Array(m + 1)), skad = Array.from({ length: n + 1 }, () => new Uint8Array(m + 1));
  const waga = (d: Dzwiek) => Math.min(1, d.gra / 0.25), daleko = (i: number, j: number) => Math.abs(s[i].midi - przesuniecie - g[j].midi);
  const ZAGRANA = 0, ZBEDNY = 1, POMINIETA = 2, POWTORKA = 3;
  for (let j = 1; j <= m; j++) { k[0][j] = j; skad[0][j] = POMINIETA; }
  for (let i = 1; i <= n; i++) {
    k[i][0] = k[i - 1][0] + (m && daleko(i - 1, 0) < 0.5 ? 0.3 : 0); skad[i][0] = ZBEDNY; // przed początkiem za darmo
    for (let j = 1; j <= m; j++) {
      const r = daleko(i - 1, j - 1), rozne = r < 0.5 ? r * 0.5 : 0.25 + Math.min(r, 3) * 0.5, w = waga(s[i - 1]);
      const o = [k[i - 1][j - 1] + rozne, k[i - 1][j] + (j === m && r >= 0.5 ? 0 : 0.9 * w), k[i][j - 1] + 1, k[i - 1][j] + rozne * w];
      const b = o.indexOf(Math.min(...o));
      k[i][j] = o[b]; skad[i][j] = b;
    }
  }
  const pary: Dzwiek[][] = g.map(() => []);
  for (let i = n, j = m; j > 0;) {
    const b = i > 0 ? skad[i][j] : POMINIETA;
    if (b === ZAGRANA || b === POWTORKA) pary[j - 1].unshift(s[--i]);
    if (b === ZBEDNY) i--;
    if (b === ZAGRANA || b === POMINIETA) j--;
  }
  return { koszt: k[n][m], pary: pary.map(polacz) };
}

function polacz(l: Dzwiek[]): Dzwiek | null {
  if (l.length < 2) return l[0] ?? null;
  const gra = l.reduce((a, d) => a + d.gra, 0), sr = (f: (d: Dzwiek) => number) => l.reduce((a, d) => a + f(d) * d.gra, 0) / gra;
  return {
    midi: sr((d) => d.midi), falowanie: sr((d) => d.falowanie), od: l[0].od, do: l[l.length - 1].do, gra,
    cisza: Math.max(...l.map((d, i) => Math.max(d.cisza, i ? d.od - l[i - 1].do : 0))),
  };
}

export function ocen(s: Dzwiek[], g: Grupa[]): Wynik {
  // Skrzypce rozstrojone o pół tonu też mają dać sensowną odpowiedź, więc szukamy też melodii przesuniętej.
  let naj = dopasuj(s, g, 0), przes = 0;
  for (const p of [-0.5, 0.5, -1, 1, -1.5, 1.5]) {
    const d = dopasuj(s, g, p);
    if (d.koszt + 0.5 + Math.abs(p) * 0.3 < naj.koszt) { naj = d; przes = p; }
  }
  const { pary } = naj, bledy = pary.flatMap((d, j) => (d ? [d.midi - g[j].midi] : [])).filter((b) => Math.abs(b - przes) < 0.8);
  const srodek = mediana(bledy), zgodne = bledy.filter((b) => Math.abs(b - srodek) < 0.2).length;
  const stroj = bledy.length >= 3 && Math.abs(srodek) > 0.25 && zgodne >= bledy.length * 0.7 ? Math.round(srodek * 100) : 0;

  const oceny = pary.map((d, j): OcenaGrupy => {
    if (!d) return { stan: "brak", centy: null, slyszane: null, od: null, dlugosc: null };
    const c = Math.round((d.midi - g[j].midi) * 100) - stroj, a = Math.abs(c);
    return { stan: a <= CZYSTO ? "czysto" : a > INNY ? "inny" : c < 0 ? "nisko" : "wysoko", centy: c, slyszane: nazwa(d.midi - stroj / 100), od: d.od, dlugosc: d.do - d.od };
  });

  const uderzenia: number[] = [];
  let przerwy = 0;
  for (let j = 0; j + 1 < g.length; j++) {
    const a = pary[j], b = pary[j + 1];
    if (!a || !b) continue;
    uderzenia.push((b.od - a.od) / g[j].ile);
    if (Math.max(b.od - a.do, a.cisza) > 0.7) przerwy++;
  }
  const uderzenie = uderzenia.length >= 2 ? mediana(uderzenia) : null, trafione = pary.filter((d) => d !== null);
  return {
    grupy: oceny, stroj, przerwy, razem: g.length, czyste: oceny.filter((o) => o.stan === "czysto").length,
    tempo: uderzenie ? Math.round(60 / uderzenie) : null,
    rowneTempo: uderzenie ? uderzenia.filter((u) => u / uderzenie > 0.65 && u / uderzenie < 1.5).length / uderzenia.length : null,
    falowanie: trafione.length ? Math.round(mediana(trafione.map((d) => d.falowanie)) * 10) / 10 : null,
    od: trafione[0]?.od ?? 0, do: trafione[trafione.length - 1]?.do ?? 0,
  };
}

/** Jedna najważniejsza rzecz do poprawy. Działa bez internetu. */
export function rada(w: Wynik, g: Grupa[]): { tytul: string; opis: string } {
  const slyszalne = w.grupy.filter((o) => o.stan !== "brak").length;
  if (slyszalne < Math.max(1, w.razem * 0.3)) return { tytul: "Za mało słyszę", opis: "Połóż telefon bliżej, najlepiej metr od skrzypiec, i zagraj jeszcze raz trochę mocniej." };
  if (w.stroj) return { tytul: "Najpierw nastrój skrzypce", opis: `Całość brzmi ${w.stroj < 0 ? "za nisko" : "za wysoko"}, więc to nie wina palców. Zajrzyj do stroika.` };
  const zle = (stany: Stan[]) => w.grupy.map((o, i) => ({ ...o, g: g[i] })).filter((o) => stany.includes(o.stan));
  const krzywe = zle(["nisko", "wysoko", "inny"]);
  if (krzywe.length) {
    // najczęściej chybiany dźwięk, a nie pierwszy z brzegu
    const licz = new Map<number, number>();
    krzywe.forEach((o) => licz.set(o.g.midi, (licz.get(o.g.midi) ?? 0) + 1));
    const [midi] = [...licz].sort((a, b) => b[1] - a[1])[0], o = krzywe.find((x) => x.g.midi === midi)!, pusta = [55, 62, 69, 76].includes(midi);
    if (o.stan === "inny") return { tytul: `Sprawdź dźwięk ${nazwa(midi)}`, opis: `Zamiast ${nazwa(midi)} słychać ${o.slyszane}. Zobacz na gryfie, która to struna i który palec.` };
    return pusta
      ? { tytul: `Struna ${nazwa(midi)} jest ${o.stan === "nisko" ? "za niska" : "za wysoka"}`, opis: "To pusta struna, więc wystarczy ją dostroić." }
      : { tytul: `${nazwa(midi)} trochę ${o.stan === "nisko" ? "wyżej" : "niżej"}`, opis: o.stan === "nisko" ? "Przesuń palec odrobinę w stronę podstawka." : "Cofnij palec odrobinę w stronę główki." };
  }
  const brak = zle(["brak"]);
  if (brak.length) return { tytul: `Zgubiło się ${nazwa(brak[0].g.midi)}`, opis: "Zagraj wolniej i daj każdej nucie wybrzmieć." };
  if (w.przerwy > 1) return { tytul: "Połącz nuty", opis: "Dźwięki są czyste. Teraz ustaw kolejny palec, zanim zmienisz kierunek smyczka, a znikną przerwy." };
  if (w.rowneTempo !== null && w.rowneTempo < 0.7) return { tytul: "Graj równiej", opis: "Dźwięki są czyste. Posłuchaj jeszcze raz i licz na głos razem z melodią." };
  return { tytul: "Bardzo dobrze", opis: "Czysto i równo. Możesz iść dalej." };
}

/** Sam zgaduje, czy to całość, czy jedna fraza: wygrywa fragment, w którym najwięcej nut się zgadza, a najmniej brakuje. */
export function rozpoznaj(s: Dzwiek[], fragmenty: Grupa[][]) {
  const w = fragmenty.map((g, nr) => ({ nr, g, wynik: ocen(s, g) }));
  const punkty = ({ wynik }: (typeof w)[number]) => wynik.grupy.reduce((a, o) => a + ({ czysto: 1, nisko: 0.8, wysoko: 0.8, inny: -0.5, brak: -1 })[o.stan], 0);
  return [w[w.length - 1], ...w].reduce((a, b) => (punkty(b) > punkty(a) ? b : a)); // przy remisie całość, potem wcześniejsza fraza
}
