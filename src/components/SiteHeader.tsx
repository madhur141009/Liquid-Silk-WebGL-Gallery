import { useEffect, useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';

interface SiteHeaderProps {
  hidden?: boolean;
}

const LINKS = [
  { label: 'Index', href: 'index' },
  { label: 'Approach', href: 'approach' },
];

export function SiteHeader({ hidden = false }: SiteHeaderProps) {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const p = Math.max(0, Math.min(1, window.scrollY / max));
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${Math.max(0.004, p)})`;
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        hidden ? '-translate-y-full opacity-0' : 'translate-y-0 opacity-100'
      }`}
      aria-hidden={hidden}
      style={hidden ? { pointerEvents: 'none' } : undefined}
    >
      <div className="h-[2px] w-full bg-white/[0.05]">
        <div
          ref={barRef}
          className="h-full origin-left bg-gradient-to-r from-[#E9C46A] via-[#FF8FBE] to-[#7BF1C8]"
          style={{ transform: 'scaleX(0.004)' }}
        />
      </div>

      <div className="w-full border-b border-white/[0.07] bg-[#08070A]/72 shadow-[0_18px_44px_-28px_rgba(0,0,0,0.95)] backdrop-blur-2xl backdrop-saturate-150">
        <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between gap-3 px-4 sm:px-8">
          <a
            href="#top"
            className="flex shrink-0 items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 transition-colors hover:border-white/25"
          >
            <span className="relative flex h-2 w-2">
              <span className="silk-ping absolute inline-flex h-full w-full rounded-full bg-[#E9C46A]" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#E9C46A]" />
            </span>
            <span className="whitespace-nowrap font-tech text-[10px] uppercase tracking-[0.18em] text-[#F4EFE8] sm:text-[11px]">
              STUDY 04
              <span className="hidden text-white/40 sm:inline"> // </span>
              <span className="hidden text-white/60 sm:inline">LIQUID SILK</span>
            </span>
          </a>

          <nav
            aria-label="Sections"
            className="hidden items-center gap-7 font-tech text-[11px] uppercase tracking-[0.16em] text-white/60 md:flex"
          >
            {LINKS.map((l) => (
              <a
                key={l.href}
                href={`#${l.href}`}
                className="transition-colors hover:text-white"
              >
                {l.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1.5 font-tech text-[9px] uppercase tracking-[0.14em] text-white/50 sm:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-[#7BF1C8]" />
              WebGL · 6 planes
            </div>
            <a
              href="#index"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#E9C46A] px-3 py-1.5 font-tech text-[10px] font-semibold uppercase tracking-[0.12em] text-[#141008] transition-transform hover:scale-[1.03] active:scale-95 sm:px-3.5 sm:py-2 sm:text-[10.5px]"
            >
              View index
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
