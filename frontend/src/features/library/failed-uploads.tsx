import { useLibrary } from "./library-context";

export function FailedUploads() {
  const { failed } = useLibrary().uploads;
  if (!failed.length) return null;
  return (
    <details
      role="alert"
      open={failed.length <= 5}
      className="rounded-lg border border-highlight bg-card px-5 py-4 text-sm"
    >
      <summary className="cursor-pointer font-medium">
        {failed.length} {failed.length === 1 ? "file wasn't" : "files weren't"} added
      </summary>
      <ul className="mt-2 grid max-h-60 gap-1 overflow-y-auto">
        {failed.map((file, i) => (
          <li key={i} className="break-words">
            {file.name}: <span className="text-muted-foreground">{file.reason}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}
