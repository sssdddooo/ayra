import assert from "node:assert/strict";
import { archiveStats, searchArchive } from "../lib/archive";
import type { DocFolder } from "../lib/store";

const folders: DocFolder[] = [
  { id: "a", name: "Чеки", art: "aurora", seed: 3, files: [
    { id: "x", name: "Кофе.PDF", type: "application/pdf", size: 1024, date: "2026-12-12" }
  ] },
  { id: "b", name: "Гарантии", art: "ember", seed: 7, files: [] }
];
const before = JSON.stringify(folders);
assert.deepEqual(archiveStats([]), { folders: 0, files: 0, bytes: 0 });
assert.deepEqual(archiveStats(folders), { folders: 2, files: 1, bytes: 1024 });
assert.deepEqual(searchArchive(folders, "  КОФЕ  ").map(f => f.id), ["a"]);
assert.deepEqual(searchArchive(folders, "гарантии").map(f => f.id), ["b"]);
assert.deepEqual(searchArchive(folders, " "), folders);
assert.deepEqual(searchArchive(folders, "missing"), []);
assert.equal(JSON.stringify(folders), before);
console.log("Archive: 7 checks passed");
