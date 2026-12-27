import type { ReactNode } from "react";
import { Link } from "react-router";
import { Logo } from "@/components/logo";
import { SiteHeader } from "./site-header";

/** Header and footer of the public pages. */
export function SiteFrame({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      {children}
      <footer className="bg-sidebar text-sidebar-foreground">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-5 py-10 text-sm sm:px-8">
          <Logo />
          <Link to="/privacy" className="ml-auto flex min-h-11 items-center text-sidebar-muted hover:text-sidebar-foreground">
            Your data
          </Link>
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
