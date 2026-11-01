import { expect, it } from "vitest";
import { assignCanonical, type Vacancy } from "./dedup";

function vacancy(fields: Partial<Omit<Vacancy, "publishedAt">> & { id: number; publishedAt?: string }): Vacancy {
  const { publishedAt = "2026-09-01", ...rest } = fields;
  return { companyId: 1, title: "Frontend Developer", city: "Warszawa", ...rest, publishedAt: new Date(publishedAt) };
}

it("1. wielkość liter w nazwie nie wpływa na grupowanie", () => {
  const result = assignCanonical([
    vacancy({ id: 1, title: "Frontend Developer" }),
    vacancy({ id: 2, title: "FRONTEND developer" }),
  ]);
  expect(result.get(2)).toBe(1);
});

it("2. spacje na początku i na końcu nazwy nie mają wpływu", () => {
  const result = assignCanonical([
    vacancy({ id: 1, title: "Frontend Developer" }),
    vacancy({ id: 2, title: "  Frontend Developer " }),
  ]);
  expect(result.get(2)).toBe(1);
});

it("3. kilka spacji z rzędu wewnątrz nazwy liczy się jako jedna", () => {
  const result = assignCanonical([
    vacancy({ id: 1, title: "Frontend Developer" }),
    vacancy({ id: 2, title: "Frontend   Developer" }),
  ]);
  expect(result.get(2)).toBe(1);
});

it("4. „Front-end Developer” i „Frontend Developer” to nie duplikaty", () => {
  const result = assignCanonical([
    vacancy({ id: 1, title: "Front-end Developer" }),
    vacancy({ id: 2, title: "Frontend Developer" }),
  ]);
  expect(result.size).toBe(0);
});

it("5. różne firmy lub różne miasta to nie duplikaty", () => {
  const result = assignCanonical([
    vacancy({ id: 1 }),
    vacancy({ id: 2, companyId: 2 }),
    vacancy({ id: 3, city: "Kraków" }),
  ]);
  expect(result.size).toBe(0);
});

it("6. granica okna: 14 dni to duplikat", () => {
  const result = assignCanonical([
    vacancy({ id: 1, publishedAt: "2026-09-01" }),
    vacancy({ id: 2, publishedAt: "2026-09-15" }),
  ]);
  expect(result.get(2)).toBe(1);
});

it("7. granica okna: 15 dni to nie duplikat", () => {
  const result = assignCanonical([
    vacancy({ id: 1, publishedAt: "2026-09-01" }),
    vacancy({ id: 2, publishedAt: "2026-09-16" }),
  ]);
  expect(result.size).toBe(0);
});

it("8. kanoniczna jest najwcześniejsza, niezależnie od kolejności na wejściu", () => {
  const early = vacancy({ id: 1, publishedAt: "2026-09-01" });
  const late = vacancy({ id: 2, publishedAt: "2026-09-05" });
  expect(assignCanonical([early, late]).get(2)).toBe(1);
  expect(assignCanonical([late, early]).get(2)).toBe(1);
});

it("9. ta sama data: kanoniczna ma mniejsze id, niezależnie od kolejności", () => {
  const a = vacancy({ id: 7001, publishedAt: "2026-09-01" });
  const b = vacancy({ id: 7002, publishedAt: "2026-09-01" });
  expect(assignCanonical([a, b]).get(7002)).toBe(7001);
  expect(assignCanonical([b, a]).get(7002)).toBe(7001);
  expect(assignCanonical([b, a]).has(7001)).toBe(false);
});

it("10. łańcuch 12 + 12 dni: jedna grupa, kanoniczna jest najwcześniejsza", () => {
  const result = assignCanonical([
    vacancy({ id: 5310, publishedAt: "2026-08-03" }),
    vacancy({ id: 5402, publishedAt: "2026-08-15" }),
    vacancy({ id: 5521, publishedAt: "2026-08-27" }),
  ]);
  expect(result.get(5402)).toBe(5310);
  expect(result.get(5521)).toBe(5310);
});
