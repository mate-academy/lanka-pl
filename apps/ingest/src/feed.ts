export interface FeedVacancy {
  companyId: number;
  title: string;
  city: string;
  source: string;
  publishedAt: Date;
}

interface RawItem {
  companyId?: unknown;
  title?: unknown;
  city?: unknown;
  publishedAt?: unknown;
}

// Rekordy bez obowiązkowych pól lub z błędną datą pomijamy: feedy partnerów są niejednorodne.
export function parseFeed(json: string, source: string): FeedVacancy[] {
  const items = JSON.parse(json) as RawItem[];
  return items.flatMap(({ companyId, title, city, publishedAt }) => {
    if (typeof companyId !== "number" || typeof title !== "string" || typeof city !== "string") {
      return [];
    }
    const date = new Date(String(publishedAt));
    if (Number.isNaN(date.getTime())) return [];
    return [{ companyId, title, city, source, publishedAt: date }];
  });
}
