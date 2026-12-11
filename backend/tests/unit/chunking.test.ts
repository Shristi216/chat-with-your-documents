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
  assert.ok(!tableChunk.content.includes("Intro sentence"), "prose is not mixed into the table");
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
