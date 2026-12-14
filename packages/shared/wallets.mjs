import bs58 from "bs58";
const chain = "solana:devnet";
const sign = "solana:signTransaction",
  send = "solana:signAndSendTransaction";
const supports = (wallet, key) =>
  wallet.features[key]?.supportedTransactionVersions?.includes("legacy") !==
  false;
const canonical = (name) =>
  name
    .toLowerCase()
    .replace(/\s*(wallet|extension)$/g, "")
    .trim();

function fromStandard(wallet) {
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
  let account;
  return {
    name: wallet.name,
    icon: wallet.icon?.startsWith("data:image/") ? wallet.icon : null,
    get publicKey() {
      return wallet.accounts.find(
        (a) => a.address === account?.address && a.chains.includes(chain),
      )?.address;
    },
    async connect() {
      const { accounts } = await features["standard:connect"].connect();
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
      const input = {
        account,
        chain,
        transaction: new Uint8Array(
          tx.serialize({ requireAllSignatures: false }),
        ),
      };
      if (canSign && account.features.includes(sign)) {
        const [result] = await features[sign].signTransaction(input);
        const signed = tx.constructor.from(result.signedTransaction);
        if (!signed.serializeMessage().equals(tx.serializeMessage()))
          throw Error("The wallet changed the transaction. Please retry.");
        for (const entry of tx.signatures)
          if (entry.signature)
            signed.addSignature(entry.publicKey, entry.signature);
        return signed;
      }
      const [result] = await features[send].signAndSendTransaction(input);
      return { submitted: bs58.encode(result.signature) };
    },
  };
}
export function discover(registered, browser) {
  const found = new Map(),
    seen = new Set();
  for (const wallet of registered) {
    const adapter = fromStandard(wallet);
    if (adapter && !found.has(canonical(wallet.name)))
      found.set(canonical(wallet.name), adapter);
  }
  const fallback = [
    ["Backpack", browser.backpack?.solana || browser.backpack],
    ["Coinbase Wallet", browser.coinbaseSolana],
    ["OKX Wallet", browser.okxwallet?.solana],
    ["Solflare", browser.solflare, "/solflare.svg"],
    [
      "Phantom",
      browser.phantom?.solana ||
        (browser.solana?.isPhantom ? browser.solana : null),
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
          const changed = (key) => {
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
export async function localDevnet() {
  if (!globalThis.crypto?.subtle || !globalThis.indexedDB)
    throw Error(
      "This browser does not support a local wallet. Try the offline demo.",
    );
  const open = indexedDB.open("dropsafe-devnet", 1);
  open.onupgradeneeded = () => open.result.createObjectStore("signers");
  const db = await new Promise((ok, fail) => {
    open.onsuccess = () => ok(open.result);
    open.onerror = () => fail(open.error);
  });
  try {
    const generated = await crypto.subtle.generateKey("Ed25519", false, [
      "sign",
      "verify",
    ]);
    const pair = await new Promise((ok, fail) => {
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
        if (String(tx.feePayer) !== address)
          throw Error("Unexpected fee payer.");
        const signature = await crypto.subtle.sign(
          "Ed25519",
          pair.privateKey,
          tx.serializeMessage(),
        );
        tx.addSignature(tx.feePayer, Buffer.from(signature));
        return tx;
      },
    };
  } finally {
    db.close();
  }
}
