import assert from "node:assert/strict";
import { archiveStats, searchArchive, previewKind } from "../lib/archive";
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

// Regression: renaming metadata must not change file identity or archive totals.
const renamed = folders.map(f => f.id === "a" ? { ...f, name: "Покупки" } : f);
assert.deepEqual(archiveStats(renamed), archiveStats(folders));
assert.equal(renamed[0].files[0].id, folders[0].files[0].id);
assert.deepEqual(searchArchive(renamed, "покупки").map(f => f.id), ["a"]);
assert.deepEqual(searchArchive(renamed, "чеки"), []);
console.log("Architectural Folders: 4 regression checks passed");

assert.equal(previewKind("image/jpeg", "photo.jpg"), "image");
assert.equal(previewKind("application/pdf", "receipt"), "pdf");
assert.equal(previewKind("", "receipt.PDF"), "pdf");
assert.equal(previewKind("text/plain; charset=utf-8", "note.txt"), "text");
assert.equal(previewKind("", "note.TXT"), "text");
assert.equal(previewKind("application/octet-stream", "photo.HEIC"), "image");
assert.equal(previewKind("image/svg+xml", "image.svg"), "external");
assert.equal(previewKind("text/html", "fake.pdf"), "external");
assert.equal(previewKind("", "table.xlsx"), "external");
assert.equal(previewKind("", "document.docx"), "external");
console.log("Document Viewer: 10 format checks passed");
