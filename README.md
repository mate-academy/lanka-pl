# lanka: repozytorium szkoleniowe do studium przypadku C20

„Lanka” to fikcyjny agregator ofert pracy. Ogłoszenia napływają z kilku źródeł, więc jedna oferta może pojawić się w wynikach wyszukiwania dwa lub trzy razy. Repozytorium odtwarza treść studium przypadku (case) C20 (M2T5, teorie 1 i 2, wideo): kod, sprawdzenia i konfigurację, z którymi zespół bierze się za ticket LN-207. Liczby mogą się różnić od studium przypadku, zachowanie jest takie samo.

## Gałęzie

| Gałąź | Co zawiera |
| --- | --- |
| `main` | Stan przed LN-207: wyszukiwanie bez scalania duplikatów, fikstura i dane do lokalnego uruchomienia zawierają już oferty 5310, 5402, 5521 i 5604 |
| `final` | LN-207 tak, jak opisuje go studium przypadku: specyfikacja, przypadki, cykl TDD po jednym commicie na przypadek, migracja 0042 i porównanie z kodem |
| `ln-214` | `final` + LN-214, filtr firmy w wyszukiwaniu: specyfikacja i scenariusze smoke w `docs/LN-214/`, kod z testami, seed do dema i skill `spec-evidence` (M2, wideo 5.3) |

## Ticket

```
LN-207. Scalanie duplikatów ofert pracy

1. Dwie oferty to duplikaty, jeśli zgadzają się firma, znormalizowana nazwa stanowiska
   i miasto, a między datami publikacji jest nie więcej niż 14 dni
2. Normalizacja nazwy: wielkość liter nie ma znaczenia, spacje na początku i na końcu
   są odrzucane, kilka spacji z rzędu liczy się jako jedna
3. W grupie duplikatów kanoniczna jest najwcześniej opublikowana oferta, pozostałe
   dostają canonical_id = jej id
4. Wyniki wyszukiwania pokazują tylko oferty kanoniczne. Dla ofert bez duplikatów
   skład i kolejność wyników się nie zmieniają
5. Migracja dodaje kolumnę canonical_id i wypełnia ją dla istniejących ofert
```

## Struktura

```
apps/api            API wyszukiwania: GET /search?q=&city=&company=, GET /health
apps/ingest         import feedów
packages/db         schemat Drizzle, migracje SQL, skrypty dla lanka_test
packages/search     zapytanie do wyników wyszukiwania, testy snapshot
```

## Uruchomienie

Potrzebne są Node 22 i Docker.

```bash
npm install
npm run lint && npm run typecheck
npx vitest run                     # Postgres 16 w Testcontainers
```

Lokalna baza `lanka_test` i API:

```bash
docker compose up -d --wait
npm run db:reset:test
npm run db:seed:test -- packages/db/test/seed/search-demo.sql
npm run db:migrate -- --database-url postgres://localhost:5432/lanka_test
npm run dev:api
```

```bash
curl --get localhost:3000/search --data-urlencode "q=frontend developer" --data-urlencode "city=Warszawa"
```

Log API idzie na stdout jednym strumieniem: żądania, odpowiedzi ze statusem i czasem, SQL każdego zapytania do bazy.

Jeśli port 5432 jest zajęty, uruchom Postgres na innym porcie i przekaż adres skryptom:

```bash
POSTGRES_PORT=5433 docker compose up -d --wait
export DATABASE_URL=postgres://localhost:5433/lanka_test
```

`npm run db:migrate` czyta adres z `--database-url`, a gdy go brak, z `DATABASE_URL`.

## LN-207 na tej gałęzi

Decyzje i przypadki są w `docs/ln-207/`. Historia commitów idzie krokami procesu: specyfikacja, po jednym commicie na przypadek z czerwonym przebiegiem w treści, migracja 0042 i porównanie z kodem, poprawki po review.

Przebieg migracji, jak w sesji studium przypadku:

```bash
npm run db:reset:test
npm run db:seed:test -- packages/db/test/seed/dedup-cases.sql
npm run db:migrate -- --database-url postgres://localhost:5432/lanka_test
npx tsx packages/db/scripts/compare-canonical.ts --database-url postgres://localhost:5432/lanka_test
```

Gałąź odtwarza studium przypadku razem z jego lukami. To nie jest rozwiązanie wzorcowe.

## LN-214 na tej gałęzi

Ticket LN-214 dodaje do wyszukiwania filtr firmy. Wymagania R1-R3 są w `docs/LN-214/spec.md`, scenariusze smoke S1-S3 w `docs/LN-214/smoke.md`. Każde wymaganie ma test jednostkowy w `apps/api/src/app.test.ts`, test integracyjny w `packages/search/src/search.test.ts` i scenariusz smoke.

Skill `.claude/skills/spec-evidence` zbiera dowody i buduje raport HTML. Claude go sam nie wywołuje (`disable-model-invocation: true`), uruchamiasz go Ty w sesji Claude Code:

```
/spec-evidence docs/LN-214
```

Skrypt `collect.mjs` uruchamia lint, typecheck i testy z nazwą każdego testu, potem podnosi Postgres, ładuje seed `packages/db/test/seed/company-filter.sql`, uruchamia API i wysyła żądania S1-S3. Surowe wyjście trafia do `evidence/LN-214/raw.json`. Agent tylko wiąże R1-R3 z testami i porównuje odpowiedzi z oczekiwaniami w `evidence/LN-214/links.json`. Skrypt `render.mjs` buduje `evidence/LN-214/report.html`. Katalog `evidence/` jest w `.gitignore`.

Skrypty możesz też uruchomić bez agenta, z katalogu głównego repozytorium:

```bash
node .claude/skills/spec-evidence/scripts/collect.mjs docs/LN-214
node .claude/skills/spec-evidence/scripts/render.mjs docs/LN-214   # potrzebuje links.json
```

Jeśli port 5432 albo 3000 jest zajęty, przekaż `POSTGRES_PORT` albo `SMOKE_API_PORT`.

## Co jest tylko opisane

W repozytorium nie ma kopii staging: `migration-dry-run` uruchamia człowiek w CI i ten job potrzebuje sekretu `STAGING_COPY_URL`. Dla Sonara jest tylko konfiguracja i krok w CI, serwera nie ma.
