import { MoreHorizontal } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Doc } from "@/lib/api";
import { useLibrary } from "./library-context";

export function DocumentMenu({ doc, className }: { doc: Doc; className?: string }) {
  const { retry, remove } = useLibrary();
  const [confirming, setConfirming] = useState(false);

  async function run(action: Promise<void>, message: string) {
    try {
      await action;
      toast.success(message);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className={className} aria-label={`Options for ${doc.filename}`}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {doc.status === "failed" && (
            <DropdownMenuItem onSelect={() => run(retry(doc.id), "Trying again")}>
              Try again
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => setConfirming(true)}>Delete</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Delete this PDF?"
        description={`“${doc.filename}” with its lessons, chat and flashcards will be deleted. Answers about it in “Ask all PDFs” stay, without the quoted passages. You can't undo this.`}
        action="Delete"
        onConfirm={() => run(remove(doc.id), "PDF deleted")}
      />
    </>
  );
}
