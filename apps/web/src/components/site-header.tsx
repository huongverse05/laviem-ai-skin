import Link from "next/link";
import type { ReactNode } from "react";

// LAVIEM green "L" emblem: geometric botanical green L inside a subtle ring with accent dot.
export function LogoMark({ className, draw }: { className?: string; draw?: boolean }) {
  const strokeAnim = draw ? "mark-draw" : undefined;
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden className={className}>
      <rect
        x="4"
        y="4"
        width="56"
        height="56"
        rx="15"
        stroke="#10B981"
        strokeOpacity="0.38"
        strokeWidth="2"
        className={strokeAnim}
      />
      <path
        d="M23 17V46H44"
        stroke="#059669"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={strokeAnim}
      />
      <circle cx="42" cy="20" r="3.4" fill="#10B981" className={draw ? "mark-draw-dot" : undefined} />
    </svg>
  );
}

// Canvas ICONS used by the public pages (stroke 1.5, round caps).
const ICONS = {
  back: <path d="M15 5l-7 7 7 7" />,
  chevron: <path d="M9 5l7 7-7 7" />,
  check: <path d="M5 13l4 4L19 7" />,
  external: <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />,
  google: <path d="M20 12a8 8 0 1 1-2.34-5.66M20 12h-7" />,
  download: <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />,
};

export function CanvasIcon({ name, size }: { name: keyof typeof ICONS; size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0">
      {ICONS[name]}
    </svg>
  );
}

// WebCaseStudy / WebPrivacy / WebNotFound header: mark + wordmark, 96px at desktop, 72px at 390.
// WebLanding adds a centred `nav` (three equal columns at md) and draws the mark.
export function SiteHeader({ nav, drawMark, children }: { nav?: ReactNode; drawMark?: boolean; children?: ReactNode }) {
  return (
    <header
      className={`relative flex h-[72px] items-center justify-between pr-3 pl-5 md:h-24 md:px-14 ${nav ? "lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-6" : ""}`}
    >
      <Link href="/" className="flex items-center gap-2.5 md:gap-3" aria-label="LAVIEM Home">
        <LogoMark className="size-[26px] md:size-[30px]" draw={drawMark} />
        <span className="font-display text-[15px] tracking-[0.2em] md:text-xl">LAVIEM</span>
      </Link>
      {nav}
      {children}
    </header>
  );
}
