import type { Source } from "@/lib/api";

/** A page that an answer cites, with the passages from it. */
export interface SourcePage {
  key: string;
  filename: string | null;
  page: number;
  passages: Source[];
}

export const pageKey = (source: Source) => `${source.document_id}-${source.page}`;

/** One entry per page, in the order the answer uses them. */
export function groupByPage(sources: Source[]): SourcePage[] {
  const pages = new Map<string, SourcePage>();
  for (const source of sources) {
    const key = pageKey(source);
    const { filename, page } = source;
    const entry = pages.get(key) ?? { key, filename, page, passages: [] };
    entry.passages.push(source);
    pages.set(key, entry);
  }
  return [...pages.values()];
}
