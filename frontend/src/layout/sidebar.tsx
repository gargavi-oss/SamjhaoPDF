import { Layers, Library, type LucideIcon, MessagesSquare, Search } from "lucide-react";
import type { ReactNode } from "react";
import { NavLink, useLocation, useParams } from "react-router";
import { BookSpine } from "@/components/book-cover";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { useLibrary } from "@/features/library/library-context";
import { cn, titleFrom } from "@/lib/utils";
import { UsageMeter } from "./usage-meter";
import { UserMenu } from "./user-menu";

const RECENT = 12;
const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent);

interface Props {
  onSearch: () => void;
  onNavigate?: () => void;
}

export function Sidebar({ onSearch, onNavigate }: Props) {
  const { docs } = useLibrary();
  const params = useParams();
  const openId = useLocation().pathname.startsWith("/documents/") ? Number(params.id) : null;
  const recent = docs?.slice(0, RECENT) ?? [];
  const open = docs?.find((doc) => doc.id === openId);
  if (open && !recent.includes(open)) recent.unshift(open);

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="px-5 pt-6 pb-5">
        <Logo to="/documents" className="w-fit" />
      </div>
      <div className="px-3 pb-3">
        <button
          type="button"
          onClick={onSearch}
          className="flex h-11 w-full items-center gap-3 rounded-md bg-sidebar-accent px-3 text-sm text-sidebar-muted outline-none hover:text-sidebar-foreground focus-visible:ring-[3px] focus-visible:ring-sidebar-muted"
        >
          <Search className="size-4" />
          Search
          <kbd className="ml-auto hidden font-sans text-xs lg:inline">{isMac ? "⌘K" : "Ctrl K"}</kbd>
        </button>
      </div>
      <nav aria-label="Main" className="grid gap-1 px-3">
        <SidebarLink to="/documents" icon={Library} onClick={onNavigate} end>
          Library
        </SidebarLink>
        <SidebarLink to="/ask" icon={MessagesSquare} onClick={onNavigate}>
          Ask all PDFs
        </SidebarLink>
        <SidebarLink to="/flashcards" icon={Layers} onClick={onNavigate}>
          Flashcards
        </SidebarLink>
      </nav>
      {recent.length > 0 && (
        <nav aria-label="Recent PDFs" className="mt-6 min-h-0 flex-1 overflow-y-auto px-3 pb-3">
          <h2 className="px-3 pb-2 text-sm text-sidebar-muted">Recent</h2>
          <div className="grid grid-cols-1 gap-1">
            {recent.map((doc) => (
              <SidebarLink key={doc.id} to={`/documents/${doc.id}`} seed={doc.id} onClick={onNavigate}>
                {titleFrom(doc.filename)}
              </SidebarLink>
            ))}
          </div>
        </nav>
      )}
      <div className="mt-auto border-t border-sidebar-border p-3">
        <UsageMeter />
        <div className="flex items-center gap-1">
          <UserMenu onNavigate={onNavigate} />
          <ThemeToggle className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground dark:hover:bg-sidebar-accent" />
        </div>
      </div>
    </div>
  );
}

interface LinkProps {
  to: string;
  icon?: LucideIcon;
  seed?: number; // the PDF whose cover color is shown
  onClick?: () => void;
  end?: boolean;
  children: ReactNode;
}

function SidebarLink({ to, icon: Icon, seed, onClick, end, children }: LinkProps) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      title={typeof children === "string" ? children : undefined}
      className={({ isActive }) =>
        cn(
          "flex min-h-11 items-center gap-3 rounded-md px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-sidebar-muted",
          isActive ? "bg-sidebar-accent font-semibold" : "hover:bg-sidebar-accent/60",
        )
      }
    >
      {Icon && <Icon className="size-4.5 shrink-0 text-sidebar-muted" />}
      {seed !== undefined && <BookSpine seed={seed} />}
      <span className="truncate">{children}</span>
    </NavLink>
  );
}
