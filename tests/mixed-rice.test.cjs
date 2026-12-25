// Run from any directory: node --test tests/mixed-rice.test.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const ctx=vm.createContext({});
for(const file of ['recipes.js','kitchen.js']) vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),ctx,{filename:file});
const run=expression=>vm.runInContext(expression,ctx);
test('recipe inventory remains intact',()=>{assert.equal(run('recipes.length'),200);assert.equal(run('new Set(recipes.map(r=>r.id)).size'),200)});
test('mixed rice weekly quantities',()=>{
  assert.equal(run("combine([scaled(byId.get(3).ings.rice,1),scaled(byId.get(8).ings.rice,1)])"),'150 g dry');
  assert.equal(run("combine([scaled(byId.get(3).ings.rice,2),scaled(byId.get(8).ings.rice,1)])"),'225 g dry');
  assert.equal(run("scaled(byId.get(3).ings.rice,2)"),'150 g dry or 360 g cooked');
  assert.equal(run("combine(['75 g','75 g dry'])"),'75 g + 75 g dry');
});
test('owned rice excluded from missing list',()=>assert.equal(run("missingItems(byId.get(3),['rice'],2).some(([key])=>key==='rice')"),false));
test('regenerating changed shopping source clears checked state',()=>assert.equal(run("updateSource([{name:'rice',parts:{weekly:'150 g dry'},done:true}],'weekly',[['rice','225 g dry']])[0].done"),false));
