// Draws flashcards as PNG pictures, in the browser and without a library.

import type { Card, Deck } from "@/lib/api";

const WIDTH = 1600;
const MARGIN = 80;
const GAP = 40;
const PAD = 44;
const COVERS = ["blue", "amber", "navy", "sky", "teal"];

interface Style {
  size: number;
  weight: number;
  line: number; // line height in pixels
}
const TITLE: Style = { size: 76, weight: 700, line: 88 };
const HEADING: Style = { size: 38, weight: 700, line: 50 };
const BODY: Style = { size: 32, weight: 400, line: 48 };
const SMALL: Style = { size: 26, weight: 500, line: 36 };
const BIG_FRONT: Style = { size: 64, weight: 700, line: 78 };
const BIG_BACK: Style = { size: 44, weight: 500, line: 66 };

/** Prepares a canvas. The size is known only after the text is measured, so it is set later. */
async function createPen() {
  const root = getComputedStyle(document.documentElement);
  const color = (name: string) => root.getPropertyValue(`--${name}`).trim();
  const family = getComputedStyle(document.body).fontFamily;
  await Promise.all([400, 500, 700].map((weight) => document.fonts.load(`${weight} 32px ${family}`)));

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  const use = (style: Style) => {
    ctx.font = `${style.weight} ${style.size}px ${family}`;
    ctx.textBaseline = "alphabetic";
  };

  function wrap(text: string, style: Style, width: number): string[] {
    use(style);
    const lines: string[] = [];
    let line = "";
    for (const word of text.split(/\s+/)) {
      const longer = line ? `${line} ${word}` : word;
      if (ctx.measureText(longer).width <= width) {
        line = longer;
        continue;
      }
      if (line) lines.push(line);
      line = "";
      // A word that is wider than the card, such as a link, is cut.
      for (const letter of word) {
        if (line && ctx.measureText(line + letter).width > width) {
          lines.push(line);
          line = "";
        }
        line += letter;
      }
    }
    return line ? [...lines, line] : lines;
  }

  function write(lines: string[], x: number, y: number, style: Style, fill: string) {
    use(style);
    ctx.fillStyle = fill;
    lines.forEach((line, i) => {
      ctx.fillText(line, x, y + i * style.line + style.line / 2 + style.size * 0.36);
    });
    return y + lines.length * style.line;
  }

  function box(x: number, y: number, width: number, height: number, fill: string, radius: number | number[]) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fill();
  }

  function start(height: number) {
    canvas.width = WIDTH;
    canvas.height = height;
    ctx.fillStyle = color("cover-paper");
    ctx.fillRect(0, 0, WIDTH, height);
  }

  return { canvas, color, wrap, write, box, start };
}

type Pen = Awaited<ReturnType<typeof createPen>>;

const coverOf = (deck: Deck) => `cover-${COVERS[deck.id % COVERS.length]}`;

/** One card with its question and answer. draw() takes a height, so a row can be equally tall. */
function layOutCard(pen: Pen, card: Card, width: number, front: Style, back: Style) {
  const question = pen.wrap(card.front, front, width - 2 * PAD);
  const answer = pen.wrap(card.back, back, width - 2 * PAD);
  const strip = 20;
  const natural = strip + PAD + question.length * front.line + 24 + answer.length * back.line + PAD;
  function draw(x: number, y: number, height: number, cover: string) {
    const ink = pen.color("cover-ink");
    pen.box(x, y, width, height, pen.color(cover), 32);
    pen.box(x, y + strip, width, height - strip, pen.color("cover-label"), [0, 0, 32, 32]);
    const below = pen.write(question, x + PAD, y + strip + PAD, front, ink);
    pen.write(answer, x + PAD, below + 24, back, ink);
  }
  return { natural, draw };
}

