<p align="center">
  <img src="docs/images/icon.svg" width="80" height="80" alt="Dropsafe">
</p>

<h1 align="center">Dropsafe</h1>

<p align="center">
  <a href="README.md">English</a> ·
  <b>Polski</b>
</p>

<p align="center">
  <b>Ile pieniędzy chcesz mieć pod ręką w telefonie?</b><br>
  Wybierasz limit. Keeper przenosi nadwyżkę tokenów SPL do Twojego sejfu na Solanie. Masz 72 godziny, żeby zaufana osoba mogła anulować wypłatę.
</p>

<p align="center">
  <b>Działająca aplikacja: <a href="https://dropsafe-wallet.vercel.app">dropsafe-wallet.vercel.app</a></b> · <a href="https://dropsafe-wallet.vercel.app/demo">demo bez portfela</a>
</p>

<p align="center">
  <a href="https://dropsafe-wallet.vercel.app/demo"><b>Demo bez portfela</b></a> ·
  <a href="#jak-używamy-coingecko-api"><b>Dane CoinGecko</b></a> ·
  <a href="#jak-używamy-solany"><b>Program na Solanie</b></a> ·
  <a href="#jak-decyduje-keeper"><b>Reguły decyzji</b></a> ·
  <a href="#uruchomienie"><b>Uruchomienie</b></a> ·
  <a href="#co-zrobił-na-devnecie"><b>Wyniki</b></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/solana-devnet-ffcf19?style=for-the-badge&labelColor=191a16" alt="Solana devnet">
  <a href="https://www.coingecko.com/en/api/?utm_source=dropsafe&utm_medium=referral"><img src="https://img.shields.io/badge/dane-CoinGecko%20API-ffcf19?style=for-the-badge&labelColor=191a16" alt="Dane: CoinGecko API"></a>
  <img src="https://img.shields.io/badge/anchor-1.2-ffcf19?style=for-the-badge&labelColor=191a16" alt="Anchor 1.2">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licencja-MIT-ffcf19?style=for-the-badge&labelColor=191a16" alt="Licencja MIT"></a>
</p>

<p align="center">
  <img src="docs/images/demo.webp" alt="Animowany pokaz symulacji Dropsafe z limitem, sejfem i anulowaniem wypłaty" width="100%">
</p>

Właściciel zlecił wypłatę na devnecie. Opiekun anulował ją z drugiego portfela. **Tokeny zostały w sejfie.** Test tego samego programu w LiteSVM pokazuje, co się dzieje bez weta. Po 71:59:59 wypłata jest zablokowana. Sekundę później środki wracają do właściciela.

## Jak to wygląda

<table>
  <tr>
    <td width="50%"><img src="docs/images/desktop.webp" alt="Strona główna Dropsafe z kartami Pocket i Vault"></td>
    <td width="50%"><img src="docs/images/limits.webp" alt="Ustawianie limitu i opiekuna"></td>
  </tr>
  <tr>
    <td><b>Strona główna.</b> Podłącz portfel lub wypróbuj demo.</td>
    <td><b>Twój limit.</b> Wybierz walutę i opiekuna przed włączeniem ochrony.</td>
  </tr>
  <tr>
    <td><img src="docs/images/pocket.webp" alt="Saldo portfela i tokeny testowe na Solana Devnet"></td>
    <td><img src="docs/images/vault.webp" alt="Sejf z oczekującą wypłatą i linkiem dla opiekuna"></td>
  </tr>
  <tr>
    <td><b>Pocket.</b> Sprawdź limit i dostępne tokeny testowe.</td>
    <td><b>Vault.</b> Śledź czas do wypłaty i udostępnij link opiekunowi.</td>
  </tr>
</table>

Zrzuty Pocket i Vault pokazują testowe tokeny Devnet. Animacja pokazuje symulację dostępną bez portfela.

## Co zrobił na devnecie

