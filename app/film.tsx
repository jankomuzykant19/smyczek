"use client";
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { HZ, klatki, mikrofon, nagrywaj, pcm } from "@/lib/audio";
import { dzwieki, rada, rozpoznaj } from "@/lib/sluch";
import { chwyt, grupy, nazwa, UTWORY } from "@/lib/utwory";
import { LEGENDA } from "./cwiczenie";
import { Pieciolinia } from "./nuty";
import { type Dane, Ikona, Naglowek, type Nauczyciel, nazwaFragmentu, type Ocena, pamiec, pelnyFragment, useCzuwanie, useOdliczanie, useSprzatanie, type Zmien } from "./wspolne";

class ZlyKod extends Error {}
async function zapytaj(tresc: unknown) {
  const res = await fetch("/api/ocena", { method: "POST", headers: { "content-type": "application/json", "x-kod": encodeURIComponent(pamiec.czytaj<string>("kod") ?? "") }, body: JSON.stringify(tresc) })
    .catch(() => { throw new Error("Brak internetu. Ocena dźwięków jest gotowa, a nauczyciela AI spytasz później."); });
  const d = await res.json().catch(() => null);
  if (res.status === 401) { pamiec.pisz("kod", null); throw new ZlyKod("Ten kod nie działa. Wpisz go jeszcze raz."); }
  if (!res.ok || !d) throw new Error(d?.blad ?? "Serwer nie odpowiada. Spróbuj ponownie.");
  return d as Nauczyciel;
}

