import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { usePageTitle } from "@/lib/use-page-title";
import { SiteFrame } from "./site-frame";

export function NotFoundPage() {
  usePageTitle("Page not found");
  return (
    <SiteFrame>
      <main className="mx-auto min-h-[65dvh] max-w-6xl px-5 py-24 sm:px-8">
        <h1 className="text-5xl font-bold tracking-tight">Page not found</h1>
        <p className="mt-4 text-lg text-muted-foreground">The address may be wrong, or the page has moved.</p>
        <Button size="lg" className="mt-8" asChild>
          <Link to="/">Go to the start page</Link>
        </Button>
      </main>
    </SiteFrame>
  );
}
