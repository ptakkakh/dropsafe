"use client";
import type {
  Token,
  Portfolio,
  Entry,
} from "@dropsafe/shared/engine";
import type { Adapter } from "@dropsafe/shared/wallets";
import type { ActionArgs } from "@dropsafe/shared/network";
type Money = (value: number, price?: boolean) => string;
type Action = "save" | "fund" | "apply" | "cancel" | "execute" | "request";
type Results = {
  read: Portfolio;
  history: Entry[];
  pending: string[];
  sync: { sig?: string };
  confirm: { sig: string };
  submit: { sig: string };
} & Record<Action, { tx: string }>;

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Amount, Modal, Reveal, Scene, fade } from "./Motion";
import WalletOptions from "./WalletOptions";
import { localDevnet } from "@dropsafe/shared/wallets";
import { Passage, usePassage } from "./Passage";
import { useEffect, useRef, useState } from "react";
import { Welcome, Tour, Safe } from "./Guide";
import {
  CircleHelp,
  Wallet,
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  Vault,
  Clock3,
  History,
  SlidersHorizontal,
  X,
  LockKeyhole,
  ChevronRight,
  RefreshCw,
  LogOut,
  Info,
  Plus,
  ChevronDown,
  Play,
  Copy,
  Check,
  ArrowDown,
  Eye,
  EyeOff,
} from "lucide-react";
import {
  delay,
  demo,
  totals,
  value,
  plan,
  sweep,
  settle,
} from "@dropsafe/shared/engine";

import { Currency } from "./Currency";
import {
  demoRates,
  formatValue,
  asInput,
  baseLimit,
} from "@dropsafe/shared/currency";
function readDemo() {
  const data = localStorage.getItem("dropsafe-v1");
  if (!data) return initial;
  const state = settle(JSON.parse(data));
  if (state.language !== "en") {
    state.log = state.log.map((entry) => ({
      ...entry,
      title: entry.tokens ? "Token transfer" : "Demo activity",
    }));
  }
  return state;
}
const short = (a?: string) => a?.slice(0, 5) + "…" + a?.slice(-4);
const explorer = (sig: string) =>
  "https://explorer.solana.com/tx/" + sig + "?cluster=devnet";
