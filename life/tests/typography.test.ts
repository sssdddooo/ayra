import assert from "node:assert/strict";
import { cn } from "../lib/utils";

for (const size of ["display", "title", "headline", "body", "sub", "caption", "editorial", "money-xl", "money-l", "money-m", "money-fluid-xl", "money-fluid-l", "money-fluid-m"]) {
  assert.equal(cn("text-" + size, "text-ink-3"), "text-" + size + " text-ink-3");
  assert.equal(cn("text-ink-3", "text-" + size), "text-ink-3 text-" + size);
}
assert.equal(cn("text-money-xl", "text-money-fluid-xl"), "text-money-fluid-xl");
assert.equal(cn("text-editorial", "text-caption"), "text-caption");
assert.equal(cn("text-money-m", "text-ink", "text-ink-3"), "text-money-m text-ink-3");
console.log("Typography: 29 class merge checks passed");
