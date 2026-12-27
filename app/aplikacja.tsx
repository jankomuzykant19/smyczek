"use client";
import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { nuty, UTWORY, type Utwor } from "@/lib/utwory";
import { Cwiczenie } from "./cwiczenie";
import { Film } from "./film";
import { Gryf, Pieciolinia } from "./nuty";
import { Stroik } from "./stroik";
import { type Dane, Ikona, klucz, KROKI, kroki, Naglowek, nastepny, nazwaFragmentu, pamiec, PUSTE } from "./wspolne";

// Kreator instalacji na Androidzie. Zdarzenie przychodzi raz, czasem zanim React wystartuje.
type Instalator = Event & { prompt: () => Promise<unknown> };
let instalator: Instalator | null = null;
if (typeof window !== "undefined") addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); instalator = e as Instalator; dispatchEvent(new Event("instalator")); });

export function Aplikacja() {
  const [dane, setDane] = useState<Dane | null>(null), [adres, setAdres] = useState<string[]>([]);

  useEffect(() => {
    setDane({ ...PUSTE, ...pamiec.czytaj<Dane>("dane") });
    setAdres(location.hash.slice(1).split("/"));
    const zmiana = () => {
      const f = () => { setAdres(location.hash.slice(1).split("/")); scrollTo(0, 0); };
      if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(() => flushSync(f)); else f();
    };
    addEventListener("hashchange", zmiana);
    if (process.env.NODE_ENV === "production") navigator.serviceWorker?.register("/sw.js").catch(() => {});
    navigator.storage?.persist?.().catch(() => {});
    return () => removeEventListener("hashchange", zmiana);
  }, []);
  useEffect(() => { if (dane) pamiec.pisz("dane", dane); }, [dane]);
  if (!dane) return null;

  const zmien = (f: (d: Dane) => Dane) => setDane((d) => f(d!));
  const [gdzie, id, nr, krok] = adres, u = UTWORY.find((x) => x.id === id);
  if (gdzie === "u" && u && nr !== undefined) {
    const n = Math.max(0, Math.min(u.frazy.length, Number(nr) || 0)), k = Math.max(0, Math.min(2, Number(krok) || 0));
    return <Cwiczenie key={`${u.id}/${n}/${k}`} u={u} nr={n} krok={k} dane={dane} zmien={zmien} />;
  }
  return (
    <>
      {gdzie === "u" && u ? <EkranUtworu u={u} dane={dane} /> : gdzie === "stroik" ? <Stroik /> : gdzie === "film" ? <Film id={id} dane={dane} zmien={zmien} /> : <Start dane={dane} />}
      <nav className="zakladki" aria-label="Główne">
        {[["", "nauka", "Nauka"], ["stroik", "stroik", "Stroik"], ["film", "film", "Nagraj się"]].map(([a, i, n]) => (
          <a key={a} href={`#${a}`} aria-current={(gdzie === "u" ? "" : gdzie ?? "") === a ? "page" : undefined}><Ikona co={i} />{n}</a>
        ))}
      </nav>
    </>
  );
}

const Postep = ({ u, dane }: { u: Utwor; dane: Dane }) => {
  const l = kroki(u), z = l.filter((k) => dane.zrobione.includes(k)).length;
  return <span className="postep" role="img" aria-label={`Zrobione ${z} z ${l.length}`}><i style={{ width: `${(z / l.length) * 100}%` }} /></span>;
};

function Start({ dane }: { dane: Dane }) {
  const n = nastepny(dane);
  return (
    <>
      <header className="powitanie"><div><h1>{dane.zrobione.length ? "Miło Cię widzieć" : "Zagrajmy na skrzypcach"}</h1><p>{dane.zrobione.length ? "Wystarczy 5 do 10 minut dziennie." : "Znane melodie, krok po kroku."}</p></div></header>
      <main>
        {n && (
          <a className="dalej" href={`#u/${n.u.id}/${n.nr}/${n.krok}`}>
            <span><small>{dane.zrobione.length ? "Teraz" : "Zacznij tutaj"}</small><b>{n.u.tytul}</b>{nazwaFragmentu(n.u, n.nr)}: {KROKI[n.krok].toLowerCase()}</span><Ikona co="graj" />
          </a>
        )}
        <Instalacja />
        <ol className="utwory">
          {UTWORY.map((u) => (
            <li key={u.id}>
              <a className="karta utwor" href={`#u/${u.id}`}>
                {u.cel && <em>Twój cel</em>}
                <h2>{u.tytul}</h2><p>{u.opis}</p>
                <Pieciolinia prosta lista={nuty(u.frazy[0]).slice(0, 7)} metrum={u.metrum} krzyzyki={u.krzyzyki} />
                <Postep u={u} dane={dane} />
              </a>
            </li>
          ))}
        </ol>
      </main>
    </>
  );
}

