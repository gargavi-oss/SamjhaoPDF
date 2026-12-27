import "katex/dist/katex.min.css";
import { memo } from "react";
import Markdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import type { Source } from "@/lib/api";
import { cn } from "@/lib/utils";
import { linkCitations } from "./citations";
import { pageKey, type SourcePage } from "./sources";

interface Props {
  text: string;
  sources?: Source[];
  pages?: SourcePage[];
  onOpenPage?: (page: SourcePage) => void;
  large?: boolean; // for reading lessons
}

const NONE: never[] = [];

/** The AI's Markdown, with tables, code and formulas. Citations become buttons for their page. */
export const AnswerText = memo(function AnswerText({
  text,
  sources = NONE,
  pages = NONE,
  onOpenPage,
  large,
}: Props) {
  return (
    <div className={cn("prose-answer text-[0.9375rem] leading-relaxed sm:text-base", large && "leading-[1.7] sm:text-[1.0625rem] sm:leading-[1.75]")}>
      {/* No images or real links: the text comes from an AI that read someone's PDF. */}
      <Markdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        disallowedElements={["img"]}
        components={{
          table: ({ children }) => (
            <div className="overflow-x-auto">
              <table>{children}</table>
            </div>
          ),
          a: ({ href, children }) => {
            const source = sources[Number(href?.match(/^#source-(\d+)$/)?.[1]) - 1];
            const page = source && pages.find((p) => p.key === pageKey(source));
            if (!page) return <>{children}</>;
            return (
              <button
                type="button"
                title={page.filename ?? undefined}
                aria-label={`Read page ${page.page}`}
                onClick={() => onOpenPage?.(page)}
                className="mx-0.5 rounded-full bg-primary/12 px-2 py-0.5 align-baseline text-xs font-medium whitespace-nowrap text-primary hover:bg-primary hover:text-primary-foreground"
              >
                p. {page.page}
              </button>
            );
          },
        }}
      >
        {linkCitations(text, sources.length)}
      </Markdown>
    </div>
  );
});
