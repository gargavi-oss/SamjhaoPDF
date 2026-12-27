import { useNavigate } from "react-router";
import { toast } from "sonner";
import { useLibrary } from "./library-context";

/** Adds PDFs from anywhere in the app. A single one is opened right away. */
export function useAddPdfs() {
  const { upload } = useLibrary();
  const navigate = useNavigate();

  async function add(files: File[]) {
    const added = await upload(files);
    if (files.length === 1 && added.length === 1) navigate(`/documents/${added[0].id}`);
    else if (added.length) toast.success(`Added ${added.length} PDFs`);
  }

  async function addSample() {
    try {
      const response = await fetch("/sample.pdf");
      if (!response.ok) throw new Error();
      const name = "How compound interest works.pdf";
      await add([new File([await response.blob()], name, { type: "application/pdf" })]);
    } catch {
      toast.error("The sample couldn't be loaded. Try again.");
    }
  }

  return { add, addSample };
}
