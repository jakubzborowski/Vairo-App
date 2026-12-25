# Metody walidacji w grze

Przejrzeliśmy publiczne „skille” do walidacji pomysłów na GitHubie (m.in. allexp1,
usamadoescode, nimitbhargava, appcraft-nl, ANVEAI, milad-ahmd, wondelai/mom-test).
Wzięliśmy **metody**, nie teksty ani kod. U nas są to stałe reguły w `src/lib/walidacja.ts`,
bez AI: uczeń dostaje pytanie albo wynik liczenia, nigdy gotową odpowiedź.

| Metoda | Gdzie w grze | Co robi uczeń | Co widzi nauczyciel |
|---|---|---|---|
| Problem przed pomysłem | 1 Polowanie, mapa bólu | wskazuje i układa problemy | „wybrali słabszy problem” |
| Pytania o fakty, nie opinie | 2 rozmowa z Olą, sprawdzarka pytań | wybiera pytania i widzi, co z nich wynika | „wszystkie rozmowy na tak” |
| Najbardziej ryzykowne założenie | 3 Prototyp | wskazuje, co musi być prawdą | odpowiedź zespołu |
| Tani test | 4 żetony | kupuje testy za 10 żetonów | wybrane testy |
| Próg ustalony przed wynikiem | 4 próg | blokuje się po pierwszym wyniku | „idą dalej mimo progu” |
| Siła dowodu | 4 waga | wydatek waży więcej niż deklaracja | przewaga za albo przeciw |
| Trudne pytania | 4 rada | odpowiada: dowód, przeczucie, nie wiemy | „na wszystko mają dowód” |
| Test ceny | 5 | sprawdza trzy ceny | ceny na tablicy |
| Próg rentowności | 8 | liczy w trzech krokach | kto policzył |
| Ryzyko = szansa × strata | 9 | kupuje zabezpieczenie przed losem | wybór i skutek |
| Porównanie decyzji | 10 | zestawia dwa miesiące | — |
| Opowieść z dowodów | 11 | układa slajdy z własnych kart | cała prezentacja |

## Granice
- Nauczyciel dostaje najwyżej dwie podpowiedzi „o co zapytać” na zespół.
- Porzucenie pomysłu nie kosztuje punktów.
- Program nigdy nie ocenia treści. Długi wpis bez słów daje sygnał, nie karę.
- Wyniku testu nie da się „oddać” po jego poznaniu.
