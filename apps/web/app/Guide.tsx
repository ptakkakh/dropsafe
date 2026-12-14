import { Scene, fade } from "./Motion";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, useId } from "react";
import { ArrowRight, ArrowLeft, X, Check, Pause, Play } from "lucide-react";
import "./guide.css";

export function Safe({ stage = 1 }) {
  const id = useId().replaceAll(":", "");
  const paint = (k: string) => "url(#" + id + k + ")";
  return (
    <svg
      viewBox="0 0 360 295"
      aria-hidden="true"
      className={"steel stage" + stage}
    >
      <defs>
        {[
          ["face", "#ffed97", "#ffd331", "#faba06"],
          ["side", "#ffcf1d", "#eca70b", "#ba7600"],
          ["metal", "#f9f8ef", "#8b8d86", "#f8f7ed", "#686965"],
          ["black", "#565751", "#252620", "#141511"],
        ].map(([k, ...colors]) => (
          <linearGradient key={k} id={id + k} x2={k === "metal" ? 0 : 1} y2={1}>
            {colors.map((c, i) => (
              <stop key={c} offset={i / (colors.length - 1)} stopColor={c} />
            ))}
          </linearGradient>
        ))}
        <filter
          id={id + "shadow"}
          x="-50%"
          y="-200%"
          width="200%"
          height="500%"
        >
          <feGaussianBlur stdDeviation="10" />
        </filter>
      </defs>
      <ellipse
        cx="176"
        cy="266"
        rx="114"
        ry="12"
        opacity=".24"
        filter={paint("shadow")}
      />
      <g
        transform={
          stage === 3
            ? "translate(48,55)"
            : "translate(48,55) rotate(-5 128 100)"
        }
      >
        <rect x="22" y="185" width="31" height="22" rx="6" fill="#222" />
        <rect x="182" y="185" width="31" height="22" rx="6" fill="#222" />
        <path
          d="M17 0L69 -22H245Q266 -22 266 0V144Q266 159 253 166L212 194Z"
          fill={paint("side")}
        />
        <path
          d="M15 2L58 -19Q65 -23 81 -23H242Q254 -23 260 -16L217 12Z"
          fill="#ffdf61"
        />
        <path d="M225 13L264 -9M228 19L264 -2" stroke="#ffe68b" opacity=".5" />
        <rect
          width="226"
          height="197"
          rx="23"
          fill={paint("face")}
          stroke="#ffe582"
          strokeWidth="2"
        />
        <rect x="15" y="15" width="196" height="168" rx="15" fill="#211e15" />
        <rect
          x="19"
          y="19"
          width="187"
          height="158"
          rx="12"
          fill={paint("face")}
          stroke="#ffe78c"
          strokeWidth="2"
        />
        {[37, 122].map((y) => (
          <g key={y}>
            <rect
              x="197"
              y={y + 3}
              width="19"
              height="43"
              rx="5"
              fill="#9c660e"
            />
            <rect
              x="196"
              y={y}
              width="19"
              height="42"
              rx="5"
              fill={paint("black")}
            />
            <rect
              x="196"
              y={y + 10}
              width="19"
              height="22"
              rx="2"
              fill={paint("metal")}
            />
          </g>
        ))}
        <rect
          x="54"
          y="34"
          width="116"
          height="17"
          rx="7"
          fill="#b48609"
          stroke="#ffef9f"
          strokeWidth="2"
        />
        <rect x="56" y="36" width="112" height="12" rx="5" fill="#171712" />
        {stage === 0 && (
          <g transform="translate(68 -14)">
            <g className="deposit">
              <rect width="90" height="58" rx="9" fill={paint("black")} />
              <text x="10" y="20" fontSize="10" fontWeight="800" fill="#fff">
                Dropsafe
              </text>
              <path d="M0 39H90" stroke="#ffcf19" strokeWidth="8" />
            </g>
          </g>
        )}
        <g transform="translate(111 107)">
          <circle cy="5" r="44" fill="#9f6908" />
          <circle r="44" fill={paint("metal")} />
          <circle r="40" fill="#1b1b19" />
          <g className="dial">
            {Array.from({ length: 48 }, (_, i) => (
              <path
                key={i}
                d={i % 4 ? "M0 -37V-34" : "M0 -38V-31"}
                stroke={i === 0 ? "#ffcd1b" : "#eee"}
                strokeWidth={i % 4 ? 1 : 2.4}
                transform={"rotate(" + 7.5 * i + ")"}
              />
            ))}
            <circle r="27" fill={paint("metal")} />
            <circle r="24" fill={paint("black")} />
            <path
              d="M0 -22V-11"
              stroke="#ffd029"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </g>
        </g>
        {[0, 1, 2, 3].map((i) => (
          <path
            key={i}
            transform={"translate(" + i * 7 + " 0)"}
            d="M150 161l5-9h5l-5 9z"
            fill="#28271d"
          />
        ))}
        <text x="31" y="163" fontSize="9" fontWeight="900" fill="#302701">
          Dropsafe
        </text>
      </g>
      {stage === 2 && (
        <g transform="translate(232 181) rotate(7)">
          <rect width="105" height="54" rx="15" fill={paint("black")} />
          <text
            x="52"
            y="36"
            textAnchor="middle"
            fill="#ffdc39"
            fontWeight="800"
            fontSize="26"
          >
            72 h
          </text>
        </g>
      )}
    </svg>
  );
}
const scenes = [
  [
    "Keep only what you need.",
    "Choose how much to keep handy. Dropsafe estimates how much of your wallet someone could cash out in ten minutes.",
  ],
  [
    "The rest goes into your vault.",
    "Dropsafe uses CoinGecko prices and liquidity to decide what to move. Your approval only allows transfers into your own vault.",
  ],
  [
    "Withdrawals take 72 hours.",
    "You or your guardian can cancel a withdrawal. After the wait, only your wallet can receive the tokens.",
  ],
];
export function Welcome({
  finish,
  skip,
  picker,
  balance,
}: {
  finish: () => void;
  skip: () => void;
  picker: React.ReactNode;
  balance: string;
}) {
  const [step, move] = useState(0),
    [paused, pause] = useState(false);
  const next = () => (step === 2 ? finish() : move(step + 1));
  useEffect(() => {
    const id =
      !paused &&
      step === 1 &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
        ? setTimeout(() => move(step + 1), 8500)
        : null;
    function keys(e: KeyboardEvent) {
      if (e.target instanceof Element && e.target.closest(".currency")) {
        if (e.key === "Escape") skip();
        return;
      }
      if (e.key === "Escape") skip();
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") move(Math.max(0, step - 1));
    }
    addEventListener("keydown", keys);
    return () => {
      if (id) clearTimeout(id);
      removeEventListener("keydown", keys);
    };
  });
  return (
    <main className="welcome">
      <div className="bar">
        <div className="steps">
          {scenes.map((_, i) => (
            <button
              key={i}
              aria-label={"Step " + (i + 1)}
              onClick={() => move(i)}
              className={i <= step ? "done" : ""}
            />
          ))}
        </div>
        <button
          className="plain"
          style={{ visibility: step === 1 ? "visible" : "hidden" }}
          aria-label={paused ? "Resume" : "Pause"}
          onClick={() => pause(!paused)}
        >
          {paused ? <Play /> : <Pause />}
        </button>
        <button className="plain" onClick={skip}>
          Skip
        </button>
      </div>
      <Scene as="section" id={step} aria-live="polite">
        {step === 0 ? (
          <div className="introcard">
            <div className="card c0">
              <div className="bar">
                Pocket<b>Dropsafe</b>
              </div>
              <strong>{balance}</strong>
              <span>••••　2846</span>
            </div>
          </div>
        ) : (
          <Safe stage={step === 1 ? 0 : 2} />
        )}
        <h2>{scenes[step][0]}</h2>
        <p>{scenes[step][1]}</p>
        {step === 0 && (
          <div className="currencyChoice">
            <b>Display currency</b>
            {picker}
          </div>
        )}
      </Scene>
      <div className="actions">
        {step > 0 && (
          <button aria-label="Back" onClick={() => move(step - 1)}>
            <ArrowLeft />
          </button>
        )}
        <button className="yellow" onClick={next}>
          {step === 2 ? "Open pocket" : "Next"}
          <ArrowRight />
        </button>
      </div>
    </main>
  );
}
const steps = [
  [
    "balance",
    "How much is within reach?",
    "Compare the ten-minute cash-out estimate with the full market value of your pocket.",
  ],
  [
    "limit",
    "Set your limit",
    "Choose your spending limit, guardian and how to measure your exposure.",
  ],
  [
    "safe",
    "Explore your vault",
    "Check your vault balance, request a withdrawal or cancel a pending one.",
  ],
  [
    "history",
    "Review your activity",
    "See how much moved and open each Devnet transaction in Solana Explorer.",
  ],
];
export function Tour({ finish }: { finish: () => void }) {
  const reduce = useReducedMotion();
  const [i, move] = useState(0),
    [box, measure] = useState<{
      left: number;
      top: number;
      width: number;
      height: number;
      x: number;
      y: number;
    } | null>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const next = () => (i === steps.length - 1 ? finish() : move(i + 1));
  useEffect(() => {
    const d = dialog.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  useEffect(() => {
    const target = document.querySelector('[data-tour="' + steps[i][0] + '"]');
    if (!target) {
      finish();
      return;
    }
    target.scrollIntoView({ block: "center", behavior: "instant" });
    function update() {
      if (!target) return;
      const r = target.getBoundingClientRect();
      const w = Math.min(345, innerWidth - 28);
      const h =
        dialog.current?.querySelector<HTMLElement>(".note")?.offsetHeight ?? 0;
      measure({
        left: r.left - 5,
        top: r.top - 5,
        width: r.width + 10,
        height: r.height + 10,
        x: Math.max(
          14,
          Math.min(innerWidth - w - 14, r.left + r.width / 2 - w / 2),
        ),
        y: Math.max(
          8,
          Math.min(
            innerHeight - h - 8,
            r.bottom + 22 + h < innerHeight ? r.bottom + 18 : r.top - h - 18,
          ),
        ),
      });
    }
    function keys(e: KeyboardEvent) {
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") move(Math.max(0, i - 1));
    }
    update();
    const timer = setTimeout(update, 420);
    addEventListener("resize", update);
    addEventListener("scroll", update);
    addEventListener("keydown", keys);
    return () => {
      clearTimeout(timer);
      removeEventListener("resize", update);
      removeEventListener("scroll", update);
      removeEventListener("keydown", keys);
    };
  }, [i]);
  return (
    <motion.dialog
      {...fade(reduce)}
      aria-label="App tour"
      className="tour"
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        finish();
      }}
    >
      {box && (
        <div
          className="focus"
          style={{
            left: box.left,
            top: box.top,
            width: box.width,
            height: box.height,
          }}
        />
      )}
      <section className="note" style={{ left: box?.x, top: box?.y }}>
        <div className="bar">
          <small>
            {i + 1} / {steps.length}
          </small>
          <button aria-label="Close tour" className="plain" onClick={finish}>
            <X />
          </button>
        </div>
        <Scene id={i}>
          <h3>{steps[i][1]}</h3>
          <p>{steps[i][2]}</p>
        </Scene>
        <div className="bar">
          <button
            className="plain"
            onClick={() => (i ? move(i - 1) : finish())}
          >
            {i ? "Back" : "Skip"}
          </button>
          <button className="yellow" onClick={next}>
            {i === 3 ? "Done" : "Next"}
            {i === 3 ? <Check /> : <ArrowRight />}
          </button>
        </div>
      </section>
    </motion.dialog>
  );
}
