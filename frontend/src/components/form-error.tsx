import { CircleAlert } from "lucide-react";

export function FormError({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="flex gap-2.5 rounded-lg border border-highlight bg-card px-4 py-3 text-sm">
      <CircleAlert className="mt-0.5 size-4 shrink-0 text-highlight" />
      <span className="min-w-0 break-words">{message}</span>
    </p>
  );
}
