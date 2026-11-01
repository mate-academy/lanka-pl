import type { SearchRow } from "@lanka/search";
import { describe, expect, it, vi } from "vitest";
import { buildApp } from "./app";

const ROWS: SearchRow[] = [
  { id: 5310, company: "Pikselka", title: "Frontend Developer", city: "Warszawa", publishedAt: "2026-08-03" },
];

describe("GET /search", () => {
  it("przekazuje q i city do wyszukiwania i zwraca wyniki", async () => {
    const search = vi.fn().mockResolvedValue(ROWS);
    const response = await buildApp({ search }).inject({
      url: "/search",
      query: { q: "frontend developer", city: "Warszawa" },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual(ROWS);
    expect(search).toHaveBeenCalledWith({ q: "frontend developer", city: "Warszawa" });
  });

  it("bez q odpowiada 400 i nie uruchamia wyszukiwania", async () => {
    const search = vi.fn();
    const response = await buildApp({ search }).inject({ url: "/search", query: { city: "Warszawa" } });
    expect(response.statusCode).toBe(400);
    expect(search).not.toHaveBeenCalled();
  });

  it("bez city odpowiada 400 i nie uruchamia wyszukiwania", async () => {
    const search = vi.fn();
    const response = await buildApp({ search }).inject({ url: "/search", query: { q: "qa" } });
    expect(response.statusCode).toBe(400);
    expect(search).not.toHaveBeenCalled();
  });
});

describe("GET /health", () => {
  it("odpowiada ok", async () => {
    const response = await buildApp({ search: vi.fn() }).inject({ url: "/health" });
    expect(response.json()).toEqual({ status: "ok" });
  });
});
