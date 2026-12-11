# InstallerCRM — Kowal Labs (`www.kowalenkotech.pl`)

Produkcja: **[https://www.kowalenkotech.pl](https://www.kowalenkotech.pl)** · Autor: **Andrzej Kowalczyk (Kowal Labs)**

Repozytorium zawiera kod publicznej wizytówki sprzedażowej **InstallerCRM** dla firm fotowoltaicznych (PV) i pomp ciepła (HVAC) oraz brzegowego API kontaktowego, wdrożonych na **Cloudflare Pages** w architekturze **Zero-CDN Vanilla Stack** (czysty HTML/CSS/JS bez zewnętrznych bibliotek, bundlerów i trackerów).

---

## Struktura strony (OZE B2B)

1. **Hero + kluczowe efekty (`#top`):**
   - Jasna obietnica biznesowa (`~2 min` zamiast `~2 h`, automatyczna lista materiałów, zapytania WWW i e-mail prosto do CRM) oraz główne CTA **`Umów 15-min pokaz na żywo`**.
2. **3 problemy, które usuwa system (`#problemy`):**
   - Czas przygotowania oferty i błędy materiałowe, uciekające zapytania z WWW/skrzynki oraz brak kontroli nad marżą handlowców.
3. **2 nagrania z działającego systemu (`#installercrm`):**
   - `crm-01-cad-bom.mp4` (`poster-crm-01.jpg`) — projekt dachu na mapie satelitarnej + automatyczna lista materiałów.
   - `crm-03-oferta.mp4` (`poster-crm-03.jpg`) — 10-stronicowa oferta PDF z wyliczeniem 20-letniego ROI (net-billing, Mój Prąd 6.0).
   - Niestandardowe sterowanie odtwarzaczem (`#crm-play-toggle`, `#crm-audio-toggle`) i szuflada szczegółów technicznych (`#drawer-backdrop`).
4. **Program pilotażowy (`#wspolpraca`):**
   - 3 pierwsze firmy OZE: 15-min pokaz na żywo, uruchomienie do 14 dni (import CSV/XLSX + formularz WWW/e-mail), bezpłatny okres testowy bez zobowiązań oraz FAQ.
5. **Kontakt bezpośredni (`#kontakt`):**
   - Kim jest autor, numer telefonu (`tel:+48793584371` + przycisk kopiowania), e-mail, LinkedIn oraz formularz połączony z `POST /api/contact`.

---

## Zabezpieczenia Edge & AppSec

- **Ścisła polityka CSP** zsynchronizowana między `_headers` a `<meta http-equiv="Content-Security-Policy">` w `index.html`:
  - `default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; media-src 'self'; base-uri 'none'; form-action 'self' mailto:`
  - w `_headers` dodatkowo `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy` oraz `Strict-Transport-Security`.
- **Bezpieczna manipulacja DOM:** brak `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `eval`, atrybutów `style="..."` oraz handlerów `on*`.
- **API kontaktowe (`functions/api/contact.js`, `POST /api/contact`):**
  - wymuszenie `Content-Type: application/json` (`415`), limit ciała `16384` bajtów (`413`), honeypot `hp_website` (`200`), czyszczenie `CR/LF`, whitelista `scope` i `audience`, tryb *fail-closed* `503` (UI przełącza się na `mailto:` fallback).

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
