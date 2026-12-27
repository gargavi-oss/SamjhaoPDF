import { useState } from "react";
import { useLibrary } from "@/features/library/library-context";
import { usePageTitle } from "@/lib/use-page-title";
import { Conversation } from "./conversation";
import { SourcePanel } from "./source-panel";
import type { SourcePage } from "./sources";

/** The chat about all PDFs. */
export default function AskAllPage() {
  const { docs, reading } = useLibrary();
  const [openPage, setOpenPage] = useState<SourcePage | null>(null);
  usePageTitle("Ask all PDFs");
  return (
    <div className="flex min-h-0 flex-1">
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="shrink-0 border-b px-5 py-3 sm:px-10">
          <h1 className="text-lg leading-tight font-bold tracking-tight">Ask all PDFs</h1>
          <p role="status" className="text-sm text-muted-foreground">
            {docs ? `Searches ${docs.length.toLocaleString()} ${docs.length === 1 ? "PDF" : "PDFs"}` : "\u00a0"}
            {reading > 0 && `, ${reading} still being read`}
          </p>
        </header>
        <Conversation onOpenPage={setOpenPage} />
      </main>
      <SourcePanel page={openPage} onClose={() => setOpenPage(null)} />
    </div>
  );
}
