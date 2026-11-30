# LN-214. Filtr firmy w wyszukiwaniu

## Ticket

Wyszukiwanie ofert dostaje filtr firmy. Osoba szuka ofert pracy jednej firmy, na przykład „frontend developer” w Warszawie tylko w Zerno Tech.

## Wymagania

- R1. `company` to parametr wyszukiwania. Jeśli jest ustawiony, wyniki pokazują tylko oferty tej firmy.
- R2. Jeśli firma nie ma takich ofert, wyniki są puste.
- R3. Nazwa firmy uwzględnia wielkość liter.

## Kontrakt API

`GET /search?q=&city=&company=`. Parametry `q` i `city` są obowiązkowe jak dotąd. Parametr `company` jest opcjonalny. Bez niego wyniki są takie same jak przed LN-214.

## Jak sprawdzamy

Każde wymaganie ma test jednostkowy, test integracyjny i scenariusz smoke na działającym API:

- test jednostkowy w `apps/api/src/app.test.ts`, wyszukiwanie zamockowane;
- test integracyjny w `packages/search/src/search.test.ts`, Postgres 16 w Testcontainers;
- scenariusz smoke w `docs/LN-214/smoke.md`, API na bazie `lanka_test` z seedem `packages/db/test/seed/company-filter.sql`.

Nazwa każdego testu zaczyna się od numeru wymagania, na przykład `R1: ...`.

## Poza zakresem

- filtr kilku firm naraz;
- wyszukiwanie po części nazwy firmy;
- zmiany w imporcie feedów i w scalaniu duplikatów.
