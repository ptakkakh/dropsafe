<p align="center">
  <img src="docs/images/icon.svg" width="80" height="80" alt="Dropsafe">
</p>

<h1 align="center">Dropsafe</h1>

<p align="center">
  <b>English</b> ·
  <a href="README.pl.md">Polski</a>
</p>

<p align="center">
  <b>How much money do you want to carry on your phone?</b><br>
  Set a pocket limit. A keeper moves excess SPL tokens into your Solana vault. Your guardian has 72 hours to cancel a withdrawal.
</p>

<p align="center">
  <b>Live app: <a href="https://dropsafe-wallet.vercel.app">dropsafe-wallet.vercel.app</a></b> · <a href="https://dropsafe-wallet.vercel.app/demo">wallet-free demo</a>
</p>

<p align="center">
  <a href="https://dropsafe-wallet.vercel.app/demo"><b>Try the wallet-free demo</b></a> ·
  <a href="#how-coingecko-api-is-used"><b>CoinGecko data</b></a> ·
  <a href="#how-solana-is-used"><b>Solana program</b></a> ·
  <a href="#how-the-keeper-decides"><b>Decision rules</b></a> ·
  <a href="#run-it-locally"><b>Run it</b></a> ·
  <a href="#what-it-did-on-devnet"><b>Results</b></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/solana-devnet-ffcf19?style=for-the-badge&labelColor=191a16" alt="Solana devnet">
  <a href="https://www.coingecko.com/en/api/?utm_source=dropsafe&utm_medium=referral"><img src="https://img.shields.io/badge/data-CoinGecko%20API-ffcf19?style=for-the-badge&labelColor=191a16" alt="Data: CoinGecko API"></a>
  <img src="https://img.shields.io/badge/anchor-1.2-ffcf19?style=for-the-badge&labelColor=191a16" alt="Anchor 1.2">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-ffcf19?style=for-the-badge&labelColor=191a16" alt="License: MIT"></a>
</p>

<p align="center">
  <img src="docs/images/demo.webp" alt="An animated walkthrough of the Dropsafe simulation showing limits, vault and guardian cancellation" width="100%">
</p>

On devnet, the owner requested a withdrawal and a guardian cancelled it from a second wallet. **The tokens stayed in the vault.** We also tested the same program in LiteSVM without a veto. At 71:59:59 the program refused the withdrawal. One second later it paid the owner.

## What it looks like

<table>
  <tr>
    <td width="50%"><img src="docs/images/desktop.webp" alt="Dropsafe landing page with pocket and vault cards"></td>
    <td width="50%"><img src="docs/images/limits.webp" alt="Setting a pocket limit and guardian"></td>
  </tr>
  <tr>
    <td><b>Landing.</b> Start with a wallet or explore the demo.</td>
    <td><b>Your limit.</b> Choose a currency and guardian before activating protection.</td>
  </tr>
  <tr>
    <td><img src="docs/images/pocket.webp" alt="Pocket balances and test tokens on Solana Devnet"></td>
    <td><img src="docs/images/vault.webp" alt="Vault with a pending withdrawal and guardian link"></td>
  </tr>
  <tr>
    <td><b>Pocket.</b> See the spending limit and available test tokens.</td>
    <td><b>Vault.</b> Follow the withdrawal clock and share the guardian link.</td>
  </tr>
</table>

The Pocket and Vault screenshots show Devnet test tokens. The animation shows the wallet-free simulation.

## What it did on devnet

