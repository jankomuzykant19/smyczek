import type { ReactNode } from "react";
import type { Stan } from "@/lib/sluch";
import { chwyt, nazwa, type Nuta } from "@/lib/utwory";
import { ZNAKI } from "@/lib/znaki";

const S = 9, W = 358, STOPNIE = "CDEFGAH", ZNAK: Record<Stan, string> = { czysto: "✓", nisko: "↑", wysoko: "↓", inny: "✕", brak: "–" };
const KRZYZYKI = [38, 35, 39, 36]; // miejsca znaków przy kluczu: F, C, G, D
const stopien = (midi: number) => { const l = nazwa(midi)[0]; return STOPNIE.indexOf(l === "B" ? "H" : l) + 7 * (Math.floor(midi / 12) - 1); };
const szer = (n: Nuta, tekst: boolean) => Math.max(({ 0.5: 27, 1: 34, 1.5: 42, 2: 46, 3: 58, 4: 70 } as Record<number, number>)[n.ile] ?? 40, tekst ? n.tekst.replace("-", "").length * 6.4 + 9 : 0);

function Znak({ co, x, y, s = S }: { co: string; x: number; y: number; s?: number }) {
  return <path d={ZNAKI[co]} transform={`translate(${x} ${y}) scale(${s / 250})`} />;
}

type Props = {
  lista: Nuta[]; metrum: number; krzyzyki: number;
  /** Same nuty, bez podpisów: na listę utworów */ prosta?: boolean;
  podpowiedzi?: boolean; teraz?: number[]; oceny?: (Stan | null)[]; onNuta?: (i: number) => void;
};

