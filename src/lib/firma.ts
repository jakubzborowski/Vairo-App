import { DNI } from "./porzadki.ts";

/** Dane firmy z ustawień serwera (deploy/.env). Puste pola pokazujemy uczciwie, zamiast coś zmyślać. */
export const firma = () => ({
  nazwa: process.env.VAIRO_FIRMA?.trim() ?? "", adres: process.env.VAIRO_ADRES?.trim() ?? "",
  mail: process.env.VAIRO_MAIL?.trim() ?? "", serwer: process.env.VAIRO_SERWER?.trim() ?? "",
});
export const KOPIE_DNI = 14;

/** Jedno miejsce z opisem danych: czyta je strona /dane i kartka dla dyrektora. */
export const ZAPISUJE: [string, string][] = [
  ["Klasa", "Nazwa wpisana przez nauczyciela, typ szkoły, zawód, wybrana gra, numer lekcji i godziny jej rozpoczęcia."],
  ["Hasło nauczyciela", "Tylko w postaci skrótu, z którego nie da się go odczytać."],
  ["Zespół", "Wymyślona nazwa, liczba osób, losowy numer i godzina ostatniego użycia."],
  ["Praca zespołu", "Odpowiedzi, decyzje, punkty i głosy na inne zespoły."],
  ["Uwagi nauczyciela", "Krótka prośba o poprawkę i opis pracy zespołu, jeśli nauczyciel je wpisze."],
];
export const NIE_ZBIERA = ["imion, nazwisk, klas z dziennika ani numerów uczniów", "adresów e-mail i haseł uczniów", "zdjęć, nagrań ani położenia", "danych do reklam i statystyk", "ocen z dziennika"];
export const PYTANIA: [string, string][] = [
  ["Kto widzi odpowiedzi?", "Nauczyciel, który zna hasło klasy, i zespół, który je wpisał. Inne zespoły widzą na tablicy nazwę, postęp i punkty oraz prezentację. Punkty na tablicy nauczyciel może ukryć."],
  ["Jak długo to trwa?", `Klasa znika sama po ${DNI} dniach bez użycia. Nauczyciel może ją usunąć wcześniej jednym przyciskiem. W kopii zapasowej dane zostają jeszcze najwyżej ${KOPIE_DNI} dni.`],
  ["Czy w grze jest sztuczna inteligencja?", "Nie. Wyniki liczą stałe wzory. Ocenia wyłącznie nauczyciel."],
  ["Czy są reklamy i śledzenie?", "Nie. Strona nie łączy się z innymi firmami. Jedyne ciasteczko pamięta nauczyciela, który otworzył klasę."],
  ["A jeśli uczeń wpisze coś prywatnego?", "Może się to zdarzyć w polu na odpowiedź. Gra prosi, żeby tego nie robić. Nauczyciel może poprosić o poprawkę albo usunąć zespół."],
];
