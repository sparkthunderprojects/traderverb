"use client";
import { useRef, useState } from "react";

export type Shot = { id: string; label: string; icon: string; heading: string; text: string; points: string[]; html: string };

// Every panel is in the page HTML, so search engines and screen readers see all of it. The tabs only show or hide.
export function FeatureTabs({ shots }: { shots: Shot[] }) {
  const [on, setOn] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const go = (i: number) => { const n = (i + shots.length) % shots.length; setOn(n); refs.current[n]?.focus(); };
  return (
    <div>
      <div role="tablist" aria-label="Traderverb Connect features" className="mt-7 flex gap-2 overflow-x-auto pb-1 lg:flex-wrap"
        onKeyDown={(e) => { if (e.key === "ArrowRight") { e.preventDefault(); go(on + 1); } if (e.key === "ArrowLeft") { e.preventDefault(); go(on - 1); } }}>
        {shots.map((s, i) => (
          <button key={s.id} ref={(el) => { refs.current[i] = el; }} role="tab" id={`ft-${s.id}`} aria-selected={on === i} aria-controls={`fp-${s.id}`} tabIndex={on === i ? 0 : -1}
            onClick={() => setOn(i)}
            className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-2 text-sm font-semibold ${on === i ? "border-navy bg-navy text-white" : "border-navy/25 bg-white text-navy hover:bg-mist"}`}>
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: s.icon }} />
            {s.label}
          </button>
        ))}
      </div>
      {shots.map((s, i) => (
        <div key={s.id} role="tabpanel" id={`fp-${s.id}`} aria-labelledby={`ft-${s.id}`} hidden={on !== i} className="mt-10 grid grid-cols-[minmax(0,1fr)] items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-14">
          <div>
            <h3 className="text-2xl font-extrabold sm:text-[28px]">{s.heading}</h3>
            <p className="mt-3.5 text-[17px] leading-relaxed text-slate-600">{s.text}</p>
            <ul className="mt-5 space-y-3 text-[15px] text-slate-700">{s.points.map((p) => <li key={p} className="border-l-[3px] border-brand pl-3.5 leading-snug">{p}</li>)}</ul>
          </div>
          <div>
            <div className="min-w-0 overflow-hidden" dangerouslySetInnerHTML={{ __html: s.html }} />
            <p className="mt-2.5 text-xs text-slate-500">Example data shown for illustration.</p>
          </div>
        </div>
      ))}
    </div>
  );
}