export function Pieciolinia({ lista, metrum, krzyzyki, prosta, podpowiedzi = true, teraz = [], oceny, onNuta }: Props) {
  // Takty układają się w wiersze tak, żeby mieściły się na szerokość telefonu
  const takty: number[][] = [];
  lista.forEach((n, i) => (takty[n.takt] ??= []).push(i));
  const wiersze: number[][][] = [], margines = (pierwszy: boolean) => 32 + krzyzyki * 9 + (pierwszy ? 24 : 6);
  let suma = Infinity;
  for (const t of takty) {
    const w = t.reduce((a, i) => a + szer(lista[i], !prosta), 6);
    if (suma + w > W - 4 && !prosta) { wiersze.push([]); suma = margines(wiersze.length === 1); } else if (!wiersze.length) { wiersze.push([]); suma = margines(true); }
    wiersze[wiersze.length - 1].push(t); suma += w;
  }
  const kroki = lista.flatMap((n) => (n.midi === null ? [] : [stopien(n.midi)]));
  const gora = 14 + Math.max(0, Math.max(...kroki) - 37) * (S / 2), dol = Math.max(17, (30 - Math.min(...kroki)) * (S / 2) + 12);
  const maTekst = lista.some((n) => n.tekst), podpis = prosta ? 0 : 24 + (maTekst ? 18 : 0), H = gora + 4 * S + dol + podpis + (prosta ? 0 : 8);

  return (
    <svg className={`pieciolinia${prosta ? " prosta" : ""}`} viewBox={`0 0 ${W} ${H * wiersze.length}`} role={prosta ? "presentation" : "group"} aria-label={prosta ? undefined : "Nuty"}>
      {wiersze.map((wiersz, r) => {
        const y0 = r * H + gora, dno = y0 + 4 * S, lewa = margines(r === 0), y = (k: number) => dno - (k - 30) * (S / 2);
        const naturalna = wiersz.flat().reduce((a, i) => a + szer(lista[i], !prosta), wiersz.length * 6);
        const rozciag = Math.min((W - 4 - lewa) / naturalna, r === wiersze.length - 1 && wiersze.length > 1 ? 1.35 : 3), prawa = lewa + naturalna * rozciag;
        const el: ReactNode[] = [];
        let x = lewa;
        wiersz.forEach((t, ti) => {
          const wTakcie = new Map<number, boolean>(), xs = t.map((i) => { const w = szer(lista[i], !prosta) * rozciag, p = x; x += w; return { p, w, cx: p + w / 2 }; });
          let miara = 0;
          const belki = t.map((i, j) => { const start = miara; miara += lista[i].ile; return lista[i].ile === 0.5 && start % 1 === 0 && lista[t[j + 1]]?.ile === 0.5; });
          t.forEach((i, j) => {
            const n = lista[i], { p, w, cx } = xs[j], jest = teraz.includes(i), stan = oceny?.[i];
            if (n.midi === null) { el.push(<Znak key={i} co={n.ile === 0.5 ? "pauza8" : "pauza4"} x={cx - 4} y={y0 + 2 * S} />); return; }
            const k = stopien(n.midi), ny = y(k), c = chwyt(n.midi), krzyzyk = nazwa(n.midi).endsWith("#"), wKluczu = KRZYZYKI.slice(0, krzyzyki).some((s) => s % 7 === k % 7);
            const byl = wTakcie.get(k) ?? wKluczu, dodaj = krzyzyk !== byl;
            wTakcie.set(k, krzyzyk);
            const zNast = belki[j], zPoprz = j > 0 && belki[j - 1], para = zNast ? t[j + 1] : zPoprz ? t[j - 1] : null;
            const wDol = (para !== null ? (k + stopien(lista[para].midi!)) / 2 : k) >= 34, sx = wDol ? cx - 5.1 : cx + 5.1, koniecNozki = ny + (wDol ? 1 : -1) * 3.4 * S;
            el.push(
              <g key={i} className={`nuta${jest ? " teraz" : ""}${stan ? ` ${stan}` : ""}`} {...(onNuta && { role: "button", tabIndex: 0, "aria-label": `${nazwa(n.midi)}, ${c.znak}`, onClick: () => onNuta(i), onKeyDown: (e) => { if (e.key === "Enter") onNuta(i); } })}>
                {!prosta && <rect className="tlo" x={p + 1} y={r * H + 3} width={w - 2} height={H - 8} rx={9} />}
                {Array.from({ length: Math.max(0, Math.floor((30 - k) / 2)) }, (_, q) => <path key={q} className="linia" d={`M${cx - 9} ${dno + (q + 1) * S}h18`} />)}
                {dodaj && <Znak co={krzyzyk ? "krzyzyk" : "kasownik"} x={cx - 16} y={ny} />}
                <Znak co={n.ile >= 4 ? "cala" : n.ile >= 2 ? "pol" : "pelna"} x={cx - (n.ile >= 4 ? 7.6 : 5.3)} y={ny} />
                {n.ile < 4 && <path className="nozka" d={`M${sx} ${ny + (wDol ? 1.4 : -1.4)}V${koniecNozki}`} />}
                {n.ile === 0.5 && para === null && <Znak co={wDol ? "choragiewkaDol" : "choragiewkaGora"} x={sx - 0.6} y={koniecNozki} />}
                {(n.ile === 1.5 || n.ile === 3) && <circle cx={cx + 10} cy={k % 2 === 0 ? ny - S / 2 : ny} r={1.7} />}
                {zNast && (() => { const d = wDol ? 1 : -1, x2 = xs[j + 1].cx + (wDol ? -5.1 : 5.1), y2 = y(stopien(lista[t[j + 1]].midi!)) + d * 3.4 * S, g = -d * 4; return <path d={`M${sx - 0.6} ${koniecNozki}L${x2 + 0.6} ${y2}v${g}L${sx - 0.6} ${koniecNozki + g}z`} />; })()}
                {!prosta && (stan ? (
                  <g className="ocena"><circle cx={cx} cy={dno + dol + 11} r={11} /><text x={cx} y={dno + dol + 15.5}>{ZNAK[stan]}</text></g>
                ) : podpowiedzi ? (
                  <g className={`chwyt p${c.palec}`}><rect x={cx - 13} y={dno + dol} width={26} height={21} rx={7} /><text x={cx} y={dno + dol + 15.5}>{c.znak}</text></g>
                ) : null)}
                {!prosta && n.tekst && <text className="sylaba" x={cx} y={dno + dol + 37}>{n.tekst}</text>}
              </g>,
            );
          });
          x += 6 * rozciag;
          const ostatni = r === wiersze.length - 1 && ti === wiersz.length - 1 && !prosta, kx = Math.min(x, W - 2) - 3 * rozciag * (ostatni ? 0 : 1);
          el.push(<path key={`t${ti}`} className="linia" d={`M${kx} ${y0}V${dno}`} />);
          if (ostatni) el.push(<path key="koniec" className="gruba" d={`M${kx - 4} ${y0}V${dno}`} />);
        });
        return (
          <g key={r}>
            {[0, 1, 2, 3, 4].map((l) => <path key={l} className="linia" d={`M0 ${y0 + l * S}H${prosta ? W : Math.min(W, prawa)}`} />)}
            <g className="tusz">
              <Znak co="klucz" x={2} y={dno - S} />
              {KRZYZYKI.slice(0, krzyzyki).map((k, i) => <Znak key={k} co="krzyzyk" x={29 + i * 9} y={y(k)} />)}
              {r === 0 && <><Znak co={`m${metrum}`} x={33 + krzyzyki * 9} y={y0 + S} /><Znak co="m4" x={33 + krzyzyki * 9} y={y0 + 3 * S} /></>}
            </g>
            {el}
          </g>
        );
      })}
    </svg>
  );
}

