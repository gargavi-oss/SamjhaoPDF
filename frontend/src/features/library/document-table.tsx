import { Link } from "react-router";
import { BookSpine } from "@/components/book-cover";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Doc } from "@/lib/api";
import { DocumentMenu } from "./document-menu";
import { DocumentProgress } from "./document-progress";

const formatDate = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function DocumentTable({ docs }: { docs: Doc[] }) {
  return (
    <div className="overflow-hidden rounded-2xl border bg-card px-2">
      <Table className="table-fixed">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="h-12 pl-3">Name</TableHead>
            <TableHead className="hidden w-20 text-right md:table-cell">Pages</TableHead>
            <TableHead className="hidden w-40 pl-8 md:table-cell">Added</TableHead>
            <TableHead className="w-32 sm:w-48">Progress</TableHead>
            <TableHead className="w-14">
              <span className="sr-only">Options</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {docs.map((doc) => (
            <TableRow key={doc.id}>
              <TableCell className="p-0">
                <Link
                  to={`/documents/${doc.id}`}
                  title={doc.filename}
                  className="flex items-center gap-3 rounded-md px-3 py-4 font-medium outline-none hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
                >
                  <BookSpine seed={doc.id} />
                  <span className="truncate">{doc.filename}</span>
                </Link>
              </TableCell>
              <TableCell className="hidden text-right tabular-nums md:table-cell">
                {doc.page_count}
              </TableCell>
              <TableCell className="hidden pl-8 text-muted-foreground md:table-cell">
                {formatDate.format(new Date(doc.created_at))}
              </TableCell>
              <TableCell className="whitespace-normal">
                <DocumentProgress doc={doc} />
              </TableCell>
              <TableCell className="px-1 py-0">
                <DocumentMenu doc={doc} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
