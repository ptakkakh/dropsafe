type Flight = {
  open: () => void;
  art: React.CSSProperties;
  style: React.CSSProperties & Record<`--${string}`, string | number>;
};
import { useLayoutEffect, useRef, useState } from "react";
import { Safe } from "./Guide";
import "./passage.css";

export function usePassage() {
  const [flight, setFlight] = useState<Flight | null>(null);
  const pending = useRef(false);
  function enter(open: () => void) {
    if (pending.current) return;
    const art = document.querySelector(".hero .art");
    if (!art || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return open();
    const rect = art.getBoundingClientRect(),
      card = art.querySelector<HTMLElement>(".c1"),
      second = art.querySelector<HTMLElement>(".c0");
    if (!card || !second) return open();
    const scale = Math.min(innerWidth * 0.82, innerHeight * 0.59, 530) / 360;
    const x = innerWidth / 2 - 160 * scale,
      y = innerHeight / 2 - 131 * scale;
    const slotX = x + 160 * scale,
      slotY = y + 97 * scale;
    const factor = (99 * scale) / card.offsetWidth;
    const zoom = (1.2 * Math.hypot(innerWidth, innerHeight)) / (48 * scale);
    const toSlot = (node: HTMLElement) => ({
      dx: slotX - rect.left - node.offsetLeft - node.offsetWidth / 2,
      dy: slotY - rect.top - node.offsetTop - node.offsetHeight / 2,
    });
    const dark = toSlot(card),
      yellow = toSlot(second);
    pending.current = true;
    setFlight({
      open,
      art: {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
      },
      style: {
        "--x": x + "px",
        "--y": y + "px",
        "--s": scale,
        "--zoom": zoom,
        "--k": factor,
        "--dx": dark.dx + "px",
        "--dy": dark.dy + "px",
        "--yx": yellow.dx + "px",
        "--yy": yellow.dy + "px",
        "--rise": (card.offsetHeight * factor) / 2 + "px",
      },
    });
  }
  useLayoutEffect(() => {
    if (!flight) return;
    let changed = false;
    const swap = () => {
      if (!changed) {
        changed = true;
        flight.open();
      }
    };
    const finish = () => {
      pending.current = false;
      setFlight(null);
    };
    const skip = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        swap();
        finish();
      }
    };
    const timer = setTimeout(swap, 990);
    const end = setTimeout(finish, 1840);
    window.addEventListener("keydown", skip);
    window.addEventListener("popstate", finish);
    return () => {
      clearTimeout(timer);
      clearTimeout(end);
      window.removeEventListener("keydown", skip);
      window.removeEventListener("popstate", finish);
    };
  }, [flight]);
  return { flight, enter };
}
export function Passage({
  flight,
  children,
}: React.PropsWithChildren<{ flight: Flight | null }>) {
  if (!flight) return null;
  return (
    <div aria-hidden="true" className="passage" style={flight.style}>
      <div className="wash" />
      <div className="passSafe">
        <Safe stage={3} />
      </div>
      <div className="passCards" style={flight.art}>
        {children}
      </div>
    </div>
  );
}
