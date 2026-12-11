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

// Splitting a page into blocks finds the boundaries; it does not decide where
// the chunks should be. A heading, a short paragraph and the table under it are
// three blocks and one idea, and embedding them separately costs three requests
// to store three fragments that each answer less than the whole would. So
// consecutive blocks are packed together up to the target size.
function packBlocksIntoChunks(blocks: string[]): string[] {
  const chunks: string[] = [];
  let current = "";

  for (const block of blocks) {
    for (const piece of splitLongBlock(block)) {
      if (current.length === 0) {
        current = piece;
        continue;
      }

      if (current.length + piece.length + 1 <= TARGET_CHUNK_CHARACTERS) {
        current += "\n" + piece;
      } else {
        chunks.push(current);
        current = piece;
      }
    }
  }

  if (current.trim().length > 0) chunks.push(current);
  return chunks;
}

export function chunkPages(pages: PageText[]): Chunk[] {
  const chunks: Chunk[] = [];

  for (const page of pages) {
    for (const content of packBlocksIntoChunks(splitIntoBlocks(page.text))) {
      if (content.trim().length > 0) {
        chunks.push({ pageNumber: page.pageNumber, content: content.trim() });
      }
    }
  }

  return chunks;
}
