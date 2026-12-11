import test from 'node:test';import assert from 'node:assert/strict';import './v2.js';const {points,advice}=globalThis.AyraV2;
test('legacy records and period filtering',()=>{const s={days:{1:{weight:80},8:{weight:79},9:{weight:78},10:{weight:''}}};assert.deepEqual(points(s,'weight',7,9),[[8,79],[9,78]])});
test('insufficient data prevents adjustment',()=>assert.match(advice({days:{}},14),/Недостаточно/));
test('recovery takes priority',()=>assert.match(advice({days:Object.fromEntries([8,9,10,11].map(i=>[i,{sleep:5}]))},14),/Восстановление/));
test('rapid loss flagged',()=>{const days=Object.fromEntries(Array.from({length:14},(_,i)=>[i+1,{weight:i<7?100:98}]));assert.match(advice({days,base:100,goal:90},14),/быстро/)});
test('plateau flagged',()=>{const days=Object.fromEntries(Array.from({length:14},(_,i)=>[i+1,{weight:100}]));assert.match(advice({days,base:100,goal:90},14),/плато/)});
