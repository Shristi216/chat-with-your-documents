import { extractText, getDocumentProxy } from "unpdf";
import type { PageText } from "./chunking.js";

export async function extractPdfPages(fileBytes: Buffer): Promise<PageText[]> {
  const pdf = await getDocumentProxy(new Uint8Array(fileBytes));
  const { text } = await extractText(pdf, { mergePages: false });
  const pageTexts = Array.isArray(text) ? text : [text];

  return pageTexts.map((pageText, index) => ({
    pageNumber: index + 1,
    text: pageText ?? "",
  }));
}
