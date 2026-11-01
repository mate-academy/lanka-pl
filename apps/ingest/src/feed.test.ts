import { describe, expect, it } from "vitest";
import { parseFeed } from "./feed";

const VALID = { companyId: 1, title: "QA Engineer", city: "Kraków", publishedAt: "2026-09-01" };

describe("parseFeed", () => {
  it("parsuje rekord feedu i dodaje źródło", () => {
    expect(parseFeed(JSON.stringify([VALID]), "partner_feed")).toEqual([
      {
        companyId: 1,
        title: "QA Engineer",
        city: "Kraków",
        source: "partner_feed",
        publishedAt: new Date("2026-09-01"),
      },
    ]);
  });

  it("pomija rekord bez nazwy", () => {
    const withoutTitle = { ...VALID, title: undefined };
    expect(parseFeed(JSON.stringify([withoutTitle, VALID]), "partner_feed")).toHaveLength(1);
  });

  it("pomija rekord z błędną datą", () => {
    const bad = { ...VALID, publishedAt: "wczoraj" };
    expect(parseFeed(JSON.stringify([bad]), "partner_feed")).toEqual([]);
  });
});
