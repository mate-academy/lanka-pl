# Przypadki LN-207

dedup.test.ts: przypadki 1-10, search.test.ts: przypadek 11

1. Wielkość liter w nazwie nie wpływa na grupowanie (warunek 2)
2. Spacje na początku i na końcu nazwy nie mają wpływu (warunek 2)
3. Kilka spacji z rzędu wewnątrz nazwy liczy się jako jedna (warunek 2)
4. „Front-end Developer” i „Frontend Developer” to nie duplikaty (D2)
5. Różne firmy lub różne miasta to nie duplikaty (warunek 1)
6. Granica okna: 14 dni między publikacjami to duplikat (warunek 1)
7. Granica okna: 15 dni to nie duplikat (warunek 1)
8. Kanoniczna jest najwcześniejsza, niezależnie od kolejności na wejściu (warunek 3)
9. Ta sama data: kanoniczna ma mniejsze id, niezależnie od kolejności
   na wejściu (D1)
10. Łańcuch 12 + 12 dni: jedna grupa, kanoniczna jest najwcześniejsza (D3)
11. Wyniki dla „frontend developer” w Warszawie: tylko kanoniczne, oferty
    bez duplikatów na swoich miejscach (warunek 4)
