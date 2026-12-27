import { Progress } from "@/components/ui/progress";
import { useLibrary } from "./library-context";

export function UploadProgress() {
  const { done, total } = useLibrary().uploads;
  if (total < 2) return null; // a single file is quick, and opens by itself
  return (
    <div role="status" className="rounded-lg border bg-card px-5 py-4">
      <p className="mb-3 flex justify-between gap-4 text-sm">
        <span className="font-medium">
          Uploading {Math.min(done + 1, total)} of {total}
        </span>
        <span className="text-muted-foreground">Keep this tab open</span>
      </p>
      <Progress value={(100 * done) / total} aria-label="Upload" className="h-2" />
    </div>
  );
}
