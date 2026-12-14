<p align="center">
  <img src="apps/web/app/icon.svg" width="80" height="80" alt="Dropsafe">
</p>

<h1 align="center">Dropsafe</h1>

<p align="center"><a href="README.md">English</a> · <b>Polski</b></p>

<p align="center">
  <b>Ile pieniędzy chcesz mieć pod ręką w telefonie?</b><br>
  Wybierasz limit. Keeper przenosi nadwyżkę tokenów SPL do Twojego sejfu na Solanie. Masz 72 godziny, żeby zaufana osoba mogła anulować wypłatę.
</p>

<p align="center">
  <a href="#uruchom-lokalnie"><b>Uruchom demo</b></a> ·
  <a href="#wyniki-na-devnecie"><b>Wyniki</b></a> ·
  <a href="#dane-z-coingecko"><b>CoinGecko</b></a> ·
  <a href="#program-solana"><b>Solana</b></a> ·
  <a href="#jak-keeper-wybiera-tokeny"><b>Reguły</b></a>
</p>

<p align="center">
  <a href="https://explorer.solana.com/address/CRuJfRMBgNwH1e6NeHY39me5Bg9mAB8L2ACtgc7E7EPs?cluster=devnet"><img src="https://img.shields.io/badge/Solana-Devnet-ffcf19?style=for-the-badge&labelColor=191a16" alt="Solana Devnet"></a>
  <a href="https://www.coingecko.com/en/api/?utm_source=dropsafe&amp;utm_medium=referral"><img src="https://img.shields.io/badge/Data-CoinGecko%20API-ffcf19?style=for-the-badge&labelColor=191a16" alt="CoinGecko API"></a>
  <img src="https://img.shields.io/badge/Anchor-1.2-ffcf19?style=for-the-badge&labelColor=191a16" alt="Anchor 1.2">
  <a href="https://github.com/ptakkakh/dropsafe/actions/workflows/ci.yml"><img src="https://github.com/ptakkakh/dropsafe/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
</p>

Ktoś zmusza Cię do odblokowania telefonu. Ile może zabrać w ciągu kilku minut? W Dropsafe z góry wybierasz, jaka część portfela ma zostać dostępna od ręki. Na wypłatę reszty trzeba poczekać trzy dni.

## Wyniki na Devnecie

