import assert from "node:assert/strict";
import { test } from "node:test";
import { dzwieki, ocen, rada, rozpoznaj, ton } from "./sluch.ts";
import { chwyt, fragment, grupy, nazwa, type Nuta, nuty, sylaby, UTWORY } from "./utwory.ts";

const HZ = 22050;
type Zmiany = { centy?: (i: number, midi: number) => number; tempo?: number; pomin?: number; cisza?: number };
/** Udawane skrzypce: harmoniczne, drżenie, szum smyczka i krótka przerwa między nutami. */
function zagraj(lista: Nuta[], { centy = () => 0, tempo = 80, pomin = -1, cisza = 0.4 }: Zmiany = {}) {
  const w: number[] = Array(Math.round(cisza * HZ)).fill(0);
  let faza = 0;
  lista.forEach((n, i) => {
    const dl = Math.round((n.ile * 60 / tempo) * HZ), f0 = 440 * 2 ** ((n.midi! + centy(i, n.midi!) / 100 - 69) / 12);
    for (let k = 0; k < dl; k++) {
      const t = k / HZ, f = f0 * (1 + 0.003 * Math.sin(2 * Math.PI * 5 * t));
      faza += (2 * Math.PI * f) / HZ;
      let x = 0;
      for (let h = 1; h <= 6 && h * f < HZ / 2; h++) x += Math.sin(h * faza) / h;
      const obwiednia = Math.min(1, k / 600, Math.max(0, dl - 900 - k) / 600);
      w.push(i === pomin ? 0 : 0.2 * obwiednia * x + (Math.random() - 0.5) * 0.01);
    }
  });
  return new Float32Array([...w, ...Array(Math.round(cisza * HZ)).fill(0)]);
}
const sprawdz = (lista: Nuta[], z?: Zmiany) => { const g = grupy(lista), w = ocen(dzwieki(zagraj(lista, z), HZ), g); return { g, w, r: rada(w, g) }; };

test("utwory: pełne takty, sylaby na każdą nutę, palce 0-3 w pierwszej pozycji", () => {
  assert.equal(new Set(UTWORY.map((u) => u.id)).size, UTWORY.length);
  for (const u of UTWORY) {
    u.frazy.forEach((f, i) => {
      const gdzie = `${u.id}, fraza ${i + 1}`, n = nuty(f), takty = new Map<number, number>();
      n.forEach((x) => takty.set(x.takt, (takty.get(x.takt) ?? 0) + x.ile));
      takty.forEach((ile, t) => assert.equal(ile, u.metrum, `${gdzie}, takt ${t + 1}`));
      if (f.tekst) assert.equal(sylaby(f.tekst).length, n.filter((x) => x.midi !== null).length, `${gdzie}: liczba sylab`);
      n.forEach((x) => x.midi !== null && assert.ok(chwyt(x.midi).palec <= 3, `${gdzie}: ${nazwa(x.midi)} wymaga czwartego palca`));
    });
    u.nowe.forEach((x) => nuty(x).forEach((k) => chwyt(k.midi!)));
  }
});

test("kolęda ma palcowanie z handoffa", () => {
  const n = nuty(UTWORY.find((u) => u.cel)!.frazy[0]);
  assert.deepEqual(n.map((x) => nazwa(x.midi!)), ["C", "H", "A", "G#", "A", "H", "E"]);
  assert.deepEqual(n.map((x) => chwyt(x.midi!).znak), ["A2", "A1", "A0", "D3", "A0", "A1", "D1"]);
});

test("wysokość: dokładność do 5 centów w całym zakresie, na 22 i 48 kHz", () => {
  for (const hz of [22050, 48000]) for (let m = 55; m <= 83; m++) {
    const f = 440 * 2 ** ((m + 0.2 - 69) / 12), b = Float32Array.from({ length: Math.round(hz * 0.05) }, (_, i) => [1, 2, 3, 4].reduce((s, h) => s + Math.sin((2 * Math.PI * f * h * i) / hz) / h, 0) * 0.2);
    assert.ok(Math.abs(ton(b, hz).midi - m - 0.2) < 0.05, `${nazwa(m)} przy ${hz}: ${ton(b, hz).midi}`);
  }
  assert.ok(Number.isNaN(ton(new Float32Array(2048), 48000).midi));
});

test("czyste zagranie każdego utworu daje komplet nut i właściwe tempo", () => {
  for (const u of UTWORY) {
    const { w } = sprawdz(fragment(u, u.frazy.length));
    assert.equal(w.czyste, w.razem, `${u.id}: ${JSON.stringify(w.grupy.filter((o) => o.stan !== "czysto"))}`);
    assert.ok(Math.abs(w.tempo! - 80) <= 4, `${u.id}: tempo ${w.tempo}`);
    assert.equal(w.stroj, 0);
  }
});

const kotek = fragment(UTWORY[1], 0), G4 = 67;
test("za niskie G jest wskazane jako jedyny błąd", () => {
  const { w, g, r } = sprawdz(kotek, { centy: (_, m) => (m === G4 ? -55 : 0) });
  assert.deepEqual(w.grupy.flatMap((o, i) => (o.stan === "czysto" ? [] : [[nazwa(g[i].midi), o.stan]])), [["G", "nisko"]]);
  assert.match(r.tytul, /G trochę wyżej/);
});

test("zły palec, pominięta nuta, rozstrojone skrzypce, cisza", () => {
  const zly = sprawdz(kotek, { centy: (_, m) => (m === G4 ? 200 : 0) });
  assert.equal(zly.w.grupy.filter((o) => o.stan === "inny").length, 1);
  assert.match(zly.r.opis, /słychać A/);
  const brak = sprawdz(kotek, { pomin: 3 });
  assert.equal(brak.w.grupy.filter((o) => o.stan === "brak").length, 1);
  assert.equal(brak.w.czyste, brak.w.razem - 1);
  for (const c of [-45, 60, -100]) {
    const s = sprawdz(kotek, { centy: () => c });
    assert.ok(Math.abs(s.w.stroj - c) < 8, `strój ${c}: ${s.w.stroj}`);
    assert.equal(s.w.czyste, s.w.razem);
    assert.match(s.r.tytul, /nastrój/);
  }
  const cisza = grupy(kotek);
  assert.match(rada(ocen(dzwieki(new Float32Array(HZ), HZ), cisza), cisza).tytul, /Za mało/);
});

test("sam rozpoznaje, czy to fraza, czy całość", () => {
  for (const id of ["jezus", "oda"]) {
    const u = UTWORY.find((x) => x.id === id)!, wszystkie = [...u.frazy, 0].map((_, i) => fragment(u, i));
    for (const nr of [2, u.frazy.length]) assert.equal(rozpoznaj(dzwieki(zagraj(wszystkie[nr]), HZ), wszystkie.map(grupy)).nr, nr, `${id} ${nr}`);
  }
});
