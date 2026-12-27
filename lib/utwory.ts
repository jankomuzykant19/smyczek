/**
 * Jak dodać utwór: dopisz jeden wpis w UTWORY i uruchom `npm test`. Test sprawdzi takty, sylaby i palcowanie.
 *
 * nuty:  polskie litery z oktawą, np. D4 E4 F#4 G4 A4 H4 C#5. `*2` to dwa uderzenia, `*.5` pół, brak gwiazdki to jedno. `r` to pauza, `|` to kreska taktowa.
 * tekst: sylaby po kolei, `-` łączy je w wyraz, `_` znaczy, że poprzednia sylaba trwa dalej.
 */
export type Fraza = { nuty: string; tekst?: string; nazwa?: string };
export type Utwor = {
  id: string; tytul: string; opis: string; metrum: 3 | 4; krzyzyki: number; bpm: number; cel?: boolean;
  nowe: { tytul: string; opis: string; nuty: string }[];
  frazy: Fraza[];
};
export type Nuta = { midi: number | null; ile: number; takt: number; tekst: string };

export const UTWORY: Utwor[] = [
  {
    id: "rozgrzewka", tytul: "Rozgrzewka", opis: "Cztery struny i pierwsze trzy palce", metrum: 4, krzyzyki: 2, bpm: 60,
    nowe: [
      { tytul: "Skrzypce", opis: "Oprzyj je na lewym obojczyku, a szczękę połóż lekko na podbródku. Ramiona nisko i luźno. Lewa ręka tylko podtrzymuje szyjkę, nie ściska jej.", nuty: "" },
      { tytul: "Smyczek", opis: "Trzymaj go miękko, z ugiętym kciukiem i małym palcem na górze pręta. Prowadź równolegle do podstawka, w połowie drogi między podstawkiem a końcem gryfu.", nuty: "" },
      { tytul: "Struny od najgrubszej", opis: "G, D, A, E. Zero oznacza pustą strunę, czyli granie bez palca.", nuty: "G3 D4 A4 E5" },
    ],
    frazy: [
      { nazwa: "Cztery puste struny", nuty: "G3*4 | D4*4 | A4*4 | E5*4" },
      { nazwa: "Palce na strunie D", nuty: "D4*2 E4*2 | F#4*2 G4*2 | G4*2 F#4*2 | E4*2 D4*2" },
      { nazwa: "Palce na strunie A", nuty: "A4*2 H4*2 | C#5*2 D5*2 | D5*2 C#5*2 | H4*2 A4*2" },
    ],
  },
  {
    id: "kotek", tytul: "Wlazł kotek na płotek", opis: "Struna D i pusta struna A", metrum: 3, krzyzyki: 2, bpm: 84,
    nowe: [{ tytul: "Drugi palec obok trzeciego", opis: "Na strunie D palec 2 leży tuż przy palcu 3. Między palcem 1 a 2 zostaje przerwa.", nuty: "E4 F#4 G4" }],
    frazy: [
      { nuty: "A4 F#4 F#4 | G4 E4 E4 | D4*.5 F#4*.5 A4*2", tekst: "Wlazł ko-tek na pło-tek i mru-ga," },
      { nuty: "A4 F#4 F#4 | G4 E4 E4 | D4*.5 F#4*.5 D4*2", tekst: "ład-na to pio-sen-ka nie-dłu-ga." },
    ],
  },
  {
    id: "gwiazdka", tytul: "Gwiazdka", opis: "Twinkle, Twinkle, Little Star", metrum: 4, krzyzyki: 2, bpm: 84,
    nowe: [{ tytul: "Zmiana struny", opis: "Przy przejściu z D na A unosi się tylko prawy łokieć, trochę niżej lub wyżej. Smyczek zostaje na strunach.", nuty: "D4 A4 H4" }],
    frazy: [
      { nuty: "D4 D4 A4 A4 | H4 H4 A4*2" },
      { nuty: "G4 G4 F#4 F#4 | E4 E4 D4*2" },
      { nuty: "A4 A4 G4 G4 | F#4 F#4 E4*2" },
      { nuty: "A4 A4 G4 G4 | F#4 F#4 E4*2" },
      { nuty: "D4 D4 A4 A4 | H4 H4 A4*2" },
      { nuty: "G4 G4 F#4 F#4 | E4 E4 D4*2" },
    ],
  },
  {
    id: "janie", tytul: "Panie Janie", opis: "Szybsze nuty i pierwszy palec na G", metrum: 4, krzyzyki: 2, bpm: 80,
    nowe: [{ tytul: "Niskie A na strunie G", opis: "Przesuń lewy łokieć trochę w prawo, pod skrzypce. Palec 1 łatwiej wtedy sięga do najgrubszej struny.", nuty: "G3 A3" }],
    frazy: [
      { nuty: "D4 E4 F#4 D4 | D4 E4 F#4 D4", tekst: "Pa-nie Ja-nie, pa-nie Ja-nie," },
      { nuty: "F#4 G4 A4*2 | F#4 G4 A4*2", tekst: "ra-no wstać, ra-no wstać!" },
      { nuty: "A4*.5 H4*.5 A4*.5 G4*.5 F#4 D4 | A4*.5 H4*.5 A4*.5 G4*.5 F#4 D4", tekst: "Wszyst-kie dzwo-ny bi-ją, wszyst-kie dzwo-ny bi-ją:" },
      { nuty: "D4 A3 D4*2 | D4 A3 D4*2", tekst: "bim, bam, bom, bim, bam, bom." },
    ],
  },
  {
    id: "oda", tytul: "Oda do radości", opis: "Ludwig van Beethoven", metrum: 4, krzyzyki: 2, bpm: 92,
    nowe: [{ tytul: "Nuta z kropką", opis: "Kropka wydłuża nutę o połowę. Pierwsza trwa półtora uderzenia, następna tylko pół: długa, krótka.", nuty: "F#4 E4" }],
    frazy: [
      { nuty: "F#4 F#4 G4 A4 | A4 G4 F#4 E4 | D4 D4 E4 F#4 | F#4*1.5 E4*.5 E4*2", tekst: "O ra-do-ści, is-kro bo-gów, kwie-cie e-li-zej-skich pól," },
      { nuty: "F#4 F#4 G4 A4 | A4 G4 F#4 E4 | D4 D4 E4 F#4 | E4*1.5 D4*.5 D4*2", tekst: "świę-ta, na twym świę-tym pro-gu sta-je nasz na-tchnio-ny chór." },
      { nuty: "E4 E4 F#4 D4 | E4 F#4*.5 G4*.5 F#4 D4 | E4 F#4*.5 G4*.5 F#4 E4 | D4 E4 A3*2", tekst: "Ja-sność two-ja wszyst-ko _ zać-mi, złą-czy, _ co roz-dzie-lił los," },
      { nuty: "F#4 F#4 G4 A4 | A4 G4 F#4 E4 | D4 D4 E4 F#4 | E4*1.5 D4*.5 D4*2", tekst: "wszy-scy lu-dzie bę-dą brać-mi tam, gdzie twój prze-mó-wi głos." },
    ],
  },
  {
    // Melodia z „Pastorałek i kolęd” Mioduszewskiego (1843, kolęda 37), przeniesiona z d-moll do a-moll, jak na zdjęciu z handoffa.
    id: "jezus", tytul: "Jezus malusieńki", opis: "Twoja kolęda", metrum: 3, krzyzyki: 0, bpm: 66, cel: true,
    nowe: [
      { tytul: "Drugi palec obok pierwszego", opis: "C i F leżą niżej niż w poprzednich utworach. Palec 2 dotyka teraz palca 1.", nuty: "A4 H4 C5" },
      { tytul: "Wysoki trzeci palec", opis: "G# leży dalej niż zwykłe G. Wysuń palec 3 w stronę podstawka, prawie tam, gdzie sięgałby czwarty.", nuty: "D4 G#4" },
    ],
    frazy: [
      { nuty: "C5*.5 H4*.5 A4 G#4*.5 A4*.5 | H4 E4*2", tekst: "Je-zus ma-lu- _ sień-ki" },
      { nuty: "C5*.5 H4*.5 A4 G#4*.5 A4*.5 | H4 E4*2", tekst: "le-ży wśród sta- _ jen-ki," },
      { nuty: "D4*.5 E4*.5 F4 F4 | E4*.5 F4*.5 G4 G4", tekst: "pła-cze z_zim-na, nie da-ła mu" },
      { nuty: "A4*.5 G4*.5 F4 E4 | D4 C4*2", tekst: "Ma-tu-la su-kien-ki." },
    ],
  },
  {
    id: "cicha", tytul: "Cicha noc", opis: "Franz Xaver Gruber", metrum: 3, krzyzyki: 2, bpm: 80,
    nowe: [{ tytul: "Struna E", opis: "Najcieńsza i najgłośniejsza. Wystarczy lekki smyczek. Palec 1 daje F#, a palec 2 leży tuż przy nim i daje G.", nuty: "E5 F#5 G5" }],
    frazy: [
      { nuty: "A4*1.5 H4*.5 A4 | F#4*3 | A4*1.5 H4*.5 A4 | F#4*3", tekst: "Ci- _ cha noc, świę- _ ta noc," },
      { nuty: "E5*1.5 E5*.5 E5 | C#5*3 | D5*2 D5 | A4*3", tekst: "po-kój nie-sie lu-dziom wszem," },
      { nuty: "H4*2 H4 | D5*1.5 C#5*.5 H4 | A4*1.5 H4*.5 A4 | F#4*2 F#4", tekst: "a u żłób- _ ka Mat- _ ka Świę-ta" },
      { nuty: "H4*2 H4 | D5*1.5 C#5*.5 H4 | A4*1.5 H4*.5 A4 | F#4*2 F#4", tekst: "czu-wa sa- _ ma u- _ śmiech-nię-ta" },
      { nuty: "E5*2 E5 | G5*1.5 E5*.5 C#5 | D5*3 | F#5*3", tekst: "nad dzie-ciąt- _ ka snem, _" },
      { nuty: "D5*1.5 A4*.5 F#4 | A4*1.5 G4*.5 E4 | D4*3", tekst: "nad _ dzie-ciąt- _ ka snem." },
    ],
  },
];

