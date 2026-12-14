<p align="center">
  <img src="apps/web/app/icon.svg" width="80" height="80" alt="Dropsafe">
</p>

<h1 align="center">Dropsafe</h1>

<p align="center"><b>English</b> · <a href="README.pl.md">Polski</a></p>

<p align="center">
  <b>How much money do you want to carry on your phone?</b><br>
  Set a pocket limit. A keeper moves excess SPL tokens into your Solana vault. Your guardian has 72 hours to cancel a withdrawal.
</p>

<p align="center">
  <a href="#run-it-locally"><b>Try the demo</b></a> ·
  <a href="#what-it-did-on-devnet"><b>Results</b></a> ·
  <a href="#how-coingecko-api-is-used"><b>CoinGecko data</b></a> ·
  <a href="#how-solana-is-used"><b>Solana program</b></a> ·
  <a href="#how-the-keeper-decides"><b>Sweep rules</b></a>
</p>

<p align="center">
  <a href="https://explorer.solana.com/address/CRuJfRMBgNwH1e6NeHY39me5Bg9mAB8L2ACtgc7E7EPs?cluster=devnet"><img src="https://img.shields.io/badge/Solana-Devnet-ffcf19?style=for-the-badge&labelColor=191a16" alt="Solana Devnet"></a>
  <a href="https://www.coingecko.com/en/api/?utm_source=dropsafe&amp;utm_medium=referral"><img src="https://img.shields.io/badge/Data-CoinGecko%20API-ffcf19?style=for-the-badge&labelColor=191a16" alt="CoinGecko API"></a>
  <img src="https://img.shields.io/badge/Anchor-1.2-ffcf19?style=for-the-badge&labelColor=191a16" alt="Anchor 1.2">
  <a href="https://github.com/ptakkakh/dropsafe/actions/workflows/ci.yml"><img src="https://github.com/ptakkakh/dropsafe/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
</p>

If someone gets access to your unlocked phone, they can use the wallet on it. Dropsafe lets you decide in advance how much of your supported portfolio to leave there. Recovering funds from the vault takes a separate request and a three-day wait.

## What it did on Devnet

