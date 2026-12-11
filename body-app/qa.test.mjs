import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const js=html.match(/<script>([\s\S]*?)<\/script>/)[1];
function boot(initial=null){const nodes={app:{},nav:{}};let stored=initial;const ctx=vm.createContext({document:{getElementById:id=>nodes[id]},localStorage:{getItem:()=>stored,setItem:(_,v)=>stored=v},alert:()=>{},console});vm.runInContext(js,ctx);return {run:s=>vm.runInContext(s,ctx),nodes,stored:()=>stored};}
test('six screens render',()=>{const a=boot();for(let i=0;i<6;i++){a.run('tab='+i+';render()');assert.ok(a.nodes.app.innerHTML.length>100);}});
test('calendar has 90 days',()=>{const a=boot();a.run('tab=5;render()');assert.equal((a.nodes.app.innerHTML.match(/onclick="choose\(\d+\)"/g)||[]).length,90);});
test('records persist across reload',()=>{const a=boot();a.run("choose(4);set('weight',92.5);set('cal',2500);check('t0',true)");const b=boot(a.stored());assert.equal(b.run("choose(4);d().weight"),92.5);assert.equal(b.run('d().cal'),2500);assert.equal(b.run('d().t0'),true);});
test('reject invalid numbers',()=>{const a=boot();a.run("set('weight',-1);set('cal',Infinity)");assert.equal(a.run('d().weight'),undefined);assert.equal(a.run('d().cal'),undefined);});
test('backup validation',()=>{const a=boot();for(const x of [{start:'2026-02-30',base:80,goal:80,days:{}},{start:'2026-01-01',base:80,goal:80,days:{91:{}}},{start:'2026-01-01',base:80,goal:80,days:{1:{weight:'<img>'}}}])assert.equal(a.run('valid('+JSON.stringify(x)+')'),false);assert.equal(a.run("valid({start:'2026-01-01',base:80,goal:80,days:{1:{weight:79}}})"),true);});
test('corrupt local storage recovers',()=>{assert.equal(boot('{').run('S.base'),80);});
test('workouts and posture',()=>{const a=boot();assert.equal(a.run('workouts.A.length'),6);assert.equal(a.run('workouts.B.length'),6);assert.equal(a.run('workouts.C.length'),8);assert.equal(a.run('posture.length'),7);});
test('weight history',()=>{const a=boot();a.run("choose(1);set('weight',79);choose(2);set('weight',78);tab=0;render()");assert.ok(a.nodes.app.innerHTML.includes('78 кг'));});
