# lanka

„Lanka” to agregator ofert pracy. Monorepo na npm workspaces: TypeScript 5.6, Node 22, Fastify 5 (API), Postgres 16 i Drizzle ORM, Vitest 3.

- apps/api: API wyszukiwania (Fastify), GET /search
- apps/ingest: import feedów
- packages/db: schemat, migracje SQL, skrypty dla lanka_test
- packages/search: zapytanie do wyników, testy snapshot wyników

## Sprawdzanie zmian
npm run lint && npm run typecheck
npx vitest run                     # wszystkie pakiety, wymaga Dockera
npm run db:reset:test              # lanka_test ze schematem main, bez danych
npm run db:seed:test -- <plik.sql> # dane testowe dla lanka_test
npm run db:migrate -- --database-url postgres://localhost:5432/lanka_test
npm run dev:api                    # API na localhost:3000, baza lanka_test

## Testy snapshot
Aktualizuj snapshot tylko po przejrzeniu diffu. W raporcie wymień wiersze,
które się zmieniły, oraz warunek ticketu lub decyzję specyfikacji, która tego wymaga.

## Dane
Lokalnie tylko lanka_test. Migracje na kopii staging uruchamia job CI
migration-dry-run na PR, uruchamia go człowiek. Z sesji nie ma dostępu do staging.