async function drawDeck(deck: Deck): Promise<HTMLCanvasElement> {
  const pen = await createPen();
  const inner = WIDTH - 2 * MARGIN;
  const title = pen.wrap(deck.title, TITLE, inner - 2 * PAD);
  const points = deck.points.map((point) => pen.wrap(point, BODY, inner - 2 * PAD - 40));
  const pointLines = points.reduce((sum, lines) => sum + lines.length, 0);

  const headHeight = 2 * PAD + title.length * TITLE.line + 12 + SMALL.line;
  const pointsHeight = points.length
    ? 2 * PAD + HEADING.line + 16 + pointLines * BODY.line + (points.length - 1) * 14
    : 0;

  const width = (inner - GAP) / 2;
  const cards = deck.cards.map((card, i) => {
    const alone = i % 2 === 0 && i === deck.cards.length - 1; // then it fills the row
    return layOutCard(pen, card, alone ? inner : width, HEADING, BODY);
  });
  const rows = [];
  for (let i = 0; i < cards.length; i += 2) {
    const row = cards.slice(i, i + 2);
    rows.push({ row, height: Math.max(...row.map((card) => card.natural)) });
  }
  const cardsHeight = rows.reduce((sum, { height }) => sum + height + GAP, 0);
  pen.start(MARGIN + headHeight + GAP + (pointsHeight && pointsHeight + GAP) + cardsHeight + MARGIN);

  const ink = pen.color("cover-ink");
  let y = MARGIN;
  pen.box(MARGIN, y, inner, headHeight, pen.color("cover-deep"), 40);
  const below = pen.write(title, MARGIN + PAD, y + PAD, TITLE, pen.color("cover-label"));
  const count = `${deck.cards.length} ${deck.cards.length === 1 ? "flashcard" : "flashcards"}`;
  const note = deck.basis === "general" ? `${count}, from general knowledge` : count;
  pen.write([note], MARGIN + PAD, below + 12, SMALL, pen.color("cover-label"));
  y += headHeight + GAP;

  if (points.length) {
    pen.box(MARGIN, y, inner, pointsHeight, pen.color("cover-label"), 32);
    let line = pen.write(["In short"], MARGIN + PAD, y + PAD, HEADING, ink) + 16;
    for (const point of points) {
      pen.box(MARGIN + PAD, line + BODY.line / 2 - 6, 12, 12, pen.color(coverOf(deck)), 6);
      line = pen.write(point, MARGIN + PAD + 40, line, BODY, ink) + 14;
    }
    y += pointsHeight + GAP;
  }
  for (const { row, height } of rows) {
    row.forEach((card, i) => card.draw(MARGIN + i * (width + GAP), y, height, coverOf(deck)));
    y += height + GAP;
  }
  pen.write(["SamjhaoPDF"], MARGIN, y - 4, SMALL, ink);
  return pen.canvas;
}

async function drawCard(deck: Deck, index: number): Promise<HTMLCanvasElement> {
  const pen = await createPen();
  const width = WIDTH - 2 * MARGIN;
  const card = layOutCard(pen, deck.cards[index], width, BIG_FRONT, BIG_BACK);
  const height = Math.max(420, card.natural);
  pen.start(MARGIN + height + 28 + SMALL.line + 48);
  card.draw(MARGIN, MARGIN, height, coverOf(deck));
  const footer = pen.wrap(`SamjhaoPDF: ${deck.title}`, SMALL, width).slice(0, 1);
  pen.write(footer, MARGIN, MARGIN + height + 28, SMALL, pen.color("cover-ink"));
  return pen.canvas;
}

const isHomeScreenApp = () => window.matchMedia("(display-mode: standalone)").matches;

/** Gives the picture to the user. False if they closed the share menu. */
async function save(canvas: HTMLCanvasElement, name: string): Promise<boolean> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("No picture");
  const filename = `${name.replace(/[\\/:*?"<>|]+/g, " ").trim() || "Flashcards"}.png`;

  // An app on the home screen has no downloads. Its share menu can save the picture to the photos.
  const file = new File([blob], filename, { type: "image/png" });
  if (isHomeScreenApp() && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (e) {
      if ((e as Error).name === "AbortError") return false;
      // Not allowed right now: use a normal download.
    }
  }

  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  return true;
}

export const downloadDeck = async (deck: Deck) =>
  save(await drawDeck(deck), `${deck.title} flashcards`);

export const downloadCard = async (deck: Deck, index: number) =>
  save(await drawCard(deck, index), `${deck.title} card ${index + 1}`);
