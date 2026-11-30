import { companies, vacancies } from "@lanka/db";
import { startTestDb, type TestDb } from "@lanka/db/test";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { assignCanonical } from "./dedup";
import { searchVacancies } from "./query";

// Te same oferty, co w packages/db/test/seed/search-demo.sql.
const COMPANIES = [
  { id: 1, name: "Pikselka" },
  { id: 2, name: "Zerno Tech" },
  { id: 3, name: "Chmurka" },
];

const VACANCIES = [
  row(5310, 1, "Frontend Developer", "Warszawa", "2026-08-03"),
  row(5402, 1, "Frontend developer ", "Warszawa", "2026-08-15"),
  row(5521, 1, "Frontend  Developer", "Warszawa", "2026-08-27"),
  row(5604, 2, "Frontend Developer", "Warszawa", "2026-09-02"),
  row(5611, 2, "Frontend Developer", "Kraków", "2026-09-03"),
  row(5620, 1, "Backend Developer", "Warszawa", "2026-09-04"),
  row(5633, 3, "Frontend Developer", "Warszawa", "2026-09-05", "closed"),
];

function row(
  id: number,
  companyId: number,
  title: string,
  city: string,
  publishedAt: string,
  status = "active",
) {
  return { id, companyId, title, city, status, source: "fixture", publishedAt: new Date(publishedAt) };
}

// Jeden wiersz snapshotu na ofertę: w diffie widać całe wiersze wyników.
expect.addSnapshotSerializer({
  test: (value) => typeof value === "object" && value !== null && "publishedAt" in value,
  serialize: (value) =>
    `{ ${Object.entries(value)
      .map(([key, field]) => `${JSON.stringify(key)}: ${JSON.stringify(field)}`)
      .join(", ")} }`,
});

describe("search", () => {
  let testDb: TestDb;

  beforeAll(async () => {
    testDb = await startTestDb();
    await testDb.db.insert(companies).values(COMPANIES);
    await testDb.db.insert(vacancies).values(VACANCIES);
    for (const [id, canonicalId] of assignCanonical(VACANCIES)) {
      await testDb.db.update(vacancies).set({ canonicalId }).where(eq(vacancies.id, id));
    }
  });

  afterAll(async () => {
    await testDb.stop();
  });

  it('"frontend developer" w Warszawie', async () => {
    const rows = await searchVacancies(testDb.db, { q: "frontend developer", city: "Warszawa" });
    expect(rows).toMatchSnapshot();
  });

  it("zamknięte oferty nie trafiają do wyników", async () => {
    const rows = await searchVacancies(testDb.db, { q: "frontend developer", city: "Warszawa" });
    expect(rows.map((vacancy) => vacancy.id)).not.toContain(5633);
  });

  it("inne miasto nie trafia do wyników", async () => {
    const rows = await searchVacancies(testDb.db, { q: "frontend developer", city: "Kraków" });
    expect(rows.map((vacancy) => vacancy.id)).toEqual([5611]);
  });

  it("wielkość liter w zapytaniu nie wpływa na wyniki", async () => {
    const lower = await searchVacancies(testDb.db, { q: "frontend developer", city: "Warszawa" });
    const upper = await searchVacancies(testDb.db, { q: "FRONTEND Developer", city: "Warszawa" });
    expect(upper).toEqual(lower);
  });

  it("nowsze oferty są pierwsze", async () => {
    const rows = await searchVacancies(testDb.db, { q: "developer", city: "Warszawa" });
    const dates = rows.map((vacancy) => vacancy.publishedAt);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it("zapytanie bez dopasowań daje puste wyniki", async () => {
    const rows = await searchVacancies(testDb.db, { q: "kierowca", city: "Warszawa" });
    expect(rows).toEqual([]);
  });

  it("R1: filtr company zostawia tylko oferty tej firmy", async () => {
    const rows = await searchVacancies(testDb.db, { q: "frontend developer", city: "Warszawa", company: "Zerno Tech" });
    expect(rows.map((vacancy) => vacancy.id)).toEqual([5604]);
  });

  it("R2: firma bez takich ofert daje puste wyniki", async () => {
    const rows = await searchVacancies(testDb.db, { q: "frontend developer", city: "Warszawa", company: "Chmurka" });
    expect(rows).toEqual([]);
  });

  it("R3: nazwa firmy z inną wielkością liter nie daje wyników", async () => {
    const rows = await searchVacancies(testDb.db, { q: "frontend developer", city: "Warszawa", company: "zerno tech" });
    expect(rows).toEqual([]);
  });
});
