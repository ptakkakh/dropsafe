import { Transaction, type PublicKey } from "@solana/web3.js";
import type { Wallet, WalletAccount } from "@wallet-standard/base";
type Listener = () => void;
export type Adapter = {
  name: string;
  icon?: string | null;
  local?: boolean;
  publicKey: string | PublicKey | undefined | null;
  connect?: () => unknown;
  disconnect: () => unknown;
  onChange?: (listener: Listener) => Listener | undefined;
  signTransaction: (
    tx: Transaction,
  ) => Promise<Transaction | { submitted: string }>;
};
type Input = { account: WalletAccount; chain: string; transaction: Uint8Array };
type Versions = {
  supportedTransactionVersions?: readonly (number | "legacy")[];
};
type Standard = Omit<Wallet, "features"> & {
  features: {
    "standard:connect"?: {
      connect(): Promise<{ accounts: readonly WalletAccount[] }>;
    };
    "standard:disconnect"?: { disconnect(): Promise<void> };
    "standard:events"?: {
      on(
        event: "change",
        handler: (data: { accounts?: readonly WalletAccount[] }) => void,
      ): Listener;
    };
    "solana:signTransaction"?: Versions & {
      signTransaction(
        input: Input,
      ): Promise<{ signedTransaction: Uint8Array }[]>;
    };
    "solana:signAndSendTransaction"?: Versions & {
      signAndSendTransaction(
        input: Input,
      ): Promise<{ signature: Uint8Array }[]>;
    };
  };
};
type Provider = {
  connect(): unknown;
  disconnect?(): unknown;
  publicKey: PublicKey | null;
  signTransaction(tx: Transaction): Promise<Transaction>;
  isPhantom?: boolean;
  solana?: Provider;
  on?(event: string, listener: Listener): void;
  off?(event: string, listener: Listener): void;
};
type Injected = {
  backpack?: Provider;
  coinbaseSolana?: Provider;
  okxwallet?: { solana?: Provider };
  solflare?: Provider;
  phantom?: { solana?: Provider };
  solana?: Provider;
};
import bs58 from "bs58";
const chain = "solana:devnet";
const sign = "solana:signTransaction",
  send = "solana:signAndSendTransaction";
const supports = (wallet: Standard, key: typeof sign | typeof send) =>
  wallet.features[key]?.supportedTransactionVersions?.includes("legacy") !==
  false;
const canonical = (name: string) =>
  name
    .toLowerCase()
    .replace(/\s*(wallet|extension)$/g, "")
    .trim();

