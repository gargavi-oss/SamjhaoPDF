import { BookPlus } from "lucide-react";
import { type DragEvent, type ReactNode, useState } from "react";
import { useAddPdfs } from "./use-add-pdfs";

const hasFiles = (event: DragEvent) => event.dataTransfer.types.includes("Files");

/** Lets people drop PDFs anywhere on the page. */
export function DropTarget({ children }: { children: ReactNode }) {
  const { add } = useAddPdfs();
  const [over, setOver] = useState(false);
  return (
    <div
      className="relative flex min-h-0 flex-1 flex-col"
      onDragEnter={(event) => hasFiles(event) && setOver(true)}
      onDragOver={(event) => hasFiles(event) && event.preventDefault()}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false);
      }}
      onDrop={(event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        setOver(false);
        add([...event.dataTransfer.files]);
      }}
    >
      {children}
      {over && (
        <div className="pointer-events-none absolute inset-4 z-40 flex flex-col items-center justify-center gap-4 rounded-3xl border-2 border-dashed border-primary bg-background/95">
          <BookPlus className="size-10 text-primary" />
          <p className="text-2xl font-bold tracking-tight">Drop to add to your library</p>
        </div>
      )}
    </div>
  );
}