Właściciel utworzył [sejf](https://explorer.solana.com/address/8WM7WbW21d7PqrMC9mNHXnJSKLTU21Sy8DVWUPa5fQJf?cluster=devnet), keeper przeniósł do niego tokeny, a opiekun z drugiego portfela zatrzymał wypłatę. Każdy krok można sprawdzić w Solana Explorer.

1. [Utworzenie sejfu i zgody SPL](https://explorer.solana.com/tx/52inpupTv1un9hhmKXDcHCxCb4AfJ36AH6pxzNpZSurdYjHm9AQvPMaMWFMqhgnc2tXzsYeUMPYM7M32Hx4j5k1X?cluster=devnet)
2. [Przeniesienie nadwyżki](https://explorer.solana.com/tx/UMYqSTw86uQU9i5DKKPEmfhdhrjuCpwDGdDobZywBgA9AnnQ6gaXG3s4N6bEE4eqRyrAMwBs7n5GvMHq71eAmCc?cluster=devnet)
3. [Wniosek o wypłatę](https://explorer.solana.com/tx/29697ZFSjg2XAFBxCTu3SkcH2aqt4vzYEh4NiYDSFWo6VheAoCY5DnRjYLTpLN5rPHYTcNPYVY52E517AwwBEE92?cluster=devnet)
4. [Weto opiekuna](https://explorer.solana.com/tx/2LSj7bF7Uw1njiaDP9Y4i541c7BzUoEs4n6wzo5fmQnSNaGRfoPUPN1qd2L3UVcPWUwenCEKh5WMnzZA2FaFHszN?cluster=devnet)

[Test zegara](scripts/clock.py) uruchamia program w LiteSVM. Odrzuca próbę transferu przez nieuprawnionego keepera i wypłatę po **71:59:59**. Dokładnie po **72:00:00** środki trafiają do właściciela. Zegar przyspieszamy tylko w symulacji.

## Jak to działa

1. **Pocket.** Wybierasz walutę, ustawiasz limit, podajesz adres opiekuna i zatwierdzasz uprawnienia do dwóch testowych tokenów SPL.
2. **Vault.** Keeper co minutę sprawdza saldo. Nadwyżka może trafić wyłącznie do Twojego sejfu.
3. **Withdraw.** Zlecasz wypłatę salda jednego tokena. Opiekun otwiera link z drugiego portfela i może anulować wypłatę. Nie może przejąć tokenów.
4. **Claim.** Po 72 godzinach odbierasz środki na konto właściciela. Wypłata wstrzymuje automatyczne transfery. Zmiana opiekuna również wymaga 72 godzin.

## Dane z CoinGecko

| Źródło | Odświeżanie | Zastosowanie |
|---|---|---|
| `/simple/price` | co minutę | Kursy SOL, USDC i BONK w PLN, USD, EUR i GBP |
| Pule na Solanie | co 3 minuty | Szacunek wartości BONK możliwej do szybkiej sprzedaży |
| Informacje o tokenie | co godzinę | Flaga honeypot i GT Score |
| Świece godzinowe | co godzinę | Zmienność dobowa na podstawie maksymalnie 168 świec |

[Moduł wyceny](packages/shared/market.mjs) przypisuje testowym tokenom rzeczywiste ceny rynkowe. Program zapisuje limit w pełnych złotych. Aplikacja przelicza pozostałe waluty według kursów SOL, zaokrągla w dół i pokazuje ostateczny limit przed podpisaniem transakcji. Demo używa stałych kursów.

## Program Solana

Adres programu [`CRuJfRMBgNwH1e6NeHY39me5Bg9mAB8L2ACtgc7E7EPs`](https://explorer.solana.com/address/CRuJfRMBgNwH1e6NeHY39me5Bg9mAB8L2ACtgc7E7EPs?cluster=devnet)

Program Anchor wyprowadza adres sejfu z klucza właściciela. Sprawdza miejsce docelowe transferu i czas blokady. Keeper oblicza nadwyżkę poza łańcuchem. Program nie weryfikuje cen ani wyliczonej kwoty, więc błąd keepera może zablokować więcej tokenów, niż planowano. Program można aktualizować i nie przeszedł audytu.

## Jak keeper wybiera tokeny

SOL i USDC liczą się według kursu. Dla BONK model ogranicza wartość sprzedaży do 1/38 sumy rezerw pul, zakładając symetryczne pule i poślizg do 5%. Następnie odejmuje 2,5%, uwzględnia GT Score i flagę honeypot oraz dodaje bufor zmienności. Tryb ostrożny bierze pod uwagę pełną wartość rynkową. Gdy brakuje wyceny, keeper pomija transfer.

W demie 96 000 MEME po 0,10 zł daje **9 600 zł**. Ze względu na płynność puli szacowana wartość szybkiej sprzedaży przed doliczeniem bufora wynosi **4 850 zł**. Zobacz [obliczenia](packages/shared/engine.mjs) i [testy](tests/core.test.mjs).

## Uruchom lokalnie

W katalogu głównym projektu użyj Node 26 i npm.

```sh
npm ci
npm run dev
```

Otwórz [aplikację na porcie 3180](http://127.0.0.1:3180) i wybierz **Try demo**. Demo działa bez portfela, SOL i kluczy API. Walutę wybierzesz podczas wprowadzenia lub później w **Limits**. Interfejs i adresy stron są po angielsku.

Do transakcji na Devnecie skorzystaj z [instrukcji konfiguracji](deploy/README.md). Podłącz wykryty portfel zgodny z Wallet Standard albo wybierz **Local wallet**. Klucza lokalnego portfela nie można wyeksportować. Wyczyszczenie danych strony może trwale usunąć dostęp.

### Testy

```sh
npm run verify
python -m pip install solders==0.29.0
python scripts/clock.py
npm run build
```

CI sprawdza [manifest](evidence/devnet.json), uruchamia testy JavaScript i test zegara, a następnie buduje aplikację. Tag wersji uruchamia te kontrole ponownie przed publikacją [wydania](https://github.com/ptakkakh/dropsafe/releases) z archiwum i sumą kontrolną.

### Konfiguracja

Skopiuj [`.env.example`](.env.example) do `.env.local`. Ustaw `COINGECKO_API_KEY`, `CG_PRO` i `DEVNET_RPC`. Polecenie `node scripts/keys.mjs` zapisuje klucze w `.local/`. Nie publikuj pliku konfiguracyjnego ani kluczy.

## Ograniczenia

Wycena szybkiej sprzedaży jest szacunkiem. Płynność może się zmienić, a tokeny można sprzedać później. SOL wlicza się do limitu, ale zgoda SPL nie pozwala go przenieść. Samo saldo SOL może przekroczyć limit. Blokada nie wystarczy, jeśli wymuszenie trwa dłużej niż 72 godziny.

Keeper wymaga stałego połączenia. Opiekun dostaje informację w aplikacji lub przez udostępniony link. Część zależności bibliotek Solany ma znane ostrzeżenia bezpieczeństwa. Korzystaj wyłącznie z testowych portfeli na Devnecie.

## Repozytorium

| Katalog | Zawartość |
|---|---|
| [chain/](chain/) | Kod Anchor i program wdrożony na Devnecie |
| [packages/shared/](packages/shared/) | Wycena, waluty, wykrywanie portfeli i klient Solany |
| [apps/worker/](apps/worker/) | Keeper |
| [apps/web/](apps/web/) | Interfejs Next.js i API Devnet |
| [evidence/](evidence/) | Transakcje i suma kontrolna programu |
| [scripts/](scripts/) | Konfiguracja i testy integracyjne |
| [tests/](tests/) | Testy jednostkowe |
| [deploy/](deploy/) | Konfiguracja lokalna i wydania |

## Źródła

[Dane z CoinGecko API](https://www.coingecko.com/en/api/?utm_source=dropsafe&utm_medium=referral). Dropsafe jest niezależny od CoinGecko. Licencje ikon portfeli są w [apps/web/public](apps/web/public/).
