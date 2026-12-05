"use client";
import { useEffect, useRef, useState } from "react";

// Closed contours share a center and cycle continuously without marking an answer.
const contours=Array.from({length:24},(_,i)=>{
 const radius=18+i*2.8;
 return Array.from({length:145},(_,j)=>{
 const t=2*Math.PI*j/144;
 const r=radius*(1+.14*Math.cos(3*t+i*.085));
 return (j?"L":"M")+(130+1.16*r*Math.cos(t)).toFixed(2)+" "+(94+.85*r*Math.sin(t)).toFixed(2);
 }).join(" ")+"Z";
});
export function SearchSignal() {
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(true);
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!("IntersectionObserver" in window) || !frame.current) return;
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={frame} className="optics" data-paused={paused || !visible}>
      <svg viewBox="0 0 260 188" aria-hidden="true" focusable="false" className="optics-art">
 <defs><linearGradient id="contour-ink" x2="1" y2="1"><stop stopColor="#d9f3a6"/><stop offset=".45" stopColor="#c5ec69"/><stop offset="1" stopColor="#55bda1"/></linearGradient></defs>
 <g className="contour-field" fill="none" stroke="url(#contour-ink)">{contours.map((d,i)=><path d={d} key={i} strokeWidth={i%6===0?1.6:.8} opacity={.45+(i%6)*.08}/>)}</g>
 <g fill="none" stroke="#7f9888" strokeWidth=".7" opacity=".65"><path d="M2 94h36m184 0h36M130 2v10m0 164v10"/><circle cx="130" cy="94" r="4"/></g></svg>
      <button
        type="button"
        className="motion-switch"
        aria-label={
          paused ? "Resume background animation" : "Pause background animation"
        }
        title={paused ? "Resume motion" : "Pause motion"}
        onClick={() => setPaused((p) => !p)}
      >
        <span aria-hidden="true">{paused ? "▷" : "Ⅱ"}</span>
      </button>
    </div>
  );
}
