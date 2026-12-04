import assert from "node:assert/strict";
import { normalizeCapabilities } from "../lib/capability-inventory.mjs";
const rows = normalizeCapabilities([
  {provider:" OpenAI ",model:"GPT-6",version:"v1",source:"router",state:"configured"},
  {provider:"openai",model:"gpt-6",version:"v1",source:"observatory",state:"used"},
  {provider:"openai",model:"gpt-6",version:"v2",source:"router",state:"available"},
  {provider:"unknown",model:"mystery",source:"scan",state:"invalid",cost:9}
]);
assert.equal(rows.length, 3);
const v1 = rows.find(x => x.provider === "openai" && x.version === "v1");
assert.deepEqual(v1.states, ["configured","used"]);
assert.deepEqual(v1.sources, ["router","observatory"]);
assert.equal(v1.cost, null);
assert.equal(v1.verifiedValue, null);
assert.equal(rows.find(x=>x.provider==="unknown").states[0], "unknown");
assert.throws(()=>normalizeCapabilities([{provider:"a",model:"b"}]), /required/);
assert.throws(()=>normalizeCapabilities(null), /array/);
const withEvidence = normalizeCapabilities([{provider:"a",model:"b",source:"receipt",state:"verified_value",cost:1.2,costEvidence:"invoice:1",verifiedValue:3,valueEvidence:"effect:1"}]);
assert.equal(withEvidence[0].cost.amount, 1.2);
assert.equal(withEvidence[0].verifiedValue.amount, 3);
console.log("capability-inventory: PASS");
