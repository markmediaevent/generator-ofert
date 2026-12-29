# MarkNet CAD (wersja do testów)
Nowy moduł w portalu, wyłącznie dla osobistego konta właściciela MarkNet. Oryginały DWG/DXF/PDF pozostają niezmienione; projekt w PostgreSQL przechowuje podgląd modelu 2D i niezależną nakładkę instalacji. Zapis korzysta z numeru rewizji, odrzucając nadpisanie zmian innej sesji. API jest dostępne wyłącznie po zalogowaniu konta właściciela `marknet`; identyfikator konta zostaje trwale przypisany w tabeli `cad_owner_access`, a zwykli administratorzy otrzymują 403. Interfejs ukrywa moduł bez serwerowej flagi `cadAccess`; nie publikuje rzutów klientom. Nie są wysyłane do zewnętrznych usług CAD.

- 1472 pozycji katalogowych: 233 uniwersalne, 58 MikroTik, 294 Aruba/HPE, 66 Hikvision, 67 Dahua, 51 ATTE, 703 SATEL; 28 typów przewodów i tras. To rodziny, warianty i konkretne kody produktów, a nie gwarantowany kompletny katalog handlowy. Model i producent są dowolnie edytowalne. Symbole są własnymi symbolami schematycznymi MarkNet, nie odwzorowaniem frontów ani normatywnym zestawem znaków.
- Rysowanie instalacji: dodaj, przesuń, obróć, usuń; warstwy (filtrowanie, widoczność domyślna), dopasowanie głównej geometrii lub całości, powiększenie okna, pomiar odległości, cofnij/ponów, numeracja, metry na jednostkę CAD, kąt i zasięg kamer (umowne), opis portu i szafy/U, trasy wieloodcinkowe, przypięcie końców trasy do urządzeń.
- Eksport: nakładka DXF w układzie współrzędnych oryginału, uproszczony rzut razem z nakładką DXF, CSV, druk/PDF, pobranie oryginału. Nie jest to zapis do DWG. Przy pomiarach ręcznie potwierdzić skalę. Eksport geometrii uproszczonej nie zachowuje wszystkich obiektów CAD, metadanych, layoutów, czcionek ani bloków.
- Konwersja DWG przez `@mlightcad/libredwg-web` (GPL-3.0, wyłącznie proces Node po stronie serwera, nie publikujemy WASM do przeglądarki); odczyt DXF przez dxf-parser. Import CAD jest ograniczony do 12 MiB, maks. 18 s na każdy z dwóch sekwencyjnych etapów, maks. 60 projektów; złożone pliki są odrzucane. Konwersja WASM i odczyt DXF działają w osobnych procesach, z ograniczeniem sterty i monitorowaniem RSS oraz wykorzystania pamięci cgroup na Linuksie. Import odmawia pracy przy przeciążeniu serwera. Przetestowano lokalnie na rzeczywistym pliku DWG AC1027; przed produkcją wymagana weryfikacja obciążenia całej usługi Render 512 MB. DWG może wymagać zapisu do tekstowego DXF w zewnętrznym CAD.
- Brak obliczeń rzeczywistego PoE, autoportów, projektu szafy w widoku elewacji, walidacji norm, modyfikacji architektury, pełnej historii rewizji oraz integracji z historią urządzenia i zgłoszeniami. Pole szafa/U i port jest opisowe.
- Testy: `node tests/cad.test.js`, `node tests/cad-api.test.js`. Test API wykorzystuje adapter testowy zamiast produkcyjnej bazy; sprawdza blokadę klientów, innych administratorów i ponownie utworzonego loginu. Przetestowano parser na tekstowym DXF i eksport DXF ponownie wczytany przez parser; smoke test UI na Chromium z rzutem przykładowym. Przetestowano też rzeczywisty plik DWG AC1027, z oddzielną konwersją i analizą oraz zachowaniem bajtów oryginału. Lokalnie sprawdzono też DDL, przypisanie konta, zapis projektu i rewizję na silniku PostgreSQL (PGlite w osobnym procesie). Dostęp do bazy produkcyjnej nie jest potrzebny poza aplikacją. Niektóre obiekty (m.in. HATCH, VIEWPORT) są pomijane, krzywe aproksymowane.
- Wdrożenie: najpierw pull request do `paprec-service-2026` (API i panel bezpośredni), następnie odpowiadający mu pull request do `marknet-site` (panel na domenie marknet.com.pl). Nie wdrażać drugiego przed pierwszym. Przetestować kopię bazy lub środowisko testowe, uprawnienia, przykładowe rzuty użytkownika i kopię zapasową.

