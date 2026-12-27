import type { Ton } from "./sluch.ts";
import { ton } from "./sluch.ts";
import type { Nuta } from "./utwory.ts";

const PROBKI = [55, 57, 60, 64, 67, 69, 72, 76, 79, 81], bufory = new Map<number, AudioBuffer>();
let ctx: AudioContext | null = null, ladowanie: Promise<unknown> | null = null;

// iPhone z wyciszonym dzwonkiem gra tylko w trybie „playback”, a mikrofon wymaga drugiego.
const sesja = (type: string) => { const s = (navigator as unknown as { audioSession?: { type: string } }).audioSession; if (s) s.type = type; };
const czekaj = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));

async function kontekst() {
  ctx ??= new AudioContext();
  await obudz(ctx);
  if (ctx.state !== "running") { void ctx.close().catch(() => {}); ctx = new AudioContext(); await obudz(ctx); } // po rozmowie telefonicznej stary bywa martwy
  return ctx;
}
/** iPhone potrafi nie odpowiedzieć wcale, stąd limit czasu. */
const obudz = async (c: AudioContext) => { if (c.state !== "running") await Promise.race([c.resume().catch(() => {}), czekaj(600)]); };

export function przygotuj() {
  ladowanie ??= Promise.all(PROBKI.map(async (m) => {
    const res = await fetch(`/dzwieki/${m}.mp3`);
    if (!res.ok) throw new Error(String(res.status));
    bufory.set(m, await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await res.arrayBuffer()));
  })).catch(() => { ladowanie = null; throw new Error("Nie udało się wczytać dźwięków. Sprawdź internet."); });
  return ladowanie;
}

/** Gra nuty prawdziwymi próbkami skrzypiec. Zwraca funkcję, która zatrzymuje granie. */
export function graj(lista: Pick<Nuta, "midi" | "ile">[], bpm: number, onNuta: (i: number) => void, onKoniec: (blad?: string) => void) {
  let koniec = false, petla = 0, wyjscie: GainNode | null = null;
  const stop = () => { koniec = true; cancelAnimationFrame(petla); if (wyjscie && ctx) { wyjscie.gain.setTargetAtTime(0, ctx.currentTime, 0.03); const w = wyjscie; setTimeout(() => w.disconnect(), 200); } };
  void (async () => {
    sesja("playback");
    const c = await kontekst();
    await przygotuj();
    if (koniec) return;
    wyjscie = c.createGain(); wyjscie.connect(c.destination);
    const start = c.currentTime + 0.12, od: number[] = [];
    let t = start;
    for (const n of lista) {
      const dl = (n.ile * 60) / bpm;
      od.push(t);
      if (n.midi !== null) {
        const m = PROBKI.reduce((a, b) => (Math.abs(b - n.midi!) < Math.abs(a - n.midi!) ? b : a)), z = c.createBufferSource(), g = c.createGain();
        z.buffer = bufory.get(m)!; z.playbackRate.value = 2 ** ((n.midi - m) / 12);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.9, t + 0.04);
        g.gain.setValueAtTime(0.9, Math.max(t + 0.05, t + dl - 0.07)); g.gain.linearRampToValueAtTime(0, t + dl);
        z.connect(g).connect(wyjscie); z.start(t); z.stop(t + dl + 0.02);
      }
      t += dl;
    }
    let teraz = -1;
    const krok = () => {
      const i = od.findLastIndex((x) => x <= c.currentTime);
      if (i !== teraz && i >= 0) onNuta(teraz = i);
      if (c.currentTime >= t) { stop(); onKoniec(); } else petla = requestAnimationFrame(krok);
    };
    krok();
  })().catch((e: Error) => { if (!koniec) { stop(); onKoniec(e.message); } });
  return stop;
}

export async function mikrofon(wideo = false) {
  sesja("play-and-record");
  try {
    return await navigator.mediaDevices.getUserMedia({
      // Telefon domyślnie „czyści” dźwięk pod rozmowy i traktuje skrzypce jak szum
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      video: wideo && { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 24 } },
    });
  } catch (e) {
    const co = wideo ? "aparatu i mikrofonu" : "mikrofonu";
    throw new Error((e as Error).name === "NotAllowedError" ? `Nie mam zgody na użycie ${co}. Włącz ją w ustawieniach telefonu przy tej aplikacji.` : `Nie udało się włączyć ${co}.`);
  }
}
export const wylacz = (s: MediaStream | null | undefined) => s?.getTracks().forEach((t) => t.stop());

/** Wysokość dźwięku na żywo, około 60 razy na sekundę. */
export async function nasluchuj(strumien: MediaStream, onTon: (t: Ton, ms: number) => void) {
  const c = new AudioContext(); // osobny, bo włączenie mikrofonu na iPhonie zmienia częstotliwość próbkowania
  await obudz(c);
  const z = c.createMediaStreamSource(strumien), a = c.createAnalyser(), buf = new Float32Array(2048);
  a.fftSize = 2048; z.connect(a);
  let petla = 0, przed = performance.now();
  const krok = () => {
    a.getFloatTimeDomainData(buf);
    const teraz = performance.now();
    onTon(ton(buf, c.sampleRate), Math.min(100, teraz - przed));
    przed = teraz; petla = requestAnimationFrame(krok);
  };
  krok();
  return () => { cancelAnimationFrame(petla); z.disconnect(); if (c.state !== "closed") void c.close(); };
}

