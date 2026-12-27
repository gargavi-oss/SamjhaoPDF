import type { ReactNode } from "react";
import { Link } from "react-router";
import { Logo } from "@/components/logo";
import { SiteHeader } from "./site-header";

/** Header and footer of the public pages. */
export function SiteFrame({ children }: { children: ReactNode }) {
  return (
    <>
      <div aria-hidden className="sky pointer-events-none absolute inset-x-0 top-0 -z-10 h-[46rem]" />
      <SiteHeader />
      {children}
      <footer className="bg-sidebar pb-[env(safe-area-inset-bottom)] text-sidebar-foreground">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-5 py-10 text-sm sm:px-11">
          <Logo />
          <Link to="/privacy" className="ml-auto flex min-h-11 items-center text-sidebar-muted hover:text-sidebar-foreground">
            Your data
          </Link>
          <a
            href="https://unsplash.com"
            className="flex min-h-11 items-center text-sidebar-muted hover:text-sidebar-foreground"
          >
            Photos from Unsplash
          </a>
          <a
            href="/#questions"
            className="flex min-h-11 items-center text-sidebar-muted hover:text-sidebar-foreground"
          >
            Questions
          </a>
        </div>
      </footer>
    </>
  );
}
