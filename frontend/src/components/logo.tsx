import { Link } from "react-router";
import { cn } from "@/lib/utils";

export function Logo({ to = "/", className }: { to?: string; className?: string }) {
  return (
    <Link
      to={to}
      className={cn(
        "flex items-center gap-2.5 rounded-md text-xl font-bold tracking-tight outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
        className,
      )}
    >
      {/* An open book that is also a pair of leaves. */}
      <svg viewBox="0 0 28 24" className="h-7 shrink-0" aria-hidden>
        <path fill="var(--cover-coral)" d="M14 23C14 11 9 4 0 3c0 11 5 19 14 20z" />
        <path fill="var(--cover-teal)" d="M14 23C14 11 19 4 28 3c0 11-5 19-14 20z" />
      </svg>
      <span className="grid leading-none">
        SamjhaoPDF
        <span className="mt-1 text-xs font-medium tracking-normal whitespace-nowrap opacity-80">
          Learn with PDFs
        </span>
      </span>
    </Link>
  );
}
