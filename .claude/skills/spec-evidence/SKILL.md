---
name: spec-evidence
description: Zbiera dowody, że ticket spełnia wymagania specyfikacji, i buduje raport HTML. Uruchamia go tylko człowiek przez /spec-evidence <katalog ticketu>.
argument-hint: "<katalog ticketu, np. docs/LN-214>"
disable-model-invocation: true
allowed-tools: Bash(node ${CLAUDE_SKILL_DIR}/scripts/collect.mjs *) Bash(node ${CLAUDE_SKILL_DIR}/scripts/render.mjs *)
---

# spec-evidence

Katalog ticketu: `$ARGUMENTS`. W nim leżą `spec.md` z wymaganiami `R1`, `R2`, ... i `smoke.md` ze scenariuszami `S1`, `S2`, ...

Skrypty same uruchamiają komendy i zapisują surowe wyjście. Twoja rola jest wąska: powiąż wymagania z testami i porównaj odpowiedzi API z oczekiwaniami. Nie uruchamiaj testów ani żądań samodzielnie i nie poprawiaj kodu.

## Kroki

1. uruchom `node ${CLAUDE_SKILL_DIR}/scripts/collect.mjs $ARGUMENTS` z katalogu głównego repozytorium. Skrypt kończy się kodem 1, jeśli któraś komenda nie przeszła, a mimo to zapisuje `evidence/<ticket>/raw.json`. Nie powtarzaj go.
2. przeczytaj `spec.md`, `smoke.md` i `evidence/<ticket>/raw.json`.
3. zapisz `evidence/<ticket>/links.json` według formatu niżej.
4. uruchom `node ${CLAUDE_SKILL_DIR}/scripts/render.mjs $ARGUMENTS`.
5. odpowiedz krótko: ile wymagań jest sprawdzonych, ile testów przeszło według linii `Tests` z przebiegu, ile scenariuszy smoke jest zgodnych, ścieżka do `evidence/<ticket>/report.html`.

## Powiązanie wymagań z testami

- bierz identyfikatory testów tylko z pola `tests[].id` w `raw.json`, kopiuj je dosłownie;
- wiąż test z wymaganiem tylko wtedy, gdy nazwa testu zawiera numer wymagania, np. `R1:`;
- test z wyszukiwaniem zamockowanym (`apps/**`, `vi.fn`) wpisuj do `unit`, test na bazie z Testcontainers (`startTestDb`) do `integration`;
- scenariusz smoke wiąż z wymaganiem z jego linii `Oczekiwanie (R<n>)`;
- jeśli wymaganie nie ma testu albo scenariusza, zostaw pustą listę i dopisz to do `notChecked`.

## Porównanie odpowiedzi z oczekiwaniem

- porównuj pole `smoke[].json` (albo `body`) i `status` z linią oczekiwania, nic więcej;
- werdykt to `zgodne` albo `niezgodne`, komentarz to jedno zdanie z konkretnymi id albo liczbami z odpowiedzi;
- nie zmieniaj oczekiwań w `smoke.md`: pisze je człowiek z ticketu przed uruchomieniem;
- jeśli scenariusz ma `error` zamiast `status`, werdykt to `niezgodne`.

## Format links.json

```json
{
  "requirements": [
    {
      "id": "R1",
      "unit": ["apps/api/src/app.test.ts > ... > R1: ..."],
      "integration": ["packages/search/src/search.test.ts > ... > R1: ..."],
      "smoke": ["S1"]
    }
  ],
  "smoke": [{ "id": "S1", "verdict": "zgodne", "comment": "w wynikach tylko oferta 5604" }],
  "notChecked": ["co nie ma dowodu i dlaczego"]
}
```

`render.mjs` sprawdza każdy identyfikator w `raw.json`. Test, którego nie ma w przebiegu albo który nie przeszedł, raport pokazuje na czerwono.
