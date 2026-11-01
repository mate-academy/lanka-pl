-- Dane do lokalnego uruchomienia API: te same oferty, co w fiksturze search.test.ts.
INSERT INTO companies (id, name) VALUES
  (1, 'Pikselka'),
  (2, 'Zerno Tech'),
  (3, 'Chmurka');

INSERT INTO vacancies (id, company_id, title, city, status, source, published_at) VALUES
  (5310, 1, 'Frontend Developer',  'Warszawa', 'active', 'company_site', '2026-08-03T00:00:00Z'),
  (5402, 1, 'Frontend developer ', 'Warszawa', 'active', 'partner_feed', '2026-08-15T00:00:00Z'),
  (5521, 1, 'Frontend  Developer', 'Warszawa', 'active', 'recruiter',    '2026-08-27T00:00:00Z'),
  (5604, 2, 'Frontend Developer',  'Warszawa', 'active', 'company_site', '2026-09-02T00:00:00Z'),
  (5611, 2, 'Frontend Developer',  'Kraków',   'active', 'company_site', '2026-09-03T00:00:00Z'),
  (5620, 1, 'Backend Developer',   'Warszawa', 'active', 'company_site', '2026-09-04T00:00:00Z'),
  (5633, 3, 'Frontend Developer',  'Warszawa', 'closed', 'partner_feed', '2026-09-05T00:00:00Z');
