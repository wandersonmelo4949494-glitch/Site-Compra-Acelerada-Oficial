import { useEffect, useRef } from "react";
import { useCatalogoAvisos } from "@/hooks/useCatalogoAvisos";
import { noticeFrame, wheelDegrees } from "@/lib/avisoMotion";
import { noticeHighlights } from "@/lib/noticeHighlights";

/** Original, full-bodied road motorcycle; the front faces the travel direction. */
const MotoSvg = () => (
  <svg width="76" height="32" viewBox="0 0 108 46" fill="none" aria-hidden="true">
    {/* Body drawn facing right, reflected independently of the rotating wheels. */}
    <g transform="translate(108 0) scale(-1 1)" strokeLinejoin="round" strokeLinecap="round">
      <path d="M22 33 39 18 64 18 82 33M29 33h27l8-15" className="aviso-metal" strokeWidth="3" />
      <path d="M40 23h18l6 12-8 5H39l-5-7Z" className="aviso-engine" strokeWidth="1.5" />
      <path d="M42 27h14m-13 4h15m-13 4h12" className="aviso-metal" strokeWidth="1.4" />
      <path d="M33 17Q36 7 49 7q11 1 17 11l-6 5-22-2Z" className="aviso-body" />
      <path d="m59 15 14-7 10 4 5 11-12-2-8 10-9-8Z" className="aviso-fairing" />
      <path d="m16 12 22 2-1 5-16-1-10-5Z" className="aviso-body" />
      <path d="M20 12h16l5 3-2 3H22Z" className="aviso-seat" strokeWidth="1.5" />
      <path d="m77 18 7 15m-8-21-6-8-8-1m7 3V1m0 0h-6" className="aviso-metal" strokeWidth="2.8" />
      <path d="m81 12 4 2 2 5-6-1Z" className="aviso-headlight" />
      <path d="M72 28q11-6 20 0M13 28q10-7 20-1" className="aviso-metal" strokeWidth="2" />
      <path d="m43 37-23 2-6-3 24-3" className="aviso-exhaust" strokeWidth="2" />
    </g>
    {[26, 84].map((x) => (
      <g key={x}>
        <circle cx={x} cy="33" r="11" className="aviso-tire" strokeWidth="4" />
        <g className="aviso-wheel">
          <circle cx={x} cy="33" r="7.5" className="aviso-rim" strokeWidth="1.5" />
          <path d={`M${x} 25.5v15M${x - 7.5} 33h15M${x - 5.3} 27.7l10.6 10.6M${x + 5.3} 27.7l-10.6 10.6`} className="aviso-metal" strokeWidth="1.2" />
          <circle cx={x} cy="33" r="2.5" className="aviso-hub" />
        </g>
      </g>
    ))}
  </svg>
);

