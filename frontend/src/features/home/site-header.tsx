import { Menu } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/features/auth/auth-context";

const LINKS = [
  ["/#how", "How it works"],
  ["/#price", "Price"],
  ["/#questions", "Questions"],
];

/** Part of the page at the top. After scrolling, it becomes a floating bar of frosted glass. */
export function SiteHeader() {
  const { user, loading } = useAuth();
  const top = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setScrolled(!entry.isIntersecting));
    observer.observe(top.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div ref={top} aria-hidden className="absolute top-0 h-6 w-px" />
      <header
        data-scrolled={scrolled}
        className="group sticky top-0 z-40 px-2 pt-3 sm:px-4"
      >
        <div className="relative flex h-20 items-center justify-between gap-3 px-3 sm:gap-6 sm:px-6 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-10 lg:px-8">
          <div
            aria-hidden
            className="absolute inset-0 -z-10 rounded-2xl border bg-background/75 opacity-0 shadow-book backdrop-blur-xl backdrop-saturate-150 transition-opacity duration-300 ease-gentle group-data-[scrolled=true]:opacity-100"
          />
          <Logo className="justify-self-start" />
          <nav aria-label="Main" className="hidden gap-4 lg:flex xl:gap-8">
            {LINKS.map(([to, label]) => (
              <a
                key={to}
                href={to}
                className="flex h-11 items-center rounded-md px-4 text-[0.9375rem] font-medium whitespace-nowrap outline-none hover:bg-foreground/7 focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-1 justify-self-end sm:gap-4">
            {!loading &&
              (user ? (
                <Button asChild>
                  <Link to="/documents">Your library</Link>
                </Button>
              ) : (
                <>
                  <Button variant="ghost" asChild className="hidden hover:bg-foreground/7 lg:inline-flex">
                    <Link to="/login">Log in</Link>
                  </Button>
                  <Button asChild>
                    <Link to="/signup">Sign up</Link>
                  </Button>
                </>
              ))}
            <SmallMenu loggedOut={!loading && !user} />
          </div>
        </div>
      </header>
    </>
  );
}

/** Everything that doesn't fit in the bar on a phone. */
function SmallMenu({ loggedOut }: { loggedOut: boolean }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Menu" className="lg:hidden">
          <Menu />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52 [&>*]:min-h-11 [&>*]:px-3">
        {loggedOut && (
          <DropdownMenuItem asChild>
            <Link to="/login">Log in</Link>
          </DropdownMenuItem>
        )}
        {LINKS.map(([to, label]) => (
          <DropdownMenuItem key={to} asChild>
            <a href={to}>{label}</a>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