const LITERY: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, H: 11, B: 10 };
const NAZWY = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "B", "H"];
const MOWIONE = ["ce", "cis", "de", "dis", "e", "ef", "fis", "gie", "gis", "a", "be", "ha"];

export const nazwa = (midi: number) => NAZWY[((Math.round(midi) % 12) + 12) % 12];
export const mowiona = (midi: number) => MOWIONE[((Math.round(midi) % 12) + 12) % 12];

function czytajNute(s: string) {
  const m = /^(?:([A-H])(#?)(\d)|r)(?:\*([\d.]+))?$/.exec(s);
  if (!m) throw new Error(`Nie rozumiem nuty „${s}”`);
  return { midi: m[1] ? 12 * (Number(m[3]) + 1) + LITERY[m[1]] + (m[2] ? 1 : 0) : null, ile: m[4] ? Number(m[4]) : 1 };
}

export const sylaby = (tekst = "") => tekst.split(/\s+/).filter(Boolean)
  .flatMap((w) => (w === "_" ? [""] : w.split(/(?<=-)/).map((s) => s.replace("_", " "))));

export function nuty(f: Fraza): Nuta[] {
  const teksty = sylaby(f.tekst);
  let i = 0;
  return f.nuty.split("|").flatMap((takt, t) => takt.trim().split(/\s+/).filter(Boolean).map((s) => {
    const n = czytajNute(s);
    return { ...n, takt: t, tekst: n.midi === null ? "" : (teksty[i++] ?? "") };
  }));
}

/** Fraza o numerze równym liczbie fraz to cały utwór. */
export function fragment(u: Utwor, nr: number): Nuta[] {
  if (nr < u.frazy.length) return nuty(u.frazy[nr]);
  let takt = 0;
  return u.frazy.flatMap((f) => {
    const n = nuty(f).map((x) => ({ ...x, takt: x.takt + takt }));
    takt = n[n.length - 1].takt + 1;
    return n;
  });
}

/** Powtórzone dźwięki obok siebie łączą się w jedną grupę, bo telefon słyszy je jako jeden długi. */
export type Grupa = { midi: number; ile: number; nuty: number[] };
export function grupy(lista: Nuta[]): Grupa[] {
  const w: Grupa[] = [];
  lista.forEach((n, i) => {
    if (n.midi === null) return;
    const o = w[w.length - 1];
    if (o && o.midi === n.midi) { o.ile += n.ile; o.nuty.push(i); } else w.push({ midi: n.midi, ile: n.ile, nuty: [i] });
  });
  return w;
}

export const STRUNY = [{ n: "G", midi: 55, sol: "sol" }, { n: "D", midi: 62, sol: "re" }, { n: "A", midi: 69, sol: "la" }, { n: "E", midi: 76, sol: "mi" }];
const PALCE = [0, 1, 1, 2, 2, 3, 3, 4];
const MIEJSCA = [
  "Pusta struna, bez palca", "Palec 1 cofnięty w stronę główki", "Palec 1 w zwykłym miejscu", "Palec 2 tuż przy palcu 1",
  "Palec 2 tuż przy palcu 3", "Palec 3 w zwykłym miejscu", "Palec 3 wysunięty w stronę podstawka", "Palec 4",
];
/** Pierwsza pozycja: najwyższa struna, na której da się zagrać dźwięk. */
export function chwyt(midi: number) {
  const struna = STRUNY.findLastIndex((s) => s.midi <= midi), pol = midi - (STRUNY[struna]?.midi ?? NaN);
  if (!(pol <= 7)) throw new Error(`${nazwa(midi)} nie mieści się w pierwszej pozycji`);
  return { struna, pol, palec: PALCE[pol], miejsce: MIEJSCA[pol], znak: `${STRUNY[struna].n}${PALCE[pol]}` };
}

export function rytm(ile: number) {
  const n: Record<string, [string, string]> = {
    "0.5": ["ósemka", "pół uderzenia"], "1": ["ćwierćnuta", "jedno uderzenie"], "1.5": ["ćwierćnuta z kropką", "półtora uderzenia"],
    "2": ["półnuta", "dwa uderzenia"], "3": ["półnuta z kropką", "trzy uderzenia"], "4": ["cała nuta", "cztery uderzenia"],
  };
  return n[String(ile)] ?? ["", `${ile} uderzenia`];
}
