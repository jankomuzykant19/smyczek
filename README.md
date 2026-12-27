# Smyczek

Nauka gry na skrzypcach od zera, dla cioci. PWA na iPhone'a i Androida, bez bazy danych.

```bash
npm install
cp .env.example .env.local   # klucz OpenAI i kod dostępu
npm run dev                  # http://localhost:3400
npm test
```

Mikrofon, kamera i instalacja wymagają HTTPS, więc na telefonie testuj wersję z Vercela. Zmienne z `.env.local` wpisz też tam.

## Jak dodać utwór

Dopisz wpis w `UTWORY` w `lib/utwory.ts` i uruchom `npm test`. Kolejność na liście to kolejność nauki. Test pilnuje, żeby takty się sumowały, każda nuta miała sylabę, a wszystko dało się zagrać palcami 0-3.

```ts
frazy: [{ nuty: "A4 F#4 F#4 | G4 E4 E4 | D4*.5 F#4*.5 A4*2", tekst: "Wlazł ko-tek na pło-tek i mru-ga," }]
```

Znaki na pięciolinii obsługują krzyżyki. Utwór z bemolami przy kluczu trzeba najpierw przenieść do innej tonacji.

## Co ocenia nagranie

| Co | Czym | Koszt |
|---|---|---|
| Wysokość dźwięków, rytm, przerwy | telefon (`lib/sluch.ts`), działa bez internetu | 0 |
| Smyczek, lewa ręka, postawa, jedna rada i ćwiczenie | OpenAI `gpt-6.2-sol`: 8 zdjęć z filmu i pomiary | kilka centów za film |

Film nie opuszcza telefonu. Postępy i oceny są w pamięci telefonu.

## Źródła

- „Jezus malusieńki”: Mioduszewski, *Pastorałki i kolędy* (1843), kolęda 37, [zapis w Wikiźródłach](https://pl.wikisource.org/wiki/Pastora%C5%82ki_i_kol%C4%99dy/Jezus_malusie%C5%84ki), przeniesiona do a-moll. „Wlazł kotek”: zapis w polskiej Wikipedii. „Cicha noc”: wersja współczesna z angielskiej Wikipedii.
- Dźwięki: [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE), CC0. Znaki nutowe: [Bravura](https://github.com/steinbergmedia/bravura), SIL OFL 1.1.
