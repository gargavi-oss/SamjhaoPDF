import { useEffect } from "react";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useLibrary } from "@/features/library/library-context";

export function Usage() {
  const { usage, refreshUsage } = useLibrary();
  useEffect(refreshUsage, [refreshUsage]);

  if (!usage) return <Skeleton className="h-32" />;
  return (
    <div className="grid gap-8">
      <Meter label="Questions and lessons today" used={usage.questions_today} limit={usage.questions_per_day} />
      <Meter label="PDFs in your library" used={usage.pdfs} limit={usage.pdf_limit} />
    </div>
  );
}

function Meter({ label, used, limit }: { label: string; used: number; limit: number }) {
  return (
    <div>
      <p className="text-3xl font-bold tracking-tight tabular-nums">
        {used.toLocaleString()}
        <span className="text-lg font-normal tracking-normal text-muted-foreground">
          {" "}
          of {limit.toLocaleString()}
        </span>
      </p>
      <p className="mt-1 mb-3 text-sm text-muted-foreground">{label}</p>
      <Progress value={Math.min(100, (100 * used) / limit)} aria-label={label} className="h-2" />
    </div>
  );
}
