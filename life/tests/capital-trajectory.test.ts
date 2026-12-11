import assert from "node:assert/strict";
import { capital, capitalTrajectory } from "../lib/finance";
import { todayKey } from "../lib/date";
import type { State, Transaction } from "../lib/store";

const tx = (id: string, type: Transaction["type"], amount: number, date: string, extra: Partial<Transaction> = {}): Transaction => ({id,type,amount,date,accountId:"a",category:"test",...extra});
const s = {
  accounts: [{id:"a",start:100.01},{id:"b",start:0}],
  savings: [{id:"g"}],
  transactions: [
    tx("1","income",20.02,"2026-01-02"),
    tx("2","expense",10.01,"2026-01-03"),
    tx("3","transfer",5,"2026-01-04",{toAccountId:"b"}),
    tx("4","transfer",7,"2026-01-05",{goalId:"g"}),
    tx("5","transfer",2,"2026-01-06",{accountId:"",goalId:"g",toAccountId:"a"}),
    tx("6","income",999,"2026-01-08")
  ]
} as State;
const before = JSON.stringify(s);
const end = "2026-01-07";
const p = capitalTrajectory(s,7,end);
assert.equal(p.length,7);
assert.equal(p[0].date,"2026-01-01");
assert.equal(p[6].date,end);
assert.deepEqual(p.map(x=>x.value),[100.01,120.03,110.02,110.02,110.02,110.02,110.02]);
assert.equal(p[6].value,capital(s,end));
assert.equal(capitalTrajectory(s,30,end).length,30);
assert.equal(capitalTrajectory(s,90,end).length,90);
assert.equal(capitalTrajectory(s,7,"2026-01-01")[0].date,"2025-12-26");
assert.equal(capitalTrajectory(s,7,"9999-12-31").at(-1)?.date,todayKey());
assert.ok(capitalTrajectory({...s,accounts:[],savings:[],transactions:[]},7,end).every(x=>x.value===0));
assert.ok(capitalTrajectory({...s,accounts:[{id:"a",name:"A",start:-10,video:0}],transactions:[],savings:[]},7,end).every(x=>x.value===-10));
assert.equal(JSON.stringify(s),before);
console.log("Capital Trajectory: 12 checks passed");
