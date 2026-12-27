import { Fragment, useState } from "react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

const LANGUAGES = [
  ["en", "English"],
  ["hi", "हिन्दी"],
  ["hinglish", "Hinglish"],
] as const;
type Language = (typeof LANGUAGES)[number][0];

// Written for this page, and shown as an example.
const PARTS: { original: string; plain: Record<Language, string> }[] = [
  {
    original:
      "Osmosis denotes the net diffusion of solvent molecules across a selectively permeable membrane.",
    plain: {
      en: "Osmosis is water moving through a wall that lets water pass, but holds back things like salt.",
      hi: "ऑस्मोसिस में पानी एक ऐसी झिल्ली से गुज़रता है जो पानी को जाने देती है, पर नमक जैसी चीज़ों को रोक लेती है।",
      hinglish: "Osmosis mein paani ek aisi jhilli se guzarta hai jo paani ko jaane deti hai, par namak jaisi cheezon ko rok leti hai.",
    },
  },
  {
    original:
      "Net flux proceeds from the region of lower solute concentration towards that of higher solute concentration.",
    plain: {
      en: "The water goes to the saltier side, as if it wanted to thin the salt out.",
      hi: "पानी ज़्यादा नमक वाली तरफ़ जाता है, जैसे वह नमक को पतला करना चाहता हो।",
      hinglish: "Paani zyada namak wali taraf jaata hai, jaise woh namak ko patla karna chahta ho.",
    },
  },
  {
    original:
      "Immersion of plant tissue in a hypertonic medium consequently results in loss of turgor.",
    plain: {
      en: "That is why cucumber slices go soft when you salt them: the water has left their cells.",
      hi: "इसीलिए नमक लगाने पर खीरे के टुकड़े नरम हो जाते हैं: पानी उनकी कोशिकाओं से निकल चुका है।",
      hinglish: "Isiliye namak lagane par kheere ke tukde naram ho jaate hain: paani unki cells se nikal chuka hai.",
    },
  },
];

/** An open book: the hard text on the left page, the teacher's words on the right one. */
export function BookDemo() {
  const [language, setLanguage] = useState<Language>("en");
  const [active, setActive] = useState(0);

  return (
    <section aria-label="Example">
      <div className="rounded-2xl bg-(--cover-blue) p-1.5 sm:rounded-3xl shadow-book sm:p-4">
        <div className="grid overflow-hidden rounded-[18px] bg-cover-label sm:rounded-[22px] text-cover-ink md:grid-cols-2">
          <div className="relative bg-black/5 p-4 pb-10 sm:p-10 sm:pb-16 md:border-r md:border-black/15">
            <h2 className="mb-2 text-xs font-semibold sm:mb-5 sm:text-sm">In the textbook</h2>
            <p className="text-[0.8125rem] leading-6 sm:text-base sm:leading-8">
              {PARTS.map((part, i) => (
                <Fragment key={i}>
                <span
                  className={cn(
                    "box-decoration-clone rounded-sm py-0.5 transition-colors duration-300",
                    i === active && "bg-(--cover-amber)/45",
                  )}
                >
                  {part.original}
                </span>{" "}
                </Fragment>
              ))}
            </p>
            <p className="absolute bottom-3.5 left-4 text-xs sm:bottom-6 sm:left-10 sm:text-sm">Page 42</p>
          </div>
          <div className="p-1.5 pt-4 sm:p-6 sm:pt-10">
            <h2 className="mb-1.5 px-2.5 text-xs font-semibold sm:mb-3 sm:px-4 sm:text-sm">From your teacher</h2>
            <ul className="grid gap-1" lang={language === "hi" ? "hi" : undefined}>
              {PARTS.map((part, i) => (
                <li key={i}>
                  <button
                    type="button"
                    aria-pressed={i === active}
                    onClick={() => setActive(i)}
                    onPointerEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    className={cn(
                      "w-full rounded-md px-2.5 py-3 text-left text-sm sm:rounded-lg sm:px-4 sm:py-3.5 sm:text-lg leading-snug font-medium outline-none transition-colors duration-300 focus-visible:ring-[3px] focus-visible:ring-(--cover-blue)",
                      i === active && "bg-(--cover-amber)/45",
                    )}
                  >
                    {part.plain[language]}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 sm:mt-4 sm:gap-3">
        <p className="text-xs text-muted-foreground sm:text-sm">An example of how SamjhaoPDF explains a textbook page.</p>
        <ToggleGroup
          type="single"
          spacing={1}
          aria-label="Language of the example"
          value={language}
          onValueChange={(value) => value && setLanguage(value as Language)}
          className="rounded-md bg-muted p-1"
        >
          {LANGUAGES.map(([code, name]) => (
            <ToggleGroupItem
              key={code}
              value={code}
              className="h-9 px-3.5 text-muted-foreground data-[state=on]:bg-card data-[state=on]:text-foreground"
            >
              {name}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
    </section>
  );
}
