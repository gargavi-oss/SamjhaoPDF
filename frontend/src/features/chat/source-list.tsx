import { FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SourcePage } from "./sources";

interface Props {
  pages: SourcePage[];
  showNames: boolean;
  onOpenPage: (page: SourcePage) => void;
}

export function SourceList({ pages, showNames, onOpenPage }: Props) {
  if (!pages.length) return null;
  return (
    <ul aria-label="Sources" className="flex flex-wrap gap-2">
      {pages.map((page) => (
        <li key={page.key} className="max-w-full">
          <button
            type="button"
            onClick={() => onOpenPage(page)}
            className="flex max-w-full items-center gap-2 rounded-full border bg-card px-3.5 py-2 text-sm outline-none hover:border-primary hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <FileText className="size-3.5 shrink-0" />
            {showNames && page.filename && <span className="max-w-52 truncate">{page.filename}</span>}
            <span className={cn("shrink-0", showNames && "text-muted-foreground")}>Page {page.page}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
