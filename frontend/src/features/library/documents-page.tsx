import { LayoutGrid, List, Search } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { FormError } from "@/components/form-error";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useAuth } from "@/features/auth/auth-context";
import { readSetting, saveSetting } from "@/lib/settings";
import { AddButton } from "./add-button";
import { AskBar } from "./ask-bar";
import { BookCard } from "./book-card";
import { ContinueCard, lastStudied } from "./continue-card";
import { DocumentTable } from "./document-table";
import { DropTarget } from "./drop-target";
import { FailedUploads } from "./failed-uploads";
import { FirstSteps } from "./first-steps";
import { useLibrary } from "./library-context";
import { UploadProgress } from "./upload-progress";

const ROWS = 48;
const SHELF = "grid grid-cols-3 gap-x-3.5 gap-y-5 sm:gap-y-8 md:grid-cols-4 xl:grid-cols-5 sm:gap-x-7";

function greeting() {
  const hour = new Date().getHours();
  return hour < 5 ? "Hello" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

export default function DocumentsPage() {
  const { user } = useAuth();
  const { docs, error, reading } = useLibrary();
  const [view, setView] = useState(() => readSetting("library-view", ["shelf", "list"]));
  const [filter, setFilter] = useState("");
  const [rows, setRows] = useState(ROWS);
  const search = useDeferredValue(filter.trim().toLowerCase());
  const found = docs?.filter((doc) => doc.filename.toLowerCase().includes(search)) ?? [];
  const current = docs && lastStudied(docs);

  return (
    <DropTarget>
      <Page
        title={`${greeting()}, ${user?.name.split(" ")[0]}`}
        actions={!!docs?.length && <AddButton />}
      >
        <div className="grid gap-5">
          {!!docs?.length && <AskBar />}
          {current && <ContinueCard doc={current} />}
          <UploadProgress />
          <FailedUploads />
          <FormError message={error} />
        </div>

        {!docs && !error && (
          <div className={`mt-12 ${SHELF}`} aria-label="Loading">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="aspect-[3/4] rounded-xl" />
            ))}
          </div>
        )}

        {docs?.length === 0 && <FirstSteps />}

        {!!docs?.length && (
          <section aria-label="Your library" className="mt-7 sm:mt-12">
            <div className="mb-4 sm:mb-6 flex flex-wrap items-center gap-3">
              <div className="mr-auto w-full sm:w-auto">
                <h2 className="text-lg font-bold tracking-tight sm:text-xl">Your library</h2>
                <p role="status" className="mt-0.5 text-sm text-muted-foreground">
                  {docs.length.toLocaleString()} {docs.length === 1 ? "PDF" : "PDFs"}
                  {reading > 0 && `, ${reading.toLocaleString()} still being read`}
                </p>
              </div>
              {docs.length > 5 && (
                <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
                  <Search
                    aria-hidden
                    className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                  />
                  <Input
                    type="search"
                    aria-label="Find a PDF by name"
                    placeholder="Find by name"
                    className="pl-10"
                    value={filter}
                    onChange={(event) => {
                      setFilter(event.target.value);
                      setRows(ROWS);
                    }}
                  />
                </div>
              )}
              <ToggleGroup
                type="single"
                variant="outline"
                aria-label="View"
                value={view}
                onValueChange={(next) => {
                  if (!next) return;
                  setView(next);
                  saveSetting("library-view", next);
                }}
              >
                <ToggleGroupItem value="shelf" aria-label="Shelf" className="h-11 px-3.5">
                  <LayoutGrid />
                </ToggleGroupItem>
                <ToggleGroupItem value="list" aria-label="List" className="h-11 px-3.5">
                  <List />
                </ToggleGroupItem>
              </ToggleGroup>
            </div>

            {!found.length ? (
              <p className="py-10 text-muted-foreground">No PDF has that name.</p>
            ) : view === "list" ? (
              <DocumentTable docs={found.slice(0, rows)} />
            ) : (
              <ul className={SHELF}>
                {found.slice(0, rows).map((doc) => (
                  <BookCard key={doc.id} doc={doc} />
                ))}
              </ul>
            )}
            {found.length > rows && (
              <Button variant="outline" className="mt-8" onClick={() => setRows(rows + 2 * ROWS)}>
                Show more
              </Button>
            )}
          </section>
        )}
      </Page>
    </DropTarget>
  );
}
