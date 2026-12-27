import { ChevronsUpDown } from "lucide-react";
import { Link } from "react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/features/auth/auth-context";
import * as api from "@/lib/api";

export function UserMenu({ onNavigate }: { onNavigate?: () => void }) {
  const { user, setUser } = useAuth();

  async function logOut() {
    try {
      await api.logOut();
      setUser(null);
    } catch (e) {
      toast.error((e as Error).message); // still logged in, so say so
    }
  }

  return (
    <div className="grid min-w-0 flex-1 gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="w-full justify-between px-3 font-medium text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground dark:hover:bg-sidebar-accent">
            <span className="truncate">{user?.name}</span>
            <ChevronsUpDown className="text-sidebar-muted" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-(--radix-dropdown-menu-trigger-width)">
          <DropdownMenuLabel className="truncate font-normal text-muted-foreground">
            {user?.email}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link to="/account" onClick={onNavigate}>
              Settings
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={logOut}>Log out</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