| Transakcja | Kto podpisał | Wynik |
|---|---|---|
| [Utworzenie sejfu](https://explorer.solana.com/tx/52inpupTv1un9hhmKXDcHCxCb4AfJ36AH6pxzNpZSurdYjHm9AQvPMaMWFMqhgnc2tXzsYeUMPYM7M32Hx4j5k1X?cluster=devnet) | Właściciel | Powstał sejf i uprawnienia SPL dla dwóch tokenów. |
| [Transfer nadwyżki](https://explorer.solana.com/tx/UMYqSTw86uQU9i5DKKPEmfhdhrjuCpwDGdDobZywBgA9AnnQ6gaXG3s4N6bEE4eqRyrAMwBs7n5GvMHq71eAmCc?cluster=devnet) | Keeper | Nadwyżka trafiła na konto tokenów sejfu. |
| [Wniosek o wypłatę](https://explorer.solana.com/tx/29697ZFSjg2XAFBxCTu3SkcH2aqt4vzYEh4NiYDSFWo6VheAoCY5DnRjYLTpLN5rPHYTcNPYVY52E517AwwBEE92?cluster=devnet) | Właściciel | Rozpoczęło się 72-godzinne oczekiwanie. |
| [Weto](https://explorer.solana.com/tx/2LSj7bF7Uw1njiaDP9Y4i541c7BzUoEs4n6wzo5fmQnSNaGRfoPUPN1qd2L3UVcPWUwenCEKh5WMnzZA2FaFHszN?cluster=devnet) | Opiekun | Wypłata została anulowana. |

[Sejf](https://explorer.solana.com/address/8WM7WbW21d7PqrMC9mNHXnJSKLTU21Sy8DVWUPa5fQJf?cluster=devnet) · [LiteSVM](chain/tests/clock.py) · [SHA-256](evidence/devnet.json)

## Jak to działa

```mermaid
flowchart TD
  A([Podłącz portfel na devnecie]) --> B["Wybierz limit i opiekuna<br/>Zatwierdź dostęp sejfu"]
  B --> C["Keeper sprawdza saldo i dane CoinGecko"]
  C --> D{"Powyżej limitu?"}
  D -->|Nie| E["Tokeny zostają w portfelu"]
  D -->|Tak| F["Przenieś nadwyżkę do sejfu"]
  F --> G["Właściciel zleca wypłatę"]
  G --> H{"Właściciel lub opiekun anuluje?"}
  H -->|Tak| I([Tokeny zostają w sejfie])
  H -->|Nie| J["Odczekaj 72 godziny i odbierz środki"]
  J --> K([Środki wracają do właściciela, keeper wstrzymuje transfery])
```

1. **Pocket.** Wybierasz walutę, ustawiasz limit, podajesz adres opiekuna i zatwierdzasz uprawnienia do dwóch testowych tokenów SPL.
2. **Vault.** Keeper co minutę sprawdza saldo. Nadwyżka może trafić wyłącznie do Twojego sejfu.
3. **Withdraw.** Zlecasz wypłatę salda jednego tokena. Opiekun otwiera link z drugiego portfela i może anulować wypłatę. Nie może przejąć tokenów.
4. **Claim.** Po 72 godzinach odbierasz środki na konto właściciela. Wypłata wstrzymuje automatyczne transfery. Zmiana opiekuna również wymaga 72 godzin.

## Jak używamy CoinGecko API

| Źródło | Odświeżanie | Zastosowanie |
|---|---|---|
| `/simple/price` | co minutę | Kursy SOL, USDC i BONK w PLN, USD, EUR i GBP |
| Pule na Solanie | co 3 minuty | Szacunek wartości BONK możliwej do szybkiej sprzedaży |
| Informacje o tokenie | co godzinę | Flaga honeypot i GT Score |
| Świece godzinowe | co godzinę | Zmienność dobowa na podstawie maksymalnie 168 świec |

[Moduł wyceny](packages/shared/src/market.ts) przypisuje testowym tokenom rzeczywiste ceny rynkowe. Program zapisuje limit w pełnych złotych. Aplikacja przelicza pozostałe waluty według kursów SOL, zaokrągla w dół i pokazuje ostateczny limit przed podpisaniem transakcji. Demo używa stałych kursów.

## Jak używamy Solany

Adres programu [`CRuJfRMBgNwH1e6NeHY39me5Bg9mAB8L2ACtgc7E7EPs`](https://explorer.solana.com/address/CRuJfRMBgNwH1e6NeHY39me5Bg9mAB8L2ACtgc7E7EPs?cluster=devnet)

Program Anchor wyprowadza adres sejfu z klucza właściciela. Sprawdza miejsce docelowe transferu i czas blokady. Keeper oblicza nadwyżkę poza łańcuchem. Program nie weryfikuje cen ani wyliczonej kwoty, więc błąd keepera może zablokować więcej tokenów, niż planowano. Program można aktualizować i nie przeszedł audytu.

[Program Anchor](chain/programs/dropsafe/src/lib.rs) udostępnia osiem instrukcji.

| Instrukcja | Kto | Co może zrobić |
|---|---|---|
| `init_vault`, `configure` | Właściciel | Utworzyć sejf, zmienić limit, wstrzymać lub wznowić transfery. |
| `sweep` | Keeper | Przenieść tokeny SPL do sejfu właściciela. |
| `request_withdrawal` | Właściciel | Zlecić jedną wypłatę dla wybranego tokena i kwoty. |
| `cancel_withdrawal` | Właściciel lub opiekun | Anulować wniosek bez transferu środków. |
| `execute_withdrawal` | Dowolny podpisujący | Po 72 godzinach wypłacić środki wyłącznie właścicielowi i wstrzymać transfery. |
| `set_guardian`, `apply_guardian` | Właściciel | Zaproponować opiekuna i zatwierdzić zmianę po 72 godzinach. |

## Jak decyduje keeper

SOL i USDC liczą się według kursu. Dla BONK model ogranicza wartość sprzedaży do 1/38 sumy rezerw pul, zakładając symetryczne pule i poślizg do 5%. Następnie odejmuje 2,5%, uwzględnia GT Score i flagę honeypot oraz dodaje bufor zmienności. Tryb ostrożny bierze pod uwagę pełną wartość rynkową. Gdy brakuje wyceny, keeper pomija transfer.

W demie 96 000 MEME po 0,10 zł daje **9 600 zł**. Ze względu na płynność puli szacowana wartość szybkiej sprzedaży przed doliczeniem bufora wynosi **4 850 zł**. Zobacz [obliczenia](packages/shared/src/engine.ts) i [testy](packages/shared/test/core.test.mjs).

## Uruchomienie

<a id="demo"></a>

W katalogu głównym projektu użyj Node 26 i pnpm 11.5.1.

```sh
pnpm install --frozen-lockfile
pnpm run dev:web
```

Aplikacja działa pod adresem [dropsafe-wallet.vercel.app](https://dropsafe-wallet.vercel.app). Otwórz [/demo](https://dropsafe-wallet.vercel.app/demo) i wybierz **Try demo** albo uruchom ją lokalnie i otwórz [port 3180](http://127.0.0.1:3180). Demo działa bez portfela, SOL i kluczy API. Walutę wybierzesz podczas wprowadzenia lub później w **Limits**. Interfejs i adresy stron są po angielsku.

Do transakcji na Devnecie skorzystaj z [instrukcji konfiguracji](deploy/README.md). Podłącz wykryty portfel zgodny z Wallet Standard albo wybierz **Local wallet**. Klucza lokalnego portfela nie można wyeksportować. Wyczyszczenie danych strony może trwale usunąć dostęp.

<details>
<summary><b>Devnet z własnymi portfelami testowymi</b></summary>

Skopiuj [`.env.example`](.env.example) do `.env.local`, skonfiguruj serwer i uruchom `node scripts/keys.mjs`. Zasil keepera testowym SOL, uruchom `node --env-file=.env.local scripts/mints.mjs`, a potem `pnpm run dev:worker` obok aplikacji. Użyj osobnych profili przeglądarki dla właściciela i opiekuna.

</details>

### Testy

```sh
pnpm run typecheck
pnpm run verify
python -m pip install solders==0.29.0
python chain/tests/clock.py
pnpm run build
```

CI sprawdza [manifest](evidence/devnet.json), uruchamia kontrolę typów i testy jednostkowe i test zegara, a następnie buduje aplikację. Tag wersji uruchamia te kontrole ponownie przed publikacją [wydania](https://github.com/ptakkakh/dropsafe/releases) z archiwum zawierającym sumę kontrolną programu.

### Konfiguracja

| Zmienna | Znaczenie |
|---|---|
| `COINGECKO_API_KEY` | Serwerowy klucz do cen, pul i świec. |
| `CG_PRO` | Ustaw 1 dla klucza Pro lub 0 dla Demo. |
| `DEVNET_RPC` | Adres RPC Solana Devnet z obsługą `getProgramAccounts`. |

Klucze z `.local/` i plik `.env.local` pozostają na Twoim komputerze.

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
| [packages/shared/test/](packages/shared/test/) | Testy jednostkowe |
| [deploy/](deploy/) | Konfiguracja lokalna i wydania |

## Licencja

[MIT](LICENSE). Projekt na konkurs Solana × CoinGecko Consumer Apps na Superteam.

[Dane z CoinGecko API](https://www.coingecko.com/en/api/?utm_source=dropsafe&utm_medium=referral). Dropsafe jest niezależny od CoinGecko. Licencje ikon portfeli są w [apps/web/public](apps/web/public/).
