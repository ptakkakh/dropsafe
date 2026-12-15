# Local Devnet setup

Run all commands from the repository root with Node 26 and pnpm 11.5.1. Start with `pnpm install --frozen-lockfile`. Use disposable Devnet keys and keep the server bound to localhost. The mint endpoint is for a local test environment.

1. Copy `.env.example` to `.env.local`. Supply a CoinGecko key with access to Solana pool data, token info and hourly OHLCV. Set CG_PRO=1 for a Pro API key. Use a Devnet RPC with getProgramAccounts support. Keep secrets server-side.
2. Run `node scripts/keys.mjs` once. The script generates independent keypairs and a local mint map in the ignored .local directory. Fund the printed keeper with about 0.1 test SOL from the [Devnet faucet](https://faucet.solana.com/). Never supply a seed phrase to this app.
3. Run `node --env-file=.env.local scripts/mints.mjs` to create two six-decimal test mints. The already deployed program accepts an independent keeper for each new wallet. Use a fresh owner account. Do not mix mint configurations on a wallet that already has a vault.
4. Stop the development server before running `pnpm run build` then `pnpm run local`. This starts both the production server on localhost port 3180 and the keeper. Alternatively run `pnpm run dev:worker` alongside the dev server. The background worker needs to remain running.
5. Connect a detected wallet set to Devnet or select **Local wallet**. Use separate funded owner and guardian addresses. Allow about 0.05 test SOL for the owner and 0.01 for the guardian. **Get test tokens** issues 250 test USDC and 500 million test BONK. These assets have no monetary value.
6. Select **Set limit**, choose a limit (for example 500 in PLN) and enter the guardian public key. Inspect the transaction and sign. It creates the vault and grants the vault PDA ongoing SPL approval for the two test mints. Pausing in Settings revokes those approvals. The initial evaluation runs after confirmation. Another deposit demonstrates a subsequent sweep.
7. Select **Vault → Withdraw** and choose one token. A single request covers the current vault balance of that mint. The guardian connects in a second browser profile on the same host and opens the pending notification or follows the copied veto link. **Cancel withdrawal** cancels the request. The in-app alert refreshes every minute. There is no email or external push service. A localhost link needs the same machine.
8. An uncancelled request can be executed after 72 hours with **Claim**. The program pauses further sweeps on payout. Changing the guardian requires a separate 72-hour wait and confirmation.

### Wallets

The picker lists detected Solana Wallet Standard providers that support Devnet and legacy transactions first. It also checks for injected Phantom, Solflare, Backpack, Coinbase Wallet and OKX Wallet providers. Expand **More wallets** for installation links. Availability depends on your browser and wallet version.

**Local wallet** creates a Devnet signer in this browser without an extension. Its non-exportable Ed25519 key stays in IndexedDB for the current origin. Reconnect from the same browser profile and URL. Clearing site data or closing a private session can permanently erase access. Use test funds only. Copy the address and request Devnet SOL for fees. For a walkthrough without signing or funding, select **Try demo**.

Press Escape to skip the card and vault animation. The app skips it automatically when reduced motion is enabled.

### Checks

- `pnpm test` checks wallet discovery and signing, the valuation engine, asset conservation, risk factors and demo time lock.
- `node scripts/wallets.mjs` checks wallet registration, local key persistence and a signature on a simulated transaction in Chrome against a running Devnet-configured server.
- `node scripts/navigation.mjs` tests Chrome at desktop and mobile widths against the running server.
- `node scripts/motion.mjs` checks the desktop dialog, mobile bottom sheet, entrance and exit frames, rejected connections, the guided tour and withdrawal flow using a simulated wallet. The interface respects reduced motion preferences.
- The wallet picker uses the Phantom and Solflare icons distributed with their Solana wallet adapters. Their licenses are in `apps/web/public/`.
- `node --env-file=.env.local chain/tests/dropsafe.test.mjs` exercises the deployed program with the local tester and guardian. Fund the tester and guardian first. This script sends Devnet transactions. Run with the worker stopped to isolate the sweep.
- `python -m pip install solders==0.29.0` followed by `python chain/tests/clock.py` tests the packaged binary in LiteSVM with an advanced local clock. It verifies keeper authorization, withdrawal rejection at 71:59:59 and payment at 72:00:00. No waiting period is bypassed on Devnet.
- Rebuild from source with `cargo build-sbf --manifest-path chain/programs/dropsafe/Cargo.toml` using Solana CLI 4.4.2 and Anchor crates 1.2.2. The supplied binary matches the deployed executable, SHA-256 `5318a9a342c9937d38bb273e8094aec5f97d959d2e951ffd141bbe322367a45b`.
- Dependency audit reported outstanding transitive advisories in the Solana JavaScript dependency tree, including bigint-buffer. Review before any production use.

The packaged program lives at `chain/artifacts/dropsafe-devnet.so`. Compare a fresh build under `chain/target/deploy` with that file before replacing the artifact. Update the manifest only after checking the deployment.

### Worker service

For a private Linux host, the optional [systemd unit](dropsafe-worker.service) assumes Node 26 at `/usr/bin/node`, a dedicated `dropsafe` user and a checkout at `/opt/dropsafe`. Install workspace dependencies and configure the local keys first. Run only one keeper per setup. The unit starts the keeper alone and does not expose a web port.

### Keeper on Cloudflare Workers

The same sweep also runs as a Cloudflare Worker with a cron trigger every minute ([deploy/cloudflare-keeper](cloudflare-keeper)). From that folder run `npx wrangler deploy`, then set `KEEPER_JSON`, `COINGECKO_API_KEY`, `DEVNET_RPC` and `CG_PRO` with `wrangler secret put`. Set `DRY_RUN=1` to read and decide without sending. `node apps/worker/src/keeper.ts --dry` does the same locally. Run only one keeper (Worker or Node) against the same vaults.

### Releases

Push an annotated semantic version tag on a verified commit to trigger the release workflow. The job repeats CI and publishes a GitHub Release with one evidence ZIP containing the program digest. It never needs a wallet or a deployment key.
