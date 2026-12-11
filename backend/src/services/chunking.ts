export type PageText = { pageNumber: number; text: string };

export type Chunk = { pageNumber: number; content: string };

const TARGET_CHUNK_CHARACTERS = 1200;
const OVERLAP_CHARACTERS = 200;

// Table rows are lines with several runs of spaces acting as column gaps.
// Splitting in the middle of a table makes the numbers meaningless, so a run
// of such lines is kept together as one chunk even if it exceeds the target.
function looksLikeTableRow(line: string) {
  return /\S\s{2,}\S/.test(line) && line.trim().length > 0;
}

function splitIntoBlocks(text: string): string[] {
  const lines = text.split("\n");
  const blocks: string[] = [];
  let currentBlock: string[] = [];
  let currentBlockIsTable = false;

  for (const line of lines) {
    const lineIsTable = looksLikeTableRow(line);
    if (currentBlock.length > 0 && lineIsTable !== currentBlockIsTable) {
      blocks.push(currentBlock.join("\n"));
      currentBlock = [];
    }
    currentBlockIsTable = lineIsTable;
    currentBlock.push(line);
  }

  if (currentBlock.length > 0) blocks.push(currentBlock.join("\n"));
  return blocks.filter((block) => block.trim().length > 0);
}

function splitLongBlock(block: string): string[] {
  if (block.length <= TARGET_CHUNK_CHARACTERS) return [block];

  const sentences = block.split(/(?<=[.!?])\s+/);
  const pieces: string[] = [];
  let currentPiece = "";

  for (const sentence of sentences) {
    if (currentPiece.length + sentence.length > TARGET_CHUNK_CHARACTERS && currentPiece.length > 0) {
      pieces.push(currentPiece.trim());
      currentPiece = currentPiece.slice(-OVERLAP_CHARACTERS);
    }
    currentPiece += " " + sentence;
  }

  if (currentPiece.trim().length > 0) pieces.push(currentPiece.trim());
  return pieces;
}

export function chunkPages(pages: PageText[]): Chunk[] {
  const chunks: Chunk[] = [];

  for (const page of pages) {
    for (const block of splitIntoBlocks(page.text)) {
      for (const piece of splitLongBlock(block)) {
        if (piece.trim().length > 0) {
          chunks.push({ pageNumber: page.pageNumber, content: piece.trim() });
        }
      }
    }
  }

  return chunks;
}