function EkranUtworu({ u, dane }: { u: Utwor; dane: Dane }) {
  return (
    <>
      <Naglowek tytul={u.tytul} pod={u.opis} wstecz="" />
      <main>
        <h2 className="sekcja">Najpierw przeczytaj</h2>
        <div className="nowosci">
          {u.nowe.map((n) => (
            <section key={n.tytul} className="karta nowosc">
              <div><h3>{n.tytul}</h3><p>{n.opis}</p></div>
              {n.nuty ? <Gryf cienie={nuty(n).map((x) => x.midi!)} /> : n.tytul === "Smyczek" ? <RysunekSmyczka /> : null}
            </section>
          ))}
        </div>
        <h2 className="sekcja">Potem zagraj</h2>
        <ol className="frazy">
          {[...u.frazy, 0].map((_, nr) => {
            const z = KROKI.map((_, k) => dane.zrobione.includes(klucz(u, nr, k))), krok = Math.max(0, z.indexOf(false)), f = u.frazy[nr];
            return (
              <li key={nr}><a className="karta fraza" href={`#u/${u.id}/${nr}/${krok}`}>
                <span><b>{nazwaFragmentu(u, nr)}</b>{f?.tekst && <small>{f.tekst.replace(/- _ |-/g, "").replace(/ _/g, "").replace(/_/g, " ")}</small>}</span>
                <span className="kropki" role="img" aria-label={`Zrobione ${z.filter(Boolean).length} z 3 kroków`}>{z.map((x, k) => <i key={k} className={x ? "jest" : undefined}>{x && <Ikona co="ptaszek" />}</i>)}</span>
              </a></li>
            );
          })}
        </ol>
        <a className="drugi" href={`#film/${u.id}`}><Ikona co="film" />Nagraj film do oceny</a>
      </main>
    </>
  );
}

/** Smyczek przecina struny pod kątem prostym, w połowie między gryfem a podstawkiem. */
const RysunekSmyczka = () => (
  <svg className="gryf" viewBox="0 0 160 200" role="img" aria-label="Smyczek prostopadle do strun, między gryfem a podstawkiem">
    <path className="drewno" d="M42 0H118L122 58H38z" />
    <path className="podstawek" d="M34 158q46-20 92 0v9H34z" />
    {[56, 72, 88, 104].map((x, i) => <path key={x} className="struna" strokeWidth={[3.4, 2.7, 2, 1.3][i]} d={`M${x} 0V158`} />)}
    <path className="smyczek" d="M2 104H158" /><path className="wlosie" d="M4 111H156" />
    <path className="kat" d="M104 97h-9v-9" />
    <text className="podpis jasny" x={80} y={40}>gryf</text><text className="podpis" x={80} y={190}>podstawek</text>
  </svg>
);

function Instalacja() {
  const [co, setCo] = useState<"ios" | "android" | null>(null);
  useEffect(() => {
    const wTrybie = matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone;
    if (wTrybie) return;
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1), f = () => setCo(instalator ? "android" : ios ? "ios" : null);
    f(); addEventListener("instalator", f);
    return () => removeEventListener("instalator", f);
  }, []);
  if (!co) return null;
  return (
    <div className="karta instalacja">
      <p><b>Dodaj Smyczek do telefonu</b>{co === "ios" ? "W Safari stuknij Udostępnij, a potem „Do ekranu początkowego”." : "Będzie działać jak zwykła aplikacja, też bez internetu."}</p>
      {co === "android" && <button className="drugi" onClick={() => { void instalator?.prompt(); instalator = null; setCo(null); }}>Zainstaluj</button>}
    </div>
  );
}
