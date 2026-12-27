import { Link } from "react-router";
import { Progress } from "@/components/ui/progress";
import { useLibrary } from "@/features/library/library-context";

/** How many questions are left today. */
export function UsageMeter() {
  const { usage } = useLibrary();
  const left = usage && Math.max(0, usage.questions_per_day - usage.questions_today);
  return (
    <Link
      to="/account?tab=usage"
      className="mb-2 block min-h-14 rounded-md px-3 py-2.5 text-sm outline-none hover:bg-sidebar-accent/60 focus-visible:ring-[3px] focus-visible:ring-sidebar-muted"
    >
      <span className="mb-2 block text-sidebar-muted">
        {left === null ? "\u00a0" : `${left.toLocaleString()} questions left today`}
      </span>
      <Progress
        value={usage && left !== null ? (100 * left) / usage.questions_per_day : 0}
        aria-label="Questions left today"
        className="h-1.5 bg-sidebar-accent [&>*]:bg-(--cover-sky)"
      />
    </Link>
  );
}
