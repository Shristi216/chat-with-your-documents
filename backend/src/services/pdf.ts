import { getDocumentProxy } from "unpdf";
import type { PageText } from "./chunking.js";

type TextItem = {
  str: string;
  width: number;
  transform: number[];
};

// Items on the same printed line share a baseline, give or take rounding.
const SAME_LINE_TOLERANCE = 2;

// A gap this much wider than the text's own characters is a column break
// rather than a word space.
const COLUMN_GAP_IN_CHARACTERS = 1.6;

function averageCharacterWidth(item: TextItem) {
  return item.str.length > 0 ? item.width / item.str.length : 0;
}

function groupItemsIntoLines(items: TextItem[]) {
  const lines: { baseline: number; items: TextItem[] }[] = [];

  for (const item of items) {
    if (item.str.trim().length === 0) continue;

    const baseline = item.transform[5];
    const line = lines.find((candidate) => Math.abs(candidate.baseline - baseline) <= SAME_LINE_TOLERANCE);

    if (line) {
      line.items.push(item);
    } else {
      lines.push({ baseline, items: [item] });
    }
  }

  // Pages are read top to bottom, and PDF y-coordinates grow upwards.
  lines.sort((a, b) => b.baseline - a.baseline);
  for (const line of lines) line.items.sort((a, b) => a.transform[4] - b.transform[4]);

  return lines;
}

// Extracting a page as plain text throws away the horizontal gaps that make a
// table a table, which leaves rows looking like ordinary prose. Rebuilding each
// line from item positions keeps the columns apart, so a table can be
// recognised later and so the model sees values under the right headings.
function buildLineText(items: TextItem[]) {
  let line = "";
  let previousEnd: number | null = null;

  for (const item of items) {
    const start = item.transform[4];
    const characterWidth = averageCharacterWidth(item);

    if (previousEnd !== null) {
      const gap = start - previousEnd;
      const gapInCharacters = characterWidth > 0 ? gap / characterWidth : 0;

      if (gapInCharacters >= COLUMN_GAP_IN_CHARACTERS) {
        line += " ".repeat(Math.max(2, Math.round(gapInCharacters)));
      } else if (gap > 0 && !line.endsWith(" ")) {
        line += " ";
      }
    }

    line += item.str;
    previousEnd = start + item.width;
  }

  return line.trimEnd();
}

export async function extractPdfPages(fileBytes: Buffer): Promise<PageText[]> {
  const pdf = await getDocumentProxy(new Uint8Array(fileBytes));
  const pages: PageText[] = [];

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const lines = groupItemsIntoLines(content.items as TextItem[]);

    pages.push({
      pageNumber,
      text: lines.map((line) => buildLineText(line.items)).join("\n"),
    });
  }

  return pages;
}
