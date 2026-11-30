# Livetitles — instrukcja dla obsługi

Jedna strona dla osoby obsługującej laptopa. Zamień `<adres>` na swój adres (np. `livetitles.example.workers.dev`).

**Adresy**
- Panel prowadzącego: `https://<adres>/presenter` (PIN od organizatora)
- Uczestnicy: kod QR na `https://<adres>/qr` (albo krótki adres pod kodem)

## Przed wydarzeniem (raz na laptopie)
1. Zainstaluj aplikację nakładki **Livetitles**. Pierwsze uruchomienie jest blokowane (aplikacja bez podpisu): Windows → *Więcej informacji → Uruchom mimo to*; Mac → *Ustawienia systemowe → Prywatność i ochrona → Otwórz mimo to*.
2. W aplikacji wybierz **ekran projektora** → **Lock**. Aplikacja zapamięta ekran.
3. Otwórz panel prowadzącego w **Google Chrome**, wpisz PIN (zapamięta się w tej przeglądarce).
4. **Settings**: nazwa wydarzenia; nazwy produktów i marek w *Words to recognize*; znane błędy tłumaczenia w *Subtitle corrections* (`źle => dobrze`).

## Uruchomienie (ok. 3 minuty)
1. Laptop **podłączony do zasilania**, internet działa, usypianie i wygaszacz wyłączone, tryb „Nie przeszkadzać” włączony.
2. Mikrofon włączony i naładowany — podłącz go **przed** otwarciem panelu.
3. Panel: *Speaker speaks*, *Subtitles in*, *Engine: Azure*, *Microphone* → **Start captions** → status **● Live**. Mów — tekst pojawia się w podglądzie.
4. Uruchom aplikację nakładki (napisy pojawią się na projektorze).
5. Przed prezentacją pokaż na projektorze stronę z kodem QR.
6. PowerPoint: **wyłącz jego własne napisy** (Pokaz slajdów → Napisy).

Nie zamykaj karty panelu. W przerwach **Stop**, po przerwie **Start**. *Clear screens* czyści napisy na telefonach i projektorze.

## Gdy coś przestanie działać — po kolei
1. **Brak tekstu w podglądzie:** sprawdź mikrofon (właściwy wybrany, naładowany). Status „reconnecting” → poczekaj 10 s. Potem **Stop → Start**. Dalej nic: odśwież stronę (F5) → Start.
2. **„Azure refused…” albo ciągle „reconnecting”:** zmień *Engine* na **Chrome built-in** → Start. Gorsza jakość, ale działa. Daj znać organizatorowi.
3. **Podgląd działa, telefony nie:** odśwież stronę na telefonie; sprawdź internet (najpewniej dane komórkowe).
4. **Brak napisów na projektorze:** `Ctrl+Shift+H` (pokaż/ukryj). Zły ekran: `Ctrl+Shift+O` → wybierz ekran → Lock. Dalej nic: ikona aplikacji przy zegarze → Quit i uruchom ponownie.
5. **Aplikacja w ogóle nie działa:** panel → **Black bar** → przeciągnij czarne okno na projektor i rozciągnij wzdłuż dołu ekranu.
6. **Wszystko zawiodło:** włącz z powrotem napisy PowerPointa (tylko na ekranie, bez telefonów).
