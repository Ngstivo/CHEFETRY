"use client";
import { illuminate } from "./fire";
import { useState, useLayoutEffect, useRef } from "react";
import { Volume2, VolumeX, ArrowRight, RotateCcw } from "lucide-react";
import "./overture.css";

const key = "chefetry:grill-intro";
const duration = 8800;

export function Overture({ pl }: { pl: boolean }) {
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const retry = useRef(false);
  const sound = useRef<HTMLAudioElement>(null);
  const ref = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const play = useRef<() => void>(() => {});
  const finish = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    const track = sound.current;
    const mute = () => {
      retry.current = false;
      track?.pause();
    };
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
      mute();
      dialog?.close();
      dialog?.classList.remove("leaving");
      leaving = false;
    }
    function leave() {
      if (leaving || !dialog?.open) return;
      leaving = true;
      mute();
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

      if (track && !document.hidden) {
        track.muted = false;
        track.volume = 0.65;
        track.currentTime = 0;
        retry.current = true;
        void track.play().catch(() => {});
      }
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
    document.addEventListener("visibilitychange", mute);
    window.addEventListener("pagehide", close);
    return () => {
      close();
      document.removeEventListener("visibilitychange", mute);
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
        onClick={(event) => {
          if ((event.target as Element).closest("button")) return;
          const track = sound.current;
          if (retry.current && track?.paused) void track.play().catch(() => {});
        }}
        onKeyDown={(event) => {
          if (["Escape", "Enter", " "].includes(event.key)) return;
          const track = sound.current;
          if (retry.current && track?.paused) void track.play().catch(() => {});
        }}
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
            {"CHEFETRY".split("").map((c, i) => (
              <span key={i} style={{ animationDelay: 0.4 + i * 0.29 + "s" }}>
                {c}
              </span>
            ))}
          </div>
          <p>
            {(pl
              ? "Tu szefowie kuchni tworzą wspomnienia."
              : "Where chefs create experiences."
            )
              .split(" ")
              .map((word, i) => (
                <span key={word} style={{ animationDelay: 3 + i * 0.42 + "s" }}>
                  {i ? " " : ""}
                  {word}
                </span>
              ))}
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
        {/* Sizzling steak by danielk0104, CC0 https://freesound.org/s/723879/ */}
        <audio
          ref={sound}
          src="/steak.mp3"
          preload="none"
          onPlaying={() => {
            retry.current = false;
            setMuted(sound.current?.muted ?? false);
            setPlaying(true);
          }}
          onPause={() => setPlaying(false)}
        />
        {playing && (
          <button
            className="grillSound"
            type="button"
            onClick={() => {
              const track = sound.current;
              if (!track) return;
              track.muted = !track.muted;
              setMuted(track.muted);
            }}
          >
            {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
            {pl
              ? muted
                ? "Przywróć dźwięk"
                : "Wycisz"
              : muted
                ? "Unmute"
                : "Mute"}
          </button>
        )}
        <div className="timeline" aria-hidden="true" />
      </dialog>
    </>
  );
}
