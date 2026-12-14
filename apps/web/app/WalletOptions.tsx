import type { Adapter } from "@dropsafe/shared/wallets";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  ChevronRight,
  LoaderCircle,
  Wallet,
  Monitor,
  Play,
  ChevronDown,
} from "lucide-react";
import { getWallets } from "@wallet-standard/app";
import { discover } from "@dropsafe/shared/wallets";
const links: [string, string, string?][] = [
  ["Phantom", "https://phantom.com/download", "/phantom.svg"],
  ["Solflare", "https://solflare.com", "/solflare.svg"],
  ["Backpack", "https://backpack.app/"],
  ["OKX Wallet", "https://web3.okx.com/"],
];
export default function WalletOptions({
  connect,
  busy,
  brand,
  demo,
}: {
  connect: (w: Adapter | null) => void;
  busy: string;
  brand: React.ReactNode;
  demo: (() => void) | null;
}) {
  const [selected, select] = useState<string | null>(null);
  const [detected, update] = useState<Adapter[]>([]);
  useEffect(() => {
    const registry = getWallets();
    const sync = () => update(discover(registry.get(), window));
    const off = [
      registry.on("register", sync),
      registry.on("unregister", sync),
    ];
    sync();
    window.addEventListener("focus", sync);
    const timer = setTimeout(sync, 900);
    return () => {
      off.forEach((stop) => stop());
      clearTimeout(timer);
      window.removeEventListener("focus", sync);
    };
  }, []);
  function pick(wallet: Adapter | null) {
    select(wallet?.name || "local");
    connect(wallet);
  }
  const more = links.filter(
    ([name]) =>
      !detected.some(
        (w) =>
          w.name.toLowerCase().replace(/ wallet$/, "") ===
          name.toLowerCase().replace(/ wallet$/, ""),
      ),
  );
  const waiting = (
    <span>
      Connecting <LoaderCircle className="spin" />
    </span>
  );
  return (
    <>
      {brand}
      <h2 id="modal-heading">Connect your wallet</h2>
      <p>Use a Solana Devnet wallet or try Dropsafe locally.</p>
      {detected.length > 0 && (
        <div className="providers detected">
          {detected.map((w) => (
            <button
              type="button"
              className="provider"
              key={w.name}
              aria-label={w.name}
              disabled={!!busy}
              onClick={() => pick(w)}
            >
              {w.icon ? (
                <img width="38" height="38" src={w.icon} alt="" />
              ) : (
                <Wallet />
              )}
              <b>{w.name}</b>
              {busy && selected === w.name ? (
                waiting
              ) : (
                <span>
                  <i />
                  Detected
                  <ChevronRight />
                </span>
              )}
            </button>
          ))}
        </div>
      )}
      <div className="providers localGroup">
        <button
          className="provider"
          aria-label="Local wallet"
          disabled={!!busy}
          onClick={() => pick(null)}
        >
          <span className="localIcon">
            <Monitor />
          </span>
          <b>
            Local wallet<small>Devnet · Stored in this browser</small>
          </b>
          {busy && selected === "local" ? waiting : <ChevronRight />}
        </button>
        {demo && (
          <button
            className="provider"
            aria-label="Try demo"
            disabled={!!busy}
            onClick={demo}
          >
            <span className="localIcon playIcon">
              <Play />
            </span>
            <b>
              Try demo<small>Sample funds · No wallet required</small>
            </b>
            <ChevronRight />
          </button>
        )}
      </div>
      <details className="otherWallets">
        <summary>
          More wallets
          <ChevronDown size={17} />
        </summary>
        <p>
          Open Dropsafe in a browser with a Wallet Standard extension that
          supports Solana Devnet. Compatible wallets appear automatically.
        </p>
        {more.map(([name, url, icon]) => (
          <a
            key={name}
            href={url}
            className="provider"
            target="_blank"
            rel="noreferrer"
            aria-label={"Install " + name}
          >
            {icon ? (
              <img src={icon} width="30" height="30" alt="" />
            ) : (
              <Wallet />
            )}
            <b>{name}</b>
            <span>
              Install <ArrowUpRight />
            </span>
          </a>
        ))}
      </details>
      <a
        href="https://faucet.solana.com"
        target="_blank"
        rel="noreferrer"
        className="faucet"
      >
        Get test SOL <ArrowUpRight size={16} />
      </a>
    </>
  );
}
