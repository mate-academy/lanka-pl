# LN-207. Scalanie duplikatów ofert pracy

## Warunki ticketu
1. Dwie oferty to duplikaty, jeśli zgadzają się firma, znormalizowana nazwa stanowiska
   i miasto, a między datami publikacji jest nie więcej niż 14 dni.
2. Normalizacja nazwy: wielkość liter nie ma znaczenia, spacje na początku i na końcu
   są odrzucane, kilka spacji z rzędu liczy się jako jedna.
3. W grupie duplikatów kanoniczna jest najwcześniej opublikowana oferta, pozostałe
   dostają canonical_id = jej id.
4. Wyniki wyszukiwania pokazują tylko oferty kanoniczne. Dla ofert bez duplikatów
   skład i kolejność wyników się nie zmieniają.
5. Migracja dodaje kolumnę canonical_id i wypełnia ją dla istniejących ofert.

## Decyzje specyfikacji (uzgodnione w planie)
- D1. Ta sama data publikacji: kanoniczna jest oferta z mniejszym id.
- D2. Normalizacja nazwy tylko według warunku 2: wielkość liter, spacje na początku
  i na końcu, kilka białych znaków z rzędu jako jeden. Myślnika
  i interpunkcji nie normalizujemy: „Front-end” i „Frontend” to różne nazwy.
- D3. Grupa jest przechodnia: oferta należy do grupy, jeśli między nią
  a poprzednią ofertą grupy jest nie więcej niż 14 dni. Kanoniczna jest najwcześniejsza.
