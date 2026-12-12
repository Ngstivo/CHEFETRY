"use client";
import { useLayoutEffect, useRef } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import "./overture.css";

const key = "chefetry:intro";
const duration = 5200;

// A shallow field of lit particles. Pointer position changes the orbit axis,
// while objects closer to the camera appear larger and move faster.
function illuminate(canvas: HTMLCanvasElement) {
  const pen = canvas.getContext("2d");
  if (!pen) return () => {};
  const group = Array.from({ length: 155 }, () => ({
    angle: Math.random() * Math.PI * 2,
    radius: 0.29 + Math.random() * 0.38,
    z: Math.random() * 0.75 + 0.64,
    size: Math.random() ** 3 * 2.7 + 0.35,
    phase: Math.random() * 6.28,
  }));
  let w = 0,
    h = 0,
    frame = 0,
    last = 0,
    px = 0,
    py = 0,
    x = 0,
    y = 0;
  const resize = () => {
    const ratio = Math.min(devicePixelRatio, 1.5);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
  };
  const move = (e: PointerEvent) => {
    px = e.clientX / w - 0.5;
    py = e.clientY / h - 0.5;
  };
  const start = performance.now();
  const paint = (now: number) => {
    frame = requestAnimationFrame(paint);
    if (now - last < 30) return;
    last = now;
    const t = (now - start) / 1000;
    x += (px - x) * 0.08;
    y += (py - y) * 0.08;
    pen.clearRect(0, 0, w, h);
    pen.globalCompositeOperation = "lighter";
    for (const p of group) {
      const a = p.angle + (t * 0.14) / p.z;
      const r = p.radius * (1 + 0.48 * Math.exp(-t * 1.6));
      const u = w * (0.5 + (Math.cos(a) * r + x * 0.06) / p.z);
      const v =
        h *
        (0.5 + (Math.sin(a) * r * 0.86 - Math.cos(a) * 0.1 + y * 0.07) / p.z);
      const size = p.size / p.z;
      if (u < 0 || u > w || v < 0 || v > h) continue;
      const twinkle = 0.5 + 0.48 * Math.sin(t * 2.5 + p.phase);
      pen.globalAlpha = 0.7 * twinkle;
      pen.fillStyle = "#ffda91";
      pen.beginPath();
      pen.ellipse(u, v, size, size * 0.68, a, 0, Math.PI * 2);
      pen.fill();
      if (size > 1.3) {
        const light = pen.createRadialGradient(u, v, 0, u, v, size * 5);
        light.addColorStop(0, "#ffbe5290");
        light.addColorStop(1, "#ff9b1600");
        pen.fillStyle = light;
        pen.fillRect(u - size * 5, v - size * 5, size * 10, size * 10);
      }
    }
  };
  const observer = new ResizeObserver(resize);
  resize();
  observer.observe(canvas);
  window.addEventListener("pointermove", move);
  frame = requestAnimationFrame(paint);
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener("pointermove", move);
  };
}

export function Overture({ pl }: { pl: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const play = useRef<() => void>(() => {});
  const finish = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    const dialog = ref.current,
      field = canvas.current;
    if (!dialog || !field) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let timer = 0,
      release = 0,
      stop = () => {},
      leaving = false;
    function close() {
      clearTimeout(timer);
      clearTimeout(release);
      stop();
      dialog?.close();
      dialog?.classList.remove("leaving");
      leaving = false;
    }
    function leave() {
      if (leaving || !dialog?.open) return;
      leaving = true;
      clearTimeout(timer);
      try {
        sessionStorage.setItem(key, "seen");
      } catch {}
      if (reduced.matches) {
        close();
        return;
      }
      dialog.classList.add("leaving");
      release = window.setTimeout(close, 580);
    }
    function show() {
      if (!dialog || !field || dialog.open) return;
      dialog.showModal();
      timer = window.setTimeout(leave, duration);
      if (!reduced.matches) stop = illuminate(field);
    }
    play.current = show;
    finish.current = leave;
    let seen = false;
    try {
      seen = sessionStorage.getItem(key) === "seen";
    } catch {}
    if (!seen && !location.hash && !reduced.matches && window.scrollY < 10)
      show();
    reduced.addEventListener("change", close);
    window.addEventListener("pagehide", close);
    return () => {
      close();
      reduced.removeEventListener("change", close);
      window.removeEventListener("pagehide", close);
    };
  }, []);
  return (
    <>
      <button className="replay" type="button" onClick={() => play.current()}>
        <RotateCcw size={15} />
        {pl ? "Odtwórz intro" : "Replay intro"}
      </button>
      <dialog
        ref={ref}
        className="overture"
        aria-label="CHEFETRY"
        onCancel={(e) => {
          e.preventDefault();
          finish.current();
        }}
        style={{ "--duration": duration + "ms" } as React.CSSProperties}
      >
        <canvas ref={canvas} aria-hidden="true" />
        <div className="signature">
          <svg
            className="bell"
            viewBox="0 0 160 60"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <path d="M0 39h40m80 0h40M49 44h62l-4 5H53zM53 39a27 27 0 0 1 54 0ZM80 12V6m-5 0h10M61 33q2-9 12-13" />
          </svg>
          <div className="wordmark" aria-hidden="true">
            CHEFETRY
          </div>
          <p>
            {pl
              ? "Tu szefowie kuchni tworzą wspomnienia."
              : "Where chefs create experiences."}
          </p>
        </div>
        <button
          type="button"
          className="enter"
          onClick={() => finish.current()}
        >
          {pl ? "Wejdź" : "Enter"}
          <ArrowRight size={17} />
        </button>
        <div className="timeline" aria-hidden="true" />
      </dialog>
    </>
  );
}
