"use client";
import { useLayoutEffect, useRef } from "react";
import {
  AnimatePresence,
  motion,
  useIsPresent,
  useReducedMotion,
} from "motion/react";
import { X } from "lucide-react";
import "./motion.css";

const arrive = { duration: 0.25, ease: [0, 0, 0.1, 1] as const };
const depart = { duration: 0.167, ease: [0.4, 0, 1, 1] as const };
const slide = {
  enter: (d: number) => ({ opacity: 0, x: 28 * d, y: d ? 0 : 10 }),
  active: { opacity: 1, x: 0, y: 0, transition: arrive },
  leave: (d: number) => ({
    opacity: 0,
    x: -28 * d,
    y: d ? 0 : -6,
    transition: depart,
  }),
};
export function Scene({
  id,
  as = "div",
  children,
  ...props
}: React.PropsWithChildren<{
  id: number;
  as?: "main" | "div" | "section";
  className?: string;
}>) {
  const last = useRef(id);
  const direction = Math.sign(id - last.current);
  useLayoutEffect(() => {
    last.current = id;
  }, [id]);
  const reduce = useReducedMotion();
  const Tag = motion[as];
  return (
    <AnimatePresence mode="wait" initial={false} custom={direction}>
      <Tag
        key={id}
        {...props}
        variants={reduce ? undefined : slide}
        custom={direction}
        initial="enter"
        animate="active"
        exit="leave"
      >
        {children}
      </Tag>
    </AnimatePresence>
  );
}

export function Reveal({ children }: React.PropsWithChildren) {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence initial={false}>
      {children && (
        <motion.div
          key="content"
          className="reveal"
          initial={{ height: 0, opacity: 0 }}
          animate={{
            height: "auto",
            opacity: 1,
            transition: reduce ? { duration: 0 } : arrive,
          }}
          exit={{
            height: 0,
            opacity: 0,
            transition: reduce ? { duration: 0 } : depart,
          }}
        >
          <div>{children}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
export function fade(reduce: boolean | null) {
  return reduce
    ? {}
    : {
        initial: { opacity: 0, y: 9 },
        animate: { opacity: 1, y: 0, transition: arrive },
        exit: { opacity: 0, y: 6, transition: depart },
      };
}
export function Amount({ children }: { children: string }) {
  const reduce = useReducedMotion();
  if (reduce || children === "••••") return <strong>{children}</strong>;
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.strong
        key={children}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0, transition: arrive }}
        exit={{ opacity: 0, y: -5, transition: depart }}
      >
        {children}
      </motion.strong>
    </AnimatePresence>
  );
}
export function Modal({
  close,
  children,
  name,
}: React.PropsWithChildren<{ name: string; close: () => void }>) {
  const ref = useRef<HTMLDialogElement>(null);
  const present = useIsPresent();
  const reduce = useReducedMotion();
  const mobile =
    typeof window !== "undefined" && matchMedia("(max-width:699px)").matches;
  const rest = mobile
    ? { y: "105%", scale: 1, opacity: 1 }
    : { y: 14, scale: 0.966, opacity: 0 };
  useLayoutEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  return (
    <motion.dialog
      ref={ref}
      className={"sheet " + name}
      data-open={present}
      aria-labelledby="modal-heading"
      initial={reduce ? false : rest}
      animate={{
        y: mobile ? "0%" : 0,
        scale: 1,
        opacity: 1,
        transition: arrive,
      }}
      exit={{ ...rest, transition: reduce ? { duration: 0 } : depart }}
      onCancel={(e) => {
        e.preventDefault();
        if (present) close();
      }}
      onClick={(e) => {
        if (present && e.target === ref.current) close();
      }}
    >
      <section inert={!present}>
        <div className="grip" aria-hidden="true" />
        <button className="icon close" aria-label="Close" onClick={close}>
          <X />
        </button>
        {children}
      </section>
    </motion.dialog>
  );
}
