"use client";
import { useEffect, useRef, useState } from "react";
import { graj, HZ, mikrofon, nagrywaj, nasluchuj, pcm, przygotuj } from "@/lib/audio";
import { CZYSTO, dzwieki, ocen, rada, type Wynik } from "@/lib/sluch";
import { chwyt, grupy, mowiona, nazwa, rytm, type Utwor } from "@/lib/utwory";
import { Gryf, Pieciolinia } from "./nuty";
import { type Dane, Ikona, klucz, KROKI, Naglowek, nazwaFragmentu, pelnyFragment, useCzuwanie, useSprzatanie, Wskaznik, type Zmien } from "./wspolne";

const TEMPA = [{ v: 0.5, n: "Wolno" }, { v: 0.75, n: "Średnio" }, { v: 1, n: "Normalnie" }];
export const LEGENDA = [["czysto", "✓", "czysto"], ["nisko", "↑", "zagraj wyżej"], ["wysoko", "↓", "zagraj niżej"], ["inny", "✕", "inny dźwięk"], ["brak", "–", "nie słychać"]] as const;

export function Cwiczenie({ u, nr, krok, dane, zmien }: { u: Utwor; nr: number; krok: number; dane: Dane; zmien: Zmien }) {
  const lista = pelnyFragment(u, nr), g = grupy(lista), zrobione = (k: number) => dane.zrobione.includes(klucz(u, nr, k));
  const [wybrana, setWybrana] = useState(0), [gra, setGra] = useState(false), [petla, setPetla] = useState(false), [blad, setBlad] = useState("");
  const [podglad, setPodglad] = useState<number | null>(null); // dźwięk dotknięty na gryfie
  const [grupa, setGrupa] = useState(-1), [slysze, setSlysze] = useState<{ midi: number; centy: number } | null>(null), [udane, setUdane] = useState(false); // krok 2
  const [nagranie, setNagranie] = useState<"" | "czekam" | "gram" | "licze">(""), [wynik, setWynik] = useState<Wynik | null>(null); // krok 3
  const petlaRef = useRef(petla), zatrzymaj = useRef<(() => void) | null>(null), scena = useRef<HTMLDivElement>(null);
  petlaRef.current = petla;
  useCzuwanie();
  const reset = () => { setGra(false); setGrupa(-1); setSlysze(null); setNagranie(""); };
  const { dodaj, strumien, sprzatnij } = useSprzatanie(reset);

  useEffect(() => { przygotuj().catch(() => {}); }, []);
  useEffect(() => { zmien((d) => (d.ostatni === u.id ? d : { ...d, ostatni: u.id })); }, [u.id]);

  const zalicz = (k: number) => zmien((d) => (d.zrobione.includes(klucz(u, nr, k)) ? d : { ...d, zrobione: [...d.zrobione, klucz(u, nr, k)] }));
  const stop = () => { sprzatnij(); reset(); };
  const teraz = krok === 1 && grupa >= 0 ? g[grupa]?.nuty ?? [] : [wybrana], nuta = lista[teraz[0]] ?? lista[0], midi = nuta.midi ?? 69;

  // W dłuższych utworach grana nuta sama wjeżdża na ekran
  useEffect(() => {
    if (!gra && grupa < 0) return;
    scena.current?.querySelector(".nuta.teraz")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [teraz[0], gra, grupa]);

  function posluchaj() {
    if (gra) return stop();
    sprzatnij(); setBlad(""); setPodglad(null); setGra(true);
    dodaj(graj(lista, u.bpm * dane.wolno, setWybrana, (b) => {
      setGra(false);
      if (b) return setBlad(b);
      zalicz(0);
      if (petlaRef.current) posluchaj(); else setWybrana(0);
    }));
  }
  function jedna(m: number) { if (nagranie || grupa >= 0) return; sprzatnij(); setGra(false); dodaj(graj([{ midi: m, ile: 1.5 }], 60, () => {}, (b) => { if (b) setBlad(b); setPodglad(null); })); }

  async function nutaPoNucie() {
    sprzatnij(); setBlad(""); setUdane(false);
    try {
      const s = strumien(await mikrofon());
      let i = 0, trzyma = 0, ostatnie: number[] = [];
      setGrupa(0);
      dodaj(await nasluchuj(s, (t, ms) => {
        const cel = g[i];
        if (!cel) return;
        ostatnie = t.pewnosc > 0.85 && t.midi > 53.5 ? [...ostatnie.slice(-4), t.midi] : ostatnie.slice(1);
        if (ostatnie.length < 3) { setSlysze(null); trzyma = Math.max(0, trzyma - ms); return; }
        const m = [...ostatnie].sort((a, b) => a - b)[ostatnie.length >> 1], centy = Math.round((m - cel.midi) * 100);
        setSlysze({ midi: Math.round(m), centy });
        trzyma = Math.abs(centy) <= CZYSTO + 5 ? trzyma + ms : Math.max(0, trzyma - 2 * ms);
        if (trzyma < 280 * cel.nuty.length) return;
        navigator.vibrate?.(40);
        trzyma = 0; i++;
        if (i < g.length) return setGrupa(i);
        stop(); setUdane(true); setWybrana(0); zalicz(1);
      }));
    } catch (e) { stop(); setBlad((e as Error).message); }
  }

  async function zagrajSama() {
    if (nagranie) return zatrzymaj.current?.();
    sprzatnij(); setBlad(""); setWynik(null); setNagranie("czekam");
    try {
      const s = strumien(await mikrofon());
      zatrzymaj.current = await nagrywaj(s, async (b) => {
        sprzatnij(); setNagranie("licze");
        try {
          const w = ocen(dzwieki(await pcm(b), HZ), g);
          setWynik(w);
          if (w.czyste >= w.razem * 0.7) zalicz(2);
        } catch (e) { setBlad((e as Error).message); }
        setNagranie("");
      }, (slychac) => { if (slychac) setNagranie("gram"); });
      dodaj(zatrzymaj.current);
    } catch (e) { stop(); setBlad((e as Error).message); }
  }

  const naGryfie = podglad ?? midi, c = chwyt(naGryfie), [rNazwa, rIle] = rytm(nuta.ile), ileRazy = krok === 1 && grupa >= 0 ? teraz.length : 1;
  const trafia = slysze !== null && Math.abs(slysze.centy) <= CZYSTO + 5, blisko = slysze !== null && Math.abs(slysze.centy) <= 80;
  const dalej = krok < 2 ? `u/${u.id}/${nr}/${krok + 1}` : nr < u.frazy.length ? `u/${u.id}/${nr + 1}/0` : `film/${u.id}`;
  const tekstDalej = krok < 2 ? `Dalej: ${KROKI[krok + 1].toLowerCase()}` : nr < u.frazy.length ? `Dalej: ${nazwaFragmentu(u, nr + 1).toLowerCase()}` : "Dalej: nagraj film";
  const oceny = wynik && krok === 2 ? lista.map((_, i) => { const j = g.findIndex((x) => x.nuty.includes(i)); return j < 0 ? null : wynik.grupy[j].stan; }) : undefined;
  const r = wynik && rada(wynik, g), gotowy = zrobione(krok) && !gra && grupa < 0 && !nagranie;

  return (
    <>
      <Naglowek tytul={nazwaFragmentu(u, nr)} pod={u.tytul} wstecz={`u/${u.id}`}>
        <button className={`kwadrat${dane.podpowiedzi ? " wl" : ""}`} aria-pressed={dane.podpowiedzi} aria-label="Podpisy pod nutami" onClick={() => zmien((d) => ({ ...d, podpowiedzi: !d.podpowiedzi }))}><Ikona co="oko" /></button>
      </Naglowek>
      <nav className="kroki" aria-label="Kroki">
        {KROKI.map((n, k) => <a key={n} href={`#u/${u.id}/${nr}/${k}`} aria-current={k === krok ? "step" : undefined} onClick={stop}><b>{zrobione(k) ? <Ikona co="ptaszek" /> : k + 1}</b>{n}</a>)}
      </nav>

      <main className="cwiczenie" ref={scena}>
        <div className="karta zapis">
          <Pieciolinia lista={lista} metrum={u.metrum} krzyzyki={u.krzyzyki} podpowiedzi={dane.podpowiedzi} teraz={wynik && krok === 2 ? [] : teraz} oceny={oceny}
            onNuta={(i) => { if (grupa >= 0 || nagranie) return; setPodglad(null); setWybrana(i); if (lista[i].midi !== null) jedna(lista[i].midi!); }} />
        </div>
        {r && krok === 2 ? (
          <section className="karta rada" role="status">
            <ul className="legenda">{LEGENDA.filter(([s]) => oceny!.includes(s)).map(([s, z, o]) => <li key={s} className={s}><b>{z}</b>{o}</li>)}</ul>
            <h2>{r.tytul}</h2>
            <p>{r.opis}</p>
            <p className="drobne">Czysto: {wynik!.czyste} z {wynik!.razem} dźwięków{wynik!.tempo ? `, tempo ${wynik!.tempo}` : ""}</p>
          </section>
        ) : (
          <section className="chwyt-panel">
            <Gryf teraz={naGryfie} cienie={[...new Set(g.map((x) => x.midi))]} kierunek={grupa >= 0 && slysze && blisko && !trafia ? (slysze.centy < 0 ? "wyzej" : "nizej") : null}
              onDotyk={(m) => { if (grupa >= 0 || nagranie) return; setPodglad(m); jedna(m); }} />
            <div className="opis-nuty">
              <strong className={`p${c.palec}`}>{nazwa(naGryfie)}</strong>
              <span className="mowione">czytaj „{mowiona(naGryfie)}”</span>
              <p><b>Struna {"GDAE"[c.struna]}</b><br />{c.miejsce}</p>
              {podglad === null && <p className="drobne">{rNazwa}<br />{rIle}{ileRazy > 1 && <><br /><b>zagraj {ileRazy} razy</b></>}</p>}
            </div>
          </section>
        )}
      </main>

      <footer>
        {blad && <p className="blad" role="alert">{blad}</p>}
        {krok === 0 && (
          <>
            <div className="tempo">
              <div className="wybor" role="group" aria-label="Tempo">{TEMPA.map((t) => <button key={t.v} aria-pressed={dane.wolno === t.v} onClick={() => { if (gra) stop(); zmien((d) => ({ ...d, wolno: t.v })); }}>{t.n}</button>)}</div>
              <button className={`kwadrat${petla ? " wl" : ""}`} aria-pressed={petla} aria-label="Powtarzaj w kółko" onClick={() => setPetla(!petla)}><Ikona co="petla" /></button>
            </div>
            <div className="rzad">
              <button className={gotowy ? "drugi" : "glowny"} onClick={posluchaj}><Ikona co={gra ? "stop" : "graj"} />{gra ? "Zatrzymaj" : gotowy ? "Jeszcze raz" : "Posłuchaj"}</button>
              {gotowy && <a className="glowny" href={`#${dalej}`}>{tekstDalej}</a>}
            </div>
          </>
        )}
        {krok === 1 && (grupa >= 0 ? (
          <>
            <p className="slysze" role="status">
              {!slysze ? <>Zagraj <b>{nazwa(midi)}</b></> : trafia ? <b>Dobrze, trzymaj</b> : blisko ? <><b>{slysze.centy < 0 ? "Trochę wyżej" : "Trochę niżej"}</b></> : <>Słyszę {nazwa(slysze.midi)}, zagraj <b>{nazwa(midi)}</b></>}
            </p>
            <Wskaznik centy={slysze?.centy ?? null} dobrze={trafia} />
            <button className="cichy" onClick={stop}>Przerwij</button>
          </>
        ) : (
          <>
            <p className="wskazowka">{udane ? "Brawo, wszystkie nuty zagrane." : "Aplikacja słucha i czeka na każdą nutę. Graj bez pośpiechu."}</p>
            <div className="rzad">
              <button className={gotowy ? "drugi" : "glowny"} onClick={nutaPoNucie}><Ikona co="mikrofon" />{gotowy ? "Jeszcze raz" : "Zacznij"}</button>
              {gotowy && <a className="glowny" href={`#${dalej}`}>{tekstDalej}</a>}
            </div>
          </>
        ))}
        {krok === 2 && (
          <>
            <p className="wskazowka" role="status">{nagranie === "czekam" ? "Słucham. Zacznij, kiedy chcesz." : nagranie === "gram" ? "Graj dalej. Zatrzymam się sama, gdy skończysz." : nagranie === "licze" ? "Sprawdzam dźwięki…" : wynik ? "" : "Zagraj całość w swoim tempie, powoli i równo."}</p>
            <div className="rzad">
              <button className={gotowy ? "drugi" : "glowny"} onClick={zagrajSama} disabled={nagranie === "licze"}><Ikona co={nagranie ? "stop" : "mikrofon"} />{nagranie ? "Gotowe" : wynik || gotowy ? "Jeszcze raz" : "Zacznij"}</button>
              {gotowy && <a className="glowny" href={`#${dalej}`}>{tekstDalej}</a>}
            </div>
          </>
        )}
      </footer>
    </>
  );
}
