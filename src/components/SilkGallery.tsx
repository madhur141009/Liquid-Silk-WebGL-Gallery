import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  MoveDown,
  X,
} from 'lucide-react';
import { PROJECTS, type Project } from '../data/projects';
import { SilkGallery as SilkEngine } from '../lib/silkGallery';

const viewportRect = () => ({
  x: 0,
  y: 0,
  w: Math.max(1, window.innerWidth),
  h: Math.max(1, window.innerHeight),
});

export function SilkGallery({
  onStudyChange,
}: {
  onStudyChange?: (open: boolean) => void;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<SilkEngine | null>(null);
  const photoRefs = useRef(new Map<string, HTMLDivElement>());
  const openerRef = useRef<HTMLElement | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const [loaded, setLoaded] = useState<Record<string, boolean>>({});
  const [fallback, setFallback] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const [intensity, setIntensity] = useState(1);
  const active = useMemo(
    () => PROJECTS.find((p) => p.id === activeId) ?? null,
    [activeId]
  );

  /* ---------------- engine lifecycle ---------------- */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let engine: SilkEngine;
    try {
      engine = new SilkEngine(canvas, {
        onLoad: (id) => setLoaded((prev) => ({ ...prev, [id]: true })),
      });
    } catch {
      setFallback(true);
      return;
    }
    engineRef.current = engine;

    PROJECTS.forEach((p) => {
      const el = photoRefs.current.get(p.id);
      if (!el) return;
      engine.addPlane(p.id, el, p.image);
      engine.setSampling(p.id, 0, 0, 1);
    });

    const io = new IntersectionObserver(
      (entries) => engine.setActive(entries.some((e) => e.isIntersecting)),
      { rootMargin: '160px 0px' }
    );
    if (sectionRef.current) io.observe(sectionRef.current);

    const ro = new ResizeObserver(() => engine.invalidateLayout());
    if (sectionRef.current) ro.observe(sectionRef.current);

    return () => {
      io.disconnect();
      ro.disconnect();
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setIntensity(intensity);
  }, [intensity]);

  /* ---------------- open / close / navigate ---------------- */
  const openStudy = useCallback((project: Project, opener: HTMLElement | null) => {
    const engine = engineRef.current;
    openerRef.current = opener;
    setActiveId(project.id);
    setClosing(false);
    engine?.expand(project.id, viewportRect());
  }, []);

  const closeStudy = useCallback(async () => {
    if (!activeId) return;
    const engine = engineRef.current;
    const el = photoRefs.current.get(activeId);

    if (engine) {
      setClosing(true);
      const target = el
        ? {
            x: el.getBoundingClientRect().left,
            y: el.getBoundingClientRect().top,
            w: el.getBoundingClientRect().width,
            h: el.getBoundingClientRect().height,
          }
        : { x: window.innerWidth / 2, y: window.innerHeight, w: 8, h: 8 };
      await engine.collapse(activeId, target);
    }

    setActiveId(null);
    setClosing(false);
    const opener = openerRef.current;
    opener?.focus?.({ preventScroll: true });
  }, [activeId]);

  const step = useCallback(
    (dir: 1 | -1) => {
      if (!activeId) return;
      const i = PROJECTS.findIndex((p) => p.id === activeId);
      const next = PROJECTS[(i + dir + PROJECTS.length) % PROJECTS.length];
      setActiveId(next.id);
      engineRef.current?.swap(next.id, viewportRect());
    },
    [activeId]
  );

  /* ---------------- expanded state side effects ---------------- */
  useEffect(() => {
    onStudyChange?.(Boolean(activeId));
  }, [activeId, onStudyChange]);

  useEffect(() => {
    if (!activeId) return;
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    const t = window.setTimeout(() => closeRef.current?.focus(), 260);
    return () => {
      window.clearTimeout(t);
      document.documentElement.style.overflow = prevOverflow;
    };
  }, [activeId]);

  useEffect(() => {
    if (!activeId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeStudy();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        step(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        step(-1);
      } else if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], [tabindex]:not([tabindex="-1"])'
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeId, closeStudy, step]);

  /* ---------------- render ---------------- */
  return (
    <>
      {/* One fixed WebGL stage behind the page; tiles are transparent windows. */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-[5] h-full w-full ${
          fallback ? 'hidden' : ''
        }`}
      />

      <section
        id="index"
        ref={sectionRef}
        aria-label="Selected works"
        className={`relative z-10 mx-auto max-w-[1400px] px-5 pb-16 pt-10 transition-opacity duration-300 sm:px-8 sm:pb-20 sm:pt-14 ${
          active ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        <div className="mb-7 flex flex-col gap-5 sm:mb-9 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 font-tech text-[10px] uppercase tracking-[0.22em] text-white/50">
              <span className="h-px w-6 bg-[#E9C46A]" />
              Selected works · 2023—2025
            </div>
            <h2 className="mt-2.5 font-editorial text-[clamp(1.7rem,3.6vw,2.6rem)] leading-[1.05] text-[#F4EFE8]">
              The index
            </h2>
          </div>

          <div className="flex flex-col items-start gap-2 sm:items-end">
            <div className="flex w-full items-center gap-3 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-2 sm:w-auto">
              <span className="font-tech text-[9.5px] uppercase tracking-[0.16em] text-white/55">
                Silk
              </span>
              <input
                type="range"
                min={0.2}
                max={1.6}
                step={0.05}
                value={intensity}
                onChange={(e) => setIntensity(Number(e.target.value))}
                className="silk-range w-28 sm:w-32"
                aria-label="Silk distortion intensity"
              />
              <span className="w-8 text-right font-tech text-[9.5px] tabular-nums text-[#E9C46A]">
                {intensity.toFixed(2)}
              </span>
            </div>
            <div className="hidden items-center gap-1.5 font-tech text-[9px] uppercase tracking-[0.16em] text-white/40 sm:flex">
              <MoveDown className="h-3 w-3 text-[#E9C46A]" />
              Scroll fast to set the surface in motion
            </div>
          </div>
        </div>

        <div className="silk-grid grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 sm:gap-y-10 lg:grid-cols-12">
          {PROJECTS.map((p, i) => (
            <div
              key={p.id}
              data-silk-slot={i}
              className={`min-w-0 lg:col-span-6 ${p.span}`}
            >
              <button
                type="button"
                onClick={(e) => openStudy(p, e.currentTarget as HTMLElement)}
                onPointerEnter={() => engineRef.current?.setHover(p.id)}
                onPointerLeave={() => engineRef.current?.setHover(null)}
                onFocus={() => engineRef.current?.setHover(p.id)}
                onBlur={() => engineRef.current?.setHover(null)}
                aria-label={`Open ${p.title} — ${p.category}`}
                className="group block w-full cursor-pointer text-left focus:outline-none"
              >
                <div
                  ref={(el) => {
                    if (el) photoRefs.current.set(p.id, el);
                    else photoRefs.current.delete(p.id);
                  }}
                  role={fallback ? 'img' : undefined}
                  aria-label={fallback ? `${p.title} — ${p.tagline}` : undefined}
                  className={`relative ${p.aspect} w-full overflow-hidden rounded-[14px] border border-white/[0.08] transition-colors duration-300 group-hover:border-white/25`}
                >
                  {/* Fallback image (WebGL hidden or unavailable) */}
                  <img
                    src={p.image}
                    alt={`${p.title} — ${p.tagline}`}
                    loading={i < 2 ? 'eager' : 'lazy'}
                    decoding="async"
                    className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
                      fallback ? 'opacity-100' : 'opacity-0'
                    }`}
                  />

                  {!loaded[p.id] && !fallback && (
                    <span className="silk-loading absolute inset-0 flex items-center justify-center font-tech text-[9px] uppercase tracking-[0.2em] text-white/40">
                      Loading surface
                    </span>
                  )}

                  <span className="pointer-events-none absolute right-3 top-3 z-10 flex h-7 w-7 items-center justify-center rounded-full border border-white/25 bg-black/40 text-white opacity-0 backdrop-blur-md transition-opacity duration-300 group-hover:opacity-100 group-focus:opacity-100">
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>

                  <span className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-3 p-3.5 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus:opacity-100">
                    <span className="rounded-full border border-white/15 bg-black/45 px-2.5 py-1 font-tech text-[9px] uppercase tracking-[0.16em] text-white/85 backdrop-blur-md">
                      Open study
                    </span>
                    <span className="font-tech text-[9px] uppercase tracking-[0.14em] text-white/55">
                      {p.year}
                    </span>
                  </span>
                </div>

                <div className="mt-3 flex items-start justify-between gap-4">
                  <div className="flex min-w-0 items-baseline gap-3">
                    <span className="font-tech text-[10px] tabular-nums text-white/35">
                      {p.index}
                    </span>
                    <h3 className="truncate font-editorial text-[15.5px] leading-tight text-[#F4EFE8] decoration-[#E9C46A] decoration-1 underline-offset-4 group-hover:underline sm:text-base">
                      {p.title}
                    </h3>
                  </div>
                  <div className="shrink-0 text-right font-tech text-[9px] uppercase tracking-[0.14em] text-white/45">
                    {p.category}
                    <span className="mx-1.5 text-white/20">/</span>
                    <span className="tabular-nums">{p.year}</span>
                  </div>
                </div>
              </button>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-5 font-tech text-[9.5px] uppercase tracking-[0.16em] text-white/40">
          <span>06 studies · real-time shader · no reload</span>
          <span className="flex items-center gap-1.5 text-white/55">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full rounded-full bg-[#7BF1C8] silk-ping" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#7BF1C8]" />
            </span>
            WebGL {fallback ? 'fallback' : 'active'}
          </span>
        </div>
      </section>

      {/* ================= Expanded case study ================= */}
      {active && (
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={`study-${active.id}-title`}
          className="fixed inset-0 z-40"
        >
          {/* Fallback image when WebGL is unavailable */}
          {fallback && (
            <img
              src={active.image}
              alt={`${active.title} — ${active.tagline}`}
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
                closing ? 'opacity-0' : 'opacity-100'
              }`}
            />
          )}

          {/* Scrims keep the type readable over the photograph */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#070607]/75 via-transparent to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[72%] bg-gradient-to-t from-[#08070A] via-[#08070A]/85 to-transparent"
          />

          <div
            className={`relative flex h-full flex-col justify-between px-5 pb-6 pt-5 transition-opacity duration-300 sm:px-8 sm:pb-9 sm:pt-6 ${
              closing ? 'opacity-0' : 'opacity-100'
            }`}
          >
            {/* Top bar */}
            <div className="flex items-start justify-between gap-4">
              <div className="silk-rise flex items-center gap-3 rounded-full border border-white/12 bg-[#0B0A0C]/60 px-3 py-1.5 backdrop-blur-xl">
                <span className="font-tech text-[9.5px] uppercase tracking-[0.18em] text-[#E9C46A]">
                  {active.index} / 06
                </span>
                <span className="h-3 w-px bg-white/15" />
                <span className="font-tech text-[9.5px] uppercase tracking-[0.16em] text-white/65">
                  {active.category}
                </span>
              </div>

              <div className="silk-rise flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="Previous study"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#0B0A0C]/60 text-white/75 backdrop-blur-xl transition-colors hover:border-white/40 hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="Next study"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#0B0A0C]/60 text-white/75 backdrop-blur-xl transition-colors hover:border-white/40 hover:text-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  ref={closeRef}
                  type="button"
                  onClick={closeStudy}
                  className="ml-1 flex h-9 items-center gap-2 rounded-full border border-white/15 bg-[#0B0A0C]/60 px-3.5 font-tech text-[9.5px] uppercase tracking-[0.16em] text-white/80 backdrop-blur-xl transition-colors hover:border-white/40 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                  Close
                  <span className="hidden text-white/35 sm:inline">esc</span>
                </button>
              </div>
            </div>

            {/* Bottom editorial block */}
            <div
              key={active.id}
              className={`silk-content pointer-events-auto max-w-[820px] ${
                closing ? 'pointer-events-none' : ''
              }`}
            >
              <div className="mb-2 flex items-center gap-2 font-tech text-[9.5px] uppercase tracking-[0.2em] text-[#E9C46A]">
                <span className="h-px w-7 bg-[#E9C46A]" />
                {active.title}
              </div>

              <h2
                id={`study-${active.id}-title`}
                className="font-display text-[clamp(2.1rem,6.4vw,5.4rem)] leading-[0.94] text-[#F7F2EA] [text-wrap:balance]"
              >
                {active.tagline}
              </h2>

              <p className="mt-3 max-w-xl text-[12.5px] leading-relaxed text-white/70 sm:text-[14px]">
                {active.description}
              </p>

              <div className="mt-5 flex flex-wrap items-end justify-between gap-5">
                <dl className="grid grid-cols-2 gap-x-7 gap-y-2.5 sm:grid-cols-4">
                  {active.meta.map((m) => (
                    <div key={m.label}>
                      <dt className="font-tech text-[8.5px] uppercase tracking-[0.18em] text-white/40">
                        {m.label}
                      </dt>
                      <dd className="mt-0.5 text-[12px] text-white/85">{m.value}</dd>
                    </div>
                  ))}
                </dl>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    aria-label="Previous study"
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-2 font-tech text-[9.5px] uppercase tracking-[0.14em] text-white/75 transition-colors hover:border-white/40 hover:text-white"
                  >
                    <ArrowLeft className="h-3 w-3" />
                    Prev
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    aria-label="Next study"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E9C46A]/50 bg-[#E9C46A]/12 px-3 py-2 font-tech text-[9.5px] uppercase tracking-[0.14em] text-[#F4E3B8] transition-colors hover:bg-[#E9C46A]/20"
                  >
                    Next study
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