| Transaction | Signed by | What happened |
|---|---|---|
| [Create vault](https://explorer.solana.com/tx/52inpupTv1un9hhmKXDcHCxCb4AfJ36AH6pxzNpZSurdYjHm9AQvPMaMWFMqhgnc2tXzsYeUMPYM7M32Hx4j5k1X?cluster=devnet) | Owner | Created the vault and approved delegation for two test mints. |
| [Sweep excess](https://explorer.solana.com/tx/UMYqSTw86uQU9i5DKKPEmfhdhrjuCpwDGdDobZywBgA9AnnQ6gaXG3s4N6bEE4eqRyrAMwBs7n5GvMHq71eAmCc?cluster=devnet) | Keeper | Moved tokens from the pocket to the vault. |
| [Request withdrawal](https://explorer.solana.com/tx/29697ZFSjg2XAFBxCTu3SkcH2aqt4vzYEh4NiYDSFWo6VheAoCY5DnRjYLTpLN5rPHYTcNPYVY52E517AwwBEE92?cluster=devnet) | Owner | Started the 72-hour waiting period. |
| [Veto](https://explorer.solana.com/tx/2LSj7bF7Uw1njiaDP9Y4i541c7BzUoEs4n6wzo5fmQnSNaGRfoPUPN1qd2L3UVcPWUwenCEKh5WMnzZA2FaFHszN?cluster=devnet) | Guardian | Cancelled the withdrawal before payout. |

[Vault](https://explorer.solana.com/address/8WM7WbW21d7PqrMC9mNHXnJSKLTU21Sy8DVWUPa5fQJf?cluster=devnet) · [LiteSVM](chain/tests/clock.py) · [SHA-256](evidence/devnet.json)

## How it works

```mermaid
flowchart TD
  A([Connect a Devnet wallet]) --> B["Set a limit and guardian<br/>Approve the vault"]
  B --> C["Keeper checks balances and CoinGecko data"]
  C --> D{"Above the limit?"}
  D -->|No| E["Keep tokens in the pocket"]
  D -->|Yes| F["Move eligible excess to the vault"]
  F --> G["Owner requests a withdrawal"]
  G --> H{"Owner or guardian cancels?"}
  H -->|Yes| I([Tokens stay in the vault])
  H -->|No| J["Wait 72 hours and claim"]
  J --> K([Owner receives tokens and sweeps pause])
```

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

The [market client](packages/shared/src/market.ts) maps the test mints to real market data. The on-chain limit is a whole number of PLN. The UI converts other currencies using the SOL quotes, rounds down and shows the effective amount before signing. The wallet-free demo uses fixed prices.

## How Solana is used

Program [`CRuJfRMBgNwH1e6NeHY39me5Bg9mAB8L2ACtgc7E7EPs`](https://explorer.solana.com/address/CRuJfRMBgNwH1e6NeHY39me5Bg9mAB8L2ACtgc7E7EPs?cluster=devnet)

An Anchor program derives a PDA from the vault seed and owner public key. The owner selects a guardian and a keeper. The keeper calculates the PLN policy off-chain and can move approved tokens only from owner-controlled accounts into token accounts controlled by the PDA. The program enforces the destination and time lock. It does not independently verify CoinGecko prices or the off-chain calculation. A faulty keeper could lock more than intended. Neither the keeper nor guardian can redirect a withdrawal. The program is upgradeable and unaudited. Use only Devnet and disposable test wallets.

The [Anchor program](chain/programs/dropsafe/src/lib.rs) exposes eight instructions.

| Instruction | Who | What it can do |
|---|---|---|
| `init_vault`, `configure` | Owner | Create the vault, set a limit, pause or resume sweeps. |
| `sweep` | Keeper | Move approved SPL tokens into the owner's vault. |
| `request_withdrawal` | Owner | Start one withdrawal for a specific mint and amount. |
| `cancel_withdrawal` | Owner or guardian | Clear the request without transferring tokens. |
| `execute_withdrawal` | Any signer | After 72 hours, pay only the owner and pause sweeps. |
| `set_guardian`, `apply_guardian` | Owner | Propose a guardian and confirm the change after 72 hours. |

## How the keeper decides

The estimate caps a sale at the sum of pool reserves divided by 38, assuming symmetric pools and up to 5% slippage. It discounts the result by 2.5% and applies the honeypot and GT Score factor. SOL and USDC are counted at face value. A 24-hour volatility buffer based on hourly log returns prioritizes volatile exposure. Conservative mode uses full paper value. The worker skips sweeps when quotes fail. The simulation also includes an illustrative thinly traded token.

For example, the demo values 96,000 MEME at 0.10 PLN each. The displayed market value is **9,600 PLN**, but limited pool depth brings the estimated sale proceeds to **4,850 PLN** before the volatility buffer. See the [calculation](packages/shared/src/engine.ts) and [tests](packages/shared/test/core.test.mjs).

## Run it locally

<a id="demo"></a>

Use Node 26 and pnpm 11.5.1 from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm run dev:web
```

The app is live at [dropsafe-wallet.vercel.app](https://dropsafe-wallet.vercel.app). Open [/demo](https://dropsafe-wallet.vercel.app/demo) and select **Try demo**, or run it yourself and open [localhost on port 3180](http://127.0.0.1:3180). No keys, extension or SOL required. Choose a currency during onboarding. **Limits** lets you change it later. The interface and routes are in English.

For real Devnet transactions, follow the [local setup guide](deploy/README.md). Choose a detected Wallet Standard provider or **Local wallet**. The latter stores a non-exportable signing key in this browser. Clearing site data can erase access permanently.

<details>
<summary><b>Use Devnet with your own test wallets</b></summary>

Copy [`.env.example`](.env.example) to `.env.local`, configure the server and run `node scripts/keys.mjs`. Fund the keeper with test SOL, run `node --env-file=.env.local scripts/mints.mjs`, then run `pnpm run dev:worker` alongside the web app. Connect the owner and guardian in separate browser profiles.

</details>

### Tests

```sh
pnpm run typecheck
pnpm run verify
python -m pip install solders==0.29.0
python chain/tests/clock.py
pnpm run build
```

CI checks the [manifest](evidence/devnet.json), runs the TypeScript checks and unit tests and the local clock test, then builds the app. A version tag runs those checks again before publishing a [release](https://github.com/ptakkakh/dropsafe/releases) with a single evidence archive containing the program digest.

### Environment

| Variable | Meaning |
|---|---|
| `COINGECKO_API_KEY` | Server key for prices, pools and candles. |
| `CG_PRO` | Set to 1 for Pro or 0 for Demo. |
| `DEVNET_RPC` | Solana Devnet RPC with `getProgramAccounts` support. |

Keep `.local/` and `.env.local` private.

## Limitations

The ten-minute sale value is an estimate. Pool depth can change and a thief may transfer tokens before selling later. Native SOL is counted but cannot be swept by an SPL approval. Native SOL alone can exceed the limit. The limit covers the configured tokens only. A long coercion event can outlast the lock.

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
| [packages/shared/test/](packages/shared/test/) | Unit tests |
| [deploy/](deploy/) | Local Devnet and release instructions |

## License

[MIT](LICENSE). Built for the Solana × CoinGecko Consumer Apps competition on Superteam.

[Powered by CoinGecko API](https://www.coingecko.com/en/api/?utm_source=dropsafe&utm_medium=referral). Dropsafe is independent of CoinGecko. Wallet icon licenses are in [apps/web/public](apps/web/public/).