const DL = 760, MIEJSCE = (pol: number) => 38 + (pol ? DL * (1 - 2 ** (-pol / 12)) : -6), XS = [32, 64, 96, 128];

/** Gryf z góry, tak jak widzi go grająca: G po lewej, główka na górze. Dotknięcie gra dźwięk. */
export function Gryf({ teraz, cienie = [], kierunek, onDotyk }: { teraz?: number | null; cienie?: number[]; kierunek?: "wyzej" | "nizej" | null; onDotyk?: (midi: number) => void }) {
  const t = teraz == null ? null : chwyt(teraz), dol = MIEJSCE(7) + 26;
  const kropka = (midi: number, cien: boolean) => {
    const c = chwyt(midi), x = XS[c.struna], y = MIEJSCE(c.pol);
    return <g key={midi} className={`kropka p${c.palec}${cien ? " cien" : ""}`}><circle cx={x} cy={y} r={cien ? 13 : 16} /><text x={x} y={y + (cien ? 5 : 6)}>{c.palec}</text></g>;
  };
  return (
    <svg className="gryf" viewBox={`0 0 160 ${dol + 20}`} role="group" aria-label={t ? `Struna ${"GDAE"[t.struna]}, ${t.miejsce}` : "Gryf"}>
      <path className="drewno" d={`M16 38H144L152 ${dol}H8z`} />
      {[2, 4, 5].map((p) => <path key={p} className="pasek" d={`M14 ${MIEJSCE(p)}H146`} />)}
      <rect className="prozek" x={15} y={35} width={130} height={6} rx={2} />
      {XS.map((x, i) => <path key={x} className={`struna${t?.struna === i ? " wybrana" : ""}`} strokeWidth={[4.2, 3.2, 2.4, 1.5][i]} d={`M${x} 20V${dol}`} />)}
      {XS.map((x, i) => <text key={x} className={`litera${t?.struna === i ? " wybrana" : ""}`} x={x} y={13}>{"GDAE"[i]}</text>)}
      <text className="podpis" x={80} y={dol + 15}>↓ podstawek</text>
      {cienie.filter((m) => m !== teraz).map((m) => kropka(m, true))}
      {teraz != null && kropka(teraz, false)}
      {t && t.pol > 0 && kierunek && <path className="strzalka" d={`M${XS[t.struna]} ${MIEJSCE(t.pol) + (kierunek === "wyzej" ? 22 : -22)}l-9 0l9 ${kierunek === "wyzej" ? 13 : -13}l9 ${kierunek === "wyzej" ? -13 : 13}z`} />}
      {onDotyk && XS.flatMap((x, s) => Array.from({ length: 6 }, (_, p) => {
        const g = p ? (MIEJSCE(p - 1) + MIEJSCE(p)) / 2 : 0, d = (MIEJSCE(p) + MIEJSCE(p + 1)) / 2;
        return <rect key={`${s}${p}`} className="dotyk" x={x - 16} y={g} width={32} height={d - g} onClick={() => onDotyk([55, 62, 69, 76][s] + p)} />;
      }))}
    </svg>
  );
}
