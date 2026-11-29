# Kowal Labs Showcase (`www.kowalenkotech.pl`)

Produkcja: **[https://www.kowalenkotech.pl](https://www.kowalenkotech.pl)** · Autor: **Andrzej Kowalczyk (Kowal Labs)**

Repozytorium zawiera kod publicznej wizytówki B2B oraz brzegowego API kontaktowego, wdrożonych na **Cloudflare Pages** w architekturze **Zero-CDN Vanilla Stack** (czysty HTML/CSS/JS bez zewnętrznych bibliotek, bundlerów i trackerów).

---

## Architektura i dwa widoki odbiorców

Aplikacja przełącza narrację i aktywne sekcje między dwoma profilami decyzji zakupowej (`data-audience`):

1. **`Dla Firm OZE` (domyślny widok biznesowy — InstallerCRM):**
   - Prezentacja procesu wyceny dachu na mapie satelitarnej, automatycznej listy materiałów oraz 10-stronicowych ofert PDF z wyliczeniem zwrotu.
   - Odtwarzacz modułów wideo (`crm-01-cad-bom.mp4`, `crm-02-webhook-v2.mp4`, `crm-03-oferta.mp4`) z dedykowanymi miniaturami (`poster-crm-01..03.jpg`) oraz niestandardowym sterowaniem (`#crm-play-toggle`, `#crm-audio-toggle`) zamiast natywnych nakładek przeglądarki.
   - Sekcja programu pilotażowego (`#wspolpraca`) oraz rozwijane FAQ pod główne obiekcje wdrożeniowe firm PV/HVAC.

2. **`Dla CTO & AI AppSec` (`?mode=appsec` / `#agos-battle` — AGOS 4.1):**
   - Oferta audytu bezpieczeństwa kodu generowanego przez AI przed wdrożeniem produkcyjnym.
   - Interaktywna szuflada specyfikacji architektury (reguły DLP, walidacja PII/sum kontrolnych, AST-SAST) z obsługą dostępności (`inert`, zarządzanie fokusem WAI-ARIA).
   - Opcjonalne wideo tła (`forge-hero-press.mp4`, `preload="none"`) ładowane wyłącznie na żądanie w trybie AppSec i automatycznie wyłączane przy `prefers-reduced-motion`.

---

## Zabezpieczenia Edge & AppSec

Projekt egzekwuje twarde reguły bezpieczeństwa zarówno po stronie przeglądarki, jak i funkcji brzegowej:

- **Ścisła polityka CSP** zsynchronizowana między `_headers` a `<meta http-equiv="Content-Security-Policy">` w `index.html`:
  - `default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; media-src 'self'; base-uri 'none'; form-action 'self' mailto:`
  - w `_headers` dodatkowo `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin` oraz `Strict-Transport-Security`.
- **Bezpieczna manipulacja DOM:** brak `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `eval`, atrybutów `style="..."` oraz handlerów `on*` — elementy budowane przez pomocnika DOM i `textContent`.
- **API kontaktowe (`functions/api/contact.js`, `POST /api/contact`):**
  - wymuszenie `Content-Type: application/json` (`415`), strumieniowy limit ciała żądania `16384` bajtów (`413`),
  - ciche odrzucanie botów przez pole pułapkę `hp_website` (`200`),
  - usuwanie znaków łamania nagłówków (`CR/LF`) oraz whitelisty dla pól `scope` i `audience`,
  - tryb *fail-closed* `503` w razie braku klucza API po stronie serwera (UI przełącza się wówczas bezpiecznie na `mailto:` fallback),
  - wysyłka do Resend API z limitem czasu `8000 ms` i `Cache-Control: no-store`.
- **Kontrola cache:** `styles.css?v=20261128` i `app.js?v=20261128` przy `max-age=86400` oraz `immutable` dla plików `/*.mp4`.

---

## Struktura repozytorium

```text
.
├── index.html                     # Struktura dokumentu, <meta> CSP i widoki OZE / AppSec
├── styles.css                     # System wizualny, RWD i mikro-interakcje (zero zewnętrznych fontów)
├── app.js                         # Logika UI, zakładki WAI-ARIA, szuflada specyfikacji, formularz
├── _headers                       # Nagłówki bezpieczeństwa Cloudflare Pages i polityka cache
├── favicon.svg                    # Ikona SVG
├── author-andrzej-kowalczyk.jpg   # Portret autora w sekcji kontaktowej
├── crm-01-cad-bom.mp4             # Nagranie CRM: projekt dachu i lista materiałów
├── crm-02-webhook-v2.mp4          # Nagranie CRM: parser zapytań WWW / e-mail (dane demo)
├── crm-03-oferta.mp4              # Nagranie CRM: generator oferty PDF z ROI
├── forge-hero-press.mp4           # Wideo tła dla trybu CTO & AI AppSec
├── poster-crm-01.jpg              # Miniatura modułu 01 / ujęcie Hero
├── poster-crm-02.jpg              # Miniatura modułu 02
├── poster-crm-03.jpg              # Miniatura modułu 03
├── functions/
│   └── api/
│       └── contact.js             # Cloudflare Pages Function: walidacja i wysyłka przez Resend
└── tests/
    ├── contact-api.test.mjs       # Testy brzegowe i bezpieczeństwa endpointu /api/contact
    └── showcase.test.mjs          # Testy logiki UI, CSP, synchronizacji Hero i Zero-DLP
```

---

## Zmienne środowiskowe (Cloudflare Pages Function)

W panelu Cloudflare Pages (**Settings → Variables and Secrets → Production**):

| Zmienna | Typ | Wymagana | Opis |
|---|---|---|---|
| `RESEND_API_KEY` | Secret | Tak | Klucz API usługi Resend (brak zwraca `503` i aktywuje `mailto:` fallback) |
| `CONTACT_TO_EMAIL` | Text | Nie | Docelowy adres odbiorcy zgłoszeń |
| `CONTACT_FROM_EMAIL` | Text | Nie | Adres nadawcy skonfigurowany w Resend |

---

## Weryfikacja i testy lokalne

Wymagany wyłącznie **Node.js** (testy korzystają z wbudowanego modułu `node:test`, bez zależności zewnętrznych):

```sh
node --check app.js
node --check functions/api/contact.js
node --test tests/contact-api.test.mjs tests/showcase.test.mjs
```

---

## Powiązane repozytorium

- **[agos-audit](https://github.com/kowalenko486-tech/agos-audit)** — samodzielny pakiet walidacji bezpieczeństwa kodu AI i ochrony DLP (AGOS 4.1).

## Licencja

Udostępniono na licencji [MIT](LICENSE).
