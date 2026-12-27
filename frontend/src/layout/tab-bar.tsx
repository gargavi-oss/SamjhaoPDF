import { CircleUser, Layers, Library, MessagesSquare } from "lucide-react";
import { NavLink, useLocation } from "react-router";
import { cn } from "@/lib/utils";

const TABS = [
  ["/documents", "Library", Library],
  ["/ask", "Ask", MessagesSquare],
  ["/flashcards", "Flashcards", Layers],
  ["/account", "Account", CircleUser],
] as const;

const HOME_BAR = "h-[env(safe-area-inset-bottom)]"; // the line at the bottom of an iPhone

/** The main pages at the bottom of a phone screen. An open PDF gets the full height instead. */
export function TabBar() {
  const { pathname } = useLocation();
  if (pathname.startsWith("/documents/")) return <div aria-hidden className={cn("shrink-0 lg:hidden", HOME_BAR)} />;
  return (
    <nav aria-label="Main pages" className="shrink-0 border-t bg-card lg:hidden">
      <div className="flex px-2">
      {TABS.map(([path, label, Icon]) => (
        <NavLink
          key={path}
          to={path}
          className={({ isActive }) =>
            cn(
              "flex h-15 flex-1 flex-col items-center justify-center gap-1 rounded-md text-xs font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset",
              isActive ? "text-primary" : "text-muted-foreground",
            )
          }
        >
          <Icon className="size-5.5" />
          {label}
        </NavLink>
      ))}
      </div>
      <div aria-hidden className={HOME_BAR} />
    </nav>
  );
}