export function Film({ id, dane, zmien }: { id?: string; dane: Dane; zmien: Zmien }) {
  const u = UTWORY.find((x) => x.id === (id ?? dane.ostatni)) ?? UTWORY[0];
  const [plik, setPlik] = useState<{ b: Blob; url: string } | null>(null), [kamera, setKamera] = useState(false), [etap, setEtap] = useState(""), [blad, setBlad] = useState("");
  const [wynik, setWynik] = useState<string | null>(null), [czeka, setCzeka] = useState<{ id: string; tresc: unknown } | null>(null), [pyta, setPyta] = useState(false), [bladAi, setBladAi] = useState(""), [kod, setKod] = useState(false);
  const wybor = useRef<HTMLInputElement>(null);
  const ocena = dane.oceny.find((o) => o.id === wynik);

  useEffect(() => () => { if (plik) URL.revokeObjectURL(plik.url); }, [plik]);
  const wez = (b: Blob) => { setBlad(""); setWynik(null); setPlik({ b, url: URL.createObjectURL(b) }); };

  async function sprawdz() {
    if (!plik) return;
    setBlad(""); setEtap("Słucham dźwięków…");
    try {
      if (plik.b.size > 500e6) throw new Error("Ten film jest za duży. Wybierz krótszy, najwyżej kilka minut.");
      const probki = await pcm(plik.b, () => setEtap("Odtwarzam film po cichu. Potrwa to tyle, co nagranie…")), slyszane = dzwieki(probki, HZ);
      const fragmenty = [...u.frazy, 0].map((_, i) => grupy(pelnyFragment(u, i))), { nr, g, wynik: w } = rozpoznaj(slyszane, fragmenty);
      setEtap("Oglądam film…");
      const obrazy = await klatki(plik.b, w.od, w.do || probki.length / HZ);
      const o: Ocena = { id: crypto.randomUUID(), utwor: u.id, nr, kiedy: Date.now(), czyste: w.czyste, razem: w.razem, stany: w.grupy.map((x) => x.stan), rada: rada(w, g) };
      zmien((d) => ({ ...d, ostatni: u.id, oceny: [o, ...d.oceny].slice(0, 60) }));
      setWynik(o.id); setPlik(null); setEtap(""); scrollTo({ top: 0 });
      if (o.stany.every((s) => s === "brak" || s === "inny")) return; // nie ma czego oceniać, wystarczy rada
      const doWyslania = { id: o.id, tresc: { utwor: u.id, fragment: nr, klatki: obrazy, pomiar: {
        dzwieki: w.grupy.map((x, i) => ({ dzwiek: nazwa(g[i].midi), chwyt: chwyt(g[i].midi).znak, stan: x.stan, ...(x.stan === "inny" ? { zagrane: x.slyszane } : x.stan !== "brak" && x.stan !== "czysto" && { centy: x.centy }) })),
        czyste: w.czyste, razem: w.razem, tempo: w.tempo, rownosc_rytmu_0_1: w.rowneTempo && Math.round(w.rowneTempo * 100) / 100, dluzsze_przerwy: w.przerwy,
        wahania_glosnosci_db: w.falowanie, ...(w.stroj && { cale_skrzypce_rozstrojone_o_centow: w.stroj }),
      } } };
      setCzeka(doWyslania);
      if (pamiec.czytaj("kod")) await nauczyciel(doWyslania); else setKod(true);
    } catch (e) { setEtap(""); setBlad((e as Error).message); }
  }

  async function nauczyciel(c: NonNullable<typeof czeka>) {
    setBladAi(""); setKod(false); setPyta(true);
    try {
      const n = await zapytaj(c.tresc);
      zmien((d) => ({ ...d, oceny: d.oceny.map((o) => (o.id === c.id ? { ...o, nauczyciel: n } : o)) }));
      setCzeka(null);
    } catch (e) { setBladAi((e as Error).message); if (e instanceof ZlyKod) setKod(true); }
    setPyta(false);
  }
  function wpiszKod(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const k = String(new FormData(e.currentTarget).get("kod")).trim();
    if (k && czeka) { pamiec.pisz("kod", k); void nauczyciel(czeka); }
  }

  if (kamera) return <Kamera onFilm={(b) => { setKamera(false); wez(b); }} onZamknij={() => setKamera(false)} />;

  return (
    <>
      <Naglowek tytul={ocena ? "Ocena nagrania" : "Nagraj się"} pod={ocena ? `${UTWORY.find((x) => x.id === ocena.utwor)?.tytul}, ${nazwaFragmentu(u, ocena.nr).toLowerCase()}` : "Film albo samo audio"} />
      <main>
        {ocena ? (
          <>
            <WynikFilmu o={ocena}>
            {pyta && <p className="karta czeka" role="status">Nauczyciel AI ogląda film. To potrwa kilkanaście sekund.</p>}
            {bladAi && <p className="blad" role="alert">{bladAi}</p>}
            {kod && (
              <form className="karta" onSubmit={wpiszKod}>
                <label htmlFor="kod">Kod do nauczyciela AI</label>
                <p>Wpisz go raz. Telefon zapamięta.</p>
                <input id="kod" name="kod" required autoComplete="off" autoCapitalize="none" spellCheck={false} />
                <button className="glowny">Poproś o ocenę</button>
              </form>
            )}
            {bladAi && !kod && !pyta && czeka && <button className="drugi" onClick={() => nauczyciel(czeka)}>Spytaj jeszcze raz</button>}
            </WynikFilmu>
          </>
        ) : (
          <>
            <label className="karta pole">Co grasz?
              <select value={u.id} onChange={(e) => { location.replace(`#film/${e.target.value}`); }}>{UTWORY.map((x) => <option key={x.id} value={x.id}>{x.tytul}</option>)}</select>
            </label>
            {plik ? (
              plik.b.type.startsWith("audio") ? <audio className="podglad" src={plik.url} controls /> : <video className="podglad" src={plik.url} controls playsInline />
            ) : (
              <ul className="karta porady">
                <li><b>Oprzyj telefon</b> około 2 metrów od siebie, na wysokości ramion.</li>
                <li><b>W kadrze</b> mają być skrzypce, lewa dłoń i cały smyczek.</li>
                <li><b>Zagraj</b> jedną frazę albo całość. Sama rozpoznam, co to było.</li>
              </ul>
            )}
            <p className="drobne prywatnosc">Film zostaje w telefonie. Do OpenAI trafia 8 zdjęć z niego i pomiary dźwięku.</p>
            <Historia dane={dane} onOtworz={(o) => { setWynik(o.id); setCzeka(null); setBladAi(""); setKod(false); scrollTo({ top: 0 }); }} />
          </>
        )}
      </main>
      <footer>
        {blad && <p className="blad" role="alert">{blad}</p>}
        {ocena ? <button className="glowny" disabled={pyta} onClick={() => { setWynik(null); setCzeka(null); setKod(false); setBladAi(""); }}>Nowe nagranie</button>
          : etap ? <button className="glowny" disabled>{etap}</button>
          : plik ? (
            <div className="rzad"><button className="drugi" onClick={() => setPlik(null)}>Inny film</button><button className="glowny" onClick={sprawdz}>Oceń moją grę</button></div>
          ) : (
            <div className="rzad"><button className="drugi" onClick={() => wybor.current!.click()}><Ikona co="galeria" />Wrzuć film</button><button className="glowny" onClick={() => setKamera(true)}><Ikona co="film" />Nagraj</button></div>
          )}
        <input ref={wybor} type="file" accept="video/*,audio/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) wez(f); e.target.value = ""; }} />
      </footer>
    </>
  );
}

