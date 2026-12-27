import { Link } from "react-router";
import { BookCover } from "@/components/book-cover";
import type { Doc } from "@/lib/api";
import { pageCount, titleFrom } from "@/lib/utils";
import { DocumentMenu } from "./document-menu";
import { DocumentProgress } from "./document-progress";
import { isWaiting } from "./library-context";

/** A PDF on the shelf. */
export function BookCard({ doc }: { doc: Doc }) {
  return (
    <li className="group relative grid min-w-0 content-start gap-1.5 sm:gap-3 [content-visibility:auto] [contain-intrinsic-size:auto_20rem]">
      <Link
        to={`/documents/${doc.id}`}
        title={doc.filename}
        className="rounded-r-xl outline-none transition-transform duration-300 ease-gentle hover:-translate-y-1.5 focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
      >
        <BookCover title={titleFrom(doc.filename)} seed={doc.id} footer={pageCount(doc.page_count)}>
          {isWaiting(doc) && (
            <div className="absolute inset-0 flex items-start justify-center bg-background/70 pt-[28%]">
              <span className="scanner scale-150" />
            </div>
          )}
        </BookCover>
      </Link>
      <div className="flex items-start text-xs sm:gap-1 sm:text-sm">
        <div className="min-w-0 flex-1 pt-3">
          <DocumentProgress doc={doc} />
        </div>
        <DocumentMenu doc={doc} className="-mr-2" />
      </div>
    </li>
  );
}
