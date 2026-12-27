import { Menu, Search } from "lucide-react";
import { useState } from "react";
import { Outlet } from "react-router";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { LibraryProvider } from "@/features/library/library-context";
import { QuickSearch } from "./quick-search";
import { Sidebar } from "./sidebar";
import { TabBar } from "./tab-bar";

/** Frame of the logged-in app: a sidebar, or a menu button on small screens. */
export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  function openSearch() {
    setMenuOpen(false);
    setSearchOpen(true);
  }

  return (
    <LibraryProvider>
      <div className="flex h-dvh flex-col lg:flex-row">
        <div className="hidden w-68 shrink-0 lg:block">
          <Sidebar onSearch={openSearch} />
        </div>

        <div className="flex h-[calc(4rem+env(safe-area-inset-top))] shrink-0 items-center gap-1 border-b px-3 pt-[env(safe-area-inset-top)] lg:hidden">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="left"
              className="w-76 gap-0 border-0 text-sidebar-foreground [&>button]:top-5"
            >
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <SheetDescription className="sr-only">Pages and PDFs</SheetDescription>
              <Sidebar onSearch={openSearch} onNavigate={() => setMenuOpen(false)} />
            </SheetContent>
          </Sheet>
          <Logo to="/documents" />
          <Button variant="ghost" size="icon" aria-label="Search" className="ml-auto" onClick={openSearch}>
            <Search />
          </Button>
        </div>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <Outlet />
        </div>
        <TabBar />
      </div>
      <QuickSearch open={searchOpen} onOpenChange={setSearchOpen} />
    </LibraryProvider>
  );
}