## PDF
- Import PDF (do 12 MiB, do 200 stron). Jeden projekt odpowiada jednej wybranej stronie, z zachowaniem całego oryginału. Nie modyfikujemy tekstów, ścian ani istniejących elementów PDF; nakładka jest edytowalna niezależnie.
- Podkład wyświetla PDF.js 4.10.38 w przeglądarce, w rozdzielczości dostosowanej do przybliżenia (renderowanie widocznego obszaru). Biblioteka jest dostarczana z własnego API; nie ma wysyłania rzutów do usług zewnętrznych. Skrypty PDF nie są wykonywane.
- PDF nie ma automatycznie rozpoznawalnej skali rzeczywistej; kalibracja dwoma punktami i rzeczywistą długością w metrach; można też wpisać współczynnik ręcznie. PDF wektorowy pozostaje wektorowy, PDF ze skanu nie zyska źródłowo brakujących szczegółów.
- Eksport PDF w osobnym procesie pdf-lib: kopia wybranej strony, z oznaczeniami i trasami jako wektory. Uwzględnia CropBox i obrót. Eksportuje wszystkie zapisane/aktualne symbole, niezależnie od filtrów widoku. Etykiety eksportu używają transliteracji polskich znaków; oryginalne teksty PDF są zachowane. Eksport DXF z PDF to sama nakładka, nie konwersja podkładu PDF do DXF.
- Testy: import dwustronicowego syntetycznego PDF z obróconą stroną i CropBox, eksport wektorowy, niezmienność oryginału; test Chromium na rzeczywistym pliku z kalibracją, symbolem SATEL, trasą, zapisem i eksportem.
- Katalog SATEL: 703 unikalne identyfikatory sprzętowe i akcesoria z polskich stron produktów w mapach producenta (pominięte programy i firmware). Kody znormalizowane z adresów URL, symbolika schematyczna MarkNet, nie certyfikowane bloki producenta; nie stanowi gwarancji kompletności handlowej i dopuszczeń.

## Źródła nazw modeli
- MikroTik: https://mikrotik.com/products/group/switches, https://manual.mikrotik.com/hardware/switches/
- HPE Aruba: https://arubanetworking.hpe.com/techdocs/AOS-CX/10.18.xxxx/HTML/REST/about-this-document/applicable-products.html oraz https://arubanetworking.hpe.com/techdocs/AOS-S/16.10/FCI/content/fci/applicable%20products%20all%2016.10.htm
- Hikvision: https://www.hikvision.com/content/dam/hikvision/eu/product/transmission/Networking-Products_brochure-EU-Select-version-Oct.-2025-HR.pdf
- Dahua: https://www.dahuatech.com/products/key-technologies/poe-2.0 oraz https://www.dahuasecurity.com/de/Products/All-Products/Transmission/PoE-Switches
- ATTE: https://www.atte.pl/pl/blog/Kodowanie-nazw-produktow-ATTE/18, https://www.atte.pl/Switche, https://www.atte.pl/Ekstendery_PoE

- SATEL: https://www.satel.pl/sitemap_index.xml (product-sitemap.xml do product-sitemap11.xml; polskie strony produktowe).

## Legenda i SSWiN
- Nowe rozróżnialne symbole MarkNet (PIR, dualna, sufitowa, kurtyna, zbicie szyby, wibracje, sygnalizatory). Istniejące ID i oznaczenia zapisanych urządzeń pozostają bez zmian. Nie jest to normatywna biblioteka DWG.
- Pola SSWiN: strefa, wejście, wysokość, typ linii, typ i długość przewodu, kąt i zasięg detektora. CSV zawiera nowe pola. Zasięgi umowne wymagają danych producenta.
- Opcjonalna legenda z użytych symboli, modeli i tras, z licznością; podgląd w edytorze, ustawienie zapisane w nakładce, PDF/druk na osobnych stronach, DXF po prawej stronie rzutu. Oryginał pozostaje bez zmian. Legenda nie uwzględnia filtrów widoku.

## Położenie legendy i grupowe rozmiary
- Wybór legendy na rzucie, przeciąganie w trybie Wybór, szerokość w jednostkach CAD, cofanie/ponawianie. W PDF kontrola granic strony; położenie zapisane w nakładce. PDF z ustawioną legendą zachowuje jedną wybraną stronę, legenda i symbole są wektorowe; tryb osobny nadal dostępny. DXF eksportuje legendę w zadanych współrzędnych na warstwie MARKNET_LEGENDA, bez maskowania podkładu.
- Zaznaczenie symboli przez Ctrl/Shift + klik, ramkę lub wszystkie (Ctrl+A, także ukryte). Jednolity rozmiar CAD lub procentowa zmiana rozmiarów; geometria tras i położenie urządzeń pozostają bez zmian. Całą operację można cofnąć.

## Własne kolory tras
- Wybór RGB przed rysowaniem trasy i dla zaznaczonej trasy; przywracanie domyślnego koloru typu przewodu, undo/redo dla zapisanych zmian. Stare projekty bez pola color zachowują domyślną kolorystykę.
- Kolor jest zapisywany w nakładce, PDF/druk, CSV (HEX) i DXF AC1018 (kolor True Color na encji linii/etykiety). Legenda rozróżnia trasę według typu i koloru; jej pozycja pozostaje bez zmian.

### Udostępnianie projektów
Właściciel (`marknet`, powiązany z niezmiennym ID konta) nadaje dostęp w »Dostęp do CAD«. Domyślnie brak uprawnień. Każdy projekt: brak / podgląd (w tym pobranie dokumentacji) / edycja (także zapis). Cofnięcie dostępu do modułu usuwa wszystkie przydziały danego użytkownika. Import i zarządzanie pozostają wyłącznie dla właściciela. Uprawnienia są sprawdzane przez API, a zapis dodatkowo wymaga aktualnego przydziału `edit`.
