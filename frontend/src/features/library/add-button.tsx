import { Plus } from "lucide-react";
import { type ComponentProps, useRef } from "react";
import { Button } from "@/components/ui/button";
import { useLibrary } from "./library-context";
import { useAddPdfs } from "./use-add-pdfs";

/** Opens the file picker. */
export function AddButton({ children = "Add PDFs", ...props }: ComponentProps<typeof Button>) {
  const { uploads } = useLibrary();
  const { add } = useAddPdfs();
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={input}
        type="file"
        multiple
        accept="application/pdf,.pdf"
        hidden
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = ""; // lets the same file be picked again
          add(files);
        }}
      />
      <Button disabled={uploads.total > 0} onClick={() => input.current?.click()} {...props}>
        <Plus />
        {children}
      </Button>
    </>
  );
}