/** Nagrywa do ciszy: po graniu obie ręce są zajęte, więc nagranie kończy się samo. */
export async function nagrywaj(strumien: MediaStream, onKoniec: (b: Blob) => void, onDzwiek?: (slychac: boolean) => void) {
  const wideo = strumien.getVideoTracks().length > 0, rodzaj = wideo ? "video" : "audio";
  const typ = (/apple/i.test(navigator.vendor) ? ["mp4", "webm"] : ["webm", "mp4"]).map((t) => `${rodzaj}/${t}`).find((t) => MediaRecorder.isTypeSupported(t));
  const rec = new MediaRecorder(strumien, { mimeType: typ, audioBitsPerSecond: 128_000, ...(wideo && { videoBitsPerSecond: 2_500_000 }) }), czesci: Blob[] = [];
  let gralo = 0, cisza = 0, razem = 0;
  const cicho = await nasluchuj(strumien, (t, ms) => {
    const slychac = t.pewnosc > 0.8 && t.glosnosc > 0.008;
    razem += ms;
    if (slychac) { gralo += ms; cisza = 0; } else cisza += ms;
    onDzwiek?.(slychac);
    if ((gralo > 1000 && cisza > 4000) || razem > 240_000) stop();
  });
  const stop = () => { if (rec.state !== "inactive") rec.stop(); };
  rec.ondataavailable = (e) => { if (e.data.size) czesci.push(e.data); };
  rec.onstop = () => { cicho(); onKoniec(new Blob(czesci, { type: rec.mimeType || typ })); };
  rec.start(1000);
  return stop;
}

export const HZ = 22050;
const naPcm = async (b: Blob) => (await new OfflineAudioContext(1, 1, HZ).decodeAudioData(await b.arrayBuffer())).getChannelData(0);

/** Dźwięk z nagrania albo filmu. Gdy przeglądarka nie umie wyjąć go z pliku, odtwarza film po cichu i nagrywa jego dźwięk. */
export async function pcm(b: Blob, onWolno?: () => void) {
  try { return await naPcm(b); } catch { onWolno?.(); }
  const url = URL.createObjectURL(b), v = document.createElement("video"), c = await kontekst();
  try {
    v.src = url; v.playsInline = true;
    const cel = c.createMediaStreamDestination(), czesci: Blob[] = [];
    c.createMediaElementSource(v).connect(cel);
    const rec = new MediaRecorder(cel.stream);
    rec.ondataavailable = (e) => czesci.push(e.data);
    await v.play();
    rec.start();
    await zdarzenie(v, "ended", 300_000);
    await new Promise<void>((ok) => { rec.onstop = () => ok(); rec.stop(); });
    return await naPcm(new Blob(czesci, { type: rec.mimeType }));
  } catch { throw new Error("Telefon nie potrafi odczytać dźwięku z tego pliku. Nagraj film w aplikacji."); } finally { URL.revokeObjectURL(url); }
}

const zdarzenie = (v: HTMLVideoElement, nazwa: string, ms = 8000) => new Promise<void>((ok, zle) => {
  const t = setTimeout(() => zle(new Error(nazwa)), ms);
  v.addEventListener(nazwa, () => { clearTimeout(t); ok(); }, { once: true });
  v.addEventListener("error", () => { clearTimeout(t); zle(new Error("video")); }, { once: true });
});

/** Kilka klatek z filmu do oceny postawy. Sam film nie opuszcza telefonu. Pusta lista, gdy to samo audio. */
export async function klatki(b: Blob, od: number, doo: number, ile = 8) {
  const url = URL.createObjectURL(b), v = document.createElement("video"), w: string[] = [];
  try {
    v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = url; v.load();
    await zdarzenie(v, "loadeddata");
    if (!v.videoWidth) return [];
    if (!Number.isFinite(v.duration)) { v.currentTime = 1e7; await zdarzenie(v, "seeked"); } // nagranie z przeglądarki nie zna swojej długości
    const s = Math.min(1, 1024 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement("canvas");
    c.width = Math.round(v.videoWidth * s); c.height = Math.round(v.videoHeight * s);
    for (let i = 0; i < ile; i++) {
      v.currentTime = Math.min(od + ((i + 0.5) / ile) * (doo - od), Number.isFinite(v.duration) ? v.duration - 0.05 : 1e6);
      await zdarzenie(v, "seeked");
      c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
      w.push(c.toDataURL("image/jpeg", 0.7));
    }
  } catch { /* ocena dźwięku działa też bez obrazu */ } finally { v.removeAttribute("src"); v.load(); URL.revokeObjectURL(url); }
  return w;
}
