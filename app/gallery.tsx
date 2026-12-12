"use client";
import { vapor } from "./vapor";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowDown, Pause, Play } from "lucide-react";

// Project floating, rotating flecks through a perspective camera.
// Draw only while the scene is visible, at a capped pixel ratio and frame rate.
function Atmosphere({ paused, hot }: { paused: boolean; hot: boolean }) {
  const steam = useRef<HTMLCanvasElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current,
      ctx = canvas?.getContext("2d");
    const host = canvas?.closest("section");
    if (!canvas || !ctx || !host) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const vaporLayer =
      hot && steam.current && !paused && !media.matches
        ? vapor(steam.current)
        : undefined;
    let w = 0,
      h = 0,
      frame = 0,
      last = 0,
      time = 0,
      visible = false,
      dx = 0,
      dy = 0,
      x = 0,
      y = 0;
    const particles = Array.from({ length: 110 }, () => ({
      u: Math.random() - 0.5,
      v: Math.random(),
      z: Math.random() + 0.45,
      s: Math.random() * 1.7 + 0.3,
      angle: Math.random() * 6.28,
      rate: 0.03 + Math.random() * 0.06,
    }));
    const size = () => {
      const ratio = Math.min(devicePixelRatio, 1.5);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * ratio;
      canvas.height = h * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    function move(e: PointerEvent) {
      dx = e.clientX / innerWidth - 0.5;
      dy = e.clientY / innerHeight - 0.5;
    }
    function draw(now: number) {
      if (!ctx || !host) return;
      frame = requestAnimationFrame(draw);
      if (now - last < 32) return;
      time += Math.min(0.055, (now - last) / 1000);
      last = now;
      x += (dx - x) * 0.08;
      y += (dy - y) * 0.08;
      const travel = Math.max(
        0,
        Math.min(1, -host.getBoundingClientRect().top / h),
      );
      ctx.clearRect(0, 0, w, h);
      const cx = w * (w < 760 ? 0.65 : 0.73),
        cy = h * (w < 760 ? 0.26 : 0.48);
      const lamp = ctx.createRadialGradient(
        cx + x * w * 0.45,
        cy + y * h * 0.46,
        0,
        cx + x * w * 0.45,
        cy + y * h * 0.46,
        w * 0.35,
      );
      lamp.addColorStop(0, "#ffbf6426");
      lamp.addColorStop(1, "#ffb04c00");
      ctx.fillStyle = lamp;
      ctx.fillRect(0, 0, w, h);
      for (const p of particles) {
        const life = (p.v + time * p.rate) % 1,
          depth = 1 / p.z;
        const phase = p.angle + time * 0.9;
        const px =
          cx + (w * p.u * 0.74 + Math.cos(phase) * 12 + x * 68) * depth;
        const py =
          cy +
          ((0.25 - life * 0.88) * h +
            Math.sin(phase) * 6 +
            y * 28 -
            travel * 110) *
            depth;
        if (px < 0 || py < 0 || px > w || py > h) continue;
        ctx.globalAlpha =
          Math.sin(life * Math.PI) * (0.28 + 0.4 * Math.abs(Math.sin(phase)));
        ctx.fillStyle = "#ffdda3";
        ctx.beginPath();
        ctx.ellipse(
          px,
          py,
          p.s * depth,
          p.s * depth * (0.1 + 0.45 * Math.abs(Math.cos(phase))),
          phase,
          0,
          2 * Math.PI,
        );
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      vaporLayer?.draw(time, x);
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (!paused && visible && !document.hidden && !media.matches)
        frame = requestAnimationFrame(draw);
      else ctx?.clearRect(0, 0, w, h);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    const resize = new ResizeObserver(size);
    size();
    resize.observe(canvas);
    observer.observe(host);
    document.addEventListener("visibilitychange", sync);
    media.addEventListener("change", sync);
    host.addEventListener("pointermove", move);
    return () => {
      vaporLayer?.dispose();
      observer.disconnect();
      resize.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", sync);
      media.removeEventListener("change", sync);
      host.removeEventListener("pointermove", move);
    };
  }, [paused, hot]);
  return (
    <>
      <canvas aria-hidden ref={ref} />
      {hot && !paused && (
        <canvas
          className="steam"
          aria-hidden
          ref={steam}
          width={340}
          height={260}
        />
      )}
    </>
  );
}
export function Gallery({ pl }: { pl: boolean }) {
  const [active, setActive] = useState(0),
    [paused, setPaused] = useState(false);
  const names = pl
    ? ["Tagliatelle z homarem", "Przegrzebki z groszkiem", "Czekolada i maliny"]
    : [
        "Lobster tagliatelle",
        "Scallops & garden peas",
        "Chocolate & raspberry",
      ];
  return (
    <>
      <div className="backdrop" aria-hidden="true">
        {names.map((name, i) => (
          <Image
            key={name}
            src={"/course-" + i + ".webp"}
            alt=""
            fill
            sizes="100vw"
            unoptimized
            priority={i === 0}
            className={active === i ? "current" : ""}
          />
        ))}
        <Atmosphere paused={paused} hot={active !== 2} />
      </div>
      <div className="scene-bar">
        <a href="#occasions">
          <ArrowDown size={16} />
          {pl ? "Odkrywaj" : "Scroll to explore"}
        </a>
        <div className="course-controls">
          <button
            className="ambient"
            type="button"
            onClick={() => setPaused((v) => !v)}
            aria-label={
              paused
                ? pl
                  ? "Wznów animację"
                  : "Resume motion"
                : pl
                  ? "Wstrzymaj animację"
                  : "Pause motion"
            }
          >
            {paused ? <Play size={14} /> : <Pause size={14} />}
          </button>
          <span aria-live="polite" aria-atomic="true">
            {names[active]}
          </span>
          <b>
            0{active + 1} <i>/ 03</i>
          </b>
          <button
            type="button"
            aria-label={pl ? "Poprzednie danie" : "Previous dish"}
            onClick={() => setActive((active + 2) % 3)}
          >
            <ArrowLeft size={19} />
          </button>
          <button
            type="button"
            aria-label={pl ? "Następne danie" : "Next dish"}
            onClick={() => setActive((active + 1) % 3)}
          >
            <ArrowRight size={19} />
          </button>
        </div>
      </div>
    </>
  );
}
