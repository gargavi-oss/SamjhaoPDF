import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

const COLORS = ["blue", "amber", "navy", "sky", "teal"] as const;

// Simple shapes that grow or repeat. They take the color of the cover, lighter or darker.
const ART: ReactNode[] = [
  // Hills
  <>
    <path className="light" d="M0 150c40-34 72-34 110-8s64 20 90-4v262H0z" />
    <path className="dark" d="M0 196c34-26 78-30 116-2s58 16 84-6v212H0z" />
    <circle className="light" cx="146" cy="70" r="30" />
  </>,
  // Rings of a tree
  <>
    {[176, 140, 104, 68, 34].map((r, i) => (
      <circle key={r} className={i % 2 ? "light" : "dark"} cx="200" cy="16" r={r} />
    ))}
  </>,
  // Leaves on a stem
  <>
    <path className="line" d="M100 270V20" />
    {[44, 92, 140, 188].map((y) => (
      <g key={y}>
        <path className="light" d={`M100 ${y + 30}c-8-34-40-44-72-40 6 32 36 50 72 40z`} />
        <path className="dark" d={`M100 ${y + 48}c8-34 40-44 72-40-6 32-36 50-72 40z`} />
      </g>
    ))}
  </>,
  // Pebbles
  <>
    <ellipse className="dark" cx="60" cy="66" rx="52" ry="38" />
    <ellipse className="light" cx="150" cy="104" rx="42" ry="56" />
    <ellipse className="light" cx="42" cy="152" rx="34" ry="30" />
    <ellipse className="dark" cx="112" cy="194" rx="46" ry="26" />
    <ellipse className="light" cx="168" cy="26" rx="26" ry="18" />
  </>,
  // Water
  <>
    {[30, 66, 102, 138, 174, 210].map((y) => (
      <path key={y} className="line" d={`M-10 ${y}q27-30 55 0t55 0 55 0 55 0`} />
    ))}
  </>,
];

/** The same PDF always gets the same cover. */
export function coverStyle(seed: number): CSSProperties {
  const color = `var(--cover-${COLORS[seed % COLORS.length]})`;
  return {
    backgroundColor: color,
    "--light": `color-mix(in oklab, ${color} 78%, white)`,
    "--dark": `color-mix(in oklab, ${color} 80%, black)`,
  } as CSSProperties;
}

/** The picture that fills a cover. The parent needs coverStyle() and "relative". */
export function CoverArt({ seed }: { seed: number }) {
  return (
    <svg
      viewBox="0 0 200 267"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
      className="absolute inset-0 size-full [&_.dark]:fill-(--dark) [&_.light]:fill-(--light) [&_.line]:fill-none [&_.line]:stroke-(--dark) [&_.line]:stroke-[7]"
    >
      {ART[Math.floor(seed / COLORS.length + seed) % ART.length]}
    </svg>
  );
}

interface Props {
  title: string;
  seed: number; // the id of the PDF
  footer?: string;
  className?: string;
  children?: ReactNode; // drawn over the cover, for example while a PDF is read
}

/** A PDF as a book, with its title on a label. The text grows with the cover. */
export function BookCover({ title, seed, footer, className, children }: Props) {
  return (
    <div
      style={coverStyle(seed)}
      className={cn(
        "@container relative aspect-[3/4] overflow-hidden rounded-l-sm rounded-r-xl shadow-book ring-1 ring-foreground/5",
        className,
      )}
    >
      <CoverArt seed={seed} />
      <div className="absolute inset-y-0 left-0 w-[6%] border-r border-black/15 bg-black/10" />
      <div className="absolute inset-x-[12%] bottom-[9%] rounded-md bg-cover-label px-[7cqw] py-[6cqw] text-cover-ink">
        <p className="line-clamp-4 text-[max(0.75rem,8.5cqw)] leading-[1.2] font-semibold [overflow-wrap:anywhere]">
          {title}
        </p>
        {footer && <p className="mt-[3cqw] text-[max(0.6875rem,6cqw)] leading-tight">{footer}</p>}
      </div>
      {children}
    </div>
  );
}

/** A tiny spine in the color of the cover, for lists. */
export function BookSpine({ seed, className }: { seed: number; className?: string }) {
  return (
    <span
      aria-hidden
      style={coverStyle(seed)}
      className={cn("inline-block h-6 w-4.5 shrink-0 rounded-l-[2px] rounded-r-[5px]", className)}
    >
      <span className="block h-full w-1 bg-black/20" />
    </span>
  );
}
