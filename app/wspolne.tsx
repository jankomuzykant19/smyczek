"use client";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { wylacz } from "@/lib/audio";
import type { Stan } from "@/lib/sluch";
import { fragment, UTWORY, type Utwor } from "@/lib/utwory";

export type Nauczyciel = { pochwala: string; najwazniejsze: { tytul: string; opis: string }; cwiczenie: string; technika: { element: string; ocena: "dobrze" | "do poprawy" | "nie widać"; opis: string }[] };
export type Ocena = { id: string; utwor: string; nr: number; kiedy: number; czyste: number; razem: number; stany: Stan[]; rada: { tytul: string; opis: string }; nauczyciel?: Nauczyciel };
export type Dane = { zrobione: string[]; ostatni: string | null; oceny: Ocena[]; wolno: number; podpowiedzi: boolean };
export type Zmien = (f: (d: Dane) => Dane) => void;
export const PUSTE: Dane = { zrobione: [], ostatni: null, oceny: [], wolno: 0.5, podpowiedzi: true };

export const pamiec = {
  czytaj<T>(k: string): T | null { try { return JSON.parse(localStorage.getItem(k) ?? "null"); } catch { return null; } },
  pisz(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* tryb prywatny: działamy bez pamięci */ } },
};

export const KROKI = ["Posłuchaj", "Nuta po nucie", "Zagraj sama"];
export const klucz = (u: Utwor, nr: number, krok: number) => `${u.id}/${nr}/${krok}`;
export const kroki = (u: Utwor) => [...u.frazy, 0].flatMap((_, nr) => KROKI.map((_, k) => klucz(u, nr, k)));
export const nazwaFragmentu = (u: Utwor, nr: number) => (nr >= u.frazy.length ? "Cały utwór" : u.frazy[nr].nazwa ?? `Fraza ${nr + 1}`);
export const pelnyFragment = (u: Utwor, nr: number) => fragment(u, Math.min(nr, u.frazy.length));

/** Następny krok: najpierw w ostatnio ćwiczonym utworze, potem w pierwszym nieskończonym. */
export function nastepny(d: Dane) {
  const l = [UTWORY.find((u) => u.id === d.ostatni), ...UTWORY];
  for (const u of l) { const k = u && kroki(u).find((x) => !d.zrobione.includes(x)); if (u && k) { const [, nr, krok] = k.split("/").map(Number); return { u, nr, krok }; } }
  return null;
}

/** Ekran nie gaśnie, gdy ręce trzymają skrzypce. */
export function useCzuwanie() {
  useEffect(() => {
    let blokada: { release: () => Promise<void> } | null = null, koniec = false;
    const wez = () => { if (!document.hidden) navigator.wakeLock?.request("screen").then((b) => { if (koniec) void b.release(); else blokada = b; }).catch(() => {}); };
    wez();
    document.addEventListener("visibilitychange", wez);
    return () => { koniec = true; document.removeEventListener("visibilitychange", wez); void blokada?.release().catch(() => {}); };
  }, []);
}

/** Pilnuje, żeby mikrofon, nagranie i granie wyłączały się po wyjściu z ekranu i po schowaniu aplikacji. */
export function useSprzatanie(onSchowana?: () => void) {
  const lista = useRef<(() => void)[]>([]), schowana = useRef(onSchowana);
  schowana.current = onSchowana;
  const sprzatnij = () => { lista.current.splice(0).forEach((f) => f()); };
  useEffect(() => {
    const f = () => { if (document.hidden) { sprzatnij(); schowana.current?.(); } };
    document.addEventListener("visibilitychange", f);
    return () => { document.removeEventListener("visibilitychange", f); sprzatnij(); };
  }, []);
  return { dodaj: (f: () => void) => { lista.current.push(f); }, strumien: (s: MediaStream) => { lista.current.push(() => wylacz(s)); return s; }, sprzatnij };
}

const SCIEZKI: Record<string, ReactNode> = {
  wstecz: <path d="M15 5l-7 7 7 7" />, dalej: <path d="M9 5l7 7-7 7" />, ptaszek: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  graj: <path d="M8 5.5v13l11-6.5z" fill="currentColor" />, stop: <rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor" />,
  petla: <><path d="M5 11a6 6 0 0 1 6-5h7m-3-3l3 3-3 3" /><path d="M19 13a6 6 0 0 1-6 5H6m3 3l-3-3 3-3" /></>,
  mikrofon: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></>,
  film: <><rect x="3" y="6" width="12.5" height="12" rx="3" /><path d="M15.5 11l5.5-3v8l-5.5-3" /></>,
  galeria: <><rect x="3.5" y="4.5" width="17" height="15" rx="3" /><path d="M10 9v6l5-3z" fill="currentColor" /></>,
  nauka: <><path d="M9 18V6l10-2v12" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="16.5" cy="16" r="2.5" /></>,
  stroik: <><path d="M4 17a8 8 0 0 1 16 0" /><path d="M12 17l3.5-6" /><circle cx="12" cy="17" r="1.2" fill="currentColor" /></>,
  oko: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="2.8" /></>,
};
export const Ikona = ({ co }: { co: string }) => <svg className="ikona" viewBox="0 0 24 24" aria-hidden>{SCIEZKI[co]}</svg>;

export function Naglowek({ tytul, pod, wstecz, children }: { tytul: string; pod?: string; wstecz?: string; children?: ReactNode }) {
  return (
    <header>
      {wstecz !== undefined && <a className="kwadrat" href={`#${wstecz}`} aria-label="Wstecz"><Ikona co="wstecz" /></a>}
      <div><h1>{tytul}</h1>{pod && <p>{pod}</p>}</div>
      {children}
    </header>
  );
}

/** Pasek od „za nisko” do „za wysoko”. Środkowe pole to czysty dźwięk. */
export const Wskaznik = ({ centy, dobrze }: { centy: number | null; dobrze: boolean }) => (
  <div className={`wskaznik${dobrze ? " dobrze" : ""}`} aria-hidden>
    <span>nisko</span><i /><span>wysoko</span>
    {centy !== null && <b style={{ left: `${50 + Math.max(-46, Math.min(46, centy * 0.46))}%` }} />}
  </div>
);

export function useOdliczanie(onZero: () => void) {
  const [ile, setIle] = useState<number | null>(null), zero = useRef(onZero);
  zero.current = onZero;
  useEffect(() => {
    if (ile === null) return;
    if (ile === 0) { setIle(null); zero.current(); return; }
    const t = setTimeout(() => setIle(ile - 1), 1000);
    return () => clearTimeout(t);
  }, [ile]);
  return [ile, setIle] as const;
}
