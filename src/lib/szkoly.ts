/**
 * Trzy typy szkół, ta sama gra i te same punkty. Typ zmienia tylko to, które
 * przepisy pokazuje raport i jakie zawody można do niego dopisać.
 */
export type Szkola = "lo" | "technikum" | "branzowa";
export const SZKOLY: Record<Szkola, { name: string; akt: string; godziny: string }> = {
  lo: { name: "Liceum ogólnokształcące", akt: "Dz.U. 2024 poz. 1019, zał. nr 1", godziny: "2 godziny tygodniowo w całym cyklu, w rozszerzeniu dodatkowe 8" },
  technikum: { name: "Technikum", akt: "Dz.U. 2024 poz. 1019, zał. nr 1", godziny: "po 1 godzinie w klasach I i II, w rozszerzeniu dodatkowe 8" },
  branzowa: { name: "Branżowa szkoła I stopnia", akt: "Dz.U. 2026 poz. 1012, zał. nr 1", godziny: "2 godziny tygodniowo w klasie I" },
};
export const isSzkola = (v: unknown): v is Szkola => typeof v === "string" && Object.hasOwn(SZKOLY, v);
/** W branżowej I stopnia nie ma zakresu rozszerzonego, więc kodów „R” nie pokazujemy. */
export const kody = (szkola: Szkola, list: string[]) => (szkola === "branzowa" ? list.filter((k) => k.startsWith("P ")) : list);

/**
 * Zaczepienia w podstawach kształcenia w zawodach. Odczytane 25.12.2026
 * z dokumentów portalu infozawodowe.men.gov.pl; przed drukiem porównać
 * z Dz.U. 2019 poz. 991 ze zmianami. „brak” piszemy wprost: gra nie udaje,
 * że pasuje do zawodu, w którym nie ma treści o prowadzeniu firmy.
 */
export const ZAWODY: { id: string; name: string; szkoly: Szkola[]; tekst: string }[] = [
  { id: "ekonomista", name: "Technik ekonomista", szkoly: ["technikum"], tekst: "EKA.04.6: biznesplan, w tym koszty, przychody, próg rentowności i zatrudnienie; EKA.04.5: sprzedaż i ceny; EKA.04.9: organizacja pracy zespołu." },
  { id: "handlowiec", name: "Technik handlowiec", szkoly: ["technikum"], tekst: "HAN.02.3: rynek, SWOT i promocja; HAN.02.4: strategie cen; HAN.02.6: reklamacje; HAN.02.7: koszty, przychody i rentowność; HAN.02.10: organizacja pracy zespołu." },
  { id: "reklama", name: "Technik reklamy", szkoly: ["technikum"], tekst: "PGF.08.3: cele i budżet kampanii; PGF.08.5: badania; PGF.07.5: kalkulacja; PGF.08.8: organizacja pracy zespołu." },
  { id: "zywienie", name: "Technik żywienia i usług gastronomicznych", szkoly: ["technikum"], tekst: "HGT.12.4: kalkulacja cen; HGT.12.5: oferta, popyt, promocja, zysk i rentowność; HGT.12.8: organizacja pracy zespołu." },
  { id: "logistyk", name: "Technik logistyk", szkoly: ["technikum"], tekst: "SPL.01.6: koszty i ceny magazynowania; SPL.01.7: rozmowa z klientem i oferta; SPL.04.4: koszty i cennik transportu; SPL.04.8: organizacja pracy zespołu." },
  { id: "hotelarstwo", name: "Technik hotelarstwa", szkoly: ["technikum"], tekst: "HGT.06.3: ceny i promocja; HGT.06.7: organizacja pracy zespołu. W podstawie zawodu nie ma prowadzenia firmy." },
  { id: "programista", name: "Technik programista", szkoly: ["technikum"], tekst: "INF.04.3: zarządzanie projektem i prototyp; INF.04.11: organizacja pracy zespołu. W podstawie zawodu nie ma kosztów ani prowadzenia firmy." },
  { id: "sprzedawca", name: "Sprzedawca", szkoly: ["branzowa"], tekst: "HAN.01.2: popyt i podaż; HAN.01.3: kalkulacja cen i marketing; HAN.01.4: reklamacje; HAN.01.6: kompetencje personalne i społeczne." },
  { id: "mechanik", name: "Mechanik pojazdów samochodowych", szkoly: ["branzowa"], tekst: "MOT.05.5: czas i koszt naprawy, kosztorys; MOT.05.7: kompetencje personalne i społeczne." },
  { id: "kucharz", name: "Kucharz", szkoly: ["branzowa"], tekst: "HGT.02.4: koszt surowca w potrawie; HGT.02.7: kompetencje personalne i społeczne, w tym budżet zadania." },
  { id: "fryzjer", name: "Fryzjer", szkoly: ["branzowa"], tekst: "FRK.01.9: kompetencje personalne i społeczne. W podstawie zawodu nie ma cen, kosztów ani prowadzenia firmy." },
  { id: "cukiernik", name: "Cukiernik", szkoly: ["branzowa"], tekst: "SPC.01.8: kompetencje personalne i społeczne. W podstawie zawodu nie ma cen, kosztów ani prowadzenia firmy." },
];

