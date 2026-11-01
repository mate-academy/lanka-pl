-- Seed z przypadków 1-10 z docs/ln-207/cases.md. Każdy przypadek ma własną nazwę stanowiska,
-- żeby grupy różnych przypadków się nie przecinały.
INSERT INTO companies (id, name) VALUES
  (1, 'Pikselka'),
  (2, 'Zerno Tech'),
  (3, 'Chmurka');

INSERT INTO vacancies (id, company_id, title, city, status, source, published_at) VALUES
  -- przypadek 1: wielkość liter
  (1101, 1, 'QA Engineer',         'Warszawa', 'active', 'company_site', '2026-03-02T00:00:00Z'),
  (1102, 1, 'qa ENGINEER',         'Warszawa', 'active', 'partner_feed', '2026-03-03T00:00:00Z'),
  -- przypadek 2: spacje na początku i na końcu
  (1201, 1, 'Data Analyst',        'Warszawa', 'active', 'company_site', '2026-03-02T00:00:00Z'),
  (1202, 1, '  Data Analyst ',     'Warszawa', 'active', 'partner_feed', '2026-03-04T00:00:00Z'),
  -- przypadek 3: kilka spacji wewnątrz
  (1301, 1, 'Product Manager',     'Kraków',   'active', 'company_site', '2026-03-02T00:00:00Z'),
  (1302, 1, 'Product   Manager',   'Kraków',   'active', 'recruiter',    '2026-03-05T00:00:00Z'),
  -- przypadek 4: myślnika nie normalizujemy (D2)
  (1401, 2, 'Front-end Developer', 'Gdańsk',   'active', 'company_site', '2026-03-02T00:00:00Z'),
  (1402, 2, 'Frontend Developer',  'Gdańsk',   'active', 'partner_feed', '2026-03-03T00:00:00Z'),
  -- przypadek 5: różne firmy i miasta
  (1501, 1, 'Project Manager',     'Warszawa', 'active', 'company_site', '2026-03-02T00:00:00Z'),
  (1502, 2, 'Project Manager',     'Warszawa', 'active', 'company_site', '2026-03-02T00:00:00Z'),
  (1503, 1, 'Project Manager',     'Kraków',   'active', 'company_site', '2026-03-02T00:00:00Z'),
  -- przypadek 6: 14 dni to duplikat
  (1601, 2, 'Backend Developer',   'Warszawa', 'active', 'company_site', '2026-09-01T00:00:00Z'),
  (1602, 2, 'Backend Developer',   'Warszawa', 'active', 'partner_feed', '2026-09-15T00:00:00Z'),
  -- przypadek 7: 15 dni to nie duplikat
  (1701, 3, 'Backend Developer',   'Warszawa', 'active', 'company_site', '2026-09-01T00:00:00Z'),
  (1702, 3, 'Backend Developer',   'Warszawa', 'active', 'partner_feed', '2026-09-16T00:00:00Z'),
  -- przypadek 8: kanoniczna jest najwcześniejsza, nowsza wstawiona jako pierwsza
  (1802, 3, 'UX Designer',         'Warszawa', 'active', 'partner_feed', '2026-09-05T00:00:00Z'),
  (1801, 3, 'UX Designer',         'Warszawa', 'active', 'company_site', '2026-09-01T00:00:00Z'),
  -- przypadek 9: ta sama data, większe id wstawione jako pierwsze (D1)
  (7002, 3, 'UX Writer',           'Warszawa', 'active', 'partner_feed', '2026-09-01T00:00:00Z'),
  (7001, 3, 'UX Writer',           'Warszawa', 'active', 'company_site', '2026-09-01T00:00:00Z'),
  -- przypadek 10: łańcuch 12 + 12 dni (D3)
  (5310, 1, 'Frontend Developer',  'Warszawa', 'active', 'company_site', '2026-08-03T00:00:00Z'),
  (5402, 1, 'Frontend developer ', 'Warszawa', 'active', 'partner_feed', '2026-08-15T00:00:00Z'),
  (5521, 1, 'Frontend  Developer', 'Warszawa', 'active', 'recruiter',    '2026-08-27T00:00:00Z');
