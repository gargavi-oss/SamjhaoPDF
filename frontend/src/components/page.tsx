import type { ReactNode } from "react";
import { usePageTitle } from "@/lib/use-page-title";
import { cn } from "@/lib/utils";

interface Props {
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
  children?: ReactNode;
}

/** Frame of a normal page: title, optional buttons, content. */
export function Page({ title, description, actions, className, children }: Props) {
  usePageTitle(title);
  return (
    <main className="flex-1 overflow-y-auto">
      <div className={cn("mx-auto max-w-6xl px-4 py-5 sm:px-10 sm:py-12", className)}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 sm:mb-8 sm:gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">{title}</h1>
            {description && <p className="mt-2 break-words text-muted-foreground">{description}</p>}
          </div>
          {actions}
        </div>
        {children}
      </div>
    </main>
  );
}
