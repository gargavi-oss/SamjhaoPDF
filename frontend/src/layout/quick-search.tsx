import { Layers, Library, MessagesSquare, Settings } from "lucide-react";
import { useEffect } from "react";
import { useNavigate } from "react-router";
import { BookSpine } from "@/components/book-cover";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useLibrary } from "@/features/library/library-context";

const PAGES = [
  ["/documents", "Library", Library],
  ["/ask", "Ask all PDFs", MessagesSquare],
  ["/flashcards", "Flashcards", Layers],
  ["/account", "Settings", Settings],
] as const;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Jump to any PDF or page. Opens with Ctrl+K or Cmd+K. */
export function QuickSearch({ open, onOpenChange }: Props) {
  const { docs } = useLibrary();
  const navigate = useNavigate();

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        onOpenChange(!open);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  const go = (path: string) => {
    onOpenChange(false);
    navigate(path);
  };

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Search"
      description="Find a PDF or a page"
      showCloseButton={false}
    >
      <CommandInput placeholder="Find a PDF or a page" />
      <CommandList>
        <CommandEmpty>Nothing found.</CommandEmpty>
        <CommandGroup heading="Pages">
          {PAGES.map(([path, label, Icon]) => (
            <CommandItem key={path} value={label} onSelect={() => go(path)}>
              <Icon />
              {label}
            </CommandItem>
          ))}
        </CommandGroup>
        {!!docs?.length && (
          <CommandGroup heading="PDFs">
            {docs.map((doc) => (
              <CommandItem
                key={doc.id}
                value={`${doc.filename} ${doc.id}`}
                onSelect={() => go(`/documents/${doc.id}`)}
              >
                <BookSpine seed={doc.id} />
                <span className="truncate">{doc.filename}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  );
}
