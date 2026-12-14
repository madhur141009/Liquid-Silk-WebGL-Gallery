import { ArrowDown, Sparkles } from 'lucide-react';

const META = [
  { k: 'Studies', v: '06' },
  { k: 'Years', v: '2023—25' },
  { k: 'Medium', v: 'WebGL / GLSL' },
];

export function Hero() {
  return (
    <section
      id="top"
      className="relative z-10 mx-auto max-w-[1400px] px-5 pb-6 pt-24 sm:px-8 sm:pb-8 sm:pt-28"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-tech text-[10px] uppercase tracking-[0.2em] text-white/65">
            <Sparkles className="h-3 w-3 text-[#E9C46A]" />
            Effect 04 — WebGL surface study
          </div>

          <h1 className="mt-5 font-display text-[clamp(2.9rem,9vw,7.6rem)] leading-[0.86] text-[#F4EFE8]">
            Liquid
            <br />
            <span className="font-serif-display italic text-[#E9C46A]">
              silk.
            </span>
          </h1>
        </div>

        <div className="lg:col-span-4 lg:pb-3">
          <p className="max-w-sm text-[14px] leading-relaxed text-white/68 sm:text-[15px]">
            An editorial index where every photograph lives on a WebGL plane.
            Scroll quickly and the surfaces bend like fabric; open a study and
            the same plane becomes the hero.
          </p>

          <dl className="mt-5 flex items-start gap-6 border-t border-white/[0.08] pt-4">
            {META.map((m) => (
              <div key={m.k}>
                <dt className="font-tech text-[8.5px] uppercase tracking-[0.18em] text-white/40">
                  {m.k}
                </dt>
                <dd className="mt-0.5 font-tech text-[11px] uppercase tracking-[0.1em] text-white/80">
                  {m.v}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="mt-7 flex items-center justify-between gap-4 border-b border-white/[0.07] pb-4">
        <div className="flex items-center gap-2 font-tech text-[9px] uppercase tracking-[0.18em] text-white/40">
          <ArrowDown className="h-3 w-3 text-[#E9C46A]" />
          Scroll to browse · fast scroll bends the silk
        </div>
        <div className="hidden font-tech text-[9px] uppercase tracking-[0.18em] text-white/35 sm:block">
          Click any frame to expand
        </div>
      </div>
    </section>
  );
}
