import { APPROACH } from '../data/projects';

export function Approach() {
  return (
    <section
      id="approach"
      className="relative z-10 border-t border-white/[0.07] bg-[#08070A]/70"
    >
      <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8 sm:py-20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="font-tech text-[10px] uppercase tracking-[0.22em] text-white/45">
              02 / Approach
            </div>
            <h2 className="mt-2.5 font-editorial text-[clamp(1.6rem,3.4vw,2.4rem)] leading-[1.05] text-[#F4EFE8]">
              A shader, a scroll impulse, one plane.
            </h2>
          </div>
          <p className="max-w-sm text-[12.5px] leading-relaxed text-white/55">
            The gallery is deliberately quiet at rest. Movement is earned by
            scrolling — and every expansion is the original thumbnail, not a
            clone.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 md:grid-cols-3">
          {APPROACH.map((item) => (
            <article key={item.code} className="bg-[#0A090C] p-5 sm:p-6">
              <div className="font-tech text-[9.5px] uppercase tracking-[0.18em] text-[#E9C46A]">
                {item.code}
              </div>
              <h3 className="mt-2.5 font-editorial text-[16px] leading-snug text-[#F4EFE8]">
                {item.title}
              </h3>
              <p className="mt-2 text-[12.5px] leading-relaxed text-white/58">
                {item.body}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="relative z-10 border-t border-white/[0.06] py-7">
      <div className="mx-auto flex max-w-[1400px] flex-col items-start justify-between gap-3 px-5 font-tech text-[10px] uppercase tracking-[0.16em] text-white/45 sm:flex-row sm:items-center sm:px-8">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-[#E9C46A]" />
          <span>Capability archive // Effect 04 — Liquid silk gallery</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="hidden sm:inline">GLSL · Three.js · FLIP</span>
          <a href="#top" className="transition-colors hover:text-white">
            Top ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
