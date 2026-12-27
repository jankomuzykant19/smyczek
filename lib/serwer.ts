export const blad = (status: number, tekst: string) => Response.json({ blad: tekst }, { status });

/** Bez kodu każdy, kto trafi na adres aplikacji, czytałby zdjęcia na nasz koszt. Brak kodu na serwerze też zamyka dostęp. */
export function wpuszczony(req: Request) {
  const kod = process.env.KOD_DOSTEPU?.trim();
  return !!kod && req.headers.get("x-kod") === encodeURIComponent(kod);
}