const initial: Portfolio = {
  limit: 500,
  guardian: "Alex",
  pocket: demo,
  vault: [],
  active: false,
  log: [],
  cautious: false,
};
async function api<K extends keyof Results>(
  action: K,
  params: ActionArgs & { address?: string; actor?: string; raw?: string },
): Promise<Results[K]> {
  const response = await fetch("/api/devnet", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...params }),
  });
  const data = await response.json();
  if (data.error) throw Error(data.error);
  return data;
}
function Brand() {
  return (
    <span className="brand">
      <svg viewBox="0 0 42 42" width="38">
        <rect width="42" height="42" rx="12" fill="#ffcf19" />
        <path
          d="M10 10h13a11 11 0 010 22H10v-8h8v2l8-8h-8v2h-8Z"
          fill="#171816"
        />
      </svg>
      Dropsafe
    </span>
  );
}
function Solana() {
  return (
    <svg width="22" viewBox="0 0 28 24" fill="currentColor">
      <path d="M5 1h22l-5 5H0zm-5 8h22l5 5H5zm5 8h22l-5 5H0z" />
    </svg>
  );
}
function Artwork({ limit, money }: { limit: number; money: Money }) {
  return (
    <div className="art" aria-hidden="true">
      {["Pocket", "Vault"].map((name, i) => (
        <div className={"card c" + i} key={i}>
          <svg
            className="etch"
            viewBox="0 0 440 280"
            preserveAspectRatio="none"
          >
            {Array.from({ length: 64 }, (_, j) => (
              <path
                key={j}
                d={
                  i
                    ? "M" +
                      (90 + j * 4) +
                      " 310 Q 410 " +
                      (275 - j * 2) +
                      " 310 " +
                      (125 - j * 3) +
                      " T 490 " +
                      (40 - j * 3)
                    : "M" +
                      (100 + j * 4) +
                      " -10 C " +
                      (450 + j * 2) +
                      " 10 " +
                      (160 + j * 3) +
                      " 240 490 " +
                      (135 + j * 3)
                }
              />
            ))}
          </svg>
          <div className="bar">
            {i ? <Vault /> : <Wallet />}
            <Solana />
          </div>
          <div>
            {name}
            <strong>{money(i ? 14000 - limit : limit)}</strong>
          </div>
          <div className="bar">
            <span>
              {i ? (
                <>
                  <LockKeyhole size={16} /> 72 h
                </>
              ) : (
                <>••••　 2846</>
              )}
            </span>
            <b>Dropsafe</b>
          </div>
        </div>
      ))}
    </div>
  );
}
function Tokens({
  items,
  hide,
  money,
}: {
  items: Token[];
  hide: boolean;
  money: Money;
}) {
  const reduce = useReducedMotion();
  const counts = new Map<string, number>();
  const keys = items.map((t) => {
    const n = counts.get(t.symbol) || 0;
    counts.set(t.symbol, n + 1);
    return t.symbol + n;
  });
  return (
    <div>
      <AnimatePresence initial={false}>
        {items.map((t, i) => (
          <motion.details
            key={keys[i]}
            exit={
              reduce
                ? undefined
                : {
                    opacity: 0,
                    height: 0,
                    marginTop: 0,
                    transition: { duration: 0.167 },
                  }
            }
          >
            <summary>
              <i className={"coin " + t.symbol}>
                {t.symbol === "SOL" ? (
                  <Solana />
                ) : t.symbol === "USDC" ? (
                  "$"
                ) : (
                  t.symbol[0]
                )}
              </i>
              <div>
                {t.symbol}
                <small>
                  {hide
                    ? "••••"
                    : t.qty.toLocaleString("en-US", {
                        maximumFractionDigits: 6,
                      })}{" "}
                  {t.symbol}
                </small>
              </div>
              <b>{!t.price ? "—" : hide ? "••••" : money(value(t).paper)}</b>
              <ChevronDown size={16} />
            </summary>
            <p>
              Price {!t.price ? "—" : money(t.price, true)} · Available in 10
              min {!t.price ? "—" : hide ? "••••" : money(value(t).liquid)}
              {!t.direct && (
                <>
                  <br />
                  Liquidity {money(t.reserve ?? 0)} · GT Score{" "}
                  {Math.round(t.score ?? 0)}
                  /100 · Daily volatility {(t.sigma * 100).toFixed(2)}%
                </>
              )}
              {t.readonly && " · Native SOL stays in your wallet."}
            </p>
          </motion.details>
        ))}
      </AnimatePresence>
    </div>
  );
}
function Countdown({ time }: { time: number }) {
  const [now, set] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => set(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const seconds = Math.max(0, Math.ceil((time - now) / 1000));
  return (
    <b>
      {[Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
        .map((n) => String(n).padStart(2, "0"))
        .join(":")}
    </b>
  );
}
export default function Home() {
  const { flight, enter } = usePassage();
  const reduce = useReducedMotion();
  const [s, set] = useState(initial),
    [page, setPage] = useState(-1),
    [modal, show] = useState(""),
    [error, fail] = useState(""),
    [busy, wait] = useState(""),
    [hidden, hide] = useState(false),
    [form, edit] = useState<Omit<Portfolio, "limit"> & { limit: number | "" }>(
      initial,
    ),
    [actor, account] = useState(""),
    [notice, tell] = useState<React.ReactNode>(""),
    [target, watch] = useState("");
  const [pending, alerts] = useState<string[]>([]),
    [entries, historySet] = useState<Entry[] | null>(null);
  const connectionAttempt = useRef(0);
  const provider = useRef<Adapter | null>(null),
    lock = useRef(false);
  const live = !!s.address,
    guardian = live && s.address !== actor;
  const [preferred, prefer] = useState("USD");
  const [input, changeInput] = useState<string | null>(null);
  useEffect(() => {
    const stored = localStorage.getItem("dropsafe-currency");
    if (stored && Object.hasOwn(demoRates, stored)) prefer(stored);
  }, []);
  const rates: Record<string, number> = live
    ? s.pocket[0].rates || { PLN: 1 }
    : demoRates;
  const currency = rates[preferred] ? preferred : "PLN";
  const rate = rates[currency];
  const money = (n: number, price = false) =>
    formatValue(n, currency, rate, price);
  const picker = (
    <Currency
      rates={rates}
      selected={currency}
      choose={(code) => {
        prefer(code);
        changeInput(null);
        localStorage.setItem("dropsafe-currency", code);
      }}
    />
  );
  const p = totals(s.pocket),
    v = totals(s.vault),
    amount = (n: number) => (s.offline ? "—" : hidden ? "••••" : money(n));
  const projected = plan(s.pocket, +form.limit, form.cautious);
  const [intro, welcome] = useState(false),
    [tour, teach] = useState(false);
  const sections = ["pocket", "vault", "history"];
  function path(
    part: string,
    replace = false,
    addr = s.address,
    identity = actor,
  ) {
    const suffix = addr && addr !== identity ? "?guardian=" + addr : "";
    const url = part
      ? "/" + (addr ? "app" : "demo") + "/" + part + suffix
      : "/";
    if (url !== location.pathname + location.search)
      window.history[replace ? "replaceState" : "pushState"]({}, "", url);
  }
  function go(n: number, addr = s.address) {
    setPage(n);
    welcome(false);
    teach(false);
    show("");
    fail("");
    path(sections[n], false, addr);
    window.scrollTo(0, 0);
  }
  function start(state: Portfolio, identity: string, reset = false) {
    const route = location.pathname.startsWith(
      state.address ? "/app/" : "/demo/",
    )
      ? location.pathname.split("/")[2]
      : undefined;
    const part = target ? "vault" : route || "pocket";
    const first =
      reset ||
      part === "start" ||
      (!route &&
        !target &&
        !localStorage.getItem("welcome-en:" + (identity || "demo")));
    welcome(first);
    teach(false);
    setPage(Math.max(0, sections.indexOf(part)));
    path(first ? "start" : part, !!route, state.address, identity);
    if (part === "limits" && !first) settings(state, false);
  }
  function finishIntro(skip: boolean) {
    localStorage.setItem("welcome-en:" + (actor || "demo"), "1");
    welcome(false);
    setPage(0);
    path("pocket", true);
    teach(!skip && !guardian);
  }
  function restore() {
    connectionAttempt.current++;
    const [, mode, section] = location.pathname.split("/");
    const q = new URLSearchParams(location.search).get("guardian") || "";
    watch(q);
    teach(false);
    welcome(false);
    show("");
    fail("");
    if (!mode && !q) {
      setPage(-1);
      return;
    }
    let state = s;
    if (mode === "demo") {
      state = readDemo();
      set(state);
      account("");
    } else if (!s.address || !actor || s.address !== (q || actor)) {
      setPage(-1);
      show("wallet");
      return;
    }
    welcome(section === "start");
    setPage(Math.max(0, sections.indexOf(section)));
    if (section === "limits" && !q) settings(state, false);
  }
  useEffect(() => {
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  });
  const close = () => {
    if (modal === "settings" && location.pathname.endsWith("/limits"))
      path(sections[page], true);
    if (modal === "wallet" && page < 0) {
      connectionAttempt.current++;
      watch("");
      path("", true);
    }

    show("");
    fail("");
  };
  function settings(state = s, route = true) {
    if (route) path("limits");
    changeInput(null);
    edit({ ...state, guardian: state.next?.name || state.guardian || "" });
    show("settings");
  }
  function toast(msg: React.ReactNode) {
    tell(msg);
    setTimeout(() => tell(""), 5500);
  }
  async function task(label: string, fn: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    fail("");
    wait(label);
    try {
      await fn();
    } catch (e) {
      fail(
        e && typeof e === "object" && "code" in e && e.code === 4001
          ? "Signature declined."
          : e instanceof Error
            ? e.message
            : "Please try again.",
      );
    } finally {
      lock.current = false;
      wait("");
    }
  }
  useEffect(() => {
    restore();
  }, []);
  useEffect(() => {
    if (page < 0) return;
    if (!live)
      localStorage.setItem(
        "dropsafe-v1",
        JSON.stringify({ ...s, language: "en" }),
      );
    const id = setInterval(
      () => {
        if (lock.current) return;
        if (live) refresh();
        else
          set((st) => {
            const n = settle(st);
            return n.active && !n.paused ? sweep(n) : n;
          });
      },
      live ? 60000 : 1000,
    );
    return () => clearInterval(id);
  }, [s, page]);
  useEffect(() => {
    if (!live || page < 0) return;
    let valid = true;
    if (page === 2)
      api("history", { address: s.address })
        .then((rows) => {
          if (valid) historySet(rows);
        })
        .catch(() => historySet(null));
    if (!guardian)
      api("pending", { address: s.address })
        .then((rows) => {
          if (valid) alerts(rows);
        })
        .catch(() => {});
    return () => {
      valid = false;
    };
  }, [s, page]);
  useEffect(() => {
    if (!live || !actor || page < 0) return;
    const active = provider.current;
    return active?.onChange?.(() => {
      if (provider.current !== active) return;
      provider.current = null;
      leave();
      fail("Wallet disconnected or account changed. Please reconnect.");
    });
  }, [live, actor, page]);
  async function connect(selected: Adapter | null) {
    await task("Connecting…", async () => {
      const attempt = ++connectionAttempt.current;
      const wallet = selected || (await localDevnet());
      await wallet.connect?.();
      if (attempt !== connectionAttempt.current) return;
      const address = String(wallet.publicKey);
      const state = await api("read", { address: target || address });
      if (attempt !== connectionAttempt.current) return;
      if (target && state.guardian !== address && target !== address)
        throw Error("This wallet is not the guardian for this vault.");
      if (String(wallet.publicKey) !== address)
        throw Error("Wallet changed. Please reconnect.");
      show("");
      enter(() => {
        account(address);
        provider.current = wallet;
        set(state);
        start(state, address);
      });
    });
  }
  function refresh() {
    return task("Refreshing…", async () => {
      set(await api("read", { address: s.address }));
    });
  }
  async function send(action: Action, args: ActionArgs = {}) {
    await task(
      provider.current?.local
        ? "Signing on this device…"
        : "Confirm in your wallet…",
      async () => {
        const params = { address: s.address, actor, ...args };
        if (!provider.current || String(provider.current.publicKey) !== actor)
          throw Error("Wallet account changed. Please reconnect.");
        const { Transaction } = await import("@solana/web3.js");
        const { tx } = await api(action, params);
        const signed = await provider.current.signTransaction(
          Transaction.from(Buffer.from(tx, "base64")),
        );
        wait("Confirming on Devnet…");
        const { sig } = await api(
          "submitted" in signed ? "confirm" : "submit",
          {
            address: s.address,
            actor,
            raw:
              "submitted" in signed
                ? signed.submitted
                : signed.serialize().toString("base64"),
          },
        );
        close();
        toast(
          <a target="_blank" rel="noreferrer" href={explorer(sig)}>
            Confirmed on Devnet ↗
          </a>,
        );
        if (["save", "fund"].includes(action))
          await api("sync", { address: s.address });
        set(await api("read", { address: s.address }));
      },
    );
  }
  function save(e: React.FormEvent) {
    e.preventDefault();
    const args = {
      limit: Number(form.limit),
      guardian: form.guardian.trim(),
      paused: !!form.paused,
      cautious: !!form.cautious,
    };
    if (!args.guardian) return fail("Choose a guardian.");
    if (live) return send("save", args);
    const next =
      s.active && args.guardian !== s.guardian
        ? {
            name: args.guardian,
            time:
              s.next?.name === args.guardian ? s.next.time : Date.now() + delay,
          }
        : null;
    const state = {
      ...s,
      ...args,
      active: true,
      guardian: s.active ? s.guardian : args.guardian,
      next,
      log: [
        { now: Date.now(), title: "Limit set to", limit: args.limit },
        ...s.log,
      ],
    };
    set(state.paused ? state : sweep(state));
    close();
  }
  function demoStart(reset = false) {
    const state = reset ? initial : readDemo();
    show("");
    enter(() => {
      set(state);
      start(state, "", reset);
      account("");
    });
  }
  function leave() {
    alerts([]);
    historySet(null);
    const previous = provider.current;
    provider.current = null;
    if (previous)
      Promise.resolve()
        .then(() => previous.disconnect?.())
        .catch(() => {});
    go(-1);
    set(initial);
    close();
    watch("");
    account("");
  }
  const menu = ["Pocket", "Vault", "History"];
  const Icons = [Wallet, Vault, History];
  return (
    <>
      <Passage flight={flight}>
        <Artwork
          limit={500}
          money={(n) => formatValue(n, preferred, demoRates[preferred])}
        />
      </Passage>
      <div className="sceneViewport" inert={!!flight}>
        <Scene id={intro ? 1 : page < 0 ? 0 : 2}>
          {intro ? (
            <div className="landing">
              <header className="bar">
                <button className="plain" onClick={leave}>
                  <Brand />
                </button>
                <small>{live ? "Solana Devnet" : "Demo mode"}</small>
              </header>
              <Welcome
                picker={picker}
                balance={money(s.limit)}
                finish={() => finishIntro(false)}
                skip={() => finishIntro(true)}
              />
            </div>
          ) : (
            <div className={page < 0 ? "landing" : "workspace"}>
              <header className="bar">
                <button className="plain" onClick={() => page >= 0 && leave()}>
                  <Brand />
                </button>
                {page >= 0 ? (
                  <nav>
                    {menu.map((name, i) => {
                      const Icon = Icons[i];
                      return (
                        <button
                          key={i}
                          data-tour={["pocket", "safe", "history"][i]}
                          aria-current={page === i ? "page" : undefined}
                          className={page === i ? "selected" : ""}
                          onClick={() => {
                            go(i);
                            fail("");
                          }}
                        >
                          {page === i && (
                            <motion.i
                              aria-hidden="true"
                              layoutId="page-indicator"
                              transition={{
                                duration: reduce ? 0 : 0.25,
                                ease: [0, 0, 0.1, 1],
                              }}
                            />
                          )}
                          <Icon />
                          {name}
                        </button>
                      );
                    })}
                  </nav>
                ) : (
                  <button className="plain how" onClick={() => show("info")}>
                    How it works
                  </button>
                )}
                {page < 0 ? (
                  <button className="dark" onClick={() => show("wallet")}>
                    <Wallet />
                    Connect wallet
                  </button>
                ) : (
                  <button className="outline" onClick={() => show("account")}>
                    {live ? short(actor) : "Demo mode"}
                    <ChevronDown />
                  </button>
                )}
              </header>
              {page < 0 ? (
                <main className="hero">
                  <section>
                    <div className="network">
                      <Solana /> SOLANA DEVNET
                    </div>
                    <h1>
                      You set the limit.
                      <br />
                      We lock away
                      <br />
                      <em>the rest.</em>
                    </h1>
                    <p>
                      Keep what you need within reach. Dropsafe automatically
                      moves the rest to your vault with a 72-hour withdrawal
                      delay.
                    </p>
                    <div className="actions">
                      <button className="yellow" onClick={() => show("wallet")}>
                        Open Dropsafe <ArrowRight />
                      </button>
                      <button className="plain" onClick={() => demoStart()}>
                        <Play size={17} fill="currentColor" />
                        Try demo
                      </button>
                    </div>
                  </section>
                  <Artwork
                    limit={500}
                    money={(n) =>
                      formatValue(n, preferred, demoRates[preferred])
                    }
                  />
                </main>
              ) : (
                <Scene as="main" className="dashboard" id={page}>
                  <div className="bar">
                    <h2>{menu[page]}</h2>
                    <div className="tools">
                      {!guardian && (
                        <button
                          className="icon help"
                          aria-label="Take a tour"
                          onClick={() => {
                            go(0);
                            teach(true);
                          }}
                        >
                          <CircleHelp />
                        </button>
                      )}
                      {live && (
                        <button
                          aria-label="Refresh"
                          className="icon"
                          onClick={refresh}
                        >
                          <RefreshCw />
                        </button>
                      )}
                      <button
                        aria-label={hidden ? "Show amounts" : "Hide amounts"}
                        className="icon"
                        onClick={() => hide(!hidden)}
                      >
                        {hidden ? <EyeOff /> : <Eye />}
                      </button>
                      {!guardian && (
                        <button data-tour="limit" onClick={() => settings()}>
                          <SlidersHorizontal />
                          Limits
                        </button>
                      )}
                    </div>
                  </div>
                  <small>
                    {live
                      ? "Solana Devnet · Test USDC and BONK · Native SOL is read-only"
                      : "Simulation · Sample balances, no transactions"}
                  </small>
                  {s.offline && (
                    <article>
                      CoinGecko prices are unavailable. You can still manage
                      withdrawals.
                    </article>
                  )}{" "}
                  {!!pending.length &&
                    !guardian &&
                    pending.map((a) => (
                      <article key={a}>
                        <b>Withdrawal request · {short(a)}</b>
                        <p>You are the guardian for this vault.</p>
                        <button
                          onClick={() =>
                            task("Opening…", async () => {
                              set(await api("read", { address: a }));
                              go(1, a);
                            })
                          }
                        >
                          Review withdrawal
                        </button>
                      </article>
                    ))}
                  {guardian && (
                    <button
                      style={{ marginTop: 16 }}
                      onClick={() =>
                        task("Opening…", async () => {
                          set(await api("read", { address: actor }));
                          go(0, actor);
                        })
                      }
                    >
                      Back to my pocket
                    </button>
                  )}
                  {page === 0 && (
                    <>
                      <div className="pair">
                        <article className="balance" data-tour="balance">
                          <button
                            style={{ alignSelf: "flex-start" }}
                            className="plain"
                            onClick={() => show("info")}
                          >
                            Available in 10 minutes <Info size={16} />
                          </button>
                          <Amount>{amount(p.liquid)}</Amount>
                          <progress
                            max={s.limit}
                            value={s.cautious ? p.paper : p.liquid}
                          />
                          <div className="bar">
                            <span>Market value {amount(p.paper)}</span>
                            <span>Limit {amount(s.limit)}</span>
                          </div>
                        </article>
                        <article className="balance black">
                          <div className="bar">
                            <span>
                              <Vault />
                              In vault
                            </span>
                            <LockKeyhole />
                          </div>
                          <Amount>{amount(v.paper)}</Amount>
                          <button className="plain" onClick={() => go(1)}>
                            Open vault <ArrowRight />
                          </button>
                        </article>
                      </div>
                      {!guardian && (
                        <div className="bar status">
                          <div>
                            <b>
                              {!s.active
                                ? "Set up protection"
                                : s.paused
                                  ? "Transfers paused"
                                  : "Automatic transfers"}
                            </b>
                            <small>
                              {!s.active
                                ? "Choose a limit and a guardian."
                                : s.paused
                                  ? "Funds stay in your pocket."
                                  : s.cautious
                                    ? "Based on full market value."
                                    : "Based on liquidity and volatility."}
                            </small>
                          </div>
                          <button className="dark" onClick={() => settings()}>
                            {s.active ? "Edit" : "Set limit"}
                            <ChevronRight />
                          </button>
                        </div>
                      )}
                      {live && !guardian && s.pocket[0].qty < 0.015 && (
                        <p>
                          {provider.current?.local && (
                            <>
                              <b>Local Devnet wallet</b>
                              <br />
                              This key lives in this browser only. Use test
                              funds only.
                              <br />
                              <button
                                className="copyAddress"
                                onClick={async () => {
                                  await navigator.clipboard.writeText(actor);
                                  toast("Address copied");
                                }}
                              >
                                <Copy />
                                {short(actor)}
                              </button>
                            </>
                          )}
                          Allow 0.02 test SOL for fees and account setup.{" "}
                          <a
                            href="https://faucet.solana.com"
                            target="_blank"
                            rel="noreferrer"
                          >
                            <b>Get SOL ↗</b>
                          </a>
                        </p>
                      )}
                      {live &&
                        s.pocket[0].qty * s.pocket[0].price > s.limit && (
                          <p>
                            Native SOL exceeds your limit. Automatic transfers
                            only cover test USDC and BONK.
                          </p>
                        )}
                      {live &&
                        s.active &&
                        !s.paused &&
                        s.pocket.some((t) => !t.readonly && !t.approved) && (
                          <p>
                            Transfer approval missing. Save your limits again to
                            restore it.
                          </p>
                        )}
                      <article>
                        <div className="bar">
                          <h3>Pocket assets</h3>
                          {!guardian &&
                            (live ? (
                              <button onClick={() => send("fund")}>
                                <Plus />
                                Get test tokens
                              </button>
                            ) : (
                              <button
                                onClick={() =>
                                  set(
                                    sweepIfActive({
                                      ...s,
                                      pocket: [
                                        ...s.pocket,
                                        { ...demo[2], qty: 50000000 },
                                      ],
                                      log: [
                                        {
                                          now: Date.now(),
                                          title: "Received 50M BONK",
                                        },
                                        ...s.log,
                                      ],
                                    }),
                                  )
                                }
                              >
                                <Plus />
                                Add BONK
                              </button>
                            ))}
                        </div>
                        <Tokens money={money} items={s.pocket} hide={hidden} />
                      </article>
                    </>
                  )}
                  {page === 1 && (
                    <>
                      <article className="balance black vaultPanel">
                        <Safe stage={s.request ? 2 : 1} />
                        <span>
                          <LockKeyhole />
                          Withdrawal delay · 72 h
                        </span>
                        <Amount>{amount(v.paper)}</Amount>
                        <div className="bar">
                          <span>
                            {s.active
                              ? "Guardian · " +
                                (live ? short(s.guardian) : s.guardian)
                              : "No active vault"}
                          </span>
                          {!guardian &&
                            s.vault.some((t) => t.qty > 0) &&
                            !s.request && (
                              <button
                                className="yellow"
                                onClick={() => show("withdraw")}
                              >
                                Withdraw
                                <ArrowUpRight />
                              </button>
                            )}
                        </div>
                      </article>
                      <Reveal>
                        {s.request && (
                          <article>
                            <h3>
                              Unlocks in{" "}
                              <Countdown
                                time={s.request.time - (s.offset || 0)}
                              />
                            </h3>
                            <p>
                              {live
                                ? s.vault.find(
                                    (t) => t.mint === s.request?.mint,
                                  )?.symbol
                                : "Balance at time of request"}{" "}
                              · only to the owner’s wallet
                            </p>
                            <div className="actions">
                              <button
                                onClick={() =>
                                  live
                                    ? send("cancel")
                                    : set({
                                        ...s,
                                        request: null,
                                        log: [
                                          {
                                            now: Date.now(),
                                            title:
                                              "Withdrawal cancelled by " +
                                              s.guardian,
                                          },
                                          ...s.log,
                                        ],
                                      })
                                }
                              >
                                {live
                                  ? "Cancel withdrawal"
                                  : "Cancel as " + s.guardian}
                              </button>
                              {live && !guardian && (
                                <button
                                  onClick={async () => {
                                    await navigator.clipboard.writeText(
                                      location.origin +
                                        "/?guardian=" +
                                        s.address,
                                    );
                                    toast("Guardian link copied");
                                  }}
                                >
                                  <Copy />
                                  Copy guardian link
                                </button>
                              )}
                              {live &&
                                !guardian &&
                                Date.now() + (s.offset || 0) >=
                                  s.request.time && (
                                  <button onClick={() => send("execute")}>
                                    Claim
                                  </button>
                                )}
                            </div>
                          </article>
                        )}
                      </Reveal>
                      <Reveal>
                        {s.next && (
                          <article>
                            Guardian changes in{" "}
                            <Countdown time={s.next.time - (s.offset || 0)} />
                            {live && !guardian && (
                              <button onClick={() => send("apply")}>
                                Confirm after 72 hours
                              </button>
                            )}
                          </article>
                        )}
                      </Reveal>
                      <article>
                        <h3>Vault assets</h3>
                        {s.vault.some((t) => t.qty > 0) ? (
                          <Tokens
                            money={money}
                            items={s.vault.filter((t) => t.qty)}
                            hide={hidden}
                          />
                        ) : (
                          <p>Funds above your limit will appear here.</p>
                        )}
                      </article>
                    </>
                  )}
                  {page === 2 && (
                    <article>
                      <h3>Recent activity</h3>
                      {!s.log.length && <p>No activity yet.</p>}
                      {((live && entries) || s.log).map((l, i) => (
                        <div className="entry" key={i}>
                          <small>
                            {new Date(l.now).toLocaleString("en-US")}
                          </small>
                          <b>
                            {l.title} {l.limit != null && amount(l.limit)}{" "}
                            {l.tokens && amount(totals(l.tokens).paper)}
                          </b>
                          {l.sig ? (
                            <a
                              href={explorer(l.sig)}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {short(l.sig)} ↗
                            </a>
                          ) : (
                            l.tokens && (
                              <Tokens
                                money={money}
                                items={l.tokens}
                                hide={hidden}
                              />
                            )
                          )}
                        </div>
                      ))}
                    </article>
                  )}
                  <AnimatePresence>
                    {tour && page === 0 && (
                      <Tour key="tour" finish={() => teach(false)} />
                    )}
                  </AnimatePresence>
                </Scene>
              )}
              <footer className="bar">
                <span>
                  <ShieldCheck />{" "}
                  {page < 0
                    ? "Withdrawals only to your wallet"
                    : "Dropsafe · " + (live ? "Devnet" : "Demo")}
                </span>
                <a
                  href="https://www.coingecko.com/en/api"
                  target="_blank"
                  rel="noreferrer"
                >
                  Data by <b>CoinGecko API</b> ↗
                </a>
              </footer>
            </div>
          )}
        </Scene>
      </div>
      <AnimatePresence mode="wait">
        {modal && (
          <Modal key={modal} name={modal} close={close}>
            {modal === "wallet" && (
              <WalletOptions
                brand={<Brand />}
                busy={busy}
                connect={connect}
                demo={target ? null : () => demoStart()}
              />
            )}
            {modal === "info" && (
              <>
                <h2 id="modal-heading">How it works</h2>
                <h3>1. Check your pocket</h3>
                <p>
                  We estimate what someone could cash out in ten minutes. For
                  BONK we consider liquidity, up to 5% slippage and risk flags.
                  We count SOL and USDC at full value. Someone could still
                  transfer tokens without selling them.
                </p>
                <h3>2. Set limit</h3>
                <p>
                  Every minute we check token values with a buffer for
                  volatility. Excess tokens move into your vault. We use test
                  versions of USDC and BONK on Devnet.
                </p>
                <h3>3. Wait 72 hours</h3>
                <p>
                  Withdrawals go back to your wallet only. Your guardian can
                  open the link you share and cancel the request.
                </p>
                <button className="yellow" onClick={close}>
                  Got it
                </button>
              </>
            )}
            {modal === "account" && (
              <>
                <h2 id="modal-heading">
                  {live ? provider.current?.name || "Wallet" : "Demo mode"}
                </h2>
                <p>{live ? actor : "Demo data is saved in this browser."}</p>
                {live && (
                  <button
                    className="wide"
                    onClick={async () => {
                      await navigator.clipboard.writeText(actor);
                      toast("Address copied");
                      close();
                    }}
                  >
                    <Copy />
                    Copy address
                  </button>
                )}
                {live && provider.current?.local && (
                  <p>
                    Devnet only. This key is stored in this browser. Clearing
                    site data removes access. Never send real funds here.
                  </p>
                )}
                <b>Display currency</b>
                {picker}
                <small>
                  Changing currency only updates how amounts are displayed.
                </small>
                {!guardian && (
                  <button
                    className="wide"
                    onClick={() => {
                      close();
                      path("start");
                      welcome(true);
                    }}
                  >
                    Replay introduction
                  </button>
                )}
                {!live && (
                  <button className="wide" onClick={() => demoStart(true)}>
                    Start over
                  </button>
                )}
                <button className="wide" onClick={leave}>
                  <LogOut />
                  {live ? "Disconnect" : "Exit demo"}
                </button>
              </>
            )}
            {modal === "settings" && (
              <form onSubmit={save}>
                <h2 id="modal-heading">
                  {s.active ? "Limits" : "Set up protection"}
                </h2>
                {picker}
                <label>
                  Pocket limit ({currency})
                  <input
                    required
                    type="number"
                    min={asInput(1, rate)}
                    step="any"
                    max={asInput(1e8, rate)}
                    value={
                      input ??
                      (form.limit === "" ? "" : asInput(form.limit, rate))
                    }
                    onChange={(e) => {
                      changeInput(e.target.value);
                      edit({ ...form, limit: baseLimit(e.target.value, rate) });
                    }}
                  />
                </label>
                <input
                  aria-label="Adjust limit"
                  type="range"
                  min="1"
                  max={Math.max(1000, Math.ceil(p.paper), +form.limit)}
                  value={form.limit || 1}
                  aria-valuetext={money(Number(form.limit))}
                  onChange={(e) => {
                    changeInput(null);
                    edit({ ...form, limit: +e.target.value });
                  }}
                />
                {currency !== "PLN" && form.limit !== "" && (
                  <small>
                    Effective limit <b>{money(Number(form.limit))}</b> ·{" "}
                    {Number(form.limit).toLocaleString("en-US")} PLN.{" "}
                    {live
                      ? "The vault stores whole PLN. The displayed value changes with exchange rates."
                      : "Demo uses fixed exchange rates."}
                  </small>
                )}
                <label>
                  Guardian
                  <input
                    required
                    placeholder={live ? "Solana wallet address" : "Name"}
                    value={form.guardian}
                    onChange={(e) =>
                      edit({ ...form, guardian: e.target.value })
                    }
                  />
                </label>
                <small>Changing your guardian takes 72 hours.</small>
                <label>
                  <input
                    type="checkbox"
                    checked={!!form.cautious}
                    onChange={(e) =>
                      edit({ ...form, cautious: e.target.checked })
                    }
                  />
                  Cautious mode · Full market value
                </label>
                {s.active && (
                  <label>
                    <input
                      type="checkbox"
                      checked={!!form.paused}
                      onChange={(e) =>
                        edit({ ...form, paused: e.target.checked })
                      }
                    />
                    Pause automatic transfers
                  </label>
                )}
                <p>
                  Estimated transfer to vault{" "}
                  <b>
                    {s.offline
                      ? "—"
                      : money(form.paused ? 0 : totals(projected.moved).paper)}
                  </b>
                  .
                </p>
                {live && (
                  <small>
                    {form.paused
                      ? "This revokes transfer approvals."
                      : "You grant unlimited approval to move test USDC and BONK only to your own vault. The server calculates the amount. Native SOL stays in your wallet."}
                  </small>
                )}
                <button className="yellow wide">
                  {live ? "Sign and save" : "Save in demo"}
                  <ArrowRight />
                </button>
              </form>
            )}
            {modal === "withdraw" && (
              <>
                <h2 id="modal-heading">Request withdrawal</h2>
                <p>
                  After 72 hours you can claim the funds to your own wallet.
                  Automatic transfers will pause. Share the cancellation link
                  with your guardian.
                </p>
                {live ? (
                  s.vault
                    .filter((t) => t.qty)
                    .map((t) => (
                      <button
                        key={t.mint}
                        className="wide yellow"
                        onClick={() => send("request", { mint: t.mint })}
                      >
                        Withdraw {t.symbol} ·{" "}
                        {s.offline ? t.qty : money(value(t).paper)}
                      </button>
                    ))
                ) : (
                  <button
                    className="yellow"
                    onClick={() => {
                      set({
                        ...s,
                        request: {
                          time: Date.now() + delay,
                          count: s.vault.length,
                        },
                        log: [
                          { now: Date.now(), title: "Withdrawal requested" },
                          ...s.log,
                        ],
                      });
                      close();
                    }}
                  >
                    Withdraw all
                  </button>
                )}
              </>
            )}
            <Reveal>
              {(error || (busy && modal !== "wallet")) && (
                <p role="status">{busy || error}</p>
              )}
            </Reveal>
          </Modal>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {!modal && (error || busy || notice) && (
          <motion.button
            {...fade(reduce)}
            key="toast"
            className="toast"
            onClick={() => {
              fail("");
              tell("");
            }}
          >
            {busy || error || notice}
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}
function sweepIfActive(s: Portfolio) {
  return s.active && !s.paused ? sweep(s) : s;
}