function WynikFilmu({ o, children }: { o: Ocena; children: ReactNode }) {
  const u = UTWORY.find((x) => x.id === o.utwor);
  if (!u) return null;
  const lista = pelnyFragment(u, o.nr), g = grupy(lista), oceny = lista.map((_, i) => o.stany[g.findIndex((x) => x.nuty.includes(i))] ?? null), n = o.nauczyciel;
  return (
    <>
      <section className="karta rada">
        {n && <p className="pochwala">{n.pochwala}</p>}
        <h2>{n?.najwazniejsze.tytul ?? o.rada.tytul}</h2>
        <p>{n?.najwazniejsze.opis ?? o.rada.opis}</p>
        {n && <p className="zadanie"><b>Ćwiczenie na 5 minut</b>{n.cwiczenie}</p>}
      </section>
      {n && n.technika.length > 0 && (
        <ul className="karta technika">{n.technika.map((t) => <li key={t.element} className={t.ocena === "dobrze" ? "czysto" : t.ocena === "do poprawy" ? "nisko" : "brak"}><h3>{t.element}<em>{t.ocena}</em></h3><p>{t.opis}</p></li>)}</ul>
      )}
      {children}
      <section className="karta zapis">
        <p className="licznik"><b>{o.czyste} z {o.razem}</b> dźwięków czysto</p>
        <ul className="legenda">{LEGENDA.filter(([s]) => o.stany.includes(s)).map(([s, z, t]) => <li key={s} className={s}><b>{z}</b>{t}</li>)}</ul>
        <Pieciolinia lista={lista} metrum={u.metrum} krzyzyki={u.krzyzyki} oceny={oceny} />
      </section>
      {n && <p className="drobne prywatnosc">Dźwięki zmierzył telefon, a technikę oceniła AI na podstawie zdjęć z filmu. Może się pomylić.</p>}
    </>
  );
}

function Historia({ dane, onOtworz }: { dane: Dane; onOtworz: (o: Ocena) => void }) {
  const lista = dane.oceny.filter((o) => UTWORY.some((u) => u.id === o.utwor));
  if (!lista.length) return null;
  const wiersz = (o: Ocena) => {
    const u = UTWORY.find((x) => x.id === o.utwor)!;
    return <li key={o.id}><button onClick={() => onOtworz(o)}><span><b>{u.tytul}</b>{nazwaFragmentu(u, o.nr)}, {new Date(o.kiedy).toLocaleDateString("pl", { day: "numeric", month: "long" })}</span><em>{o.czyste} z {o.razem}</em></button></li>;
  };
  return (
    <section>
      <h2 className="sekcja">Poprzednie nagrania</h2>
      <ul className="karta historia">{lista.slice(0, 5).map(wiersz)}</ul>
      {lista.length > 5 && <details><summary>Starsze ({lista.length - 5})</summary><ul className="karta historia">{lista.slice(5).map(wiersz)}</ul></details>}
    </section>
  );
}

function Kamera({ onFilm, onZamknij }: { onFilm: (b: Blob) => void; onZamknij: () => void }) {
  const wideo = useRef<HTMLVideoElement>(null), strumienRef = useRef<MediaStream | null>(null), zatrzymaj = useRef<(() => void) | null>(null), anulowane = useRef(false);
  const [gotowa, setGotowa] = useState(false), [nagrywa, setNagrywa] = useState(false), [sek, setSek] = useState(0), [blad, setBlad] = useState("");
  const zamknij = () => { anulowane.current = true; onZamknij(); };
  const { dodaj, strumien } = useSprzatanie(zamknij);
  const [ile, setIle] = useOdliczanie(async () => {
    try {
      zatrzymaj.current = await nagrywaj(strumienRef.current!, (b) => { if (!anulowane.current) onFilm(b); });
      dodaj(() => zatrzymaj.current?.());
      setNagrywa(true);
    } catch { setBlad("Nagrywanie nie ruszyło. Nagraj film zwykłym aparatem i użyj „Wrzuć film”."); }
  });
  useCzuwanie();
  useEffect(() => {
    anulowane.current = false;
    mikrofon(true).then((s) => {
      strumien(s);
      if (anulowane.current) return s.getTracks().forEach((t) => t.stop());
      strumienRef.current = s; wideo.current!.srcObject = s; void wideo.current!.play().catch(() => {});
    }).catch((e: Error) => setBlad(e.message));
    return () => { anulowane.current = true; };
  }, []);
  useEffect(() => { if (!nagrywa) return; const t = setInterval(() => setSek((s) => s + 1), 1000); return () => clearInterval(t); }, [nagrywa]);

  return (
    <div className="kamera">
      <video ref={wideo} playsInline muted autoPlay onPlaying={() => setGotowa(true)} />
      {ile !== null && <strong key={ile} className="odliczanie" role="status">{ile}</strong>}
      <p className={nagrywa ? "nagrywa" : undefined} role="status">{blad || (nagrywa ? `${Math.floor(sek / 60)}:${String(sek % 60).padStart(2, "0")}, zatrzymam się sama po ciszy` : ile !== null ? "Weź skrzypce" : "Skrzypce, lewa dłoń i cały smyczek w kadrze")}</p>
      <div className="kamera-dol">
        <button className="cichy" onClick={zamknij}>Anuluj</button>
        <button className={`migawka${nagrywa ? " stop" : ""}`} disabled={!gotowa || ile !== null || !!blad} aria-label={nagrywa ? "Zakończ nagranie" : "Nagrywaj"} onClick={() => (nagrywa ? zatrzymaj.current?.() : setIle(8))} />
        <span />
      </div>
    </div>
  );
}
