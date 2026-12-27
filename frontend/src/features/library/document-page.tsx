import { ArrowLeft, GraduationCap, Layers, MessagesSquare } from "lucide-react";
import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { FormError } from "@/components/form-error";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DeckList } from "@/features/cards/deck-list";
import { TopicForm } from "@/features/cards/topic-form";
import { Conversation } from "@/features/chat/conversation";
import { SourcePanel } from "@/features/chat/source-panel";
import type { SourcePage } from "@/features/chat/sources";
import { LearnView } from "@/features/learn/learn-view";
import type { Doc } from "@/lib/api";
import { usePageTitle } from "@/lib/use-page-title";
import { pageCount, titleFrom } from "@/lib/utils";
import { DocumentMenu } from "./document-menu";
import { useLibrary } from "./library-context";
import { NotReady } from "./not-ready";

export default function DocumentPage() {
  const { docs, error } = useLibrary();
  const id = Number(useParams().id);
  const doc = docs?.find((d) => d.id === id);

  if (doc) return <OpenDocument key={doc.id} doc={doc} />;
  if (!docs) return <div className="p-8">{error && <FormError message={error} />}</div>;
  return (
    <Page title="PDF not found" description="It may have been deleted.">
      <Button asChild>
        <Link to="/documents">Go to your library</Link>
      </Button>
    </Page>
  );
}

/** One PDF: learn it lesson by lesson, or ask about it. */
function OpenDocument({ doc }: { doc: Doc }) {
  const [params, setParams] = useSearchParams();
  const [openPage, setOpenPage] = useState<SourcePage | null>(null);
  const [startWith, setStartWith] = useState("");
  const title = titleFrom(doc.filename);
  const wanted = params.get("tab");
  const openTab = (tab: string) => setParams(tab === "learn" ? {} : { tab }, { replace: true });
  usePageTitle(title);

  const onAsk = (text: string) => {
    setStartWith(text);
    openTab("ask");
  };

  return (
    <div className="flex min-h-0 flex-1">
      <Tabs
        value={wanted === "ask" || wanted === "cards" ? wanted : "learn"}
        onValueChange={openTab}
        className="min-w-0 flex-1 gap-0"
        asChild
      >
        <main>
          <header className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b px-3 py-3 sm:px-6">
            <Button variant="ghost" size="icon" asChild className="hidden sm:inline-flex">
              <Link to="/documents" aria-label="Library" title="Library">
                <ArrowLeft />
              </Link>
            </Button>
            <div className="min-w-0 flex-1 basis-40 pl-2 sm:pl-0">
              <h1 className="truncate text-lg leading-tight font-bold tracking-tight">{title}</h1>
              <p className="text-sm text-muted-foreground">{pageCount(doc.page_count)}</p>
            </div>
            {doc.status === "ready" && (
              <TabsList className="order-last w-full sm:order-none sm:w-fit">
                <TabsTrigger value="learn" className="px-3.5">
                  <GraduationCap /> Learn
                </TabsTrigger>
                <TabsTrigger value="ask" className="px-3.5">
                  <MessagesSquare /> Ask
                </TabsTrigger>
                <TabsTrigger value="cards" className="px-3.5">
                  <Layers /> Cards
                </TabsTrigger>
              </TabsList>
            )}
            <DocumentMenu doc={doc} />
          </header>
          {doc.status === "ready" ? (
            <>
              <TabsContent value="learn" className="flex min-h-0 data-[state=inactive]:hidden">
                <LearnView doc={doc} onOpenPage={setOpenPage} onAsk={onAsk} />
              </TabsContent>
              <TabsContent value="ask" className="flex min-h-0 flex-col data-[state=inactive]:hidden">
                <Conversation doc={doc} startWith={startWith} onOpenPage={setOpenPage} />
              </TabsContent>
              <TabsContent value="cards" className="min-h-0 overflow-y-auto px-4 py-6 sm:px-10 sm:py-10">
                <div className="mx-auto grid max-w-4xl gap-8">
                  <TopicForm documentId={doc.id} />
                  <DeckList documentId={doc.id} />
                </div>
              </TabsContent>
            </>
          ) : (
            <div className="overflow-y-auto px-6 py-8">
              <NotReady doc={doc} />
            </div>
          )}
        </main>
      </Tabs>
      <SourcePanel page={openPage} onClose={() => setOpenPage(null)} />
    </div>
  );
}