An owner created a [vault](https://explorer.solana.com/address/8WM7WbW21d7PqrMC9mNHXnJSKLTU21Sy8DVWUPa5fQJf?cluster=devnet), the keeper moved tokens into it, and a second wallet stopped a pending withdrawal. Follow each transaction in Solana Explorer.

1. [Create the vault and approve SPL delegation](https://explorer.solana.com/tx/52inpupTv1un9hhmKXDcHCxCb4AfJ36AH6pxzNpZSurdYjHm9AQvPMaMWFMqhgnc2tXzsYeUMPYM7M32Hx4j5k1X?cluster=devnet)
2. [Move the excess](https://explorer.solana.com/tx/UMYqSTw86uQU9i5DKKPEmfhdhrjuCpwDGdDobZywBgA9AnnQ6gaXG3s4N6bEE4eqRyrAMwBs7n5GvMHq71eAmCc?cluster=devnet)
3. [Request a withdrawal](https://explorer.solana.com/tx/29697ZFSjg2XAFBxCTu3SkcH2aqt4vzYEh4NiYDSFWo6VheAoCY5DnRjYLTpLN5rPHYTcNPYVY52E517AwwBEE92?cluster=devnet)
4. [Guardian veto](https://explorer.solana.com/tx/2LSj7bF7Uw1njiaDP9Y4i541c7BzUoEs4n6wzo5fmQnSNaGRfoPUPN1qd2L3UVcPWUwenCEKh5WMnzZA2FaFHszN?cluster=devnet)

The [offline clock test](scripts/clock.py) runs the packaged program in LiteSVM. It rejects an unauthorized keeper, blocks payment at **71:59:59** and pays the owner at **72:00:00**. Only the simulator advances time.

## How it works

1. **Pocket.** Pick a currency, set a spending limit and designate a guardian. Approve the vault for the two test mints.
2. **Vault.** The keeper checks the portfolio every minute. It can move approved tokens only to your vault.
3. **Withdrawal.** Request one token balance. Send the guardian link to the second wallet. The guardian can veto a request but cannot collect the funds.
4. **Claim.** After 72 hours, claim the balance back to the owner account. Payout pauses sweeps. Replacing the guardian also takes 72 hours.

## How CoinGecko API is used

| Input | Refresh | Use |
|---|---|---|
| `/simple/price` | 60 seconds | SOL, USDC and BONK prices in PLN, USD, EUR and GBP |
| Solana token pools | 3 minutes | Estimate how much BONK the available reserves could absorb |
| Token info | 1 hour | Check honeypot status and GT Score |
| Hourly pool candles | 1 hour | Estimate daily volatility from up to 168 hourly candles |

The [market client](packages/shared/market.mjs) maps the test mints to real market data. The on-chain limit is a whole number of PLN. The UI converts other currencies using the SOL quotes, rounds down and shows the effective amount before signing. The wallet-free demo uses fixed prices.

## How Solana is used

Program [`CRuJfRMBgNwH1e6NeHY39me5Bg9mAB8L2ACtgc7E7EPs`](https://explorer.solana.com/address/CRuJfRMBgNwH1e6NeHY39me5Bg9mAB8L2ACtgc7E7EPs?cluster=devnet)

An Anchor program derives a PDA from the vault seed and owner public key. The owner selects a guardian and a keeper. The keeper calculates the PLN policy off-chain and can move approved tokens only from owner-controlled accounts into token accounts controlled by the PDA. The program enforces the destination and time lock. It does not independently verify CoinGecko prices or the off-chain calculation. A faulty keeper could lock more than intended. Neither the keeper nor guardian can redirect a withdrawal. The program is upgradeable and unaudited. Use only Devnet and disposable test wallets.

## How the keeper decides

The estimate caps a sale at the sum of pool reserves divided by 38, assuming symmetric pools and up to 5% slippage. It discounts the result by 2.5% and applies the honeypot and GT Score factor. SOL and USDC are counted at face value. A 24-hour volatility buffer based on hourly log returns prioritizes volatile exposure. Conservative mode uses full paper value. The worker skips sweeps when quotes fail. The simulation also includes an illustrative thinly traded token.

For example, the demo values 96,000 MEME at 0.10 PLN each. The displayed market value is **9,600 PLN**, but limited pool depth brings the estimated sale proceeds to **4,850 PLN** before the volatility buffer. See the [calculation](packages/shared/engine.mjs) and [tests](tests/core.test.mjs).

## Run it locally

Use Node 26 and npm from the repository root.

```sh
npm ci
npm run dev
```

Open [localhost on port 3180](http://127.0.0.1:3180) and select **Try demo**. No keys, extension or SOL required. Choose a currency during onboarding. **Limits** lets you change it later. The interface and routes are in English.

For real Devnet transactions, follow the [local setup guide](deploy/README.md). Choose a detected Wallet Standard provider or **Local wallet**. The latter stores a non-exportable signing key in this browser. Clearing site data can erase access permanently.

### Tests

```sh
npm run verify
python -m pip install solders==0.29.0
python scripts/clock.py
npm run build
```

CI checks the [manifest](evidence/devnet.json), runs the JavaScript tests and the local clock test, then builds the app. A version tag runs those checks again before publishing a [release](https://github.com/ptakkakh/dropsafe/releases) with the evidence archive and checksum.

### Environment

Copy [`.env.example`](.env.example) to `.env.local` for Devnet. Set `COINGECKO_API_KEY`, `CG_PRO` and `DEVNET_RPC`. Keys generated by `node scripts/keys.mjs` stay in `.local/`. Keep both paths private.

## Limitations

The ten-minute figure is an estimate. Pool depth can change and a thief may transfer tokens before selling later. Native SOL is counted but cannot be swept by an SPL approval. Native SOL alone can exceed the limit. The limit covers the configured tokens only. A long coercion event can outlast the lock.

The keeper must stay online. Guardian alerts rely on the app or a shared link. The local server has no external push service. Transitive dependency advisories remain in the Solana JavaScript stack. Use disposable Devnet accounts only.

## Repository

| Path | Contents |
|---|---|
| [chain/](chain/) | Anchor source and the Devnet program binary |
| [packages/shared/](packages/shared/) | Valuation, wallet discovery, currency conversion and Solana client |
| [apps/worker/](apps/worker/) | Keeper service |
| [apps/web/](apps/web/) | Next.js interface and Devnet API |
| [evidence/](evidence/) | Transaction references and binary digest |
| [scripts/](scripts/) | Setup, offline verification and browser checks |
| [tests/](tests/) | Unit tests |
| [deploy/](deploy/) | Local Devnet and release instructions |

## Credits

[Powered by CoinGecko API](https://www.coingecko.com/en/api/?utm_source=dropsafe&utm_medium=referral). Dropsafe is independent of CoinGecko. Wallet icon licenses are in [apps/web/public](apps/web/public/).