export const AvisoBar = () => {
  const { avisoAtivo, avisoTipo, avisoMensagem } = useCatalogoAvisos();
  const barRef = useRef<HTMLDivElement>(null);
  const convoyRef = useRef<HTMLDivElement>(null);
  const bikeRef = useRef<HTMLDivElement>(null);
  const messageRef = useRef<HTMLDivElement>(null);
  const repeatRef = useRef<HTMLDivElement>(null);
  const paused = useRef(false);
  const resumeTimer = useRef<number | null>(null);
  const visible = avisoAtivo && Boolean(avisoMensagem.trim());

  useEffect(() => {
    const bar = barRef.current;
    const convoy = convoyRef.current;
    const bike = bikeRef.current;
    const message = messageRef.current;
    if (!visible || !bar || !convoy || !bike || !message) return;

    const desktop = window.matchMedia("(min-width: 1024px) and (pointer: fine)");
    const tablet = window.matchMedia("(min-width: 600px) and (min-height: 600px)");
    const wheels = bike.querySelectorAll<SVGGElement>(".aviso-wheel");
    let request = 0;
    let previous = 0;
    let elapsed = 0;
    let bikeElapsed = 0;
    let dimensions = { width: 0, messageWidth: 0, leadWidth: 0, desktop: false, tablet: false };
    const measure = () => {
      dimensions = {
        width: bar.clientWidth,
        messageWidth: message.offsetWidth,
        leadWidth: message.offsetLeft,
        desktop: desktop.matches,
        tablet: !desktop.matches && tablet.matches,
      };
      elapsed = 0;
      bikeElapsed = 0;
      previous = 0;
      bike.style.visibility = "visible";
      convoy.style.visibility = "visible";
    };
    const tick = (now: number) => {
      if (previous && !paused.current && !document.hidden) {
        const delta = Math.min(now - previous, 64) / 1000;
        elapsed += delta;
        bikeElapsed += delta;
      }
      previous = now;
        const frame = noticeFrame(elapsed, dimensions, bikeElapsed);
        convoy.style.transform = `translate3d(${frame.groupX}px,0,0)`;
        bike.style.transform = `translate3d(${frame.bikeOffset}px,0,0)`;
        bike.style.visibility = frame.done || frame.bikeHidden ? "hidden" : "visible";
        const rotation = wheelDegrees(frame.bikeX - dimensions.width - 12, 11 * bike.offsetWidth / 108);
        wheels.forEach((wheel) => { wheel.style.transform = `rotate(${rotation}deg)`; });
        const repeat = repeatRef.current;
        if (repeat) {
          const show = "repeatX" in frame && typeof frame.repeatX === "number";
          repeat.style.visibility = show ? "visible" : "hidden";
          if (show) repeat.style.transform = `translate3d(${frame.repeatX}px,0,0)`;
        }
        if (frame.done) { request = 0; return; }
      request = window.requestAnimationFrame(tick);
    };
    const restart = () => {
      window.cancelAnimationFrame(request);
      measure();
      request = window.requestAnimationFrame(tick);
    };
    const observer = new ResizeObserver(restart);
    observer.observe(bar);
    observer.observe(message);
    desktop.addEventListener("change", restart);
    tablet.addEventListener("change", restart);
    restart();
    return () => {
      window.cancelAnimationFrame(request);
      observer.disconnect();
      desktop.removeEventListener("change", restart);
      tablet.removeEventListener("change", restart);
      if (resumeTimer.current) window.clearTimeout(resumeTimer.current);
      paused.current = false;
    };
  }, [visible, avisoTipo, avisoMensagem]);

  if (!visible) return null;
  const pauseTouch = () => {
    if (resumeTimer.current) window.clearTimeout(resumeTimer.current);
    paused.current = true;
  };
  const resumeTouch = () => {
    resumeTimer.current = window.setTimeout(() => { paused.current = false; }, 1200);
  };

  return (
    <div ref={barRef} className="aviso-bar relative w-full overflow-hidden h-8 md:h-9 flex items-center"
      onPointerEnter={(event) => { if (event.pointerType === "mouse") paused.current = true; }}
      onPointerLeave={(event) => { if (event.pointerType === "mouse") paused.current = false; }}
      onTouchStart={pauseTouch} onTouchEnd={resumeTouch} onTouchCancel={resumeTouch}>
      <div ref={convoyRef} className="aviso-convoy">
        <div ref={bikeRef} className="aviso-moto"><MotoSvg /></div>
        <div ref={messageRef} className="aviso-texto flex items-center whitespace-nowrap text-xs md:text-sm">
          <span className="aviso-badge text-[10px] md:text-xs font-bold rounded px-2 py-0.5 mr-3 uppercase shrink-0">{avisoTipo}</span>
          <span>{noticeHighlights(avisoMensagem).map((segment, index) => (
            <span key={index} className={segment.highlighted ? "aviso-highlight" : undefined}>{segment.text}</span>
          ))}</span>
        </div>
      </div>
      <div ref={repeatRef} aria-hidden="true" className="aviso-texto aviso-repeat flex items-center whitespace-nowrap text-xs md:text-sm">
          <span className="aviso-badge text-[10px] md:text-xs font-bold rounded px-2 py-0.5 mr-3 uppercase shrink-0">{avisoTipo}</span>
          <span>{noticeHighlights(avisoMensagem).map((segment, index) => (
            <span key={index} className={segment.highlighted ? "aviso-highlight" : undefined}>{segment.text}</span>
          ))}</span>
      </div>
    </div>
  );
};