# LN-214. Scenariusze smoke

API na bazie `lanka_test` z seedem `packages/db/test/seed/company-filter.sql`. Oczekiwania są zapisane z ticketu przed uruchomieniem. Skrypt `collect` skilla `spec-evidence` wysyła każde żądanie i zapisuje odpowiedź, nie ocenia jej.

Format: jeden scenariusz to linia `## S<n>`, linia `GET ...` z żądaniem i linia `Oczekiwanie (R<n>): ...`.

## S1

GET /search?q=frontend%20developer&city=Warszawa&company=Zerno%20Tech

Oczekiwanie (R1): status 200, w wynikach tylko oferta 5604 firmy Zerno Tech.

## S2

GET /search?q=frontend%20developer&city=Warszawa&company=Chmurka

Oczekiwanie (R2): status 200, pusta lista. Chmurka ma w Warszawie tylko zamkniętą ofertę 5633.

## S3

GET /search?q=frontend%20developer&city=Warszawa&company=zerno%20tech

Oczekiwanie (R3): status 200, pusta lista, bo nazwa firmy różni się wielkością liter od „Zerno Tech”.