function fromStandard(wallet: Standard): Adapter | null {
  const features = wallet.features;
  const canSign = !!features[sign]?.signTransaction && supports(wallet, sign);
  const canSubmit =
    !!features[send]?.signAndSendTransaction && supports(wallet, send);
  if (
    !wallet.chains?.includes(chain) ||
    !features["standard:connect"]?.connect ||
    !(canSign || canSubmit)
  )
    return null;
  let account: WalletAccount | undefined;
  return {
    name: wallet.name,
    icon: wallet.icon?.startsWith("data:image/") ? wallet.icon : null,
    get publicKey() {
      return wallet.accounts.find(
        (a) => a.address === account?.address && a.chains.includes(chain),
      )?.address;
    },
    async connect() {
      const { accounts } = await features["standard:connect"]!.connect();
      account = accounts.find(
        (a) =>
          a.chains.includes(chain) &&
          ((canSign && a.features.includes(sign)) ||
            (canSubmit && a.features.includes(send))),
      );
      if (!account)
        throw Error(
          "Select a Solana Devnet account that supports signing transactions.",
        );
    },
    disconnect: () => features["standard:disconnect"]?.disconnect(),
    onChange: (fn) =>
      features["standard:events"]?.on("change", ({ accounts }) => {
        if (
          accounts &&
          !accounts.some(
            (a) => a.address === account?.address && a.chains.includes(chain),
          )
        )
          fn();
      }),
    async signTransaction(tx) {
      if (!account) throw Error("Connect a wallet first.");
      const input = {
        account,
        chain,
        transaction: new Uint8Array(
          tx.serialize({ requireAllSignatures: false }),
        ),
      };
      if (canSign && account.features.includes(sign)) {
        const [result] = await features[sign]!.signTransaction(input);
        const signed = Transaction.from(result.signedTransaction);
        if (!signed.serializeMessage().equals(tx.serializeMessage()))
          throw Error("The wallet changed the transaction. Please retry.");
        for (const entry of tx.signatures)
          if (entry.signature)
            signed.addSignature(entry.publicKey, entry.signature);
        return signed;
      }
      const [result] = await features[send]!.signAndSendTransaction(input);
      return { submitted: bs58.encode(result.signature) };
    },
  };
}
export function discover(
  registered: readonly Standard[],
  browser: Window & Injected,
) {
  const found = new Map<string, Adapter>(),
    seen = new Set();
  for (const wallet of registered) {
    const adapter = fromStandard(wallet);
    if (adapter && !found.has(canonical(wallet.name)))
      found.set(canonical(wallet.name), adapter);
  }
  const fallback: [string, Provider | undefined, string?][] = [
    ["Backpack", browser.backpack?.solana || browser.backpack],
    ["Coinbase Wallet", browser.coinbaseSolana],
    ["OKX Wallet", browser.okxwallet?.solana],
    ["Solflare", browser.solflare, "/solflare.svg"],
    [
      "Phantom",
      browser.phantom?.solana ||
        (browser.solana?.isPhantom ? browser.solana : undefined),
      "/phantom.svg",
    ],
  ];
  for (const [name, w, icon] of fallback) {
    if (!w?.connect || !w?.signTransaction || seen.has(w)) continue;
    seen.add(w);
    if (!found.has(canonical(name)))
      found.set(canonical(name), {
        name,
        icon,
        connect: () => w.connect(),
        get publicKey() {
          return w.publicKey;
        },
        disconnect: () => w.disconnect?.(),
        signTransaction: (tx) => w.signTransaction(tx),
        onChange: (fn) => {
          const initial = String(w.publicKey);
          const changed = (key?: unknown) => {
            if (String(key) !== initial) fn();
          };
          w.on?.("accountChanged", changed);
          w.on?.("disconnect", fn);
          return () => {
            w.off?.("accountChanged", changed);
            w.off?.("disconnect", fn);
          };
        },
      });
  }
  return Array.from(found.values()).sort((a, b) =>
    a.name.localeCompare(b.name, "en"),
  );
}
export async function localDevnet(): Promise<Adapter> {
  if (!globalThis.crypto?.subtle || !globalThis.indexedDB)
    throw Error(
      "This browser does not support a local wallet. Try the offline demo.",
    );
  const open = indexedDB.open("dropsafe-devnet", 1);
  open.onupgradeneeded = () => open.result.createObjectStore("signers");
  const db = await new Promise<IDBDatabase>((ok, fail) => {
    open.onsuccess = () => ok(open.result);
    open.onerror = () => fail(open.error);
  });
  try {
    const generated = await crypto.subtle.generateKey("Ed25519", false, [
      "sign",
      "verify",
    ]);
    const pair = await new Promise<CryptoKeyPair>((ok, fail) => {
      const transaction = db.transaction("signers", "readwrite");
      const store = transaction.objectStore("signers");
      const read = store.get("owner");
      read.onsuccess = () => {
        if (!read.result) store.add(generated, "owner");
      };
      transaction.oncomplete = () => ok(read.result || generated);
      transaction.onabort = () =>
        fail(Error("Unable to save this wallet in your browser."));
    });
    const address = bs58.encode(
      new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey)),
    );
    return {
      name: "Local wallet",
      local: true,
      publicKey: address,
      disconnect() {},
      async signTransaction(tx) {
        if (!tx.feePayer || String(tx.feePayer) !== address)
          throw Error("Unexpected fee payer.");
        const signature = await crypto.subtle.sign(
          "Ed25519",
          pair.privateKey,
          new Uint8Array(tx.serializeMessage()),
        );
        tx.addSignature(tx.feePayer, Buffer.from(signature));
        return tx;
      },
    };
  } finally {
    db.close();
  }
}
