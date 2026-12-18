# InstallerCRM — Kowal Labs (`www.kowalenkotech.pl`)

Produkcja: **[https://www.kowalenkotech.pl](https://www.kowalenkotech.pl)** · Autor: **Andrzej Kowalczyk (Kowal Labs)**

Repozytorium zawiera kod publicznej wizytówki sprzedażowej **InstallerCRM** dla polskich firm instalujących fotowoltaikę (PV) i magazyny energii oraz brzegowego API kontaktowego, wdrożonych na **Cloudflare Pages** w architekturze **Zero-CDN Vanilla Stack** (czysty HTML/CSS/JS bez zewnętrznych bibliotek, bundlerów i trackerów).

---

## Struktura strony (PV i magazyny energii B2B)

1. **Hero + kluczowe efekty (`#top`):**
   - Obietnica biznesowa (`~2 min` zamiast `~2 h`, automatyczny BOM + reguły **PME 2**, webhook `< 1 s` prosto do Kanbanu, start do 14 dni i 30 dni pilotażu), główne CTA **`Umów 15-min pokaz na żywo`** oraz miniatura podglądu produktu (`og-image.jpg`).
2. **3 problemy, które usuwa system (`#problemy`):**
   - Czas przygotowania oferty i błędy materiałowe, uciekające zapytania z WWW/skrzynki oraz brak kontroli nad marżą handlowców.
3. **2 nagrania z działającego systemu + próbka PDF (`#installercrm`):**
   - `crm-01-cad-bom.mp4` (`poster-crm-01.jpg`, `captions-crm-01.vtt`) — projekt dachu (Smart CAD / mapa satelitarna) + automatyczna lista materiałów.
   - `crm-03-oferta.mp4` (`poster-crm-03.jpg`, `captions-crm-03.vtt`) — 10-stronicowa oferta PDF z wyliczeniem 20-letniego ROI (Net-billing / Net-metering, program NFOŚiGW **Przydomowe Magazyny Energii PME 2** i ulga PIT).
   - Odtwarzacz z suwakiem czasu, napisami PL (`.vtt`), pełnym ekranem oraz bezpośrednim linkiem do syntetycznej, 10-stronicowej oferty PDF ([przykladowa-oferta-installercrm.pdf](przykladowa-oferta-installercrm.pdf) — `768 KB`, fikcyjna firma `SolarDemo OZE Sp. z o.o.`, `7,68 kWp` + magazyn `16 kWh`, Net-billing + PME 2 + ulga PIT 12%, 4 wykresy ROI).
4. **Program pilotażowy (`#wspolpraca`):**
   - 3 pierwsze firmy PV/OZE: 15-min pokaz na żywo, uruchomienie do 14 dni (import katalogu XLSX, branding PDF, webhook WWW/e-mail), **30 dni bezpłatnego pilotażu bez zobowiązań**, a po teście **stały miesięczny abonament za całą firmę (0 zł prowizji od ofert i umów)** oraz FAQ (w tym umowa powierzenia art. 28 RODO i praca w terenie).
5. **Kontakt bezpośredni (`#kontakt`):**
   - Profil autora, numer telefonu (`tel:+48793584371` + przycisk kopiowania), e-mail, LinkedIn oraz formularz (z opcjonalnym polem telefonu) połączony z `POST /api/contact`.

---

## Zabezpieczenia Edge, SEO & AppSec

- **Ścisła polityka CSP** zsynchronizowana między `_headers` a `<meta http-equiv="Content-Security-Policy">` w `index.html`:
  - `default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; media-src 'self'; base-uri 'none'; form-action 'self' mailto:`
  - w `_headers` dodatkowo `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy: same-origin` (z wyjątkiem `cross-origin` dla `/og-image.jpg`) oraz `Strict-Transport-Security`.
- **Higiena indeksacji i anty-soft-404:** `robots.txt`, `sitemap.xml`, dedykowana strona `404.html` i tag `canonical` na `https://www.kowalenkotech.pl/`.
- **Bezpieczna manipulacja DOM:** brak `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `eval`, atrybutów `style="..."` oraz handlerów `on*`.
- **API kontaktowe (`functions/api/contact.js`, `POST /api/contact`):**
  - wymuszenie `Content-Type: application/json` (`415`), limit ciała `16384` bajtów (`413`), honeypot `hp_website` (`200`), czyszczenie `CR/LF`, walidacja opcjonalnego pola `phone`, whitelista `scope` i `audience`, tryb *fail-closed* `503` (UI przełącza się na `mailto:` fallback).

---

## Weryfikacja i testy lokalne

Wymagany wyłącznie **Node.js** (testy korzystają z wbudowanego modułu `node:test`, bez zależności zewnętrznych):

```sh
node .agents/skills/showcase-release-gate/scripts/verify-release.mjs
```

Lub pojedyncze kroki:

```sh
node --check app.js
node --check functions/api/contact.js
node --test tests/contact-api.test.mjs tests/showcase.test.mjs
```

## Licencja

Udostępniono na licencji [MIT](LICENSE).