/** Krótsze polecenia dla klas, którym łatwiej czyta się prosty tekst. Zadania i punkty bez zmian. */
export const PROSTO: Record<string, string> = {
  1: "Znajdźcie trzy problemy. Wybierzcie jeden.",
  2: "Najpierw trening. Potem porozmawiajcie z trzema osobami.",
  3: "Ułóżcie prosty model Waszego pomysłu.",
  4: "Zróbcie trzy testy. Potem zdecydujcie, co dalej.",
  5: "Wybierzcie firmę. Sprawdźcie trzy ceny. Złóżcie cel.",
  6: "Wybierzcie, gdzie się reklamujecie. Napiszcie hasło. Ułóżcie plan.",
  7: "Sprawdźcie, czy macie dość ludzi. Policzcie, skąd wziąć pieniądze.",
  8: "Policzcie, ilu klientów potrzeba, żeby wyjść na zero.",
  9: "Zdecydujcie, przed czym się zabezpieczyć.",
  10: "Porównajcie dwa miesiące. Oceńcie sześć sytuacji. Podejmijcie ostatnią decyzję.",
  11: "Wybierzcie karty. Do każdej dopiszcie jedno zdanie.",
  12: "Pokażcie firmę. Zagłosujcie na inne zespoły.",
};

export const SLOWNIK: { slowo: string; opis: string; rundy: number[] }[] = [
  { slowo: "Dowód", opis: "Coś, co się wydarzyło i można to pokazać. Obietnica to jeszcze nie dowód.", rundy: [1, 2, 4] },
  { slowo: "Prawo autorskie", opis: "Chroni to, co ktoś stworzył, na przykład tekst, zdjęcie lub muzykę. Działa od razu.", rundy: [3] },
  { slowo: "Znak towarowy", opis: "Nazwa albo logo zarejestrowane w Urzędzie Patentowym. Inni nie mogą ich używać dla podobnych rzeczy.", rundy: [3] },
  { slowo: "Cel SMART", opis: "Cel konkretny, z liczbą, możliwy, ważny dla Was i z terminem.", rundy: [5] },
  { slowo: "Podaż", opis: "Ile sprzedawcy chcą i mogą sprzedać po danej cenie. Zwykle im wyższa cena, tym więcej.", rundy: [5] },
  { slowo: "Prognoza", opis: "Przewidywanie, ilu przyjdzie klientów. Może się pomylić.", rundy: [5, 6] },
  { slowo: "Opinia o firmie", opis: "Co mówią o Was klienci. Rośnie z jakością, spada, gdy ktoś odchodzi z niczym.", rundy: [5, 7] },
  { slowo: "Harmonogram", opis: "Lista zadań z terminami. Widać, co na co czeka.", rundy: [6] },
  { slowo: "Budżet", opis: "Ile możecie wydać i na co.", rundy: [6] },
  { slowo: "Odsetki", opis: "To, co oddajecie ponad pożyczoną kwotę.", rundy: [7] },
  { slowo: "Inwestor", opis: "Osoba albo firma, która daje pieniądze za część Waszej firmy.", rundy: [7] },
  { slowo: "Dotacja", opis: "Pieniądze, których nie oddajecie, jeśli dotrzymacie umowy.", rundy: [7] },
  { slowo: "Łapówka", opis: "Korzyść dla jednej osoby za nieuczciwą decyzję. Nie musi to być gotówka.", rundy: [10] },
  { slowo: "Konflikt interesów", opis: "Ktoś ma podjąć decyzję w pracy, a prywatnie zależy mu na wyniku.", rundy: [10] },
  { slowo: "CSR", opis: "Firma dobrowolnie dba o ludzi i środowisko, a nie tylko o zysk.", rundy: [10] },
  { slowo: "Założenie", opis: "Coś, w co wierzycie, ale jeszcze tego nie sprawdziliście.", rundy: [3, 4] },
  { slowo: "Prototyp", opis: "Najprostsza wersja do pokazania. Nie musi działać.", rundy: [3, 4] },
  { slowo: "Popyt", opis: "Ile ludzie chcą i mogą kupić po danej cenie. Zwykle im wyższa cena, tym mniej.", rundy: [5, 6] },
  { slowo: "Przychód", opis: "Cena razy liczba sprzedaży. Jeszcze bez odjęcia kosztów.", rundy: [5, 6, 7, 8] },
  { slowo: "Zysk", opis: "To, co zostaje z przychodu po odjęciu wszystkich kosztów. Gdy koszty są wyższe, macie stratę.", rundy: [5, 6, 7, 8, 9, 10] },
  { slowo: "Koszty stałe", opis: "Płacicie je w danym miesiącu niezależnie od liczby klientów: czynsz, pensje, zaplanowana reklama.", rundy: [5, 7, 8] },
  { slowo: "Koszty zmienne", opis: "Rosną z każdą sprzedażą, na przykład towar i opakowanie. W grze: koszt jednej sprzedaży razy liczba sprzedaży.", rundy: [5, 8] },
  { slowo: "Marża", opis: "Ile zostaje z ceny po odjęciu kosztu tej sprzedaży. Kupno 60 zł, cena 100 zł: marża to 40 zł, czyli 40% ceny.", rundy: [5, 8] },
  { slowo: "Narzut", opis: "Ta sama kwota liczona od kosztu. 40 zł do 60 zł to około 67%.", rundy: [8] },
  { slowo: "Klient docelowy", opis: "Grupa podobnych ludzi, którym chcecie sprzedawać. Kto używa, a kto płaci, to czasem dwie różne osoby.", rundy: [2, 3, 6] },
  { slowo: "Próg rentowności", opis: "Tyle sprzedaży potrzeba, żeby wyjść na zero. Dopiero następna daje zysk.", rundy: [8, 9] },
  { slowo: "Ryzyko", opis: "Coś złego, co może się zdarzyć, ale nie musi.", rundy: [9] },
  { slowo: "Reklamacja", opis: "Zgłoszenie klienta, że rzecz lub usługa ma wadę. Klient ma do tego prawo.", rundy: [7] },
];
