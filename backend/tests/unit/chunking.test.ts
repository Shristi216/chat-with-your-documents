import { test } from "node:test";
import assert from "node:assert/strict";
import { chunkPages } from "../../src/services/chunking.js";

test("keeps a table together instead of splitting its rows", () => {
  const pages = [
    {
      pageNumber: 1,
      text: `Intro sentence before the table.

Item        Qty    Price
Widget      10     $4.00
Gadget      5      $9.50

Closing sentence after the table.`,
    },
  ];

  const chunks = chunkPages(pages);
  const tableChunk = chunks.find((chunk) => chunk.content.includes("Widget"));

  assert.ok(tableChunk, "the table should be in a chunk");
  assert.ok(tableChunk.content.includes("Gadget"), "all table rows stay together");
  assert.ok(tableChunk.content.includes("$9.50"), "a row keeps its own values");
});

test("packs small blocks together instead of embedding each one", () => {
  const pages = [
    {
      pageNumber: 1,
      text: Array.from({ length: 6 }, (_, index) => `Heading ${index}\n\nA short paragraph.`).join(
        "\n\n",
      ),
    },
  ];

  const chunks = chunkPages(pages);

  assert.equal(chunks.length, 1, "short neighbouring blocks belong in one chunk");
});

test("still splits once the target size is passed", () => {
  const longParagraph = "This sentence is here to take up room. ".repeat(80);
  const chunks = chunkPages([{ pageNumber: 1, text: longParagraph }]);

  assert.ok(chunks.length > 1, "a page far over the target is split");
});

test("records the page each chunk came from", () => {
  const chunks = chunkPages([
    { pageNumber: 1, text: "Text on the first page." },
    { pageNumber: 2, text: "Text on the second page." },
  ]);

  assert.equal(chunks.find((chunk) => chunk.content.includes("first"))?.pageNumber, 1);
  assert.equal(chunks.find((chunk) => chunk.content.includes("second"))?.pageNumber, 2);
});

test("drops empty pages", () => {
  const chunks = chunkPages([{ pageNumber: 1, text: "   \n  \n" }]);
  assert.equal(chunks.length, 0);
});
