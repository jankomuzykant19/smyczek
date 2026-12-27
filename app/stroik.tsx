"use client";
import { useState } from "react";
import { graj, mikrofon, nasluchuj } from "@/lib/audio";
import { STRUNY } from "@/lib/utwory";
import { Ikona, Naglowek, useCzuwanie, useSprzatanie, Wskaznik } from "./wspolne";

export function Stroik() {
  const [slucha, setSlucha] = useState(false), [wybrana, setWybrana] = useState<number | null>(null), [t, setT] = useState<{ struna: number; centy: number } | null>(null), [blad, setBlad] = useState("");
  useCzuwanie();
  const { dodaj, strumien, sprzatnij } = useSprzatanie(() => { setSlucha(false); setT(null); });

  async function start() {
    sprzatnij(); setBlad(""); setWybrana(null);
    if (slucha) { setSlucha(false); setT(null); return; }
    try {
      const s = strumien(await mikrofon());
      let ostatnie: number[] = [], cisza = 0;
      setSlucha(true);
      dodaj(await nasluchuj(s, (x, ms) => {
        if (!(x.pewnosc > 0.85 && x.midi > 50)) { cisza += ms; if (cisza > 1500) { ostatnie = []; setT(null); } return; }
        cisza = 0; ostatnie = [...ostatnie.slice(-8), x.midi];
        const m = [...ostatnie].sort((a, b) => a - b)[ostatnie.length >> 1], struna = STRUNY.reduce((a, b, i) => (Math.abs(b.midi - m) < Math.abs(STRUNY[a].midi - m) ? i : a), 0);
        setT({ struna, centy: Math.round((m - STRUNY[struna].midi) * 100) });
      }));
    } catch (e) { sprzatnij(); setSlucha(false); setBlad((e as Error).message); }
  }
  function wzor(i: number) {
    sprzatnij(); setSlucha(false); setT(null); setWybrana(i); setBlad("");
    dodaj(graj([{ midi: STRUNY[i].midi, ile: 4 }], 60, () => {}, (b) => { setWybrana(null); if (b) setBlad(b); }));
  }

  const a = t ? Math.abs(t.centy) : 0, ok = !!t && a <= 6, n = t && STRUNY[t.struna].n;
  return (
    <>
      <Naglowek tytul="Stroik" pod="Zacznij od niego każde ćwiczenie" />
      <main className="stroik">
        <div className="struny">
          {STRUNY.map((s, i) => (
            <button key={s.n} className={(t?.struna ?? wybrana) === i ? "wybrana" : undefined} onClick={() => wzor(i)} aria-label={`Posłuchaj struny ${s.n}`}>
              <i style={{ width: [7, 5.5, 4, 2.5][i] }} /><b>{s.n}</b><span>{s.sol}</span>
            </button>
          ))}
        </div>
        <div className="karta odczyt" role="status">
          <h2>{ok ? `${n} nastrojone` : t ? `${n} za ${t.centy < 0 ? "nisko" : "wysoko"}` : slucha ? "Zagraj jedną strunę" : "Sprawdź struny po kolei"}</h2>
          <Wskaznik centy={t?.centy ?? null} dobrze={ok} />
          <p>{!t ? "Dotknij litery, żeby usłyszeć, jak struna ma brzmieć."
            : ok ? "Tak zostaw i przejdź do następnej."
            : a < 60 ? `Pokręć małą śrubką przy podstawku w ${t.centy < 0 ? "prawo" : "lewo"}, po odrobinie.`
            : "Różnica jest duża, więc trzeba kołka przy główce. Poproś kogoś o pomoc, bo struna łatwo pęka."}</p>
        </div>
      </main>
      <footer>
        {blad && <p className="blad" role="alert">{blad}</p>}
        <button className={slucha ? "drugi" : "glowny"} onClick={start}><Ikona co={slucha ? "stop" : "mikrofon"} />{slucha ? "Zatrzymaj" : "Włącz stroik"}</button>
      </footer>
    </>
  );
}
